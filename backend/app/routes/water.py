from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.repositories.water_repository import WaterRepository
from app.schemas.user import UserResponse
from app.schemas.water import WaterDay, WaterEntryRequest
from app.services.water_service import WaterLogService

router = APIRouter(prefix="/water", tags=["water"])
CurrentUser = Annotated[UserResponse, Depends(get_current_user)]


def get_water_service(db: Annotated[Session, Depends(get_db)]) -> WaterLogService:
    return WaterLogService(WaterRepository(db))


Service = Annotated[WaterLogService, Depends(get_water_service)]


@router.get("/day")
def water_day(user: CurrentUser, service: Service, day: date | None = None) -> WaterDay:
    return service.day(user, day)


@router.post("/logs")
def record_water(payload: WaterEntryRequest, user: CurrentUser, service: Service) -> WaterDay:
    return service.record(user, payload)


@router.delete("/logs/{entry_id}")
def undo_water(
    entry_id: Annotated[int, Path(gt=0)], user: CurrentUser, service: Service
) -> WaterDay:
    return service.undo(user, entry_id)
