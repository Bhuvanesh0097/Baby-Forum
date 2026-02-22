from fastapi import APIRouter, Depends, HTTPException, Query
from app.auth import get_current_user, get_optional_user
from app.database import get_supabase
from app.schemas import PostCreate, PostOut, ProfileOut

router = APIRouter(prefix="/api/posts", tags=["posts"])


@router.get("", response_model=list[PostOut])
async def list_posts(
    sort: str = Query("new", enum=["new", "top", "hot"]),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    user_id: str | None = Depends(get_optional_user),
):
    """List posts with pagination and sorting."""
    sb = get_supabase()
    offset = (page - 1) * limit

    query = sb.table("posts").select("*, profiles!posts_author_id_fkey(*)")

    if sort == "top":
        query = query.order("vote_score", desc=True)
    elif sort == "hot":
        query = query.order("vote_score", desc=True).order("created_at", desc=True)
    else:
        query = query.order("created_at", desc=True)

    result = query.range(offset, offset + limit - 1).execute()
    posts = []
    for row in result.data:
        profile_data = row.pop("profiles", None)
        post = PostOut(
            **row,
            author=ProfileOut(**profile_data) if profile_data else None,
            user_vote=None,
        )
        posts.append(post)

    # Fetch user votes if authenticated
    if user_id and posts:
        post_ids = [p.id for p in posts]
        votes_result = (
            sb.table("votes")
            .select("post_id, value")
            .eq("user_id", user_id)
            .in_("post_id", post_ids)
            .execute()
        )
        vote_map = {v["post_id"]: v["value"] for v in votes_result.data}
        for post in posts:
            post.user_vote = vote_map.get(post.id)

    return posts


@router.get("/{post_id}", response_model=PostOut)
async def get_post(post_id: str, user_id: str | None = Depends(get_optional_user)):
    """Get a single post by ID."""
    sb = get_supabase()
    result = (
        sb.table("posts")
        .select("*, profiles!posts_author_id_fkey(*)")
        .eq("id", post_id)
        .single()
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Post not found")

    profile_data = result.data.pop("profiles", None)
    post = PostOut(
        **result.data,
        author=ProfileOut(**profile_data) if profile_data else None,
        user_vote=None,
    )

    if user_id:
        vote_result = (
            sb.table("votes")
            .select("value")
            .eq("user_id", user_id)
            .eq("post_id", post_id)
            .execute()
        )
        if vote_result.data:
            post.user_vote = vote_result.data[0]["value"]

    return post


@router.post("", response_model=PostOut, status_code=201)
async def create_post(body: PostCreate, user_id: str = Depends(get_current_user)):
    """Create a new post."""
    sb = get_supabase()
    data = {
        "author_id": user_id,
        "title": body.title,
        "content": body.content,
        "media_url": body.media_url,
        "media_type": body.media_type,
    }
    result = sb.table("posts").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create post")

    row = result.data[0]
    profile_result = sb.table("profiles").select("*").eq("id", user_id).single().execute()
    return PostOut(
        **row,
        author=ProfileOut(**profile_result.data) if profile_result.data else None,
        user_vote=None,
    )


@router.delete("/{post_id}", status_code=204)
async def delete_post(post_id: str, user_id: str = Depends(get_current_user)):
    """Delete own post."""
    sb = get_supabase()
    # Verify ownership
    existing = sb.table("posts").select("author_id").eq("id", post_id).single().execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Post not found")
    if existing.data["author_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not your post")

    sb.table("posts").delete().eq("id", post_id).execute()
