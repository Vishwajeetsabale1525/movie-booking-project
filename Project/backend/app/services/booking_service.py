from sqlalchemy.orm import Session
from app.db.models import Payment, Ticket, Show, ShowSeat, User, Seat
from app.db.schemas import PaymentCreate, TicketCreate
from app.core.razorpay_client import razorpay_client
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
        Initiate payment by creating Razorpay order
        """
        try:
            # ✅ FIXED: Convert rupees to paise for Razorpay
            amount_in_paise = int(payment_data.amount * 100)
            
            print(f"💰 Creating Razorpay order for amount: {payment_data.amount} rupees = {amount_in_paise} paise")
            
            # Create Razorpay order with amount in paise
            order = razorpay_client.create_order(
                amount=amount_in_paise,  # Send paise to Razorpay
                currency="INR",
                payment_capture=1
            )
            
            print(f"✅ Razorpay order created: {order['id']} for {amount_in_paise} paise")
            
            # Create payment record with amount in paise for consistency
            db_payment = Payment(
                order_id=order['id'],
                user_id=user_id,
                show_id=payment_data.show_id,
                seat_ids=payment_data.seat_ids,
                amount=amount_in_paise,  # Store in paise
                status="PENDING"
            )
            
            self.db.add(db_payment)
            self.db.commit()
            self.db.refresh(db_payment)
        
            return {
                "order_id": order['id'],
                "amount": order['amount'],  # This is in paise from Razorpay
                "currency": order['currency'],
                "key": razorpay_client.client.auth[0],
                "payment_id": db_payment.id
            }
            
        except Exception as e:
            logger.error(f"❌ Error initiating payment: {str(e)}")
            raise e

    def verify_payment_by_order_id(self, razorpay_order_id: str, razorpay_payment_id: str, 
                                 razorpay_signature: str, user_id: int) -> Dict[str, Any]:
        """
        Verify payment using Razorpay order_id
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
            
            print(f"✅ Found payment ID: {payment.id} for order: {razorpay_order_id}")
            
            # Verify payment signature with Razorpay
            is_valid = razorpay_client.verify_payment_signature(
                razorpay_order_id, razorpay_payment_id, razorpay_signature
            )
            
            if not is_valid:
                raise Exception("Payment signature verification failed")
            
            print("✅ Payment signature verified successfully")
            
            # Check if payment is already processed
            if payment.status == "SUCCESS":
                raise Exception("Payment has already been processed")
            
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
        Create ticket after successful payment
        """
        try:
            # Get show details
            show = self.db.query(Show).filter(Show.id == payment.show_id).first()
            if not show:
                raise Exception("Show not found")
            
            # Get seat labels
            seats = self.db.query(Seat).filter(Seat.id.in_(payment.seat_ids)).all()
            seat_labels = [seat.seat_label for seat in seats]
            
            # Create ticket
            ticket = Ticket(
                ticket_id=f"TKT{shortuuid.uuid()[:8].upper()}",
                user_id=payment.user_id,
                show_id=payment.show_id,
                payment_id=payment.id,
                qr_token=f"QR{shortuuid.uuid()[:12].upper()}",
                seat_labels=seat_labels,
                expires_at=datetime.now() + timedelta(hours=24),
                is_used=False
            )
            
            self.db.add(ticket)
            return ticket
            
        except Exception as e:
            logger.error(f"Error creating ticket: {str(e)}")
            raise e
    
    def _mark_seats_as_booked(self, show_id: int, seat_ids: List[int], user_id: int):
        """
        Mark seats as booked in show_seats table
        """
        try:
            # Update show_seats records
            show_seats = self.db.query(ShowSeat).filter(
                ShowSeat.show_id == show_id,
                ShowSeat.seat_id.in_(seat_ids)
            ).all()
            
            for show_seat in show_seats:
                show_seat.is_booked = True
                show_seat.user_id = user_id
                show_seat.reserved_until = None
                show_seat.is_locked = False
                show_seat.locked_by = None
                show_seat.lock_expires_at = None
            
            # Update available seats count in show
            show = self.db.query(Show).filter(Show.id == show_id).first()
            if show:
                show.available_seats = max(0, show.available_seats - len(seat_ids))
                
        except Exception as e:
            logger.error(f"Error marking seats as booked: {str(e)}")
            raise e
    
    def get_payment_status(self, payment_id: int):
        """
        Get payment status
        """
        payment = self.db.query(Payment).filter(Payment.id == payment_id).first()
        return payment.status if payment else None