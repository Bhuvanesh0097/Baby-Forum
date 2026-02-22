from fastapi import APIRouter, Depends, HTTPException
from app.auth import get_current_user, get_optional_user
from app.database import get_supabase
from app.schemas import CommentCreate, CommentOut, ProfileOut

router = APIRouter(prefix="/api", tags=["comments"])


@router.get("/posts/{post_id}/comments", response_model=list[CommentOut])
async def list_comments(
    post_id: str,
    user_id: str | None = Depends(get_optional_user),
):
    """List all comments for a post, organized by thread."""
    sb = get_supabase()
    result = (
        sb.table("comments")
        .select("*, profiles!comments_author_id_fkey(*)")
        .eq("post_id", post_id)
        .order("created_at", desc=False)
        .execute()
    )

    # Build user vote map
    vote_map = {}
    if user_id and result.data:
        comment_ids = [c["id"] for c in result.data]
        votes_result = (
            sb.table("votes")
            .select("comment_id, value")
            .eq("user_id", user_id)
            .in_("comment_id", comment_ids)
            .execute()
        )
        vote_map = {v["comment_id"]: v["value"] for v in votes_result.data}

    # Build threaded structure
    comments_map: dict[str, CommentOut] = {}
    top_level: list[CommentOut] = []

    for row in result.data:
        profile_data = row.pop("profiles", None)
        comment = CommentOut(
            **row,
            author=ProfileOut(**profile_data) if profile_data else None,
            user_vote=vote_map.get(row["id"]),
            replies=[],
        )
        comments_map[comment.id] = comment

        if comment.parent_id and comment.parent_id in comments_map:
            comments_map[comment.parent_id].replies.append(comment)
        else:
            top_level.append(comment)

    return top_level


@router.post("/posts/{post_id}/comments", response_model=CommentOut, status_code=201)
async def create_comment(
    post_id: str,
    body: CommentCreate,
    user_id: str = Depends(get_current_user),
):
    """Add a comment to a post."""
    sb = get_supabase()

    # Verify post exists
    post = sb.table("posts").select("id").eq("id", post_id).single().execute()
    if not post.data:
        raise HTTPException(status_code=404, detail="Post not found")

    data = {
        "post_id": post_id,
        "author_id": user_id,
        "content": body.content,
        "parent_id": body.parent_id,
    }
    result = sb.table("comments").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create comment")

    row = result.data[0]
    profile_result = sb.table("profiles").select("*").eq("id", user_id).single().execute()
    return CommentOut(
        **row,
        author=ProfileOut(**profile_result.data) if profile_result.data else None,
        user_vote=None,
        replies=[],
    )


@router.delete("/comments/{comment_id}", status_code=204)
async def delete_comment(comment_id: str, user_id: str = Depends(get_current_user)):
    """Delete own comment."""
    sb = get_supabase()
    existing = (
        sb.table("comments").select("author_id").eq("id", comment_id).single().execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Comment not found")
    if existing.data["author_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not your comment")

    sb.table("comments").delete().eq("id", comment_id).execute()
