# backend/app/routers/dependencies.py

from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db import models
from ..core.security import verify_access_token

def get_current_user(token: str = Depends(verify_access_token), db: Session = Depends(get_db)):
    user_id = token.get("user_id")
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return user

def get_current_superadmin(current_user: models.User = Depends(get_current_user)):
    if current_user.role != "superadmin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return current_user

def get_current_theater_admin(current_user: models.User = Depends(get_current_user)):
    if current_user.role != "theater_admin" or not current_user.is_approved:
        raise HTTPException(status_code=403, detail="Theater admin not approved or invalid")
    return current_user
