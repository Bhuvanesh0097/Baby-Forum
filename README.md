# 🎬 Community Forum

A Reddit-style community forum built with **React + FastAPI + Supabase**. Features user authentication, posts with media uploads (images/videos/memes), threaded comments, and an upvote/downvote system.

---

## 🏗️ Architecture

| Layer | Tech |
|---|---|
| **Frontend** | React (Vite), React Router, CSS |
| **Backend** | Python FastAPI |
| **Auth** | Supabase Auth (email/password) |
| **Database** | Supabase (PostgreSQL + Row-Level Security) |
| **Storage** | Supabase Storage (media bucket) |

## 📂 Project Structure

```
├── backend/             # FastAPI REST API
│   ├── app/
│   │   ├── main.py      # App entry, CORS, routers
│   │   ├── auth.py      # JWT verification
│   │   ├── config.py    # Environment settings
│   │   ├── database.py  # Supabase client
│   │   ├── schemas.py   # Pydantic models
│   │   └── routers/     # API route handlers
│   ├── requirements.txt
│   └── .env
├── frontend/            # React SPA
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page-level components
│   │   ├── context/     # Auth context provider
│   │   ├── lib/         # Supabase client, API helpers
│   │   └── index.css    # Design system
│   └── .env
└── supabase/
    └── migration.sql    # Database schema + RLS policies
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- A [Supabase](https://supabase.com) project

### 1. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase/migration.sql`
3. Copy your project URL, anon key, and JWT secret from **Settings > API**

### 2. Configure Environment Variables

**Backend** (`backend/.env`):
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
SUPABASE_JWT_SECRET=your-jwt-secret
```

**Frontend** (`frontend/.env`):
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:8000
```

### 3. Start the Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 4. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Visit **http://localhost:5173** 🎉

## ✨ Features

- **Authentication** — Sign up, log in, log out (Supabase Auth)
- **Posts** — Create, read, delete posts with rich text content
- **Media Uploads** — Drag-and-drop images and videos to Supabase Storage
- **Comments** — Threaded replies with infinite nesting
- **Voting** — Upvote/downvote on posts and comments with atomic score updates
- **Sorting** — Feed sortable by New, Hot, Top
- **Pagination** — Load-more infinite scroll
- **Profiles** — User profiles with editable bios
- **Responsive** — Mobile-first dark theme with glassmorphism design
- **Secure** — Row-Level Security on all tables, JWT-verified API endpoints

## 📡 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/posts` | No | List posts (sort, page) |
| `POST` | `/api/posts` | Yes | Create post |
| `GET` | `/api/posts/:id` | No | Get single post |
| `DELETE` | `/api/posts/:id` | Yes | Delete own post |
| `GET` | `/api/posts/:id/comments` | No | List comments |
| `POST` | `/api/posts/:id/comments` | Yes | Add comment |
| `DELETE` | `/api/comments/:id` | Yes | Delete own comment |
| `POST` | `/api/votes` | Yes | Cast vote |
| `GET` | `/api/profiles/:id` | No | Get profile |
| `PUT` | `/api/profiles/me` | Yes | Update profile |
| `GET` | `/api/health` | No | Health check |

## 🛡️ Security

- All database tables use **Row-Level Security (RLS)**
- Backend verifies **Supabase JWT tokens** on every protected endpoint
- Users can only modify their own content
- Storage policies restrict file management to authenticated owners
