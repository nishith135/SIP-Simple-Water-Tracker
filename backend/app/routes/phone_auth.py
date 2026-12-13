from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.repositories.phone_repository import PhoneRepository
from app.schemas.auth import PhoneChallenge, PhoneCheck, PhoneSignIn, PhoneStart, TokenResponse
from app.schemas.user import UserResponse
from app.services.phone_auth import PhoneAuthService
from app.services.twilio_verify import TwilioVerify, VerificationProvider, VerificationUnavailable


def require_secure_phone_request(request: Request) -> None:
    loopback = {"127.0.0.1", "::1"}
    if request.url.scheme == "https" or (
        request.url.hostname in {*loopback, "localhost"}
        and request.client is not None
        and request.client.host in loopback
    ):
        return
    raise HTTPException(403, "Phone sign-in requires HTTPS.")


router = APIRouter(
    prefix="/auth/phone", tags=["auth"], dependencies=[Depends(require_secure_phone_request)]
)


def get_verification_provider(
    settings: Annotated[Settings, Depends(get_settings)],
) -> VerificationProvider:
    try:
        return TwilioVerify(settings)
    except VerificationUnavailable as error:
        raise HTTPException(503, "Phone sign-in is unavailable.") from error


def get_phone_service(
    db: Annotated[Session, Depends(get_db)],
    provider: Annotated[VerificationProvider, Depends(get_verification_provider)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> PhoneAuthService:
    return PhoneAuthService(PhoneRepository(db), provider, settings)


def client_address(request: Request) -> str:
    return request.client.host if request.client else "unknown"


PhoneService = Annotated[PhoneAuthService, Depends(get_phone_service)]
Address = Annotated[str, Depends(client_address)]
CurrentUser = Annotated[UserResponse, Depends(get_current_user)]


@router.post("/start")
def start_sign_in(payload: PhoneStart, service: PhoneService, address: Address) -> PhoneChallenge:
    return service.start(payload.phone_number, address, user_id=None)


@router.post("/verify")
def verify_sign_in(payload: PhoneSignIn, service: PhoneService, address: Address) -> TokenResponse:
    return service.sign_in(payload, payload.timezone, address)


@router.post("/link/start")
def start_link(
    payload: PhoneStart, user: CurrentUser, service: PhoneService, address: Address
) -> PhoneChallenge:
    return service.start(payload.phone_number, address, user_id=user.id)


@router.post("/link/verify", status_code=204)
def verify_link(
    payload: PhoneCheck, user: CurrentUser, service: PhoneService, address: Address
) -> Response:
    service.link(payload, address, user.id)
    return Response(status_code=204)
