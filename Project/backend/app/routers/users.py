# app/routers/users.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.db import models

router = APIRouter(prefix="/users", tags=["users"])

# In app/routers/users.py - FIX THE STATS ENDPOINT
@router.get("/stats")
def get_user_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get user statistics for dashboard"""
    try:
        # Debug: Check current user
        print(f"🔍 Current user ID: {current_user.id}, Email: {current_user.email}")
        
        # Total successful payments count
        total_bookings = db.query(models.Payment).filter(
            models.Payment.user_id == current_user.id,
            models.Payment.status == "SUCCESS"  # Only count successful payments
        ).count()

        # Upcoming bookings (shows with future dates)
        from datetime import datetime, date
        today = date.today()
        
        upcoming_bookings = db.query(models.Payment).filter(
            models.Payment.user_id == current_user.id,
            models.Payment.status == "SUCCESS",
            models.Show.date >= today  # Join with shows to check date
        ).join(models.Show).count()

        # Total spent - FIX: Use 'amount' not 'total_amount'
        total_spent_result = db.query(models.Payment).filter(
            models.Payment.user_id == current_user.id,
            models.Payment.status == "SUCCESS"
        ).all()
        total_spent = sum(payment.amount for payment in total_spent_result if payment.amount)

        # Favorite genre (simplified)
        favorite_genre = "Action"

        return {
            "totalBookings": total_bookings,
            "upcomingBookings": upcoming_bookings,
            "totalSpent": total_spent or 0,
            "favoriteGenre": favorite_genre
        }

    except Exception as e:
        print(f"❌ Error in user stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))