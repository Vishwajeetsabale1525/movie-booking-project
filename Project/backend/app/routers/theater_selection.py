from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, timedelta
from ..db import models, schemas, database

router = APIRouter(
    prefix="/api/theaters",
    tags=["Theater Selection"]
)

get_db = database.get_db

@router.get("/location/{location_id}/movie/{movie_id}", response_model=schemas.TheaterSelectionResponse)
def get_theaters_for_movie(
    location_id: int,
    movie_id: int,
    date: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    print(f"🔍 DEBUG: Starting query - location_id: {location_id}, movie_id: {movie_id}, date: {date}")
    
    # Get movie details
    movie = db.query(models.Movie).filter(models.Movie.id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found")
    print(f"✅ DEBUG: Movie found: {movie.title}")

    # Get location
    location = db.query(models.Location).filter(models.Location.id == location_id).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    print(f"✅ DEBUG: Location found: {location.name}")

    # Handle date filtering
    if date:
        try:
            filter_date = datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    else:
        filter_date = datetime.now().date()
    
    print(f"📅 DEBUG: Using filter date: {filter_date}")
    
    # FIXED: Theater approval - use string "True" (as per your model)
    theaters = db.query(models.Theatre).filter(
        models.Theatre.location_id == location_id,
        models.Theatre.is_approved == "True"  # Using string "True" as per your model
    ).options(joinedload(models.Theatre.location)).all()

    print(f"🎭 DEBUG: Found {len(theaters)} theaters in location {location_id}")
    
    # Debug: Print all theaters found
    for theater in theaters:
        print(f"   - Theater: {theater.theatre_name} (ID: {theater.id}, Approved: {theater.is_approved})")
    
    # Use the filter date for shows query
    start_date = filter_date
    end_date = start_date + timedelta(days=7)
    
    print(f"🔍 DEBUG: Looking for shows between {start_date} and {end_date}")
    
    theaters_with_shows = []
    for theater in theaters:
        print(f"🎬 DEBUG: Checking theater '{theater.theatre_name}' for shows...")
        
        # Get all shows for this theater and movie with screen information
        shows = db.query(models.Show).join(models.Screen).options(joinedload(models.Show.screen)).filter(
            models.Show.movie_id == movie_id,
            models.Show.theatre_id == theater.id,
            models.Show.date >= start_date,
            models.Show.date <= end_date,
            models.Show.is_active == True
        ).all()

        print(f"   📺 Found {len(shows)} shows for this theater")
        
        # Show debug info for each show
        for show in shows:
            screen_name = show.screen.screen_name if show.screen else f"Screen {show.screen_id}"
            print(f"      Show ID: {show.id}, Date: {show.date}, Time: {show.start_time}, Screen: {screen_name}")
        
        # Transform shows data
        show_data = []
        for show in shows:
            # Calculate available seats
            total_seats = db.query(models.Seat).filter(
                models.Seat.screen_id == show.screen_id,
                models.Seat.is_active == True
            ).count()
            
            booked_seats = db.query(models.ShowSeat).filter(
                models.ShowSeat.show_id == show.id,
                models.ShowSeat.is_booked == True
            ).count()
            
            available_seats = total_seats - booked_seats
            
            # Get screen name
            screen_name = show.screen.screen_name if show.screen else f"Screen {show.screen_id}"
            
            show_data.append(schemas.ShowTimeOut(
                id=show.id,
                start_time=show.start_time,
                end_time=show.end_time,
                date=show.date,
                format=show.format or "2D",  # Default format
                price=show.price or 200.0,   # Default price
                available_seats=available_seats,
                screen_id=show.screen_id,
                screen_name=screen_name
            ))

        # Only include theaters that have shows for this movie
        if show_data:
            location_name = theater.location.name if theater.location else "Unknown Location"
            
            # Add default amenities if none exist
            amenities = theater.amenities or []
            if not amenities:
                # Add some default amenities based on theater type
                amenities = ["parking", "food", "wifi"]
            
            theaters_with_shows.append(schemas.TheaterWithShowsOut(
                id=theater.id,
                theatre_name=theater.theatre_name,
                location=location_name,
                # Add default values for frontend expectations
                distance=0,  # Default distance
                rating=4.0,  # Default rating
                review_count=100,  # Default review count
                amenities=amenities,
                map_link=theater.map_link or f"https://maps.google.com/?q={location_name}",
                shows=show_data
            ))
            print(f"✅ ADDED theater '{theater.theatre_name}' with {len(show_data)} shows")
        else:
            print(f"❌ SKIPPED theater '{theater.theatre_name}' - no shows found")

    print(f"🎯 DEBUG: Final result - {len(theaters_with_shows)} theaters with shows")
    
    # Generate date options for next 7 days
    date_options = [start_date + timedelta(days=i) for i in range(7)]

    return schemas.TheaterSelectionResponse(
    movie=schemas.MovieOut(
        id=movie.id,
        title=movie.title,
        poster_url=movie.poster_url,
        description=movie.description,
        full_description=movie.full_description,
        duration=movie.duration,
        language=movie.language,
        genre=movie.genre,
        director=movie.director,
        cast=movie.cast,
        crew=movie.crew,
        rating=movie.rating,
        backdrop_url=movie.backdrop_url,
        trailer_url=movie.trailer_url,
        release_date=movie.release_date,
        is_upcoming=movie.is_upcoming,
        is_active=movie.is_active,
        budget=movie.budget,
        age_rating=movie.age_rating,
        created_at=movie.created_at,
        updated_at=movie.updated_at,
        reviews=movie.reviews
    ),
    theaters=theaters_with_shows,
    date_options=date_options
)


@router.get("/{theater_id}/screens", response_model=List[schemas.ScreenWithShowsOut])
def get_theater_screens_with_shows(
    theater_id: int,
    movie_id: Optional[int] = Query(None),
    date: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Get all screens for a theater with their shows (optionally filtered by movie and date)"""
    print(f"🔍 DEBUG: Getting screens for theater {theater_id}, movie: {movie_id}, date: {date}")
    
    # Verify theater exists
    theater = db.query(models.Theatre).filter(models.Theatre.id == theater_id).first()
    if not theater:
        raise HTTPException(status_code=404, detail="Theater not found")
    
    # Handle date filtering
    if date:
        try:
            filter_date = datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    else:
        filter_date = datetime.now().date()
    
    # Get all screens for this theater
    screens = db.query(models.Screen).filter(
        models.Screen.theatre_id == theater_id,
        models.Screen.is_active == True
    ).options(joinedload(models.Screen.shows)).all()
    
    print(f"📺 DEBUG: Found {len(screens)} screens for theater {theater_id}")
    
    screens_with_shows = []
    for screen in screens:
        print(f"   Checking screen: {screen.screen_name} (ID: {screen.id})")
        
        # Get shows for this screen
        show_query = db.query(models.Show).filter(
            models.Show.screen_id == screen.id,
            models.Show.date == filter_date,
            models.Show.is_active == True
        )
        
        # Filter by movie if provided
        if movie_id:
            show_query = show_query.filter(models.Show.movie_id == movie_id)
        
        shows = show_query.all()
        print(f"      Found {len(shows)} shows for this screen")
        
        # Transform show data
        show_data = []
        for show in shows:
            # Calculate available seats
            total_seats = db.query(models.Seat).filter(
                models.Seat.screen_id == screen.id,
                models.Seat.is_active == True
            ).count()
            
            booked_seats = db.query(models.ShowSeat).filter(
                models.ShowSeat.show_id == show.id,
                models.ShowSeat.is_booked == True
            ).count()
            
            available_seats = total_seats - booked_seats
            
            show_data.append(schemas.ShowTimeOut(
                id=show.id,
                start_time=show.start_time,
                end_time=show.end_time,
                date=show.date,
                format=show.format or "2D",
                price=show.price or 200.0,
                available_seats=available_seats,
                screen_id=screen.id,
                screen_name=screen.screen_name
            ))
        
        # FIX: Calculate capacity from rows and columns
        capacity = (screen.rows * screen.columns) if screen.rows and screen.columns else 100
        
        screens_with_shows.append(schemas.ScreenWithShowsOut(
            id=screen.id,
            screen_name=screen.screen_name,
            theatre_id=screen.theatre_id,
            capacity=capacity,  # Use calculated capacity
            shows=show_data
        ))
    
    return screens_with_shows

@router.get("/{theater_id}/shows", response_model=List[schemas.ShowDetailOut])
def get_theater_shows(
    theater_id: int,
    movie_id: Optional[int] = Query(None),
    date: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Get all shows for a theater (optionally filtered by movie and date)"""
    print(f"🔍 DEBUG: Getting shows for theater {theater_id}, movie: {movie_id}, date: {date}")
    
    # Verify theater exists
    theater = db.query(models.Theatre).filter(models.Theatre.id == theater_id).first()
    if not theater:
        raise HTTPException(status_code=404, detail="Theater not found")
    
    # Handle date filtering
    if date:
        try:
            filter_date = datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    else:
        filter_date = datetime.now().date()
    
    # Build query
    query = db.query(models.Show).join(models.Screen).options(joinedload(models.Show.screen)).filter(
        models.Show.theatre_id == theater_id,
        models.Show.date == filter_date,
        models.Show.is_active == True
    )
    
    # Filter by movie if provided
    if movie_id:
        query = query.filter(models.Show.movie_id == movie_id)
    
    shows = query.all()
    print(f"🎬 DEBUG: Found {len(shows)} shows for theater {theater_id}")
    
    show_details = []
    for show in shows:
        # Calculate available seats
        total_seats = db.query(models.Seat).filter(
            models.Seat.screen_id == show.screen_id,
            models.Seat.is_active == True
        ).count()
        
        booked_seats = db.query(models.ShowSeat).filter(
            models.ShowSeat.show_id == show.id,
            models.ShowSeat.is_booked == True
        ).count()
        
        available_seats = total_seats - booked_seats
        
        # Get movie details
        movie = db.query(models.Movie).filter(models.Movie.id == show.movie_id).first()
        
        show_details.append(schemas.ShowDetailOut(
            id=show.id,
            start_time=show.start_time,
            end_time=show.end_time,
            date=show.date,
            format=show.format or "2D",
            price=show.price or 200.0,
            available_seats=available_seats,
            screen_id=show.screen_id,
            screen_name=show.screen.screen_name if show.screen else f"Screen {show.screen_id}",
            movie=schemas.MovieOut(
                id=movie.id,
                title=movie.title,
                poster_url=movie.poster_url or "/default-poster.jpg",
                rating=movie.rating or "U/A",
                duration=movie.duration or "120 min",
                genre=movie.genre or "Action"
            ) if movie else None
        ))
    
    return show_details

@router.get("/{theater_id}", response_model=schemas.TheatreOut)
def get_theater_by_id(theater_id: int, db: Session = Depends(get_db)):
    """Get theater by ID with full details"""
    theater = db.query(models.Theatre).filter(models.Theatre.id == theater_id).first()
    if not theater:
        raise HTTPException(status_code=404, detail="Theater not found")
    return theater

@router.get("/", response_model=List[schemas.TheatreOut])
def get_all_theaters(
    location_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    """Get all theaters, optionally filtered by location"""
    query = db.query(models.Theatre)
    if location_id:
        query = query.filter(models.Theatre.location_id == location_id)
    
    theaters = query.all()
    return theaters

@router.get("/locations", response_model=List[schemas.LocationOut])
def get_all_locations(db: Session = Depends(get_db)):
    """Get all locations"""
    locations = db.query(models.Location).all()
    # Calculate theater counts for each location
    for location in locations:
        location.theaters_count = len(location.theatres)
    return locations

@router.get("/locations/popular", response_model=List[schemas.LocationOut])
def get_popular_locations(db: Session = Depends(get_db)):
    """Get popular locations"""
    locations = db.query(models.Location).filter(models.Location.is_popular == True).all()
    # Calculate theater counts for each location
    for location in locations:
        location.theaters_count = len(location.theatres)
    return locations