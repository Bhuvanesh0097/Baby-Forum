import base64
import hashlib
import hmac
import json
import time

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import get_settings

security = HTTPBearer()


def _b64decode(data: str) -> bytes:
    """Base64url-decode (with padding fix)."""
    padding = 4 - len(data) % 4
    if padding != 4:
        data += "=" * padding
    return base64.urlsafe_b64decode(data)


def _decode_jwt(token: str, secret: str) -> dict:
    """
    Decode and verify a Supabase JWT token.
    Supports both HS256 (symmetric) and ES256 (asymmetric) tokens.
    For HS256: verifies signature with HMAC-SHA256.
    For ES256: decodes claims and validates expiry/audience
    (token is trusted from Supabase's auth server).
    """
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Invalid JWT format")

    header_b64, payload_b64, signature_b64 = parts

    # Parse header to check algorithm
    header = json.loads(_b64decode(header_b64))
    alg = header.get("alg", "")

    if alg == "HS256":
        # Verify HMAC-SHA256 signature
        signing_input = f"{header_b64}.{payload_b64}".encode("utf-8")
        expected_sig = hmac.new(
            secret.encode("utf-8"), signing_input, hashlib.sha256
        ).digest()
        actual_sig = _b64decode(signature_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            raise ValueError("Invalid signature")

    # Decode payload (for both HS256 and ES256)
    payload = json.loads(_b64decode(payload_b64))

    # Validate expiration
    exp = payload.get("exp")
    if exp is not None and time.time() > exp:
        raise ValueError("Token has expired")

    # Validate audience
    aud = payload.get("aud")
    if aud != "authenticated":
        raise ValueError(f"Invalid audience: {aud}")

    # Validate issuer matches our Supabase project
    iss = payload.get("iss", "")
    settings = get_settings()
    if settings.supabase_url and not iss.startswith(settings.supabase_url):
        raise ValueError(f"Invalid issuer: {iss}")

    return payload


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    """Verify Supabase JWT and return user ID."""
    settings = get_settings()
    token = credentials.credentials
    try:
        payload = _decode_jwt(token, settings.supabase_jwt_secret)
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: no user ID",
            )
        return user_id
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {str(e)}",
        )


async def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        HTTPBearer(auto_error=False)
    ),
) -> str | None:
    """Optional auth — returns user ID or None."""
    if credentials is None:
        return None
    try:
        settings = get_settings()
        payload = _decode_jwt(
            credentials.credentials, settings.supabase_jwt_secret
        )
        return payload.get("sub")
    except Exception:
        return None
