# backend/app/routers/superadmin.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Literal

from ..db import models, schemas
from ..db.database import get_db
from .dependencies import get_current_superadmin

router = APIRouter(
    prefix="/superadmin",
    tags=["SuperAdmin"]
)

get_db = get_db

# -------------------------------
# CRUD operations for movie-managing admins
# -------------------------------

@router.get("/admins", response_model=List[schemas.UserOut])
def get_all_admins(db: Session = Depends(get_db), superuser: models.User = Depends(get_current_superadmin)):
    return db.query(models.User).filter(models.User.role=="admin").all()

from ..core import security  # make sure security.hash_password is imported

@router.post("/create-admin", response_model=schemas.UserOut)
def create_admin(admin: schemas.AdminCreate, db: Session = Depends(get_db), superuser: models.User = Depends(get_current_superadmin)):
    existing = db.query(models.User).filter(models.User.email == admin.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Hash the plain password
    hashed_password = security.hash_password(admin.password)

    new_admin = models.User(
        name=admin.name,
        email=admin.email,
        mobile_number=admin.mobile_number,
        password=hashed_password,
        role="admin",
        is_verified="True",
        is_approved="True"
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)
    return new_admin


@router.put("/update-admin/{admin_id}", response_model=schemas.UserOut)
def update_admin(
    admin_id: int, 
    updated_admin: schemas.AdminUpdate, 
    db: Session = Depends(get_db), 
    superuser: models.User = Depends(get_current_superadmin)
):
    admin = db.query(models.User).filter(models.User.id == admin_id, models.User.role == "admin").first()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    # Update fields
    admin.name = updated_admin.name or admin.name
    admin.email = updated_admin.email or admin.email
    admin.mobile_number = updated_admin.mobile_number or admin.mobile_number

    # Only hash and update password if a new password is provided
    if updated_admin.password:
        admin.password = security.hash_password(updated_admin.password)

    db.commit()
    db.refresh(admin)
    return admin


@router.delete("/delete-admin/{admin_id}")
def delete_admin(admin_id: int, db: Session = Depends(get_db), superuser: models.User = Depends(get_current_superadmin)):
    admin = db.query(models.User).filter(models.User.id==admin_id, models.User.role=="admin").first()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    db.delete(admin)
    db.commit()
    return {"message": f"Admin with id {admin_id} deleted successfully"}

# -------------------------------
# Approve or reject theater admins
# -------------------------------

@router.get("/pending-theater-admins", response_model=List[schemas.UserOut])
def get_pending_theater_admins(db: Session = Depends(get_db), superuser: models.User = Depends(get_current_superadmin)):
    # Return all theater-admins with pending approval
    return db.query(models.User).filter(models.User.role=="theater_admin", models.User.is_approved=="Pending").all()


@router.post("/approve-theater-admin")
def approve_theater_admin(data: schemas.AdminApproval, db: Session = Depends(get_db), superuser: models.User = Depends(get_current_superadmin)):
    theater_admin = db.query(models.User).filter(models.User.id==data.user_id, models.User.role=="theater_admin").first()
    if not theater_admin:
        raise HTTPException(status_code=404, detail="Theater admin not found")

    # Approve or reject
    theater_admin.is_approved = "True" if data.approve else "False"
    db.commit()
    return {"message": f"Theater admin {'approved' if data.approve else 'rejected'} successfully"}


# -------------------------------
# Approve or reject theatres
# -------------------------------

@router.get("/pending-theatres", response_model=List[schemas.TheatreOut])
def get_pending_theatres(db: Session = Depends(get_db), superuser: models.User = Depends(get_current_superadmin)):
    # Return all theatres pending approval
    return db.query(models.Theatre).filter(models.Theatre.is_approved=="Pending").all()


@router.post("/approve-theatre/{theatre_id}", response_model=schemas.TheatreOut)
def approve_theatre(
    theatre_id: int,
    approve: Literal["Pending", "True", "False"],  # restrict to valid states
    db: Session = Depends(get_db),
    current_admin: models.User = Depends(get_current_superadmin)
):
    # Fetch the theatre
    theatre = db.query(models.Theatre).filter(models.Theatre.id == theatre_id).first()
    if not theatre:
        raise HTTPException(status_code=404, detail="Theatre not found")

    # Assign the new status
    theatre.is_approved = approve  # "pending", "true", or "false"
    db.commit()
    db.refresh(theatre)

    return theatre