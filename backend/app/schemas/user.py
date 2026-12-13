from datetime import datetime, time
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


class DailyGoalUpdate(BaseModel):
    daily_goal_ml: Annotated[int, Field(strict=True, ge=1000, le=5000)]


class UserResponse(BaseModel):
    """Public profile representation of a Sip user."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str | None
    daily_goal_ml: int
    timezone: str
    reminder_enabled: bool
    reminder_start: time
    reminder_end: time
    reminder_interval_min: int
    created_at: datetime
