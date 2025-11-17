from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import List, Optional
from app.db import models, schemas
from app.routers.cinebot import analyze_review_sentiment_sync  # DIRECT IMPORT

class ReviewService:
    def __init__(self, db: Session):
        self.db = db

    def create_review(self, review: schemas.ReviewCreate, user_id: int, username: str) -> models.Review:
        """Create review with AI sentiment analysis"""
        # Check if user already reviewed this movie
        existing_review = self.db.query(models.Review).filter(
            and_(
                models.Review.user_id == user_id,
                models.Review.movie_id == review.movie_id
            )
        ).first()
        
        if existing_review:
            raise ValueError("You have already reviewed this movie")

        # Use the SYNC function directly from cinebot
        review_type = analyze_review_sentiment_sync(review.comment)

        # Create review WITHOUT rating
        db_review = models.Review(
            user_id=user_id,
            movie_id=review.movie_id,
            comment=review.comment,
            username=username,
            review_type=review_type
        )
        
        self.db.add(db_review)
        self.db.commit()
        self.db.refresh(db_review)
        return db_review

    # app/services/review_service.py - ADD DEBUG LOGGING
    # app/services/review_service.py - FIX THE ENUM HANDLING
    def get_movie_reviews(self, movie_id: int, user_id: Optional[int] = None) -> schemas.MovieReviewsResponse:
        try:
            print(f"🔍 DEBUG - Starting get_movie_reviews for movie {movie_id}, user {user_id}")
            
            # Get all reviews for movie
            reviews = self.db.query(models.Review).filter(
                models.Review.movie_id == movie_id
            ).all()

            print(f"🔍 DEBUG - Raw SQL query executed, found {len(reviews)} reviews")
            
            if not reviews:
                print("🔍 DEBUG - No reviews found, returning empty response")
                return self._empty_response()

            # ✅ FIX: Handle Enum properly - get the string value
            positive_reviews = [r for r in reviews if r.review_type and r.review_type.value == "positive"]
            negative_reviews = [r for r in reviews if r.review_type and r.review_type.value == "negative"]
            neutral_reviews = [r for r in reviews if r.review_type and r.review_type.value == "neutral"]

            print(f"🔍 DEBUG - Categorized: {len(positive_reviews)} positive, {len(negative_reviews)} negative, {len(neutral_reviews)} neutral")

            # Get user's review if logged in
            user_review = None
            if user_id:
                user_review = self.db.query(models.Review).filter(
                    and_(
                        models.Review.user_id == user_id,
                        models.Review.movie_id == movie_id
                    )
                ).first()
                print(f"🔍 DEBUG - User review found: {user_review is not None}")

            # ✅ TEMPORARILY REMOVE USER REVIEW FILTERING
            positive_reviews_out = positive_reviews
            negative_reviews_out = negative_reviews  
            neutral_reviews_out = neutral_reviews

            # Convert to schemas - FIX: Use enum value
            def _to_review_out(review):
                try:
                    return schemas.ReviewOut(
                        id=review.id,
                        user_id=review.user_id,
                        movie_id=review.movie_id,
                        username=review.username,
                        comment=review.comment,
                        review_type=review.review_type,  # ✅ This is already the correct enum
                        date=review.date
                    )
                except Exception as e:
                    print(f"❌ ERROR converting review {review.id}: {e}")
                    raise

            print("🔍 DEBUG - Converting reviews to schemas...")
            
            response = schemas.MovieReviewsResponse(
                stats=schemas.ReviewStats(
                    total_reviews=len(reviews),
                    positive_reviews=len(positive_reviews),
                    negative_reviews=len(negative_reviews),
                    neutral_reviews=len(neutral_reviews)
                ),
                positive_reviews=[_to_review_out(r) for r in positive_reviews_out],
                negative_reviews=[_to_review_out(r) for r in negative_reviews_out],
                neutral_reviews=[_to_review_out(r) for r in neutral_reviews_out],
                user_review=_to_review_out(user_review) if user_review else None
            )
            
            print("🔍 DEBUG - Successfully created response")
            return response
            
        except Exception as e:
            print(f"❌ CRITICAL ERROR in get_movie_reviews: {str(e)}")
            print(f"❌ Exception type: {type(e)}")
            import traceback
            traceback.print_exc()
            raise
    
    def _empty_response(self):
        """Return empty response structure"""
        return schemas.MovieReviewsResponse(
            stats=schemas.ReviewStats(
                total_reviews=0,
                positive_reviews=0,
                negative_reviews=0,
                neutral_reviews=0
            ),
            positive_reviews=[],
            negative_reviews=[],
            neutral_reviews=[],
            user_review=None
        )
        
    def update_review(self, review_id: int, user_id: int, review_update: schemas.ReviewCreate) -> models.Review:
        db_review = self.db.query(models.Review).filter(
            and_(
                models.Review.id == review_id,
                models.Review.user_id == user_id
            )
        ).first()

        if not db_review:
            raise ValueError("Review not found")

        # Update comment and RE-ANALYZE sentiment
        db_review.comment = review_update.comment
        db_review.review_type = analyze_review_sentiment_sync(review_update.comment)  # SYNC VERSION

        self.db.commit()
        self.db.refresh(db_review)
        return db_review

    def delete_review(self, review_id: int, user_id: int) -> bool:
        db_review = self.db.query(models.Review).filter(
            and_(
                models.Review.id == review_id,
                models.Review.user_id == user_id
            )
        ).first()

        if not db_review:
            raise ValueError("Review not found")

        self.db.delete(db_review)
        self.db.commit()
        return True