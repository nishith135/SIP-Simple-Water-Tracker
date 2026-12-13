from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient
from httpx import Response

from app.core.security import ALGORITHM, create_access_token
from app.main import app
from app.repositories.user_repository import UserRepository
from app.routes.phone_auth import get_verification_provider
from app.services.phone_auth import CHALLENGE_AUDIENCE
from app.services.twilio_verify import VerificationUnavailable
from tests.conftest import TEST_JWT_SECRET

FIRST_PHONE = "+12025550101"
SECOND_PHONE = "+12025550102"
CODE = "123456"


class FakeVerify:
    def __init__(self) -> None:
        self.requests: dict[str, str] = {}
        self.sends = 0
        self.checks = 0

    def start(self, phone_number: str) -> str:
        self.sends += 1
        verification_id = f"VE{self.sends:032x}"
        self.requests[verification_id] = phone_number
        return verification_id

    def check(self, verification_id: str, phone_number: str, code: str) -> bool:
        self.checks += 1
        if self.requests.get(verification_id) != phone_number or code != CODE:
            return False
        del self.requests[verification_id]
        return True


@pytest.fixture()
def sms(client: TestClient) -> Iterator[FakeVerify]:
    client.base_url = type(client.base_url)("https://testserver")
    provider = FakeVerify()
    app.dependency_overrides[get_verification_provider] = lambda: provider
    try:
        yield provider
    finally:
        app.dependency_overrides.pop(get_verification_provider, None)


def start(client: TestClient, phone: str, headers: dict[str, str] | None = None) -> str:
    route = "/auth/phone/link/start" if headers else "/auth/phone/start"
    response = client.post(route, json={"phone_number": phone}, headers=headers)
    assert response.status_code == 200
    challenge = response.json()["challenge"]
    assert "access_token" not in response.json()
    return challenge


def sign_in(client: TestClient, challenge: str, code: str = CODE) -> Response:
    return client.post(
        "/auth/phone/verify", json={"challenge": challenge, "code": code, "timezone": "UTC"}
    )


def test_phone_accounts_get_separate_profiles_and_returning_users_keep_identity(
    client: TestClient, sms: FakeVerify
) -> None:
    first = sign_in(client, start(client, FIRST_PHONE)).json()
    second = sign_in(client, start(client, SECOND_PHONE)).json()
    returning = sign_in(client, start(client, FIRST_PHONE)).json()
    assert first["user"]["id"] != second["user"]["id"]
    assert returning["user"]["id"] == first["user"]["id"]
    for session in (first, second):
        response = client.get("/me", headers={"Authorization": f"Bearer {session['access_token']}"})
        assert response.json()["id"] == session["user"]["id"]
        assert response.json()["email"] is None


def test_wrong_code_replay_and_challenge_as_session_are_rejected(
    client: TestClient, sms: FakeVerify
) -> None:
    challenge = start(client, FIRST_PHONE)
    assert client.get("/me", headers={"Authorization": f"Bearer {challenge}"}).status_code == 401
    assert sign_in(client, challenge, "000000").status_code == 401
    assert sign_in(client, challenge).status_code == 200
    assert sign_in(client, challenge).status_code == 401


def test_expired_challenge_stops_before_twilio(client: TestClient, sms: FakeVerify) -> None:
    challenge = jwt.encode(
        {
            "aud": CHALLENGE_AUDIENCE,
            "exp": datetime.now(UTC) - timedelta(seconds=1),
            "verification_id": "expired",
            "phone_number": FIRST_PHONE,
            "user_id": None,
        },
        TEST_JWT_SECRET,
        algorithm=ALGORITHM,
    )
    assert sign_in(client, challenge).status_code == 401
    assert sms.checks == 0


def test_send_and_code_limits_stop_provider_requests(client: TestClient, sms: FakeVerify) -> None:
    challenge = start(client, FIRST_PHONE)
    start(client, FIRST_PHONE)
    start(client, FIRST_PHONE)
    assert client.post("/auth/phone/start", json={"phone_number": FIRST_PHONE}).status_code == 429
    for _ in range(8):
        assert sign_in(client, challenge, "000000").status_code == 401
    assert sign_in(client, challenge).status_code == 429
    assert (sms.sends, sms.checks) == (3, 8)


def test_link_binds_number_to_signed_in_account_and_refuses_transfer(
    client: TestClient, sms: FakeVerify, user_repo: UserRepository
) -> None:
    first = user_repo.create(name="One", email="one@example.com", timezone="UTC")
    other = user_repo.create(name="Two", email="two@example.com", timezone="UTC")
    first_auth = {"Authorization": f"Bearer {create_access_token(first.id, TEST_JWT_SECRET)}"}
    other_auth = {"Authorization": f"Bearer {create_access_token(other.id, TEST_JWT_SECRET)}"}
    challenge = start(client, FIRST_PHONE, first_auth)
    payload = {"challenge": challenge, "code": CODE}
    assert sign_in(client, challenge).status_code == 401
    assert client.post("/auth/phone/link/verify", json=payload).status_code == 401
    assert (
        client.post("/auth/phone/link/verify", json=payload, headers=other_auth).status_code == 401
    )
    assert (
        client.post("/auth/phone/link/verify", json=payload, headers=first_auth).status_code == 204
    )
    returning = sign_in(client, start(client, FIRST_PHONE)).json()
    assert returning["user"]["id"] == first.id
    assert returning["user"]["email"] == first.email

    competing = start(client, FIRST_PHONE, other_auth)
    response = client.post(
        "/auth/phone/link/verify", json={"challenge": competing, "code": CODE}, headers=other_auth
    )
    assert response.status_code == 409


def test_phone_auth_rejects_plain_lan_and_invalid_numbers(
    client: TestClient, sms: FakeVerify
) -> None:
    plain = client.post("http://192.168.1.5/auth/phone/start", json={"phone_number": FIRST_PHONE})
    assert plain.status_code == 403
    assert client.post("/auth/phone/start", json={"phone_number": "123"}).status_code == 422
    assert sms.sends == 0


def test_delivery_failure_returns_retryable_error(
    client: TestClient, sms: FakeVerify, monkeypatch: pytest.MonkeyPatch
) -> None:
    def unavailable(_phone: str) -> str:
        raise VerificationUnavailable

    monkeypatch.setattr(sms, "start", unavailable)
    response = client.post("/auth/phone/start", json={"phone_number": FIRST_PHONE})
    assert response.status_code == 503
    assert "unavailable" in response.json()["detail"]
