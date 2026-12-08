"""Supabase JWT verification for protected FastAPI routes.

The frontend can send a Supabase access token, but the backend never trusts
the token's contents without verifying its signature, issuer, audience, and
expiry. Asymmetric projects are verified against the project's public JWKS;
legacy HS256 projects can use SUPABASE_JWT_SECRET. The service-role key is
never used or accepted here.
"""

from __future__ import annotations

import os
import time
from dataclasses import dataclass
from typing import Any

import httpx
from fastapi import Header, HTTPException
from jose import JOSEError, JWTError, jwt
from jose.jwk import construct

ALLOWED_ALGORITHMS = {"ES256", "RS256", "HS256"}
JWKS_TTL_SECONDS = 600
_jwks_cache: dict[str, tuple[float, dict[str, Any]]] = {}


@dataclass(frozen=True)
class AuthenticatedUser:
    id: str
    email: str | None
    role: str | None
    full_name: str | None
    claims: dict[str, Any]


def _supabase_url() -> str:
    return os.getenv("SUPABASE_URL", "").strip().rstrip("/")


def _audience() -> str:
    return os.getenv("SUPABASE_JWT_AUDIENCE", "authenticated").strip() or "authenticated"


def _issuer(url: str) -> str:
    return f"{url}/auth/v1"


def _unauthorized(detail: str = "Invalid or expired access token") -> HTTPException:
    return HTTPException(
        status_code=401,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def _fetch_jwks(url: str, force: bool = False) -> dict[str, Any]:
    cached = _jwks_cache.get(url)
    if cached and not force and time.monotonic() - cached[0] < JWKS_TTL_SECONDS:
        return cached[1]

    try:
        response = httpx.get(f"{url}/auth/v1/.well-known/jwks.json", timeout=5.0)
        response.raise_for_status()
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Authentication verification is temporarily unavailable",
        ) from exc

    if not isinstance(payload, dict) or not isinstance(payload.get("keys"), list):
        raise HTTPException(
            status_code=503,
            detail="Authentication verification is temporarily unavailable",
        )

    _jwks_cache[url] = (time.monotonic(), payload)
    return payload


def _find_signing_key(jwks: dict[str, Any], kid: str | None) -> dict[str, Any] | None:
    keys = jwks.get("keys")
    if not isinstance(keys, list):
        return None
    for key in keys:
        if not isinstance(key, dict):
            continue
        if kid is None or key.get("kid") == kid:
            return key
    return None


def _decode_access_token(token: str) -> dict[str, Any]:
    try:
        header = jwt.get_unverified_header(token)
    except JWTError as exc:
        raise _unauthorized() from exc

    algorithm = header.get("alg")
    kid = header.get("kid")
    if algorithm not in ALLOWED_ALGORITHMS:
        raise _unauthorized()

    url = _supabase_url()
    if not url:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured on the server",
        )

    if algorithm == "HS256":
        secret = os.getenv("SUPABASE_JWT_SECRET", "").strip()
        if not secret:
            raise HTTPException(
                status_code=503,
                detail="Authentication is not configured on the server",
            )
        key: Any = secret
    else:
        jwks = _fetch_jwks(url)
        key_data = _find_signing_key(jwks, kid)
        if key_data is None:
            # Supabase may rotate signing keys; refetch once before rejecting.
            jwks = _fetch_jwks(url, force=True)
            key_data = _find_signing_key(jwks, kid)
        if key_data is None:
            raise _unauthorized()
        declared_algorithm = key_data.get("alg")
        if declared_algorithm and declared_algorithm != algorithm:
            raise _unauthorized()
        try:
            key = construct(key_data)
        except (JOSEError, ValueError, TypeError) as exc:
            # Malformed JWK material must fail closed as 401, never as a 500.
            raise _unauthorized() from exc

    try:
        claims = jwt.decode(
            token,
            key,
            algorithms=[algorithm],
            audience=_audience(),
            issuer=_issuer(url),
            options={"require_exp": True, "require_sub": True},
        )
    except JOSEError as exc:
        raise _unauthorized() from exc

    if not isinstance(claims, dict) or not claims.get("sub"):
        raise _unauthorized()
    return claims


def get_current_user(authorization: str | None = Header(default=None)) -> AuthenticatedUser:
    """FastAPI dependency that returns the verified Supabase user.

    Ownership checks must use ``user.id`` from these claims (or a database
    policy based on ``auth.uid()``), never an ID supplied in a request body.
    """

    if not authorization:
        raise _unauthorized("Authentication required")

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise _unauthorized("Authentication required")

    claims = _decode_access_token(token.strip())
    metadata = claims.get("user_metadata")
    full_name = metadata.get("full_name") if isinstance(metadata, dict) else None

    return AuthenticatedUser(
        id=str(claims["sub"]),
        email=claims.get("email") if isinstance(claims.get("email"), str) else None,
        role=claims.get("role") if isinstance(claims.get("role"), str) else None,
        full_name=full_name if isinstance(full_name, str) else None,
        claims=claims,
    )
