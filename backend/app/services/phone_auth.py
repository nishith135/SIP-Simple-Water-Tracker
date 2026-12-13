import hmac
from datetime import UTC, datetime, timedelta

import jwt
from fastapi import HTTPException
from pydantic import TypeAdapter

from app.core.config import Settings
from app.core.security import ALGORITHM, create_access_token
from app.repositories.phone_repository import PhoneConflictError, PhoneRepository
from app.schemas.auth import PhoneChallenge, PhoneCheck, PhoneNumber, TokenResponse
from app.schemas.user import UserResponse
from app.services.twilio_verify import VerificationProvider, VerificationUnavailable

CHALLENGE_AUDIENCE = "sip-phone-verification"
CHALLENGE_LIFETIME = timedelta(minutes=5)
RATE_WINDOW_SECONDS = 600
PHONE_SEND_LIMIT = 3
IP_SEND_LIMIT = 30
PHONE_CHECK_LIMIT = 8
IP_CHECK_LIMIT = 80
_phone_validator = TypeAdapter(PhoneNumber)


class PhoneAuthService:
    def __init__(
        self, repo: PhoneRepository, provider: VerificationProvider, settings: Settings
    ) -> None:
        self._repo = repo
        self._provider = provider
        self._secret = settings.jwt_secret

    def start(self, phone_number: str, address: str, *, user_id: int | None) -> PhoneChallenge:
        self._limit("send", phone_number, address, PHONE_SEND_LIMIT, IP_SEND_LIMIT)
        try:
            verification_id = self._provider.start(phone_number)
        except VerificationUnavailable as error:
            raise HTTPException(503, "SMS verification is unavailable. Try again later.") from error
        challenge = jwt.encode(
            {
                "aud": CHALLENGE_AUDIENCE,
                "exp": datetime.now(UTC) + CHALLENGE_LIFETIME,
                "verification_id": verification_id,
                "phone_number": phone_number,
                "user_id": user_id,
            },
            self._secret,
            algorithm=ALGORITHM,
        )
        return PhoneChallenge(challenge=challenge)

    def sign_in(self, payload: PhoneCheck, timezone: str, address: str) -> TokenResponse:
        phone_number = self._verify(payload, address, user_id=None)
        user = self._repo.find_or_create_user(phone_number, timezone)
        return TokenResponse(
            access_token=create_access_token(user.id, self._secret),
            user=UserResponse.model_validate(user),
        )

    def link(self, payload: PhoneCheck, address: str, user_id: int) -> None:
        phone_number = self._verify(payload, address, user_id=user_id)
        try:
            self._repo.link(user_id=user_id, phone_number=phone_number)
        except PhoneConflictError as error:
            raise HTTPException(409, "This phone number can't be linked.") from error

    def _verify(self, payload: PhoneCheck, address: str, *, user_id: int | None) -> str:
        try:
            claims = jwt.decode(
                payload.challenge,
                self._secret,
                algorithms=[ALGORITHM],
                audience=CHALLENGE_AUDIENCE,
                options={"require": ["exp", "aud"]},
            )
            if claims["user_id"] != user_id or not isinstance(claims.get("verification_id"), str):
                raise ValueError("Invalid challenge binding")
            phone_number = _phone_validator.validate_python(claims.get("phone_number"))
        except (jwt.PyJWTError, KeyError, ValueError) as error:
            raise HTTPException(
                401, "Verification invalid or expired. Request a new code."
            ) from error

        self._limit("check", phone_number, address, PHONE_CHECK_LIMIT, IP_CHECK_LIMIT)
        try:
            approved = self._provider.check(claims["verification_id"], phone_number, payload.code)
        except VerificationUnavailable as error:
            raise HTTPException(503, "SMS verification is unavailable. Try again later.") from error
        if not approved:
            raise HTTPException(401, "Invalid or expired code.")
        return phone_number

    def _limit(
        self, operation: str, phone: str, address: str, phone_limit: int, address_limit: int
    ) -> None:
        # Use separate keyed hashes so the counters do not store phones or request IPs.
        buckets = [
            (
                hmac.digest(
                    self._secret.encode(), f"{operation}:{kind}:{value}".encode(), "sha256"
                ).hex(),
                limit,
            )
            for kind, value, limit in (
                ("phone", phone, phone_limit),
                ("ip", address, address_limit),
            )
        ]
        window = int(datetime.now(UTC).timestamp()) // RATE_WINDOW_SECONDS
        if not self._repo.reserve_attempt(buckets, window):
            raise HTTPException(429, "Too many attempts. Try again later.")
