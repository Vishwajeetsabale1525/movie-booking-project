from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from app.db.database import get_db
from app.db.schemas import PaymentCreate, PaymentOut, TicketOut
from app.services.payment_service import PaymentService
from app.core.dependencies import get_current_user
from app.db.models import Seat, User, Show, Payment, Theatre, Movie, Offer, ShowSeat, SeatCategory
from typing import Dict, Any
import logging
from pydantic import BaseModel
from datetime import datetime

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/payments", tags=["payments"])

class PaymentVerificationRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

@router.post("/initiate", response_model=Dict[str, Any])
def initiate_payment(
    payment_data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Initiate payment and create Razorpay order - FIXED with new fields
    """
    try:
        print(f"🎯 Payment initiation request from user {current_user.id}")
        print(f"📦 Payment data: {payment_data}")
        
        # Use provided original_amount or calculate it
        original_amount = payment_data.original_amount or payment_data.amount
        discount_amount = payment_data.discount_amount or 0
        
        # Validate and apply offer if provided
        applied_offer = None
        
        if payment_data.offer_id or payment_data.offer_code:
            current_time = datetime.now()
            
            # Find offer by ID or code
            if payment_data.offer_id:
                offer = db.query(Offer).filter(
                    Offer.id == payment_data.offer_id,
                    Offer.is_active == True,
                    Offer.expires_at > current_time
                ).first()
            else:
                offer = db.query(Offer).filter(
                    Offer.offer_code == payment_data.offer_code,
                    Offer.is_active == True,
                    Offer.expires_at > current_time
                ).first()
            
            if offer:
                # Check usage limit
                if offer.used_count >= offer.usage_limit:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Offer usage limit reached"
                    )
                
                # Check minimum tickets requirement
                if len(payment_data.seat_ids) < offer.min_tickets_required:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"This offer requires at least {offer.min_tickets_required} tickets"
                    )
                
                applied_offer = offer
            else:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid or expired offer"
                )
        
        service = PaymentService(db)
        
        # Create payment with all fields
        payment = Payment(
            user_id=current_user.id,
            show_id=payment_data.show_id,
            seat_ids=payment_data.seat_ids,
            amount=payment_data.amount,
            original_amount=original_amount,
            discount_amount=discount_amount,
            offer_id=applied_offer.id if applied_offer else None,
            status="PENDING"
        )
        db.add(payment)
        db.commit()
        db.refresh(payment)
        
        # Create Razorpay order
        result = service.create_razorpay_order(payment)
        
        # Update payment with order_id
        payment.order_id = result["order_id"]
        db.commit()
        
        # Add offer information to response
        result["offer_applied"] = bool(applied_offer)
        if applied_offer:
            result["offer_details"] = {
                "offer_code": applied_offer.offer_code,
                "title": applied_offer.title,
                "discount_type": applied_offer.discount_type,
                "discount_value": applied_offer.discount_value,
                "discount_amount": discount_amount,
                "original_amount": original_amount
            }
        
        return result
        
    except Exception as e:
        print(f"❌ Payment initiation failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/verify")
def verify_payment(
    verification_data: PaymentVerificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Verify payment and create ticket - UPDATED WITH OFFER SUPPORT
    """
    try:
        print(f"🔍 Payment verification request from user {current_user.id}")
        print(f"📦 Verification data: {verification_data}")
        
        service = PaymentService(db)
        
        result = service.verify_payment_by_order_id(
            razorpay_order_id=verification_data.razorpay_order_id,
            razorpay_payment_id=verification_data.razorpay_payment_id,
            razorpay_signature=verification_data.razorpay_signature,
            user_id=current_user.id
        )
        
        ticket = result["ticket"]
        payment = result["payment"]
        
        # NEW: Update offer usage count if applied
        if payment.offer_id:
            offer = db.query(Offer).filter(Offer.id == payment.offer_id).first()
            if offer:
                offer.used_count += 1
                db.commit()
                print(f"✅ Offer {offer.offer_code} usage count updated to {offer.used_count}")
        
        # Get show details with relationships
        show = db.query(Show).options(
            joinedload(Show.movie),
            joinedload(Show.theatre),
            joinedload(Show.screen)
        ).filter(Show.id == ticket.show_id).first()
        
        if not show:
            raise HTTPException(status_code=404, detail="Show not found")
        
        return {
            "success": True,
            "message": "Payment verified successfully",
            "ticket": {
                "ticket_id": ticket.ticket_id,
                "seat_labels": ticket.seat_labels,
                "expires_at": ticket.expires_at.isoformat() if ticket.expires_at else None,
                "qr_token": ticket.qr_token
            },
            "show": {
                "id": show.id,
                "movie": {
                    "title": show.movie.title if show.movie else "",
                    "poster_url": show.movie.poster_url if show.movie else ""
                },
                "theatre": {
                    "theatre_name": show.theatre.theatre_name if show.theatre else "",
                    "address": show.theatre.address if show.theatre else ""
                },
                "screen": {
                    "screen_name": show.screen.screen_name if show.screen else ""
                },
                "date": show.date.isoformat() if show.date else "",
                "start_time": show.start_time.strftime("%I:%M %p") if show.start_time else "",
                "format": show.format or "2D"
            },
            "payment": {
                "payment_id": payment.payment_id,
                "amount": payment.amount,
                "original_amount": payment.original_amount,
                "discount_amount": payment.discount_amount,
                "status": payment.status,
                "offer_id": payment.offer_id
            },
            "user": {
                "id": current_user.id,
                "name": current_user.name,
                "email": current_user.email
            }
        }
        
    except Exception as e:
        logger.error(f"❌ Payment verification failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/status/{payment_id}")
def get_payment_status(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get payment status
    """
    try:
        service = PaymentService(db)
        status = service.get_payment_status(payment_id)
        
        if status is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Payment not found"
            )
            
        return {"payment_id": payment_id, "status": status}
    except Exception as e:
        logger.error(f"Error getting payment status: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/ticket/{ticket_id}", response_model=TicketOut)
def get_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get ticket details
    """
    from app.db.models import Ticket
    ticket = db.query(Ticket).filter(Ticket.ticket_id == ticket_id).first()
    
    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket not found"
        )
    
    # Verify user owns the ticket
    if ticket.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    return ticket

@router.get("/user")
def get_user_payments(
    filter: str = Query("all", regex="^(all|SUCCESS|PENDING|FAILED)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get payments for current user with filtering"""
    try:
        query = db.query(Payment).filter(Payment.user_id == current_user.id)
        
        if filter != "all":
            query = query.filter(Payment.status == filter)
        
        payments = query.order_by(Payment.created_at.desc()).all()
        
        # Enhance payment data with related information
        enhanced_payments = []
        for payment in payments:
            show = db.query(Show).filter(Show.id == payment.show_id).first()
            movie = db.query(Movie).filter(Movie.id == show.movie_id).first() if show else None
            theater = db.query(Theatre).filter(Theatre.id == show.theatre_id).first() if show else None
            
            enhanced_payments.append({
                "id": payment.id,
                "order_id": payment.order_id,
                "payment_id": payment.payment_id,
                "amount": payment.amount,
                "original_amount": payment.original_amount,
                "discount_amount": payment.discount_amount,
                "status": payment.status,
                "created_at": payment.created_at,
                "movie_title": movie.title if movie else "Unknown",
                "theater_name": theater.theatre_name if theater else "Unknown",
                "show_date": show.date.isoformat() if show else None,
                "show_time": show.start_time.strftime("%I:%M %p") if show else None,
                "seat_labels": payment.seat_ids or []
            })
        
        return enhanced_payments
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))