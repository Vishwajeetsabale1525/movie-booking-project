# backend/app/routers/seat_selection.py
from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session, joinedload
from typing import List, Dict, Any, Optional
import logging
from datetime import datetime, timedelta

from ..db.database import get_db, SessionLocal
from ..db.models import Show, ShowSeat, Seat, SeatCategory, Screen, Theatre, Movie
from .websocket_manager import manager  # ✅ Use the shared WebSocket manager
from ..core.seat_lock_manager import seat_lock_manager  # ✅ Import the seat lock manager

# Setup logger
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/seat-selection", tags=["Seat Selection"])

@router.websocket("/ws/show/{show_id}")
async def websocket_endpoint(websocket: WebSocket, show_id: int, session: str = "unknown"):
    """WebSocket endpoint for real-time seat updates"""
    await manager.connect(websocket, show_id, session)
    db = SessionLocal()
    try:
        while True:
            data = await websocket.receive_json()
            await manager.handle_websocket_message(db, websocket, show_id, session, data)
    except WebSocketDisconnect:
        await manager.disconnect(websocket, show_id, session)
    except Exception as e:
        logger.error(f"❌ WebSocket error: {e}")
        await manager.disconnect(websocket, show_id, session)
    finally:
        db.close()

@router.get("/show/{show_id}/seats")
async def get_show_seats(show_id: int, db: Session = Depends(get_db)):
    """
    Get all seats for a specific show with real-time locking status
    """
    try:
        print(f"🔍 Fetching seats for show {show_id}")

        # Load show with related data
        show = db.query(Show).options(
            joinedload(Show.movie),
            joinedload(Show.screen).joinedload(Screen.seat_categories),
            joinedload(Show.theatre)
        ).filter(Show.id == show_id).first()

        if not show:
            raise HTTPException(status_code=404, detail="Show not found")

        screen = show.screen
        if not screen:
            raise HTTPException(status_code=404, detail="Screen not found")

        # Load all seats for this screen
        seats = db.query(Seat).filter(
            Seat.screen_id == screen.id,
            Seat.is_active == True
        ).order_by(Seat.row, Seat.column).all()

        # ✅ FIXED: Get current locks from the seat lock manager
        locked_seat_ids = seat_lock_manager.get_locked_seats(show_id)
        
        # Get booked and reserved seats from database
        show_seats = db.query(ShowSeat).filter(ShowSeat.show_id == show_id).all()
        booked_seat_ids = [ss.seat_id for ss in show_seats if ss.is_booked]
        reserved_seat_ids = [
            ss.seat_id for ss in show_seats
            if ss.reserved_until and ss.reserved_until > datetime.utcnow()
        ]

        # Process categories
        categories = screen.seat_categories or []
        for cat in categories:
            if isinstance(cat.row_start, str):
                cat.row_start = cat.row_start.strip().upper()
            if isinstance(cat.row_end, str):
                cat.row_end = cat.row_end.strip().upper()

        # Helper to find category by row
        def find_category_for_row(row_letter: str) -> Optional[SeatCategory]:
            if not row_letter:
                return None
            r = row_letter.strip().upper()
            for cat in categories:
                if not getattr(cat, "row_start", None) or not getattr(cat, "row_end", None):
                    continue
                start = cat.row_start.strip().upper()
                end = cat.row_end.strip().upper()
                if start <= r <= end:
                    return cat
            return None

        # Build seat layout with real-time status
        seat_layout = []
        current_row = None
        row_seats = []

        for seat in seats:
            if seat.row != current_row:
                if row_seats:
                    seat_layout.append({
                        "row_label": current_row,
                        "seats": row_seats
                    })
                current_row = seat.row
                row_seats = []

            # Determine category and price
            category = find_category_for_row(seat.row)
            category_name = category.name.strip() if category else "Standard"
            price = float(category.price) if category and category.price is not None else (float(show.price) if show.price is not None else 200.0)

            # ✅ FIXED: Determine seat status with proper lock checking
            if seat.id in booked_seat_ids:
                status = "booked"
            elif seat.id in reserved_seat_ids:
                status = "reserved"
            elif seat.id in locked_seat_ids:
                # Check if locked by current user (we'll determine this on frontend)
                status = "locked"
            else:
                status = "available"  # No ShowSeat record = available

            # ✅ FIXED: Get lock details from the seat lock manager
            locked_by = None
            lock_expires_at = None
            if seat.id in locked_seat_ids:
                lock_details = seat_lock_manager.get_lock_details(show_id, seat.id)
                if lock_details:
                    locked_by = lock_details['user_session']
                    lock_expires_at = lock_details['lock_expires_at']

            seat_data = {
                "id": seat.id,
                "seat_label": seat.seat_label,
                "row": seat.row,
                "column": seat.column,
                "category": category_name,
                "price": float(price),
                "is_wheelchair": "wheelchair" in category_name.lower() if category_name else False,
                "is_premium": category_name.lower() in ["premium", "vip"] if category_name else False,
                "status": status,
                "locked_by": locked_by,
                "lock_expires_at": lock_expires_at.isoformat() if lock_expires_at else None
            }
            row_seats.append(seat_data)

        # Add last row
        if row_seats:
            seat_layout.append({
                "row_label": current_row,
                "seats": row_seats
            })

        # Format time
        def format_time(time_obj):
            if time_obj:
                return time_obj.strftime("%I:%M %p")
            return ""

        # Build categories response with colors
        response_categories = []
        for category in categories:
            clean_name = category.name.strip()
            response_categories.append({
                "id": category.id,
                "name": clean_name,
                "price": float(category.price),
                "color": get_category_color(clean_name),
                "row_start": category.row_start,
                "row_end": category.row_end
            })

        response_data = {
            "show": {
                "id": show.id,
                "movie_title": show.movie.title if show.movie else "",
                "movie_poster": show.movie.poster_url if show.movie else "",
                "movie_language": show.movie.language if show.movie else "",
                "movie_duration": show.movie.duration if show.movie else "",
                "movie_genre": show.movie.genre if show.movie else [],
                "movie_rating": show.movie.rating if show.movie else 0,
                "start_time": format_time(show.start_time),
                "date": show.date.isoformat() if show.date else "",
                "format": show.format or "2D",
                "screen_name": screen.screen_name,
                "theatre_name": show.theatre.theatre_name if show.theatre else "",
                "theatre_address": show.theatre.address if show.theatre else ""
            },
            "screen": {
                "id": screen.id,
                "name": screen.screen_name,
                "rows": screen.rows,
                "columns": screen.columns,
                "type": screen.screen_type or ["2D"]
            },
            "seat_layout": seat_layout,
            "categories": response_categories
        }

        print(f"✅ Successfully built seat layout with {len(seat_layout)} rows")
        return response_data

    except Exception as e:
        print(f"❌ Error fetching seats: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching seats: {str(e)}")  

@router.post("/show/{show_id}/lock")
async def lock_seat_for_payment(show_id: int, lock_request: dict, db: Session = Depends(get_db)):
    """
    Lock seats when user proceeds to payment (2 minutes)
    """
    try:
        seat_ids = lock_request.get("seat_ids", [])
        user_session = lock_request.get("user_session", "unknown")
        user_id = lock_request.get("user_id")
        
        print(f"🔒 Locking seats {seat_ids} for payment by {user_session}")
        
        if not seat_ids:
            raise HTTPException(status_code=400, detail="No seats provided")
        
        # Check if any seats are already locked by other users
        already_locked = []
        available_seats = []
        
        for seat_id in seat_ids:
            is_locked = seat_lock_manager.is_seat_locked(show_id, seat_id)
            if is_locked:
                lock_details = seat_lock_manager.get_lock_details(show_id, seat_id)
                if lock_details and lock_details['user_session'] != user_session:
                    already_locked.append(seat_id)
                else:
                    available_seats.append(seat_id)
            else:
                available_seats.append(seat_id)
        
        if already_locked:
            raise HTTPException(
                status_code=409, 
                detail=f"Some seats are already locked by other users: {already_locked}"
            )
        
        # Lock available seats in memory
        locked_seats = []
        for seat_id in available_seats:
            success = seat_lock_manager.lock_seat(show_id, seat_id, user_session, duration_minutes=2)
            if success:
                locked_seats.append(seat_id)
        
        if not locked_seats:
            raise HTTPException(status_code=409, detail="No seats could be locked")
        
        # Update database with lock information
        lock_expires_at = datetime.utcnow() + timedelta(minutes=2)
        
        for seat_id in locked_seats:
            show_seat = db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.seat_id == seat_id
            ).first()
            
            if show_seat:
                show_seat.is_locked = True
                show_seat.locked_by = user_session
                show_seat.locked_at = datetime.utcnow()
                show_seat.lock_expires_at = lock_expires_at
                if user_id:
                    show_seat.user_id = user_id
            else:
                new_show_seat = ShowSeat(
                    show_id=show_id,
                    seat_id=seat_id,
                    is_locked=True,
                    locked_by=user_session,
                    locked_at=datetime.utcnow(),
                    lock_expires_at=lock_expires_at,
                    user_id=user_id
                )
                db.add(new_show_seat)
        
        db.commit()
        
        # Broadcast lock update to all connected clients
        await manager.broadcast_to_show(show_id, {
            "type": "bulk_seat_update",
            "data": [{
                "seat_id": seat_id, 
                "status": "locked",
                "locked_by": user_session,
                "lock_expires_at": lock_expires_at.isoformat()
            } for seat_id in locked_seats]
        })
        
        print(f"✅ Successfully locked seats {locked_seats} for payment")
        return {
            "message": "Seats locked for payment",
            "locked_seats": locked_seats,
            "lock_expires_at": lock_expires_at.isoformat(),
            "user_session": user_session
        }
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error locking seats: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error locking seats: {str(e)}")

@router.post("/show/{show_id}/unlock")
async def unlock_seats(show_id: int, unlock_request: dict, db: Session = Depends(get_db)):
    """
    Unlock seats (when payment fails or user cancels)
    """
    try:
        seat_ids = unlock_request.get("seat_ids", [])
        user_session = unlock_request.get("user_session", "unknown")
        
        print(f"🔓 Unlocking seats {seat_ids} by {user_session}")
        
        if not seat_ids:
            raise HTTPException(status_code=400, detail="No seats provided")
        
        # Unlock seats in memory
        success = seat_lock_manager.unlock_seats_bulk(show_id, seat_ids, user_session)
        
        if not success:
            raise HTTPException(status_code=400, detail="Cannot unlock seats (not locked by you)")
        
        # Update database
        for seat_id in seat_ids:
            show_seat = db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.seat_id == seat_id
            ).first()
            
            if show_seat:
                show_seat.is_locked = False
                show_seat.locked_by = None
                show_seat.locked_at = None
                show_seat.lock_expires_at = None
        
        db.commit()
        
        # Broadcast unlock update
        await manager.broadcast_to_show(show_id, {
            "type": "bulk_seat_update",
            "data": [{"seat_id": seat_id, "status": "available"} for seat_id in seat_ids]
        })
        
        print(f"✅ Successfully unlocked seats {seat_ids}")
        return {"message": "Seats unlocked successfully", "unlocked_seats": seat_ids}
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error unlocking seats: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error unlocking seats: {str(e)}")

@router.get("/show/{show_id}/lock-status")
async def get_lock_status(show_id: int, db: Session = Depends(get_db)):
    """
    Get current lock status for all seats in a show
    """
    try:
        locked_seats = seat_lock_manager.get_locked_seats(show_id)
        
        lock_details = {}
        for seat_id in locked_seats:
            details = seat_lock_manager.get_lock_details(show_id, seat_id)
            if details:
                lock_details[seat_id] = {
                    "locked_by": details['user_session'],
                    "locked_at": details['locked_at'].isoformat(),
                    "lock_expires_at": details['lock_expires_at'].isoformat()
                }
        
        return {
            "show_id": show_id,
            "locked_seats_count": len(locked_seats),
            "locked_seats": list(locked_seats),
            "lock_details": lock_details
        }
        
    except Exception as e:
        print(f"❌ Error getting lock status: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error getting lock status: {str(e)}")
    
@router.post("/show/{show_id}/reserve")
async def reserve_seats(show_id: int, reservation_data: dict, db: Session = Depends(get_db)):
    """
    Reserve seats temporarily (15 minutes) - converts locks to reservations
    """
    try:
        seat_ids = reservation_data.get("seat_ids", [])
        user_id = reservation_data.get("user_id")
        user_session = reservation_data.get("user_session", "unknown")
        
        print(f"🔒 Reserving seats {seat_ids} for show {show_id}")
        
        if not seat_ids:
            raise HTTPException(status_code=400, detail="No seats provided")
        
        # ✅ FIXED: Use the seat lock manager to check locks
        for seat_id in seat_ids:
            if seat_id not in seat_lock_manager.get_locked_seats(show_id):
                raise HTTPException(status_code=400, detail=f"Seat {seat_id} is not locked by you")
        
        reserved_until = datetime.utcnow() + timedelta(minutes=15)
        
        for seat_id in seat_ids:
            show_seat = db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.seat_id == seat_id
            ).first()
            
            if show_seat:
                show_seat.reserved_until = reserved_until
                if user_id:
                    show_seat.user_id = user_id
                # Keep the lock during reservation
            else:
                new_show_seat = ShowSeat(
                    show_id=show_id,
                    seat_id=seat_id,
                    reserved_until=reserved_until,
                    user_id=user_id,
                    is_locked=True,
                    locked_by=user_session
                )
                db.add(new_show_seat)
        
        db.commit()
        
        # ✅ FIXED: Use the manager for broadcasting
        await manager.broadcast_to_show(show_id, {
            "type": "bulk_seat_update",
            "data": [{"seat_id": seat_id, "status": "reserved"} for seat_id in seat_ids]
        })
        
        print(f"✅ Seats {seat_ids} reserved until {reserved_until}")
        return {
            "message": "Seats reserved successfully", 
            "reserved_until": reserved_until.isoformat(),
            "seat_ids": seat_ids
        }
    
    except Exception as e:
        db.rollback()
        print(f"❌ Error reserving seats: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error reserving seats: {str(e)}")

@router.post("/show/{show_id}/book")
async def book_seats(show_id: int, booking_data: dict, db: Session = Depends(get_db)):
    """
    Book seats permanently (after payment) - removes locks and reservations
    """
    try:
        seat_ids = booking_data.get("seat_ids", [])
        user_id = booking_data.get("user_id")
        user_session = booking_data.get("user_session", "unknown")
        
        print(f"🎫 Booking seats {seat_ids} for user {user_id} in show {show_id}")
        
        if not seat_ids or not user_id:
            raise HTTPException(status_code=400, detail="Seat IDs and user ID are required")
        
        # ✅ FIXED: Use the seat lock manager to check locks
        for seat_id in seat_ids:
            if seat_id not in seat_lock_manager.get_locked_seats(show_id):
                raise HTTPException(status_code=400, detail=f"Seat {seat_id} is not locked by you")
        
        # Mark seats as booked and remove locks
        for seat_id in seat_ids:
            show_seat = db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.seat_id == seat_id
            ).first()
            
            if show_seat:
                show_seat.is_booked = True
                show_seat.reserved_until = None
                show_seat.user_id = user_id
                show_seat.is_locked = False
                show_seat.locked_by = None
                show_seat.locked_at = None
                show_seat.lock_expires_at = None
            else:
                new_show_seat = ShowSeat(
                    show_id=show_id,
                    seat_id=seat_id,
                    is_booked=True,
                    user_id=user_id
                )
                db.add(new_show_seat)
            
            # ✅ FIXED: Remove from the seat lock manager
            seat_lock_manager.unlock_seat(show_id, seat_id, user_session)
        
        # Update available seats count
        show = db.query(Show).filter(Show.id == show_id).first()
        if show and show.screen:
            current_booked = db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.is_booked == True
            ).count()
            show.available_seats = (show.screen.rows * show.screen.columns) - current_booked
        
        db.commit()
        
        # ✅ FIXED: Use the manager for broadcasting
        await manager.broadcast_to_show(show_id, {
            "type": "bulk_seat_update", 
            "data": [{"seat_id": seat_id, "status": "booked"} for seat_id in seat_ids]
        })
        
        print(f"✅ Successfully booked seats {seat_ids}")
        return {"message": "Seats booked successfully", "booked_seats": seat_ids}
    
    except Exception as e:
        db.rollback()
        print(f"❌ Error booking seats: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error booking seats: {str(e)}")

def get_category_color(category_name: str) -> str:
    """
    Get consistent color for seat categories
    """
    clean_name = category_name.strip().lower()
    
    color_map = {
        "premium": "#FFD700",      # Orange-gold - modern twist
        "standard": "#3B82F6",     # Keep your original blue (it works well)
        "executive": "#8B5CF6",     # Teal - fresh and modern
        "recliner": "#8B4513",     # Brown
        "sofa": "#A52A2A",         # Dark Red   
        "budget": "#6B7280",       # Gray
        "vip": "#DC2626",          # Red
        "royal": "#7C3AED",        # Purple
        "balcony": "#F59E0B",      # Amber
        "ground": "#059669",       # Emerald
        "wheelchair": "#7C3AED"    # Purple for accessibility
    }
    return color_map.get(clean_name, "#3B82F6")  # Default to blue