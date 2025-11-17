from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from ..core.dependencies import get_current_user, get_current_user_optional  # ADD OPTIONAL IMPORT
from ..db import models, schemas
from ..db.database import get_db
from ..services.review_service import ReviewService

router = APIRouter(prefix="/api/reviews", tags=["reviews"])

@router.get("/movie/{movie_id}", response_model=schemas.MovieReviewsResponse)
def get_movie_reviews(
    movie_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(get_current_user_optional)  # CHANGE TO OPTIONAL!
):
    """Get all reviews for a movie - NO LOGIN REQUIRED"""
    try:
        review_service = ReviewService(db)
        user_id = current_user.id if current_user else None  # Handle None case
        return review_service.get_movie_reviews(movie_id, user_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
        
@router.post("/", response_model=schemas.ReviewOut)
def create_review(
    review: schemas.ReviewCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)  # KEEP REQUIRED FOR WRITING
):
    """Create a new review - REQUIRES LOGIN"""
    try:
        review_service = ReviewService(db)
        db_review = review_service.create_review(review, current_user.id, current_user.name)
        return schemas.ReviewOut(
            id=db_review.id,
            user_id=db_review.user_id,
            movie_id=db_review.movie_id,
            username=db_review.username,
            comment=db_review.comment,
            review_type=db_review.review_type,
            date=db_review.date
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

@router.put("/{review_id}", response_model=schemas.ReviewOut)
def update_review(
    review_id: int,
    review_update: schemas.ReviewCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)  # KEEP REQUIRED
):
    """Update user's own review - REQUIRES LOGIN"""
    try:
        review_service = ReviewService(db)
        db_review = review_service.update_review(review_id, current_user.id, review_update)
        return schemas.ReviewOut(
            id=db_review.id,
            user_id=db_review.user_id,
            movie_id=db_review.movie_id,
            username=db_review.username,
            comment=db_review.comment,
            review_type=db_review.review_type,
            date=db_review.date
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)  # KEEP REQUIRED
):
    """Delete user's own review - REQUIRES LOGIN"""
    try:
        review_service = ReviewService(db)
        review_service.delete_review(review_id, current_user.id)
        return {"message": "Review deleted successfully"}
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

