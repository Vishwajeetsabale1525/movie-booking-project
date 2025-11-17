from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta

from ..db import models, schemas, database
from ..core import dependencies

router = APIRouter(
    prefix="/api/offers",
    tags=["Offers"]
)

get_db = database.get_db

# Get all active offers (for offers page)
@router.get("/", response_model=List[schemas.OfferOut])
def get_active_offers(
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100)
):
    """Get all active offers for offers page"""
    current_time = datetime.now()
    
    offers = db.query(models.Offer).filter(
        models.Offer.is_active == True,
        models.Offer.expires_at > current_time
    ).order_by(models.Offer.created_at.desc()).limit(limit).all()
    
    return offers

# Get offer by ID
@router.get("/{offer_id}", response_model=schemas.OfferOut)
def get_offer(offer_id: int, db: Session = Depends(get_db)):
    """Get specific offer details"""
    offer = db.query(models.Offer).filter(models.Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer

# Get offer by code
@router.get("/code/{offer_code}", response_model=schemas.OfferOut)
def get_offer_by_code(offer_code: str, db: Session = Depends(get_db)):
    """Get offer by promotional code"""
    offer = db.query(models.Offer).filter(models.Offer.offer_code == offer_code).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer

# Validate offer
@router.post("/validate", response_model=schemas.OfferOut)
def validate_offer(
    validation_data: schemas.OfferValidationRequest,
    db: Session = Depends(get_db)
):
    """Validate an offer and return discount details"""
    current_time = datetime.now()
    
    # Check if we're validating by ID or code
    if validation_data.offer_id:
        offer = db.query(models.Offer).filter(
            models.Offer.id == validation_data.offer_id,
            models.Offer.is_active == True,
            models.Offer.expires_at > current_time
        ).first()
    elif validation_data.offer_code:
        offer = db.query(models.Offer).filter(
            models.Offer.offer_code == validation_data.offer_code,
            models.Offer.is_active == True,
            models.Offer.expires_at > current_time
        ).first()
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either offer_id or offer_code must be provided"
        )
    
    if not offer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired offer"
        )
    
    # Check usage limit
    if offer.used_count >= offer.usage_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Offer usage limit reached"
        )
    
    return offer

# Apply offer and calculate discount - FIXED VERSION
@router.post("/apply", response_model=schemas.OfferApplicationResponse)
def apply_offer(
    application_data: schemas.OfferApplicationRequest,
    db: Session = Depends(get_db),
    current_user: schemas.UserOut = Depends(dependencies.get_current_user)
):
    """Apply offer and calculate final amount"""
    try:
        print(f"🎯 Apply offer request: {application_data}")
        
        current_time = datetime.now()
        
        # Check if we're applying by ID or code
        if application_data.offer_id:
            offer = db.query(models.Offer).filter(
                models.Offer.id == application_data.offer_id,
                models.Offer.is_active == True,
                models.Offer.expires_at > current_time
            ).first()
        elif application_data.offer_code:
            offer = db.query(models.Offer).filter(
                models.Offer.offer_code == application_data.offer_code,
                models.Offer.is_active == True,
                models.Offer.expires_at > current_time
            ).first()
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Either offer_id or offer_code must be provided"
            )
        
        if not offer:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired offer"
            )
        
        # Check usage limit
        if offer.used_count >= offer.usage_limit:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Offer usage limit reached"
            )
        
        # Check minimum tickets requirement
        if application_data.ticket_count < offer.min_tickets_required:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"This offer requires at least {offer.min_tickets_required} tickets"
            )
        
        # ✅ CALCULATE DISCOUNT BASED ON OFFER TYPE
        discount_amount = 0
        if offer.discount_type == "percentage":
            discount_amount = (application_data.amount * offer.discount_value) / 100
        elif offer.discount_type == "flat":
            discount_amount = offer.discount_value
        elif offer.discount_type == "bogo":
            # For BOGO, calculate based on number of tickets
            paid_tickets = (application_data.ticket_count + 1) // 2
            free_tickets = application_data.ticket_count - paid_tickets
            # Get average seat price (approximate)
            avg_seat_price = application_data.amount / application_data.ticket_count
            discount_amount = free_tickets * avg_seat_price
        
        # Ensure discount doesn't exceed amount
        discount_amount = min(discount_amount, application_data.amount)
        final_amount = application_data.amount - discount_amount
        
        print(f"💰 Discount calculation: {application_data.amount} - {discount_amount} = {final_amount}")
        
        # ✅ DO NOT increment usage count here - only on successful payment
        # offer.used_count += 1
        # db.commit()
        
        return schemas.OfferApplicationResponse(
            offer=offer,
            original_amount=application_data.amount,
            discount_amount=discount_amount,
            final_amount=final_amount,
            message=f"Offer applied successfully! You saved ₹{discount_amount:.2f}",
            applied_conditions=[]  # You can populate this based on offer conditions
        )
        
    except Exception as e:
        print(f"❌ Error in apply_offer: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

# Create offer (Admin only)
@router.post("/", response_model=schemas.OfferOut)
def create_offer(
    offer_data: schemas.OfferCreate,
    db: Session = Depends(get_db),
    current_user: schemas.UserOut = Depends(dependencies.get_current_user)
):
    """Create new offer (Admin only)"""
    if current_user.role not in ["admin", "superadmin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    # Check if offer code already exists (if provided)
    if offer_data.offer_code:
        existing_offer = db.query(models.Offer).filter(
            models.Offer.offer_code == offer_data.offer_code
        ).first()
        
        if existing_offer:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Offer code already exists"
            )
    
    # Check if offer title already exists
    existing_offer = db.query(models.Offer).filter(
        models.Offer.title == offer_data.title
    ).first()
    
    if existing_offer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Offer title already exists"
        )
    
    db_offer = models.Offer(
        title=offer_data.title,
        subtitle=offer_data.subtitle,
        discount_type=offer_data.discount_type,
        discount_value=offer_data.discount_value,
        description=offer_data.description,
        offer_code=offer_data.offer_code,
        valid_days=offer_data.valid_days,
        valid_time_start=offer_data.valid_time_start,
        valid_time_end=offer_data.valid_time_end,
        min_tickets_required=offer_data.min_tickets_required,
        subscription_required=offer_data.subscription_required,
        requires_id_proof=offer_data.requires_id_proof,
        usage_limit=offer_data.usage_limit,
        expires_at=offer_data.expires_at
    )
    
    db.add(db_offer)
    db.commit()
    db.refresh(db_offer)
    
    return db_offer

# Update offer (Admin only)
@router.put("/{offer_id}", response_model=schemas.OfferOut)
def update_offer(
    offer_id: int,
    offer_update: schemas.OfferUpdate,
    db: Session = Depends(get_db),
    current_user: schemas.UserOut = Depends(dependencies.get_current_user)
):
    """Update offer (Admin only)"""
    if current_user.role not in ["admin", "superadmin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    offer = db.query(models.Offer).filter(models.Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    
    # Check if new offer code already exists (if provided)
    if offer_update.offer_code and offer_update.offer_code != offer.offer_code:
        existing_offer = db.query(models.Offer).filter(
            models.Offer.offer_code == offer_update.offer_code
        ).first()
        
        if existing_offer:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Offer code already exists"
            )
    
    # Update fields
    for field, value in offer_update.dict(exclude_unset=True).items():
        setattr(offer, field, value)
    
    db.commit()
    db.refresh(offer)
    
    return offer

# Get offer usage stats (Admin only)
@router.get("/admin/stats")
def get_offer_stats(
    db: Session = Depends(get_db),
    current_user: schemas.UserOut = Depends(dependencies.get_current_user)
):
    """Get offer statistics (Admin only)"""
    if current_user.role not in ["admin", "superadmin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    total_offers = db.query(models.Offer).count()
    active_offers = db.query(models.Offer).filter(
        models.Offer.is_active == True,
        models.Offer.expires_at > datetime.now()
    ).count()
    total_redemptions = db.query(models.Offer).with_entities(
        db.func.sum(models.Offer.used_count)
    ).scalar() or 0
    
    # Most popular offers
    popular_offers = db.query(models.Offer).order_by(
        models.Offer.used_count.desc()
    ).limit(5).all()
    
    return {
        "total_offers": total_offers,
        "active_offers": active_offers,
        "total_redemptions": total_redemptions,
        "popular_offers": [
            {
                "title": offer.title,
                "offer_code": offer.offer_code,
                "used_count": offer.used_count,
                "discount_type": offer.discount_type,
                "discount_value": offer.discount_value
            }
            for offer in popular_offers
        ]
    }