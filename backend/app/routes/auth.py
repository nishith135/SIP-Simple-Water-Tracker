from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import ACCESS_TOKEN_EXPIRE_DAYS, SESSION_COOKIE
from app.repositories.user_repository import UserRepository
from app.schemas.auth import GoogleAuthRequest, TokenResponse
from app.schemas.user import UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def get_auth_service(
    db: Annotated[Session, Depends(get_db)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AuthService:
    """Build AuthService with request-scoped repository and settings."""
    return AuthService(user_repo=UserRepository(db), settings=settings)


@router.post("/google")
def google_sign_in(
    request: Request,
    response: Response,
    payload: GoogleAuthRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> TokenResponse | UserResponse:
    """Authenticate a user with a Google ID token and device timezone."""
    session = auth_service.authenticate_google_user(
        id_token=payload.id_token,
        timezone=payload.timezone,
    )
    response.headers["Cache-Control"] = "no-store"
    if request.headers.get("x-sip-client") == "browser":
        response.set_cookie(
            SESSION_COOKIE,
            session.access_token,
            max_age=ACCESS_TOKEN_EXPIRE_DAYS * 86400,
            secure=True,
            httponly=True,
            samesite="strict",
        )
        return session.user
    return session


@router.delete("/session", status_code=204)
def sign_out(request: Request, response: Response) -> None:
    if request.headers.get("x-sip-client") != "browser":
        raise HTTPException(403, "Browser request required")
    response.delete_cookie(SESSION_COOKIE, secure=True, httponly=True, samesite="strict")
