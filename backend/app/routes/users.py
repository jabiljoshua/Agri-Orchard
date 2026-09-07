"""Admin user management routes."""

from fastapi import APIRouter, Depends

from .. import models
from ..database import users_collection
from ..deps import require_admin
from ..schemas.user import UserListResponse, UserOut

router = APIRouter()


@router.get("/users", response_model=UserListResponse)
async def list_users(_: dict = Depends(require_admin)):
    """List all registered users (Admin only)."""
    docs = users_collection().find().sort("created_at", 1)
    users = [UserOut(**models.user.doc_to_out(d)) for d in docs]
    return UserListResponse(count=len(users), users=users)
