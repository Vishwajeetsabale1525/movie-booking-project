import threading
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Set
import logging

logger = logging.getLogger(__name__)

class SeatLockManager:
    def __init__(self):
        self.locks: Dict[int, Dict[int, Dict]] = {}  # {show_id: {seat_id: lock_details}}
        self.lock = threading.RLock()
        self.cleanup_interval = 60  # Cleanup every 60 seconds
        
    def lock_seat(self, show_id: int, seat_id: int, user_session: str, duration_minutes: int = 2) -> bool:
        """
        Lock a seat for a specific user session
        """
        with self.lock:
            if show_id not in self.locks:
                self.locks[show_id] = {}
            
            current_time = datetime.now()
            lock_expires_at = current_time + timedelta(minutes=duration_minutes)
            
            # Check if seat is already locked
            if seat_id in self.locks[show_id]:
                existing_lock = self.locks[show_id][seat_id]
                # If lock is expired, remove it
                if existing_lock['lock_expires_at'] < current_time:
                    del self.locks[show_id][seat_id]
                # If locked by different user and not expired, can't lock
                elif existing_lock['user_session'] != user_session:
                    return False
            
            # Lock the seat
            self.locks[show_id][seat_id] = {
                'user_session': user_session,
                'locked_at': current_time,
                'lock_expires_at': lock_expires_at
            }
            
            logger.info(f"🔒 Seat {seat_id} in show {show_id} locked by {user_session} until {lock_expires_at}")
            return True
    
    def unlock_seat(self, show_id: int, seat_id: int, user_session: str) -> bool:
        """
        Unlock a seat (only if locked by the same user session)
        """
        with self.lock:
            if (show_id in self.locks and 
                seat_id in self.locks[show_id] and 
                self.locks[show_id][seat_id]['user_session'] == user_session):
                
                del self.locks[show_id][seat_id]
                logger.info(f"🔓 Seat {seat_id} in show {show_id} unlocked by {user_session}")
                return True
            
            return False
    
    def unlock_seats_bulk(self, show_id: int, seat_ids: List[int], user_session: str) -> bool:
        """
        Unlock multiple seats
        """
        with self.lock:
            success = True
            for seat_id in seat_ids:
                if not self.unlock_seat(show_id, seat_id, user_session):
                    success = False
            return success
    
    def is_seat_locked(self, show_id: int, seat_id: int) -> bool:
        """
        Check if a seat is currently locked
        """
        with self.lock:
            if (show_id in self.locks and 
                seat_id in self.locks[show_id]):
                
                lock_details = self.locks[show_id][seat_id]
                # Check if lock is expired
                if lock_details['lock_expires_at'] >= datetime.now():
                    return True
                else:
                    # Remove expired lock
                    del self.locks[show_id][seat_id]
            
            return False
    
    def get_lock_details(self, show_id: int, seat_id: int) -> Optional[Dict]:
        """
        Get lock details for a seat
        """
        with self.lock:
            if (show_id in self.locks and 
                seat_id in self.locks[show_id] and
                self.locks[show_id][seat_id]['lock_expires_at'] >= datetime.now()):
                
                return self.locks[show_id][seat_id].copy()
            
            return None
    
    def get_locked_seats(self, show_id: int) -> Set[int]:
        """
        Get all currently locked seats for a show
        """
        with self.lock:
            locked_seats = set()
            current_time = datetime.now()
            
            if show_id in self.locks:
                for seat_id, lock_details in self.locks[show_id].items():
                    if lock_details['lock_expires_at'] >= current_time:
                        locked_seats.add(seat_id)
                    else:
                        # Remove expired lock
                        del self.locks[show_id][seat_id]
            
            return locked_seats
    
    def get_user_locked_seats(self, show_id: int, user_session: str) -> Set[int]:
        """
        Get all seats locked by a specific user session
        """
        with self.lock:
            user_seats = set()
            current_time = datetime.now()
            
            if show_id in self.locks:
                for seat_id, lock_details in self.locks[show_id].items():
                    if (lock_details['user_session'] == user_session and 
                        lock_details['lock_expires_at'] >= current_time):
                        user_seats.add(seat_id)
            
            return user_seats
    
    def cleanup_expired_locks(self):
        """
        Clean up expired locks (called periodically)
        """
        with self.lock:
            current_time = datetime.now()
            shows_to_remove = []
            
            for show_id, show_locks in self.locks.items():
                seats_to_remove = []
                
                for seat_id, lock_details in show_locks.items():
                    if lock_details['lock_expires_at'] < current_time:
                        seats_to_remove.append(seat_id)
                
                for seat_id in seats_to_remove:
                    del show_locks[seat_id]
                
                if not show_locks:
                    shows_to_remove.append(show_id)
            
            for show_id in shows_to_remove:
                del self.locks[show_id]
    
    def start_cleanup_task(self):
        """
        Start background cleanup task
        """
        def cleanup_loop():
            while True:
                time.sleep(self.cleanup_interval)
                try:
                    self.cleanup_expired_locks()
                except Exception as e:
                    logger.error(f"Error in lock cleanup: {e}")
        
        cleanup_thread = threading.Thread(target=cleanup_loop, daemon=True)
        cleanup_thread.start()

# Global instance
seat_lock_manager = SeatLockManager()

# Start cleanup task when module loads
seat_lock_manager.start_cleanup_task()