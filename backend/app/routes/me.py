from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.repositories.user_repository import UserRepository
from app.schemas.user import DailyGoalUpdate, UserResponse
from app.services.profile_service import ProfileService

router = APIRouter(tags=["me"])


@router.get("/me", response_model=UserResponse)
def read_current_user(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
) -> UserResponse:
    """Return the authenticated user's profile."""
    return current_user


def get_profile_service(db: Annotated[Session, Depends(get_db)]) -> ProfileService:
    return ProfileService(UserRepository(db))


@router.patch("/me/goal")
def update_goal(
    update: DailyGoalUpdate,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    service: Annotated[ProfileService, Depends(get_profile_service)],
) -> UserResponse:
    return service.save_goal(current_user.id, update)
