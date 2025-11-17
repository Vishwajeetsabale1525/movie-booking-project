from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
import random
from fastapi.security import OAuth2PasswordRequestForm
from ..core.dependencies import get_current_user
from ..db import models, schemas, database
from ..core import security
from ..core.security import verify_password, create_access_token, create_refresh_token, decode_access_token
from ..core.email_service import send_otp_email
from fastapi.security import OAuth2PasswordBearer
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

get_db = database.get_db


# -------------------------------
# Helper: Check duplicate email/mobile
# -------------------------------
def validate_unique_user(db: Session, email: str, mobile: str):
    existing_user = db.query(models.User).filter(
        (models.User.email == email) | (models.User.mobile_number == mobile)
    ).first()
    if existing_user:
        if existing_user.is_verified != "True":

            if existing_user.role == "theater_admin":
                db.query(models.Theatre).filter(models.Theatre.owner_id == existing_user.id).delete()

            db.query(models.OTP).filter(models.OTP.user_id == existing_user.id).delete()

            db.delete(existing_user)
            db.commit()
        else:
            if existing_user.email == email:
                raise HTTPException(status_code=400, detail="Email already registered")
            elif existing_user.mobile_number == mobile:
                raise HTTPException(status_code=400, detail="Mobile number already registered")


# -------------------------------
# Helper: Generate and send OTP
# -------------------------------
def generate_and_send_otp(db: Session, user_id: int, email: str, background_tasks: BackgroundTasks, expiry_minutes: int = 5):
    otp_code = str(random.randint(100000, 999999))
    otp_expiry = datetime.now(timezone.utc) + timedelta(minutes=expiry_minutes)

    otp_entry = models.OTP(
        user_id=user_id,
        otp=otp_code,
        expires_at=otp_expiry,
        created_at=datetime.now(timezone.utc)  # ensure timezone-aware
    )

    db.add(otp_entry)
    db.commit()
    background_tasks.add_task(send_otp_email, email, otp_code)


# -------------------------------
# Register regular user
# -------------------------------
@router.post("/register/user", response_model=schemas.UserOut)
def register_user(
    user: schemas.UserCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    validate_unique_user(db, user.email, user.mobile_number)

    hashed_password = security.hash_password(user.password)
    new_user = models.User(
        name=user.name,
        email=user.email,
        mobile_number=user.mobile_number,
        password=hashed_password,
        role="user",
        is_verified="Pending",
        is_approved="Pending"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    generate_and_send_otp(db, new_user.id, new_user.email, background_tasks)

    return new_user


# -------------------------------
# Register theater admin
# -------------------------------
@router.post("/register/theater-admin", response_model=schemas.UserOut)
def register_theater_admin(
    theatre_create: schemas.TheatreCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    validate_unique_user(db, theatre_create.email, theatre_create.mobile_number)

    hashed_password = security.hash_password(theatre_create.password)
    new_user = models.User(
        name=theatre_create.user_name,
        email=theatre_create.email,
        mobile_number=theatre_create.mobile_number,
        password=hashed_password,
        role="theater_admin",
        is_verified="Pending",
        is_approved="Pending"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    new_theatre = models.Theatre(
        theatre_name=theatre_create.theatre_name,
        location_id=theatre_create.location_id,
        address=theatre_create.address,
        owner_id=new_user.id,
        government_id=theatre_create.government_id,
        gst_number=theatre_create.gst_number,
        amenities=theatre_create.amenities or [],
        map_link=theatre_create.map_link
    )
    db.add(new_theatre)
    db.commit()
    db.refresh(new_theatre)

    generate_and_send_otp(db, new_user.id, new_user.email, background_tasks)

    return new_user


# -------------------------------
# Verify OTP
# -------------------------------
@router.post("/verify-otp")
def verify_otp(data: schemas.OTPVerify, db: Session = Depends(get_db)):
    if not data.email or not data.otp:
        raise HTTPException(status_code=400, detail="Email and OTP are required")

    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    otp_entry = (
        db.query(models.OTP)
        .filter(models.OTP.user_id == user.id, models.OTP.otp == data.otp)
        .order_by(models.OTP.created_at.desc())
        .first()
    )

    if not otp_entry:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    if otp_entry.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="OTP has expired")

    user.is_verified = "True"
    db.delete(otp_entry)
    db.commit()

    message = "OTP verified successfully."
    if user.role == "theater_admin":
        message += " Awaiting superadmin approval."

    return {
        "message": message,
        "user": {
            "id": user.id,
            "email": user.email,
            "role": user.role,
            "is_verified": user.is_verified,
            "is_approved": user.is_approved,
        },
    }


# -------------------------------
# Resend OTP
# -------------------------------
@router.post("/resend-otp")
def resend_otp(
    data: schemas.OTPRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    last_otp = (
        db.query(models.OTP)
        .filter(models.OTP.user_id == user.id)
        .order_by(models.OTP.created_at.desc())
        .first()
    )

    if last_otp:
        created = last_otp.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)

        time_since_last_otp = (datetime.now(timezone.utc) - created).total_seconds()

        if time_since_last_otp < 60:
            remaining_seconds = 60 - int(time_since_last_otp)
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Please wait before resending OTP",
                    "remaining_seconds": remaining_seconds
                }
            )

    db.query(models.OTP).filter(models.OTP.user_id == user.id).delete()

    otp_code = str(random.randint(100000, 999999))
    otp_expiry = datetime.now(timezone.utc) + timedelta(minutes=5)

    new_otp = models.OTP(
        user_id=user.id,
        otp=otp_code,
        expires_at=otp_expiry,
        created_at=datetime.now(timezone.utc)
    )

    db.add(new_otp)
    db.commit()

    background_tasks.add_task(send_otp_email, user.email, otp_code)

    return {"message": "OTP resent successfully"}


# -------------------------------
# Debug OTP
# -------------------------------
@router.post("/debug-otp-status")
def debug_otp_status(data: schemas.OTPRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user:
        return {"status": "user_not_found"}

    last_otp = (
        db.query(models.OTP)
        .filter(models.OTP.user_id == user.id)
        .order_by(models.OTP.created_at.desc())
        .first()
    )

    if last_otp:
        created = last_otp.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)

        time_diff = (datetime.now(timezone.utc) - created).total_seconds()

        return {
            "status": "otp_found",
            "otp_age_seconds": time_diff,
            "otp_created_at": created.isoformat(),
            "should_allow_resend": time_diff >= 60
        }

    return {"status": "no_otp_found"}


# -------------------------------
# Login
# -------------------------------
@router.post("/login", response_model=schemas.TokenResponse)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password):
        raise HTTPException(status_code=400, detail="Invalid credentials")

    if not user.is_verified:
        raise HTTPException(status_code=403, detail="User not verified")

    if user.role == "theater_admin" and not user.is_approved:
        raise HTTPException(status_code=403, detail="Admin not approved by superadmin")

    access_token = create_access_token(data={"user_id": user.id,"role": user.role,"is_approved": user.is_approved,})
    refresh_token = create_refresh_token(data={"user_id": user.id,"role": user.role,"is_approved": user.is_approved,})

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }


# -------------------------------
# Refresh Token
# -------------------------------
@router.post("/refresh", response_model=schemas.TokenResponse)
def refresh_token(refresh_token: str, db: Session = Depends(get_db)):
    payload = decode_access_token(refresh_token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

    user_id = payload.get("user_id")
    role = payload.get("role")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    new_access_token = create_access_token(data={"user_id": user.id, "role": user.role})
    new_refresh_token = create_refresh_token(data={"user_id": user.id, "role": user.role})

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer"
    }


# -------------------------------
# Logout
# -------------------------------
@router.post("/logout")
def logout():
    return {"message": "Logout successful. Please discard the token on client side."}

# ==============================
# Get current logged-in user
# ==============================
@router.get("/me", response_model=schemas.UserOut)
def get_current_user_info(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user = db.query(models.User).filter(models.User.id == payload.get("user_id")).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # User was denied by admin?
    if user.role == "theater_admin" and user.is_approved != "True":
        raise HTTPException(status_code=403, detail="Admin not approved")

    return user

@router.put("/me")
def update_user_profile(
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update user profile"""
    try:
        # Update user fields
        update_data = user_update.dict(exclude_unset=True)
        
        # Handle password update
        if 'password' in update_data:
            if 'currentPassword' not in update_data:
                raise HTTPException(status_code=400, detail="Current password is required")
            
            # Verify current password
            if not security.verify_password(update_data['currentPassword'], current_user.password):
                raise HTTPException(status_code=400, detail="Current password is incorrect")
            
            # Hash new password
            update_data['password'] = security.hash_password(update_data['password'])
            # Remove currentPassword from update data
            del update_data['currentPassword']
        
        # Update user in database
        for field, value in update_data.items():
            setattr(current_user, field, value)
        
        db.commit()
        db.refresh(current_user)
        
        return {"message": "Profile updated successfully", "user": current_user}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
