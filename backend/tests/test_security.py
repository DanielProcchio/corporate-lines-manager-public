from datetime import timedelta

from app.security.security import create_access_token, create_refresh_token, decode_token, get_password_hash, verify_password


def test_password_hash_is_not_plaintext_and_verifies():
    password = "SecurePassword123"
    hashed = get_password_hash(password)
    assert hashed != password
    assert verify_password(password, hashed)
    assert not verify_password("incorrect", hashed)


def test_access_and_refresh_tokens_have_distinct_types():
    access = decode_token(create_access_token({"sub": "user@example.com"}, timedelta(minutes=1)))
    refresh = decode_token(create_refresh_token({"sub": "user@example.com"}))
    assert access["type"] == "access"
    assert refresh["type"] == "refresh"
    assert access["sub"] == refresh["sub"]
