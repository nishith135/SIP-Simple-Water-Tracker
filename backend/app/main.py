import os
from collections.abc import Awaitable, Callable
from time import perf_counter

from fastapi import APIRouter, FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from app.core.timing import DatabaseTiming, database_timing
from app.routes.auth import router as auth_router
from app.routes.me import router as me_router
from app.routes.phone_auth import router as phone_auth_router
from app.routes.water import router as water_router

app = FastAPI(title="Sip API")
api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(me_router)
api_router.include_router(phone_auth_router)
api_router.include_router(water_router)
app.include_router(api_router)


@app.middleware("http")
async def server_timing(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    timing = DatabaseTiming()
    token = database_timing.set(timing)
    begin = perf_counter()
    try:
        response = await call_next(request)
        if request.url.path.startswith(("/api/", "/auth/", "/water/", "/me")):
            response.headers["Cache-Control"] = "private, no-store"
        elapsed = (perf_counter() - begin) * 1000
        response.headers.append(
            "Server-Timing",
            f"app;dur={elapsed:.1f}, db;dur={timing.seconds * 1000:.1f};"
            f'desc="{timing.statements} statements"',
        )
        return response
    finally:
        database_timing.reset(token)


app.include_router(api_router, prefix="/api", include_in_schema=False)
if frontend_dist := os.getenv("SIP_FRONTEND_DIST"):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    """Return consistent JSON error responses for HTTP exceptions."""
    return JSONResponse(status_code=exc.status_code, content={"detail": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Return a concise 422 JSON error matching the API contract."""
    errors = exc.errors()
    message = errors[0].get("msg", "Validation error") if errors else "Validation error"
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": message},
    )
