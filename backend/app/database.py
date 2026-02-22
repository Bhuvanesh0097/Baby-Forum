from supabase import create_client, Client
from app.config import get_settings

_client: Client | None = None


def get_supabase() -> Client:
    global _client
    if _client is None:
        settings = get_settings()
        # Prefer service role key (bypasses RLS) for backend operations
        key = settings.supabase_service_key or settings.supabase_key
        _client = create_client(settings.supabase_url, key)
    return _client

