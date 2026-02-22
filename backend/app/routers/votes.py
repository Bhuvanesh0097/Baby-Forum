from fastapi import APIRouter, Depends, HTTPException
from app.auth import get_current_user
from app.database import get_supabase
from app.schemas import VoteCreate, VoteOut

router = APIRouter(prefix="/api/votes", tags=["votes"])


@router.post("", response_model=VoteOut | None)
async def cast_vote(body: VoteCreate, user_id: str = Depends(get_current_user)):
    """
    Upvote (+1), downvote (-1), or remove vote (0).
    Targets either a post_id or a comment_id.
    """
    sb = get_supabase()

    if not body.post_id and not body.comment_id:
        raise HTTPException(status_code=400, detail="Must specify post_id or comment_id")
    if body.post_id and body.comment_id:
        raise HTTPException(status_code=400, detail="Cannot vote on both at once")
    if body.value not in (-1, 0, 1):
        raise HTTPException(status_code=400, detail="Value must be -1, 0, or 1")

    # Check for existing vote
    query = sb.table("votes").select("*").eq("user_id", user_id)
    if body.post_id:
        query = query.eq("post_id", body.post_id)
    else:
        query = query.eq("comment_id", body.comment_id)

    existing = query.execute()

    # Remove vote
    if body.value == 0:
        if existing.data:
            sb.table("votes").delete().eq("id", existing.data[0]["id"]).execute()
        return None

    if existing.data:
        # Update existing vote
        result = (
            sb.table("votes")
            .update({"value": body.value})
            .eq("id", existing.data[0]["id"])
            .execute()
        )
        return VoteOut(**result.data[0])
    else:
        # Insert new vote
        data = {
            "user_id": user_id,
            "post_id": body.post_id,
            "comment_id": body.comment_id,
            "value": body.value,
        }
        result = sb.table("votes").insert(data).execute()
        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to cast vote")
        return VoteOut(**result.data[0])
