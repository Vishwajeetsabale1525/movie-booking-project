from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext
from datetime import datetime, timedelta
from jose import JWTError, jwt
from typing import Optional
import os


REFRESH_TOKEN_EXPIRE_DAYS = 7  # refresh token valid for 7 days
# -------------------------------
# OAuth2 setup
# -------------------------------
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")  # Used by FastAPI to read Bearer token

# -------------------------------
# Secret & JWT config
# -------------------------------
SECRET_KEY = os.getenv("JWT_SECRET", "your_secret_key_here")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60  # 1 hour

# -------------------------------
# Password hashing
# -------------------------------
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

def hash_password(password: str) -> str:
    """Hash the password using Argon2"""
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plain password against hashed"""
    return pwd_context.verify(plain_password, hashed_password)

# -------------------------------
# JWT token generation & decoding
# -------------------------------
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Generate a JWT token with an optional expiry"""
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta if expires_delta else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    """Decode and verify JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: int = payload.get("user_id")
        if user_id is None:
            return None
        return payload
    except JWTError:
        return None

# -------------------------------
# Dependency to verify token
# -------------------------------
def verify_access_token(token: str = Depends(oauth2_scheme)) -> dict:
    """Verify JWT token and return decoded payload"""
    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload  # e.g., {"user_id": 1, "role": "user"}

# -------------------------------
# Authenticate user helper
# -------------------------------
def authenticate_user(email: str, password: str, db) -> Optional[dict]:
    """
    Authenticate a user by email and password.
    Returns user dict if valid, None otherwise.
    """
    from ..db import models  # Local import to avoid circular dependencies
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        return None
    if not verify_password(password, user.password):
        return None
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="User is not verified")
    if user.role == "theater_admin" and not user.is_approved:
        raise HTTPException(status_code=403, detail="Theater admin not approved by superadmin")
    return user

# -------------------------------
# Optional: helper to create token for user object
# -------------------------------
def create_token_for_user(user) -> str:
    """Create JWT token for given user object"""
    data = {"user_id": user.id, "role": user.role}
    return create_access_token(data)


def create_refresh_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

