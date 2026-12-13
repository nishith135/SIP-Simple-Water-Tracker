from fastapi import HTTPException

from app.repositories.user_repository import UserRepository
from app.schemas.user import DailyGoalUpdate, UserResponse


class ProfileService:
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    def save_goal(self, user_id: int, update: DailyGoalUpdate) -> UserResponse:
        user = self._repository.update_daily_goal(user_id, update.daily_goal_ml)
        if user is None:
            raise HTTPException(401, "User not found")
        return UserResponse.model_validate(user)
