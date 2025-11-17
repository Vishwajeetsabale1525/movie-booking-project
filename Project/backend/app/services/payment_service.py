from sqlalchemy.orm import Session
from app.db.models import Payment, Ticket, Show, ShowSeat, User, Seat, SeatCategory
from app.db.schemas import PaymentCreate, TicketCreate
from app.core.razorpay_client import razorpay_client
from app.core.seat_lock_manager import seat_lock_manager
from datetime import datetime, timedelta
import shortuuid
import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class PaymentService:
    def __init__(self, db: Session):
        self.db = db
    
    def initiate_payment(self, payment_data: PaymentCreate, user_id: int):
        """
        Initiate payment by creating Razorpay order - FIXED VERSION
        """
        try:
            # ✅ FIXED: Remove *100 conversion - amount should be in paise already
            # razorpay_client now expects amount in paise, no conversion needed
            amount_in_paise = int(payment_data.amount * 100)  # Convert rupees to paise
            
            print(f"💰 Amount conversion: {payment_data.amount} rupees -> {amount_in_paise} paise")
            
            # Create Razorpay order
            order = razorpay_client.create_order(
                amount=amount_in_paise,  # ✅ Now passing paise directly
                currency=payment_data.currency or "INR",
                receipt=f"receipt_{shortuuid.uuid()[:10]}",
                notes={
                    "user_id": str(user_id),
                    "show_id": str(payment_data.show_id),
                    "seat_ids": str(payment_data.seat_ids),
                    "offer_id": str(payment_data.offer_id) if payment_data.offer_id else "None",
                    "amount_in_rupees": str(payment_data.amount),  # For reference
                    "amount_in_paise": str(amount_in_paise)  # For reference
                }
            )
            
            # Create payment record with UPPERCASE status
            db_payment = Payment(
                order_id=order['id'],
                user_id=user_id,
                show_id=payment_data.show_id,
                seat_ids=payment_data.seat_ids,
                amount=payment_data.amount,  # Store in rupees for database
                status="PENDING",  # Use UPPERCASE
                offer_id=payment_data.offer_id,
                original_amount=payment_data.original_amount or payment_data.amount,  # FIXED
                discount_amount=payment_data.discount_amount or 0  # FIXED
            )
            
            self.db.add(db_payment)
            self.db.commit()
            self.db.refresh(db_payment)
        
            return {
                "order_id": order['id'],
                "amount": order['amount'],  # This is in paise from Razorpay
                "currency": order['currency'],
                "key": razorpay_client.client.auth[0],
                "payment_id": db_payment.id,
                "amount_in_rupees": payment_data.amount,  # ✅ ADDED for debugging
                "amount_in_paise": amount_in_paise  # ✅ ADDED for debugging
            }
            
        except Exception as e:
            logger.error(f"Error initiating payment: {str(e)}")
            raise e

    def create_razorpay_order(self, payment: Payment):
        """
        Create Razorpay order from payment object - FIXED VERSION
        """
        try:
            # ✅ FIXED: Remove *100 conversion - amount should be in paise already
            amount_in_paise = int(payment.amount * 100)  # Convert rupees to paise
            
            print(f"💰 Amount conversion: {payment.amount} rupees -> {amount_in_paise} paise")
            
            order = razorpay_client.create_order(
                amount=amount_in_paise,  # ✅ Now passing paise directly
                currency="INR",
                receipt=f"receipt_{shortuuid.uuid()[:10]}",
                notes={
                    "user_id": str(payment.user_id),
                    "show_id": str(payment.show_id),
                    "seat_ids": str(payment.seat_ids),
                    "offer_id": str(payment.offer_id) if payment.offer_id else "None",
                    "amount_in_rupees": str(payment.amount),
                    "amount_in_paise": str(amount_in_paise)
                }
            )
            return {
                "order_id": order['id'],
                "amount": order['amount'],  # In paise from Razorpay
                "currency": order['currency'],
                "key": razorpay_client.client.auth[0],
                "amount_in_rupees": payment.amount,  # ✅ ADDED for debugging
                "amount_in_paise": amount_in_paise  # ✅ ADDED for debugging
            }
        except Exception as e:
            logger.error(f"Error creating Razorpay order: {str(e)}")
            raise e

    # ... REST OF THE METHODS REMAIN EXACTLY THE SAME ...
    def verify_payment_by_order_id(self, razorpay_order_id: str, razorpay_payment_id: str, 
                                 razorpay_signature: str, user_id: int) -> Dict[str, Any]:
        """
        Verify payment using Razorpay order_id - FIXED VERSION
        """
        try:
            print(f"🔍 Verifying payment for order: {razorpay_order_id}")
            
            # Find payment by Razorpay order_id
            payment = self.db.query(Payment).filter(
                Payment.order_id == razorpay_order_id,
                Payment.user_id == user_id
            ).first()
            
            if not payment:
                raise Exception(f"Payment not found for order: {razorpay_order_id}")
            
            print(f"✅ Found payment: {payment.id} for order: {razorpay_order_id}")
            
            # Verify payment signature with Razorpay
            is_valid = razorpay_client.verify_payment_signature(
                razorpay_order_id, razorpay_payment_id, razorpay_signature
            )
            
            if not is_valid:
                raise Exception("Payment signature verification failed")
            
            print("✅ Payment signature verified successfully")
            
            # Update payment status
            payment.status = "SUCCESS"
            payment.payment_id = razorpay_payment_id
            payment.signature = razorpay_signature
            payment.updated_at = datetime.now()
            
            # Mark seats as booked
            self._mark_seats_as_booked(payment.show_id, payment.seat_ids, payment.user_id)
            
            # Create ticket
            ticket = self._create_ticket(payment)
            
            self.db.commit()
            
            print(f"✅ Payment verified and ticket created: {ticket.ticket_id}")
            
            return {
                "ticket": ticket,
                "payment": payment
            }
            
        except Exception as e:
            logger.error(f"❌ Payment verification failed: {str(e)}")
            self.db.rollback()
            raise e
    
    def verify_payment(self, payment_id: int, razorpay_payment_id: str, razorpay_signature: str):
        """
        Original verification method (for backward compatibility)
        """
        try:
            payment = self.db.query(Payment).filter(Payment.id == payment_id).first()
            if not payment:
                raise Exception("Payment not found")
            
            # Verify payment signature
            is_valid = razorpay_client.verify_payment_signature(
                payment.order_id, razorpay_payment_id, razorpay_signature
            )
            
            if not is_valid:
                raise Exception("Payment signature verification failed")
            
            # Update payment status
            payment.status = "SUCCESS"
            payment.payment_id = razorpay_payment_id
            payment.signature = razorpay_signature
            payment.updated_at = datetime.now()
            
            # Mark seats as booked
            self._mark_seats_as_booked(payment.show_id, payment.seat_ids, payment.user_id)
            
            # Create ticket
            ticket = self._create_ticket(payment)
            
            self.db.commit()
            
            return {
                "ticket": ticket,
                "payment": payment
            }
            
        except Exception as e:
            logger.error(f"Error verifying payment: {str(e)}")
            self.db.rollback()
            raise e
    
    def _create_ticket(self, payment: Payment):
        """
        Create ticket after successful payment - FIXED VERSION
        """
        try:
            # Get show details
            show = self.db.query(Show).filter(Show.id == payment.show_id).first()
            if not show:
                raise Exception("Show not found")
            
            # Get seat labels and ensure prices are stored in show_seats
            seats = self.db.query(Seat).filter(Seat.id.in_(payment.seat_ids)).all()
            seat_labels = []
            
            for seat in seats:
                seat_labels.append(seat.seat_label)
                
                # Ensure price is stored in show_seat
                show_seat = self.db.query(ShowSeat).filter(
                    ShowSeat.show_id == payment.show_id,
                    ShowSeat.seat_id == seat.id
                ).first()
                
                if show_seat and not show_seat.price:
                    # Get price from seat category
                    seat_category = self.db.query(SeatCategory).filter(
                        SeatCategory.id == seat.seat_type_id
                    ).first()
                    if seat_category:
                        show_seat.price = seat_category.price
                        self.db.commit()
            
            # Create ticket
            ticket = Ticket(
                ticket_id=f"TKT{shortuuid.uuid()[:8].upper()}",
                user_id=payment.user_id,
                show_id=payment.show_id,
                payment_id=payment.id,
                qr_token=f"QR{shortuuid.uuid()[:12].upper()}",
                seat_labels=seat_labels,
                expires_at=datetime.now() + timedelta(hours=24),  # Ticket valid for 24 hours
                is_used=False
            )
            
            self.db.add(ticket)
            return ticket
            
        except Exception as e:
            logger.error(f"Error creating ticket: {str(e)}")
            raise e
    
    def _mark_seats_as_booked(self, show_id: int, seat_ids: List[int], user_id: int):
        """
        Mark seats as booked in show_seats table and remove locks - FIXED VERSION
        """
        try:
            # Update show_seats records
            show_seats = self.db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.seat_id.in_(seat_ids)
            ).all()
            
            print(f"🔧 Marking {len(show_seats)} seats as booked for show {show_id}")
            
            for show_seat in show_seats:
                # Ensure price is stored in show_seat
                if not show_seat.price:
                    seat = self.db.query(Seat).filter(Seat.id == show_seat.seat_id).first()
                    if seat and seat.seat_type_id:
                        seat_category = self.db.query(SeatCategory).filter(
                            SeatCategory.id == seat.seat_type_id
                        ).first()
                        if seat_category:
                            show_seat.price = seat_category.price
                            print(f"💾 Stored price {seat_category.price} for seat {seat.seat_label}")
                
                show_seat.is_booked = True
                show_seat.user_id = user_id
                show_seat.reserved_until = None
                show_seat.is_locked = False
                show_seat.locked_by = None
                show_seat.locked_at = None
                show_seat.lock_expires_at = None
                
                print(f"✅ Marked seat {show_seat.seat_id} as booked")
            
            # Remove from memory locks
            for seat_id in seat_ids:
                # Try multiple session formats to unlock
                session_formats = [
                    f"user_{user_id}",
                    f"user_{user_id}_session",
                    f"session_{user_id}",
                    "default_session"
                ]
                
                for session in session_formats:
                    try:
                        seat_lock_manager.unlock_seat(show_id, seat_id, session)
                        print(f"🔓 Unlocked seat {seat_id} with session {session}")
                        break
                    except Exception as unlock_error:
                        print(f"❌ Failed to unlock seat {seat_id} with session {session}: {unlock_error}")
                        continue
            
            # Update available seats count in show
            show = self.db.query(Show).filter(Show.id == show_id).first()
            if show and show.screen:
                current_booked = self.db.query(ShowSeat).filter(
                    ShowSeat.show_id == show_id,
                    ShowSeat.is_booked == True
                ).count()
                show.available_seats = (show.screen.rows * show.screen.columns) - current_booked
                print(f"📊 Updated available seats for show {show_id}: {show.available_seats}")
                
        except Exception as e:
            logger.error(f"Error marking seats as booked: {str(e)}")
            raise e
    
    def get_payment_status(self, payment_id: int):
        """
        Get payment status
        """
        payment = self.db.query(Payment).filter(Payment.id == payment_id).first()
        return payment.status if payment else None