# app/core/dependencies.py
from typing import Optional
from fastapi import Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordBearer
from ..db import database, models
from ..core import security

# Keep this for required auth
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    payload = security.decode_access_token(token)
    if payload is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication")
    
    user = db.query(models.User).filter(models.User.id == payload.get("user_id")).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user

# ✅ FIXED VERSION - Manual token extraction without OAuth2PasswordBearer
async def get_current_user_optional(
    request: Request,
    db: Session = Depends(database.get_db)
) -> Optional[models.User]:
    """Get current user, but return None if not authenticated"""
    authorization = request.headers.get("Authorization")
    
    if not authorization or not authorization.startswith("Bearer "):
        return None
        
    token = authorization.replace("Bearer ", "")
    
    try:
        payload = security.decode_access_token(token)
        if payload is None:
            return None
        
        user = db.query(models.User).filter(models.User.id == payload.get("user_id")).first()
        return user
    except Exception:
        return None

# ✅ This one ensures only theater admins
def get_current_theater_admin(current_user: models.User = Depends(get_current_user)):
    if current_user.role != "theater_admin":
        raise HTTPException(status_code=403, detail="User is not authorized")
    if not current_user.is_approved:
        raise HTTPException(status_code=403, detail="Theater admin is not approved yet")
    return current_user