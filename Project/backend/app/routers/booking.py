# backend/app/routers/booking.py
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import select, update
from typing import Dict, List
import asyncio
from datetime import datetime

from ..core.dependencies import get_current_user
from ..db import models, database

router = APIRouter(
    prefix="/bookings",
    tags=["Bookings"]
)

get_db = database.get_db


# ------------------------------
# Connection Manager
# ------------------------------
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, show_id: int):
        await websocket.accept()
        if show_id not in self.active_connections:
            self.active_connections[show_id] = []
        self.active_connections[show_id].append(websocket)

    def disconnect(self, websocket: WebSocket, show_id: int):
        if show_id in self.active_connections:
            self.active_connections[show_id].remove(websocket)
            if not self.active_connections[show_id]:
                del self.active_connections[show_id]

    async def broadcast(self, show_id: int, message: dict):
        if show_id in self.active_connections:
            for connection in self.active_connections[show_id]:
                await connection.send_json(message)


manager = ConnectionManager()


# ------------------------------
# WebSocket Booking Endpoint
# ------------------------------
@router.websocket("/ws/bookings/{show_id}")
async def websocket_endpoint(websocket: WebSocket, show_id: int, db: Session = Depends(get_db)):
    """
    Handles concurrent seat bookings for a specific show.
    """
    await manager.connect(websocket, show_id)
    await websocket.send_json({"message": f"Connected to real-time updates for show {show_id}."})

    try:
        while True:
            data = await websocket.receive_json()
            action = data.get("action")
            seat_id = data.get("seat_id")
            user_id = data.get("user_id")
            amount_paid = data.get("amount_paid", 0)

            # --------------- BOOK SEAT ---------------
            if action == "book":
                try:
                    # Acquire seat with transaction lock to avoid double booking
                    with db.begin():
                        show_seat = (
                            db.query(models.ShowSeat)
                            .filter(models.ShowSeat.show_id == show_id,
                                    models.ShowSeat.seat_id == seat_id)
                            .with_for_update()
                            .first()
                        )

                        if not show_seat:
                            await websocket.send_json({"error": "Seat not found."})
                            continue

                        if show_seat.is_booked:
                            await websocket.send_json({"error": "Seat already booked by someone else."})
                            continue

                        # Mark seat as booked
                        show_seat.is_booked = True

                        # Create booking record
                        booking = models.Booking(
                            user_id=user_id,
                            show_id=show_id,
                            seat_id=seat_id,
                            status="booked",
                            amount_paid=amount_paid
                        )
                        db.add(booking)
                        db.commit()
                        db.refresh(booking)

                    # Broadcast update
                    await manager.broadcast(show_id, {
                        "event": "seat_booked",
                        "seat_id": seat_id,
                        "user_id": user_id
                    })

                    await websocket.send_json({
                        "success": True,
                        "message": "Seat booked successfully.",
                        "booking_id": booking.id
                    })

                except SQLAlchemyError as e:
                    db.rollback()
                    await websocket.send_json({"error": "Booking failed. Try again."})

            # --------------- CANCEL SEAT ---------------
            elif action == "cancel":
                try:
                    with db.begin():
                        booking = (
                            db.query(models.Booking)
                            .filter(models.Booking.user_id == user_id,
                                    models.Booking.show_id == show_id,
                                    models.Booking.seat_id == seat_id,
                                    models.Booking.status == "booked")
                            .first()
                        )

                        if not booking:
                            await websocket.send_json({"error": "No active booking found for this seat."})
                            continue

                        # Update booking + free the seat
                        booking.status = "cancelled"

                        show_seat = (
                            db.query(models.ShowSeat)
                            .filter(models.ShowSeat.show_id == show_id,
                                    models.ShowSeat.seat_id == seat_id)
                            .first()
                        )
                        show_seat.is_booked = False
                        db.commit()

                    # Broadcast update
                    await manager.broadcast(show_id, {
                        "event": "seat_cancelled",
                        "seat_id": seat_id,
                        "user_id": user_id
                    })

                    await websocket.send_json({
                        "success": True,
                        "message": "Seat cancelled successfully."
                    })

                except SQLAlchemyError:
                    db.rollback()
                    await websocket.send_json({"error": "Cancellation failed. Try again."})

    except WebSocketDisconnect:
        manager.disconnect(websocket, show_id)


# ------------------------------
# User Booking Endpoints
# ------------------------------
@router.get("/user")
def get_user_bookings(
    filter: str = Query("all", regex="^(all|upcoming|past|cancelled)$"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get bookings for current user with filtering - USING PAYMENT DATA"""
    try:
        # Use Payment model instead of Booking model
        query = db.query(models.Payment).filter(
            models.Payment.user_id == current_user.id
        )

        # Apply filters
        if filter == "upcoming":
            from datetime import date
            today = date.today()
            query = query.filter(
                models.Payment.status == models.PaymentStatus.SUCCESS,
                models.Show.date >= today
            )
        elif filter == "past":
            from datetime import date
            today = date.today()
            query = query.filter(
                models.Payment.status == models.PaymentStatus.SUCCESS, 
                models.Show.date < today
            )
        elif filter == "cancelled":
            query = query.filter(models.Payment.status == models.PaymentStatus.REFUNDED)

        payments = query.join(models.Show).order_by(models.Payment.created_at.desc()).all()

        # Enhance payment data with related information
        enhanced_bookings = []
        for payment in payments:
            show = payment.show
            movie = show.movie if show else None
            theater = show.theatre if show else None
            screen = show.screen if show else None

            # Get seat labels from seat_ids (JSON array)
            seat_ids = payment.seat_ids or []
            seats = db.query(models.Seat).filter(models.Seat.id.in_(seat_ids)).all()
            seat_labels = [seat.seat_label for seat in seats]

            # ✅ FIX: Convert enum to string for status
            status_str = payment.status.value.lower()  # Use .value to get the string
            
            enhanced_bookings.append({
                "id": payment.id,
                "status": status_str,
                "total_amount": payment.amount,
                "booking_time": payment.created_at,
                "movie": {
                    "title": movie.title if movie else "Unknown",
                    "poster_url": movie.poster_url if movie else None
                },
                "show": {
                    "date": show.date if show else None,
                    "start_time": show.start_time if show else None,
                    "format": show.format if show else None
                },
                "theater": {
                    "theatre_name": theater.theatre_name if theater else "Unknown"
                },
                "screen": {
                    "screen_name": screen.screen_name if screen else "Unknown"
                },
                "seats": seat_labels
            })

        return enhanced_bookings

    except Exception as e:
        print(f"❌ Error fetching user bookings: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
        
@router.get("/activity")
def get_recent_activity(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get recent user activity - USING PAYMENT DATA"""
    try:
        # Get recent payments instead of bookings
        recent_payments = db.query(models.Payment).filter(
            models.Payment.user_id == current_user.id
        ).order_by(models.Payment.created_at.desc()).limit(5).all()

        activity = []
        for payment in recent_payments:
            movie = db.query(models.Movie).join(models.Show).filter(
                models.Show.id == payment.show_id
            ).first()
            
            # ✅ FIX: Convert enum to string for comparison
            if payment.status == models.PaymentStatus.SUCCESS:
                activity_type = "booking"
                title = f"Booked tickets for {movie.title if movie else 'movie'}"
            elif payment.status == models.PaymentStatus.REFUNDED:
                activity_type = "cancellation" 
                title = f"Cancelled booking for {movie.title if movie else 'movie'}"
            else:
                continue  # Skip other statuses
                
            activity.append({
                "id": payment.id,
                "type": activity_type,
                "title": title,
                "time": payment.created_at.strftime("%Y-%m-%d %H:%M")
            })

        return activity

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@router.post("/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Cancel a booking"""
    try:
        booking = db.query(models.Booking).filter(
            models.Booking.id == booking_id,
            models.Booking.user_id == current_user.id
        ).first()

        if not booking:
            raise HTTPException(status_code=404, detail="Booking not found")

        if booking.status == "cancelled":
            raise HTTPException(status_code=400, detail="Booking already cancelled")

        # Update booking status
        booking.status = "cancelled"
        db.commit()

        return {"message": "Booking cancelled successfully"}

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))