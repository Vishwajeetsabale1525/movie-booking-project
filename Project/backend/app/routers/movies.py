from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..db import models, database
from ..db.schemas import MovieOut

router = APIRouter(
    prefix="/movies",
    tags=["Movies"]
)

get_db = database.get_db

# ✅ 1️⃣ First: Main list route
@router.get("/", response_model=List[MovieOut])
def get_movies(
    db: Session = Depends(get_db),
    genre: Optional[str] = Query(None),
    upcoming: Optional[bool] = Query(None)
):
    """Get all movies with optional filtering"""
    query = db.query(models.Movie).filter(models.Movie.is_active == True)

    if genre:
        query = query.filter(models.Movie.genre.contains([genre]))

    if upcoming is not None:
        query = query.filter(models.Movie.is_upcoming == upcoming)

    return query.all()

@router.get("/upcoming", response_model=List[MovieOut])
def get_upcoming_movies(db: Session = Depends(get_db)):
    return (
        db.query(models.Movie)
        .filter(
            models.Movie.is_upcoming == True,
            models.Movie.is_active == True
        )
        .order_by(models.Movie.release_date.asc())  # Sort by nearest release first
        .all()
    )


@router.get("/current", response_model=List[MovieOut])
def get_current_movies(db: Session = Depends(get_db)):
    return db.query(models.Movie).filter(
        models.Movie.is_upcoming == False,
        models.Movie.is_active == True
    ).all()

@router.get("/search/")
def search_movies(
    query: str = Query(..., min_length=1),
    db: Session = Depends(get_db)
):
    search_term = f"%{query}%"
    return db.query(models.Movie).filter(
        models.Movie.is_active == True
    ).filter(
        (models.Movie.title.ilike(search_term)) |
        (models.Movie.director.ilike(search_term)) |
        (models.Movie.genre.contains([query]))
    ).all()

@router.get("/{movie_id}", response_model=MovieOut)
def get_movie_details(movie_id: int, db: Session = Depends(get_db)):
    movie = db.query(models.Movie).filter(
        models.Movie.id == movie_id,
        models.Movie.is_active == True
    ).first()

    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")

    return movie
