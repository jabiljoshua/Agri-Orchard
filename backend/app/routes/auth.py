"""Auth routes — user registration, login, and profile retrieval."""

from fastapi import APIRouter, Depends, HTTPException, status

from .. import models
from ..database import users_collection
from ..deps import get_current_user
from ..schemas.user import LoginRequest, PreferencesUpdate, TokenResponse, UserCreate, UserOut
from ..security import create_access_token, hash_password, verify_password

router = APIRouter()


@router.post("/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserCreate):
    """Register a new Farmer account and return an access token."""
    col = users_collection()
    email = payload.email.lower().strip()
    if col.find_one({"email": email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )
    doc = models.user.new_user_doc(
        name=payload.name,
        email=email,
        password_hash=hash_password(payload.password),
        role="Farmer",
        phone=payload.phone,
        village=payload.village,
        district=payload.district,
        state=payload.state,
    )
    result = col.insert_one(doc)
    doc["_id"] = result.inserted_id
    user = models.user.doc_to_out(doc)
    token = create_access_token(user["id"], user["role"])
    return TokenResponse(access_token=token, user=UserOut(**user))


@router.post("/auth/login", response_model=TokenResponse)
async def login(payload: LoginRequest):
    """Log in with email and password, returning an access token."""
    col = users_collection()
    email = payload.email.lower().strip()
    doc = col.find_one({"email": email})
    if not doc or not verify_password(payload.password, doc.get("password_hash") or ""):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    user = models.user.doc_to_out(doc)
    token = create_access_token(user["id"], user["role"])
    return TokenResponse(access_token=token, user=UserOut(**user))


@router.get("/auth/me", response_model=UserOut)
async def me(current_user: dict = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return UserOut(**models.user.doc_to_out(current_user))


@router.put("/auth/preferences", response_model=UserOut)
async def update_preferences(
    payload: PreferencesUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update the current user's UI preferences (e.g. language)."""
    col = users_collection()
    col.update_one({"_id": current_user["_id"]}, {"$set": {"language": payload.language}})
    updated = col.find_one({"_id": current_user["_id"]})
    return UserOut(**models.user.doc_to_out(updated))
