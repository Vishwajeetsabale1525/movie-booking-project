from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..db import models, schemas, database
from ..core.security import verify_access_token

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)
get_db = database.get_db


# def init_db():
#     db: Session = next(get_db())    
#     try:
#         movie_count = db.query(models.Movie).count()

#         if movie_count == 0:
#             for m in movies_data.movies:
#                 exists = db.query(models.Movie).filter(models.Movie.title == m["title"]).first()
#                 if not exists:
#                     db.add(models.Movie(**m))
#             db.commit()
#     finally:
#         db.close()



# -------------------------------
# Admin authentication dependency
# -------------------------------
def get_current_admin_user(token: str = Depends(verify_access_token), db: Session = Depends(get_db)):
    user_id = token.get("user_id")
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user or user.role not in ["admin", "superadmin"]:  # or just "superadmin" if that's what you want
        raise HTTPException(status_code=403, detail="Not authorized as admin")
    return user


# -------------------------------
# Get all movie
# -------------------------------
@router.get("/movies")
def list_movies(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin_user)):
    movies = db.query(models.Movie).all()
    return movies


# -------------------------------
# Create a new movie
# -------------------------------
@router.post("/", response_model=schemas.MovieOut)
def create_movie(
    movie: schemas.MovieCreate,
    db: Session = Depends(get_db),
    admin: models.User = Depends(get_current_admin_user)
):
    # 🔍 Check if movie already exists (based on title and release date)
    existing_movie = db.query(models.Movie).filter(
        models.Movie.title == movie.title,
        models.Movie.release_date == movie.release_date
    ).first()

    if existing_movie:
        raise HTTPException(
            status_code=400,
            detail=f"Movie '{movie.title}' (release date: {movie.release_date}) already exists."
        )

    # ✅ Create new movie with ALL fields
    new_movie = models.Movie(
        title=movie.title,
        description=movie.description,
        full_description=movie.full_description,  # Added this
        duration=movie.duration,
        language=movie.language,
        genre=movie.genre,
        director=movie.director,
        cast=movie.cast,
        crew=movie.crew,  # Added this - CRITICAL FIX
        rating=movie.rating,
        poster_url=movie.poster_url,
        backdrop_url=movie.backdrop_url,  # Added this
        trailer_url=movie.trailer_url,
        release_date=movie.release_date,
        is_upcoming=movie.is_upcoming,
        is_active=movie.is_active,
        budget=movie.budget,  # Added this
        # box_office=movie.box_office,  # Added this
        age_rating=movie.age_rating  # Added this
    )

    db.add(new_movie)
    db.commit()
    db.refresh(new_movie)
    return new_movie
# Update a movie
# -------------------------------
@router.put("/{movie_id}", response_model=schemas.MovieOut)
def update_movie(movie_id: int, updated_movie: schemas.MovieOut, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin_user)):
    movie = db.query(models.Movie).filter(models.Movie.id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    
    movie.title = updated_movie.title
    movie.description = updated_movie.description
    movie.duration = updated_movie.duration
    movie.language = updated_movie.language
    movie.rating = updated_movie.rating
    movie.poster_url = updated_movie.poster_url
    movie.is_upcoming = updated_movie.is_upcoming

    db.commit()
    db.refresh(movie)
    return movie

# -------------------------------
# Delete a movie
# -------------------------------
@router.delete("/{movie_id}")
def delete_movie(movie_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_current_admin_user)):
    movie = db.query(models.Movie).filter(models.Movie.id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    
    db.delete(movie)
    db.commit()
    return {"message": f"Movie with id {movie_id} deleted successfully."}
 