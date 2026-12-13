from datetime import date, datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field


class WaterEntryRequest(BaseModel):
    amount_ml: Annotated[int, Field(strict=True, ge=50, le=2000)]
    request_id: UUID


class WaterEntry(BaseModel):
    id: int
    amount_ml: int
    logged_at: datetime


class WaterDay(BaseModel):
    date: date
    total_ml: int
    goal_ml: int
    entries: list[WaterEntry]
