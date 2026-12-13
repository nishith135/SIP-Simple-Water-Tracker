from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class WaterLog(Base):
    __tablename__ = "water_logs"
    __table_args__ = (
        CheckConstraint("amount_ml BETWEEN 50 AND 2000", name="ck_water_amount"),
        UniqueConstraint("user_id", "request_id", name="uq_water_request"),
        Index("ix_water_logs_user_logged_at", "user_id", "logged_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    request_id: Mapped[str] = mapped_column(String(36))
    amount_ml: Mapped[int]
    logged_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
