from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.engine import Connection, Engine
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.models.water_log import WaterLog
from app.repositories.user_repository import UserRepository
from tests.conftest import TEST_JWT_SECRET


def auth(user_id: int) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user_id, TEST_JWT_SECRET)}"}


def test_save_reads_water_logs_only_for_the_summary(
    client: TestClient, user_repo: UserRepository, db_session: Session
) -> None:
    user = user_repo.create(name="One", email="read@example.com", timezone="UTC")
    headers = auth(user.id)
    engine = db_session.get_bind()
    assert isinstance(engine, Engine)
    reads: list[str] = []

    def count_reads(
        _connection: Connection,
        _cursor: object,
        statement: str,
        _parameters: object,
        _context: object,
        _executemany: bool,
    ) -> None:
        if statement.startswith("SELECT") and "FROM water_logs" in statement:
            reads.append(statement)

    event.listen(engine, "before_cursor_execute", count_reads)
    try:
        result = client.post(
            "/water/logs", headers=headers, json={"amount_ml": 150, "request_id": str(uuid4())}
        )
    finally:
        event.remove(engine, "before_cursor_execute", count_reads)
    assert result.status_code == 200
    assert result.json()["total_ml"] == 150
    assert len(reads) == 1
    assert "app;dur=" in result.headers["Server-Timing"]
    assert 'desc="3 statements"' in result.headers["Server-Timing"]


def test_water_log_totals_retries_and_account_isolation(
    client: TestClient, user_repo: UserRepository
) -> None:
    first = user_repo.create(name="One", email="one@example.com", timezone="UTC")
    second = user_repo.create(name="Two", email="two@example.com", timezone="UTC")
    payload = {"amount_ml": 150, "request_id": str(uuid4())}
    assert client.post("/water/logs", json=payload).status_code == 401
    assert client.get("/water/day").status_code == 401
    for _ in range(2):
        response = client.post("/water/logs", headers=auth(first.id), json=payload)
        assert response.status_code == 200
        assert response.json()["total_ml"] == 150
        assert len(response.json()["entries"]) == 1

    conflict = client.post(
        "/water/logs", headers=auth(first.id), json={**payload, "amount_ml": 250}
    )
    assert conflict.status_code == 409
    assert client.get("/water/day", headers=auth(second.id)).json()["entries"] == []
    assert (
        client.post("/water/logs", headers=auth(second.id), json=payload).json()["total_ml"] == 150
    )
    assert client.get("/water/day", headers=auth(first.id)).json()["total_ml"] == 150


@pytest.mark.parametrize("amount", [49, 2001, 50.5, "100", True])
def test_water_log_rejects_invalid_amounts(
    client: TestClient, user_repo: UserRepository, amount: object
) -> None:
    user = user_repo.create(name="One", email="one@example.com", timezone="UTC")
    response = client.post(
        "/water/logs", headers=auth(user.id), json={"amount_ml": amount, "request_id": str(uuid4())}
    )
    assert response.status_code == 422
    assert client.get("/water/day", headers=auth(user.id)).json()["entries"] == []


def test_water_history_uses_local_midnight_on_daylight_saving_transition(
    client: TestClient, user_repo: UserRepository, db_session: Session
) -> None:
    user = user_repo.create(name="One", email="one@example.com", timezone="America/New_York")
    for amount, stamp in (
        (50, datetime(2026, 3, 8, 4, 59, tzinfo=UTC)),
        (2000, datetime(2026, 3, 8, 5, 0, tzinfo=UTC)),
        (150, datetime(2026, 3, 9, 3, 59, tzinfo=UTC)),
        (500, datetime(2026, 3, 9, 4, 0, tzinfo=UTC)),
    ):
        db_session.add(
            WaterLog(user_id=user.id, request_id=str(uuid4()), amount_ml=amount, logged_at=stamp)
        )
    db_session.commit()
    day = client.get("/water/day", headers=auth(user.id), params={"day": "2026-03-08"}).json()
    assert day["total_ml"] == 2150
    assert [entry["amount_ml"] for entry in day["entries"]] == [150, 2000]
    assert day["entries"][0]["logged_at"].endswith("Z")


def test_undo_is_scoped_to_the_entry_and_account(
    client: TestClient, user_repo: UserRepository
) -> None:
    user = user_repo.create(name="One", email="undo@example.com", timezone="UTC")
    other = user_repo.create(name="Two", email="other@example.com", timezone="UTC")
    for amount in (150, 250):
        response = client.post(
            "/water/logs",
            headers=auth(user.id),
            json={"amount_ml": amount, "request_id": str(uuid4())},
        )
    entry_id = response.json()["entries"][0]["id"]
    route = f"/water/logs/{entry_id}"
    assert client.delete(route).status_code == 401
    assert client.delete(route, headers=auth(other.id)).json()["total_ml"] == 0
    assert client.get("/water/day", headers=auth(user.id)).json()["total_ml"] == 400
    for _ in range(2):
        result = client.delete(route, headers=auth(user.id))
        assert result.status_code == 200
        assert result.json()["total_ml"] == 150


def test_daily_goal_is_validated_persisted_and_owner_scoped(
    client: TestClient, user_repo: UserRepository
) -> None:
    user = user_repo.create(name="One", email="goal@example.com", timezone="UTC")
    other = user_repo.create(name="Two", email="other@example.com", timezone="UTC")
    path = "/me/goal"
    assert client.patch(path, json={"daily_goal_ml": 1000}).status_code == 401
    for amount in (999, 5001, "2500"):
        assert (
            client.patch(path, headers=auth(user.id), json={"daily_goal_ml": amount}).status_code
            == 422
        )
    for amount in (1000, 5000):
        response = client.patch(path, headers=auth(user.id), json={"daily_goal_ml": amount})
        assert response.status_code == 200
        assert response.json()["daily_goal_ml"] == amount
        assert client.get("/me", headers=auth(user.id)).json()["daily_goal_ml"] == amount
        assert client.get("/water/day", headers=auth(user.id)).json()["goal_ml"] == amount
    assert client.get("/me", headers=auth(other.id)).json()["daily_goal_ml"] == 2500
