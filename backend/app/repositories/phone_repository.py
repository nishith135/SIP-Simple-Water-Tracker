from collections.abc import Sequence

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert as postgres_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.phone_auth import PhoneIdentity, PhoneRateLimit
from app.models.user import User


class PhoneConflictError(Exception):
    """The account or number is already linked to another identity."""


class PhoneRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def find_user(self, phone_number: str) -> User | None:
        return self._db.scalar(
            select(User).join(PhoneIdentity).where(PhoneIdentity.phone_number == phone_number)
        )

    def find_or_create_user(self, phone_number: str, timezone: str) -> User:
        existing = self.find_user(phone_number)
        if existing is not None:
            return existing

        try:
            user = User(name="Sip user", timezone=timezone)
            self._db.add(user)
            self._db.flush()
            self._db.add(PhoneIdentity(user_id=user.id, phone_number=phone_number))
            self._db.commit()
        except IntegrityError:
            self._db.rollback()
            existing = self.find_user(phone_number)
            if existing is None:
                raise
            return existing
        return user

    def link(self, *, user_id: int, phone_number: str) -> None:
        self._db.add(PhoneIdentity(user_id=user_id, phone_number=phone_number))
        try:
            self._db.commit()
        except IntegrityError as error:
            self._db.rollback()
            identity = self._db.get(PhoneIdentity, user_id)
            if identity is not None and identity.phone_number == phone_number:
                return
            raise PhoneConflictError from error

    def reserve_attempt(self, limits: Sequence[tuple[str, int]], window: int) -> bool:
        insert = sqlite_insert if self._db.get_bind().dialect.name == "sqlite" else postgres_insert
        self._db.execute(delete(PhoneRateLimit).where(PhoneRateLimit.window < window - 1))
        for key, limit in sorted(limits):
            statement = (
                insert(PhoneRateLimit)
                .values(key=key, window=window, attempts=1)
                .on_conflict_do_update(
                    index_elements=[PhoneRateLimit.key, PhoneRateLimit.window],
                    set_={"attempts": PhoneRateLimit.attempts + 1},
                    where=PhoneRateLimit.attempts < limit,
                )
                .returning(PhoneRateLimit.key)
            )
            if self._db.scalar(statement) is None:
                self._db.rollback()
                return False
        self._db.commit()
        return True
