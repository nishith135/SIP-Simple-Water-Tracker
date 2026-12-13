import json
import re
from base64 import b64encode
from http.client import HTTPException as TransportError
from http.client import HTTPSConnection
from typing import Protocol
from urllib.parse import urlencode

from app.core.config import Settings

REQUEST_TIMEOUT_SECONDS = 5
MAX_RESPONSE_BYTES = 16_384


class VerificationUnavailable(Exception):
    pass


class VerificationProvider(Protocol):
    def start(self, phone_number: str) -> str: ...

    def check(self, verification_id: str, phone_number: str, code: str) -> bool: ...


class TwilioVerify:
    def __init__(self, settings: Settings) -> None:
        if (
            not re.fullmatch(r"VA[0-9a-fA-F]{32}", settings.twilio_verify_service_sid)
            or not re.fullmatch(r"SK[0-9a-fA-F]{32}", settings.twilio_api_key_sid)
            or not settings.twilio_api_key_secret
        ):
            raise VerificationUnavailable
        self._service_path = f"/v2/Services/{settings.twilio_verify_service_sid}"
        credentials = f"{settings.twilio_api_key_sid}:{settings.twilio_api_key_secret}".encode()
        self._auth = "Basic " + b64encode(credentials).decode("ascii")

    def start(self, phone_number: str) -> str:
        response = self._post("Verifications", {"To": phone_number, "Channel": "sms"})
        verification_id = response.get("sid")
        if not isinstance(verification_id, str) or not re.fullmatch(
            r"VE[0-9a-fA-F]{32}", verification_id
        ):
            raise VerificationUnavailable
        return verification_id

    def check(self, verification_id: str, phone_number: str, code: str) -> bool:
        response = self._post(
            "VerificationCheck", {"VerificationSid": verification_id, "Code": code}
        )
        return response.get("status") == "approved" and response.get("to") == phone_number

    def _post(self, resource: str, fields: dict[str, str]) -> dict[str, object]:
        conn = HTTPSConnection("verify.twilio.com", timeout=REQUEST_TIMEOUT_SECONDS)
        try:
            conn.request(
                "POST",
                f"{self._service_path}/{resource}",
                body=urlencode(fields),
                headers={
                    "Authorization": self._auth,
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Accept": "application/json",
                },
            )
            response = conn.getresponse()
            if resource == "VerificationCheck" and response.status in (400, 404, 429):
                return {}
            if not 200 <= response.status < 300:
                raise VerificationUnavailable
            body = response.read(MAX_RESPONSE_BYTES + 1)
            if len(body) > MAX_RESPONSE_BYTES:
                raise VerificationUnavailable
            data = json.loads(body)
            if not isinstance(data, dict):
                raise VerificationUnavailable
            return data
        except (OSError, TransportError, ValueError) as error:
            raise VerificationUnavailable from error
        finally:
            conn.close()
