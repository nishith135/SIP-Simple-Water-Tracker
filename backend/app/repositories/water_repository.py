from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.water_log import WaterLog


class WaterRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def record(self, user_id: int, request_id: str, amount: int, now: datetime) -> int:
        entry = WaterLog(user_id=user_id, request_id=request_id, amount_ml=amount, logged_at=now)
        self._db.add(entry)
        try:
            self._db.commit()
        except IntegrityError:
            self._db.rollback()
            previous = self._db.scalar(
                select(WaterLog.amount_ml).where(
                    WaterLog.user_id == user_id, WaterLog.request_id == request_id
                )
            )
            if previous is None:
                raise
            return previous
        return amount

    def for_day(self, user_id: int, start: datetime, end: datetime) -> list[WaterLog]:
        statement = (
            select(WaterLog)
            .where(
                WaterLog.user_id == user_id, WaterLog.logged_at >= start, WaterLog.logged_at < end
            )
            .order_by(WaterLog.logged_at.desc(), WaterLog.id.desc())
        )
        return list(self._db.scalars(statement))

    def remove_today(self, entry_id: int, user_id: int, start: datetime, end: datetime) -> None:
        self._db.execute(
            delete(WaterLog).where(
                WaterLog.id == entry_id,
                WaterLog.user_id == user_id,
                WaterLog.logged_at >= start,
                WaterLog.logged_at < end,
            )
        )
        self._db.commit()
