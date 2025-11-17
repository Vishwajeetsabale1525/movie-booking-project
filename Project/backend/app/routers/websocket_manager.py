# backend/app/routers/websocket_manager.py
from fastapi import WebSocket
from sqlalchemy.orm import Session
import logging
from datetime import datetime, timedelta
from typing import Dict, List
import asyncio

from ..core.seat_lock_manager import seat_lock_manager
from ..db.models import ShowSeat, Seat

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, Dict[str, WebSocket]] = {}
        
    async def connect(self, websocket: WebSocket, show_id: int, user_session: str):
        await websocket.accept()
        if show_id not in self.active_connections:
            self.active_connections[show_id] = {}
        self.active_connections[show_id][user_session] = websocket
        logger.info(f"✅ User {user_session} connected to show {show_id}")
        
    async def disconnect(self, websocket: WebSocket, show_id: int, user_session: str):
        if show_id in self.active_connections and user_session in self.active_connections[show_id]:
            del self.active_connections[show_id][user_session]
            if not self.active_connections[show_id]:
                del self.active_connections[show_id]
            
            # Unlock all seats owned by this user when they disconnect
            user_locked_seats = seat_lock_manager.get_user_locked_seats(show_id, user_session)
            for seat_id in user_locked_seats:
                seat_lock_manager.unlock_seat(show_id, seat_id, user_session)
            
            logger.info(f"🔌 User {user_session} disconnected from show {show_id}")
    
    async def send_personal_message(self, websocket: WebSocket, message: dict):
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.error(f"❌ Failed to send personal message: {e}")
    
    async def broadcast_to_show(self, show_id: int, message: dict):
        if show_id in self.active_connections:
            disconnected = []
            for user_session, websocket in self.active_connections[show_id].items():
                try:
                    await websocket.send_json(message)
                except Exception as e:
                    logger.error(f"❌ Failed to send to {user_session}: {e}")
                    disconnected.append(user_session)
            
            # Clean up disconnected users
            for user_session in disconnected:
                if show_id in self.active_connections and user_session in self.active_connections[show_id]:
                    await self.disconnect(websocket, show_id, user_session)
    
    async def handle_websocket_message(self, db: Session, websocket: WebSocket, show_id: int, user_session: str, data: dict):
        message_type = data.get("type")
        
        try:
            if message_type == "lock_seats":
                seat_ids = data.get("seat_ids", [])
                lock_duration = data.get("lock_duration", 2)  # Default 2 minutes
                
                if not seat_ids:
                    await self.send_personal_message(websocket, {
                        "type": "error",
                        "message": "Seat IDs are required"
                    })
                    return
                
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
                    await self.send_personal_message(websocket, {
                        "type": "lock_failed",
                        "message": f"Some seats are already locked by other users: {already_locked}",
                        "data": {
                            "failed_seats": already_locked
                        }
                    })
                    return
                
                # Lock all selected seats
                locked_seats = []
                failed_seats = []
                
                for seat_id in available_seats:
                    success = seat_lock_manager.lock_seat(show_id, seat_id, user_session, duration_minutes=lock_duration)
                    if success:
                        locked_seats.append(seat_id)
                    else:
                        failed_seats.append(seat_id)
                
                if failed_seats:
                    # Unlock any successfully locked seats if some failed
                    for seat_id in locked_seats:
                        seat_lock_manager.unlock_seat(show_id, seat_id, user_session)
                    
                    await self.send_personal_message(websocket, {
                        "type": "lock_failed",
                        "message": f"Failed to lock some seats: {failed_seats}",
                        "data": {
                            "failed_seats": failed_seats
                        }
                    })
                else:
                    # Update database with lock information
                    lock_expires_at = datetime.utcnow() + timedelta(minutes=lock_duration)
                    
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
                        else:
                            new_show_seat = ShowSeat(
                                show_id=show_id,
                                seat_id=seat_id,
                                is_locked=True,
                                locked_by=user_session,
                                locked_at=datetime.utcnow(),
                                lock_expires_at=lock_expires_at
                            )
                            db.add(new_show_seat)
                    
                    db.commit()
                    
                    # Get seat labels for better user experience
                    seat_labels = []
                    for seat_id in locked_seats:
                        seat = db.query(Seat).filter(Seat.id == seat_id).first()
                        if seat:
                            seat_labels.append(seat.seat_label)
                    
                    # Broadcast to all users
                    await self.broadcast_to_show(show_id, {
                        "type": "bulk_seat_update",
                        "data": [{
                            "seat_id": seat_id,
                            "status": "locked",
                            "locked_by": user_session,
                            "lock_expires_at": lock_expires_at.isoformat()
                        } for seat_id in locked_seats]
                    })
                    
                    await self.send_personal_message(websocket, {
                        "type": "lock_success",
                        "data": {
                            "seat_ids": locked_seats,
                            "seat_labels": seat_labels,
                            "lock_expires_at": lock_expires_at.isoformat()
                        }
                    })
            
            elif message_type == "unlock_seats":
                seat_ids = data.get("seat_ids", [])
                
                if not seat_ids:
                    await self.send_personal_message(websocket, {
                        "type": "error", 
                        "message": "Seat IDs are required"
                    })
                    return
                
                # Unlock seats in memory
                success = seat_lock_manager.unlock_seats_bulk(show_id, seat_ids, user_session)
                
                if not success:
                    await self.send_personal_message(websocket, {
                        "type": "unlock_failed",
                        "message": "Cannot unlock seats (not locked by you or don't exist)"
                    })
                    return
                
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
                await self.broadcast_to_show(show_id, {
                    "type": "bulk_seat_update",
                    "data": [{"seat_id": seat_id, "status": "available"} for seat_id in seat_ids]
                })
                
                await self.send_personal_message(websocket, {
                    "type": "unlock_success",
                    "data": {
                        "unlocked_seats": seat_ids
                    }
                })
            
            else:
                await self.send_personal_message(websocket, {
                    "type": "error",
                    "message": f"Unknown message type: {message_type}"
                })
                
        except Exception as e:
            logger.error(f"❌ Error handling WebSocket message: {e}")
            db.rollback()
            await self.send_personal_message(websocket, {
                "type": "error",
                "message": "Internal server error"
            })

# Create global instance
manager = ConnectionManager()