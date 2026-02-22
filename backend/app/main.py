from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.routers import posts, comments, votes, profiles

settings = get_settings()

app = FastAPI(
    title="Community Forum API",
    description="Reddit-style community forum backend",
    version="1.0.0",
)

# CORS — allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "https://baby-forum.netlify.app",
        "http://localhost:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(posts.router)
app.include_router(comments.router)
app.include_router(votes.router)
app.include_router(profiles.router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Community Forum API is running"}
