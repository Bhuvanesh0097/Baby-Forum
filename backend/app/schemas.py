from pydantic import BaseModel
from datetime import datetime


# ── Profiles ──────────────────────────────────────────────
class ProfileOut(BaseModel):
    id: str
    username: str
    avatar_url: str = ""
    bio: str = ""
    created_at: datetime | None = None


class ProfileUpdate(BaseModel):
    username: str | None = None
    avatar_url: str | None = None
    bio: str | None = None


# ── Posts ─────────────────────────────────────────────────
class PostCreate(BaseModel):
    title: str
    content: str = ""
    media_url: str = ""
    media_type: str = ""


class PostOut(BaseModel):
    id: str
    author_id: str
    title: str
    content: str = ""
    media_url: str = ""
    media_type: str = ""
    vote_score: int = 0
    comment_count: int = 0
    created_at: datetime | None = None
    author: ProfileOut | None = None
    user_vote: int | None = None  # 1, -1, or None


# ── Comments ──────────────────────────────────────────────
class CommentCreate(BaseModel):
    content: str
    parent_id: str | None = None


class CommentOut(BaseModel):
    id: str
    post_id: str
    author_id: str
    parent_id: str | None = None
    content: str
    vote_score: int = 0
    created_at: datetime | None = None
    author: ProfileOut | None = None
    user_vote: int | None = None
    replies: list["CommentOut"] = []


# ── Votes ─────────────────────────────────────────────────
class VoteCreate(BaseModel):
    post_id: str | None = None
    comment_id: str | None = None
    value: int  # 1 or -1; 0 to remove


class VoteOut(BaseModel):
    id: str
    user_id: str
    post_id: str | None = None
    comment_id: str | None = None
    value: int
    created_at: datetime | None = None
