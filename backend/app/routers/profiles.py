from fastapi import APIRouter, Depends, HTTPException
from app.auth import get_current_user
from app.database import get_supabase
from app.schemas import ProfileOut, ProfileUpdate

router = APIRouter(prefix="/api/profiles", tags=["profiles"])


@router.get("/{profile_id}", response_model=ProfileOut)
async def get_profile(profile_id: str):
    """Get a user profile by ID."""
    sb = get_supabase()
    result = sb.table("profiles").select("*").eq("id", profile_id).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Profile not found")
    return ProfileOut(**result.data)


@router.put("/me", response_model=ProfileOut)
async def update_profile(
    body: ProfileUpdate,
    user_id: str = Depends(get_current_user),
):
    """Update own profile."""
    sb = get_supabase()
    update_data = body.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = (
        sb.table("profiles").update(update_data).eq("id", user_id).execute()
    )
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to update profile")
    return ProfileOut(**result.data[0])
