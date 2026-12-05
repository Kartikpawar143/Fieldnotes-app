import base64
import time

from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from jose import jwt

import app.core.auth as auth_module
from app.main import app

client = TestClient(app)

SUPABASE_URL = "https://example.supabase.co"
JWT_SECRET = "test-only-supabase-jwt-secret"


def _token(**overrides):
    claims = {
        "sub": "6f3d1f8e-2b0a-4f5f-9a3c-8d7e6c5b4a21",
        "aud": "authenticated",
        "iss": f"{SUPABASE_URL}/auth/v1",
        "exp": int(time.time()) + 300,
        "email": "ada@example.com",
        "role": "authenticated",
        "user_metadata": {"full_name": "Ada Lovelace"},
    }
    claims.update(overrides)
    return jwt.encode(claims, JWT_SECRET, algorithm="HS256")


def test_auth_me_requires_a_bearer_token():
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_auth_me_rejects_malformed_tokens():
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer not-a-jwt"})
    assert response.status_code == 401


def test_auth_me_verifies_an_hs256_supabase_token(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    monkeypatch.setenv("SUPABASE_JWT_SECRET", JWT_SECRET)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_token()}"})

    assert response.status_code == 200
    assert response.json() == {
        "id": "6f3d1f8e-2b0a-4f5f-9a3c-8d7e6c5b4a21",
        "email": "ada@example.com",
        "role": "authenticated",
        "full_name": "Ada Lovelace",
    }


def test_auth_me_rejects_a_wrong_audience(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    monkeypatch.setenv("SUPABASE_JWT_SECRET", JWT_SECRET)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_token(aud='service_role')}"})

    assert response.status_code == 401


def test_auth_me_rejects_an_expired_token(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    monkeypatch.setenv("SUPABASE_JWT_SECRET", JWT_SECRET)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_token(exp=int(time.time()) - 30)}"})

    assert response.status_code == 401


def test_auth_me_requires_a_secret_for_legacy_hs256_tokens(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    monkeypatch.delenv("SUPABASE_JWT_SECRET", raising=False)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_token()}"})

    assert response.status_code == 503


# --- Asymmetric (ES256 + JWKS) verification ---------------------------------
# This is what the configured Supabase project uses: ES256 signing with a
# public JWKS endpoint and a key ID (kid).


def _b64url_uint(value: int) -> str:
    raw = value.to_bytes((value.bit_length() + 7) // 8, "big")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def _es256_key_pair(kid: str = "test-key"):
    private_key = ec.generate_private_key(ec.SECP256R1())
    numbers = private_key.private_numbers()
    public = numbers.public_numbers
    private_jwk = {
        "kty": "EC",
        "crv": "P-256",
        "x": _b64url_uint(public.x),
        "y": _b64url_uint(public.y),
        "d": _b64url_uint(numbers.private_value),
        "alg": "ES256",
        "kid": kid,
    }
    public_jwk = {key: value for key, value in private_jwk.items() if key != "d"}
    return private_jwk, public_jwk


def _es256_token(private_jwk, **overrides):
    claims = {
        "sub": "6f3d1f8e-2b0a-4f5f-9a3c-8d7e6c5b4a21",
        "aud": "authenticated",
        "iss": f"{SUPABASE_URL}/auth/v1",
        "exp": int(time.time()) + 300,
        "email": "ada@example.com",
        "role": "authenticated",
        "user_metadata": {"full_name": "Ada Lovelace"},
    }
    claims.update(overrides)
    return jwt.encode(claims, private_jwk, algorithm="ES256", headers={"kid": private_jwk["kid"]})


def _patch_jwks(monkeypatch, public_jwk):
    calls: list[bool] = []

    def fake_fetch(url: str, force: bool = False):
        calls.append(force)
        return {"keys": [public_jwk]}

    auth_module._jwks_cache.clear()
    monkeypatch.setattr(auth_module, "_fetch_jwks", fake_fetch)
    return calls


def test_auth_me_verifies_an_es256_token_against_jwks(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    monkeypatch.delenv("SUPABASE_JWT_SECRET", raising=False)
    private_jwk, public_jwk = _es256_key_pair()
    _patch_jwks(monkeypatch, public_jwk)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_es256_token(private_jwk)}"})

    assert response.status_code == 200
    assert response.json()["id"] == "6f3d1f8e-2b0a-4f5f-9a3c-8d7e6c5b4a21"
    assert response.json()["full_name"] == "Ada Lovelace"


def test_auth_me_rejects_an_es256_token_signed_by_another_key(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    _, public_jwk = _es256_key_pair()
    other_private_jwk, _ = _es256_key_pair()
    _patch_jwks(monkeypatch, public_jwk)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_es256_token(other_private_jwk)}"})

    assert response.status_code == 401


def test_auth_me_refetches_jwks_once_for_an_unknown_kid(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    private_jwk, _ = _es256_key_pair(kid="rotated-key")
    _, cached_public_jwk = _es256_key_pair(kid="old-key")
    calls = _patch_jwks(monkeypatch, cached_public_jwk)

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {_es256_token(private_jwk)}"})

    assert response.status_code == 401
    assert calls == [False, True]


def test_auth_me_rejects_wrong_issuer_and_expired_es256_tokens(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    private_jwk, public_jwk = _es256_key_pair()
    _patch_jwks(monkeypatch, public_jwk)

    wrong_issuer = _es256_token(private_jwk, iss="https://attacker.example/auth/v1")
    expired = _es256_token(private_jwk, exp=int(time.time()) - 30)

    for token in (wrong_issuer, expired):
        response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401


def test_auth_me_rejects_unsigned_and_malformed_jwks_tokens(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    private_jwk, _ = _es256_key_pair()
    malformed_jwk = {"kty": "EC", "crv": "P-256", "x": "not-a-key", "y": "not-a-key", "alg": "ES256", "kid": "test-key"}
    _patch_jwks(monkeypatch, malformed_jwk)

    unsigned_header = base64.urlsafe_b64encode(b'{"alg":"none","typ":"JWT"}').rstrip(b"=").decode()
    unsigned_payload = base64.urlsafe_b64encode(b'{"sub":"someone","aud":"authenticated"}').rstrip(b"=").decode()
    unsigned = f"{unsigned_header}.{unsigned_payload}."

    for token in (unsigned, _es256_token(private_jwk)):
        response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401
