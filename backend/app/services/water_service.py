from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from fastapi import HTTPException

from app.repositories.water_repository import WaterRepository
from app.schemas.user import UserResponse
from app.schemas.water import WaterDay, WaterEntry, WaterEntryRequest


class WaterLogService:
    def __init__(self, repository: WaterRepository) -> None:
        self._repository = repository

    def record(self, user: UserResponse, payload: WaterEntryRequest) -> WaterDay:
        now = datetime.now(UTC)
        entry = self._repository.record(user.id, str(payload.request_id), payload.amount_ml, now)
        if entry.amount_ml != payload.amount_ml:
            raise HTTPException(409, "This submission was already used for a different amount.")
        return self.day(user, now.astimezone(ZoneInfo(user.timezone)).date())

    def day(self, user: UserResponse, selected: date | None) -> WaterDay:
        timezone = ZoneInfo(user.timezone)
        day = selected if selected is not None else datetime.now(timezone).date()
        start, end = self._day_bounds(day, timezone)
        return self._summary(user, day, start, end)

    def undo(self, user: UserResponse, entry_id: int) -> WaterDay:
        timezone = ZoneInfo(user.timezone)
        day = datetime.now(timezone).date()
        start, end = self._day_bounds(day, timezone)
        self._repository.remove_today(entry_id, user.id, start, end)
        return self._summary(user, day, start, end)

    @staticmethod
    def _day_bounds(day: date, timezone: ZoneInfo) -> tuple[datetime, datetime]:
        if day in (date.min, date.max):
            raise HTTPException(422, "Date is outside the supported range.")
        start = datetime.combine(day, time.min, timezone).astimezone(UTC)
        end = datetime.combine(day + timedelta(days=1), time.min, timezone).astimezone(UTC)
        return start, end

    def _summary(self, user: UserResponse, day: date, start: datetime, end: datetime) -> WaterDay:
        rows = self._repository.for_day(user.id, start, end)
        entries = [
            WaterEntry(
                id=row.id,
                amount_ml=row.amount_ml,
                logged_at=row.logged_at.astimezone(UTC)
                if row.logged_at.tzinfo
                else row.logged_at.replace(tzinfo=UTC),
            )
            for row in rows
        ]
        return WaterDay(
            date=day,
            total_ml=sum(entry.amount_ml for entry in entries),
            goal_ml=user.daily_goal_ml,
            entries=entries,
        )
