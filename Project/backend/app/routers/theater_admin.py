# theater_admin.py - COMPLETE UPDATED VERSION
from datetime import timedelta, datetime 
from fastapi import APIRouter, Depends, HTTPException, status 
from sqlalchemy import func, and_, or_
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
import re
from ..db import models, schemas, database
from .dependencies import get_current_theater_admin, get_current_user

router = APIRouter(
    prefix="/theater-admin",
    tags=["Theater Admin"]
)

get_db = database.get_db

# ------------------------------- THEATRE CRUD -------------------------------

@router.post("/theatres", response_model=schemas.TheatreOut)
def create_theatre(
    theatre: schemas.TheatreCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Check if location exists
        location = db.query(models.Location).filter(models.Location.id == theatre.location_id).first()
        if not location:
            raise HTTPException(status_code=404, detail="Location not found")

        # Check if theatre name already exists for this owner
        existing_theatre = db.query(models.Theatre).filter(
            models.Theatre.theatre_name == theatre.theatre_name,
            models.Theatre.owner_id == current_user.id
        ).first()
        if existing_theatre:
            raise HTTPException(status_code=400, detail="Theatre with this name already exists")

        # Create the theater
        new_theatre = models.Theatre(
            theatre_name=theatre.theatre_name,
            location_id=theatre.location_id,
            address=theatre.address,
            owner_id=current_user.id,
            amenities=theatre.amenities,
            map_link=theatre.map_link,
            government_id=theatre.government_id,
            gst_number=theatre.gst_number,
            is_approved="Pending"
        )
        
        db.add(new_theatre)
        db.commit()
        db.refresh(new_theatre)
        
        # Load relationships for response
        db.refresh(new_theatre)
        new_theatre = db.query(models.Theatre).options(
            joinedload(models.Theatre.location)
        ).filter(models.Theatre.id == new_theatre.id).first()
        
        return new_theatre
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating theatre: {str(e)}")

@router.get("/theatres", response_model=List[schemas.TheatreOut])
def get_my_theatres(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        theatres = db.query(models.Theatre).options(
            joinedload(models.Theatre.location)
        ).filter(
            models.Theatre.owner_id == current_user.id
        ).all()
        return theatres
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching theatres: {str(e)}")

@router.put("/theatres/{theatre_id}", response_model=schemas.TheatreOut)
def update_theatre(
    theatre_id: int,
    updated_data: schemas.TheatreUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        theatre = db.query(models.Theatre).options(
            joinedload(models.Theatre.location)
        ).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        
        if not theatre:
            raise HTTPException(status_code=404, detail="Theatre not found or not owned by you")

        # Update fields
        for attr, value in updated_data.dict(exclude_unset=True).items():
            setattr(theatre, attr, value)

        db.commit()
        db.refresh(theatre)
        return theatre
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error updating theatre: {str(e)}")

@router.delete("/theatres/{theatre_id}")
def delete_theatre(
    theatre_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        theatre = db.query(models.Theatre).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        
        if not theatre:
            raise HTTPException(status_code=404, detail="Theatre not found or not owned by you")

        db.delete(theatre)
        db.commit()
        return {"message": f"Theatre '{theatre.theatre_name}' deleted successfully"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error deleting theatre: {str(e)}")

# ------------------------------- SCREEN MANAGEMENT -------------------------------

@router.post("/theatres/{theatre_id}/screens", response_model=schemas.ScreenWithSeatsInfo)
def create_screen_with_seats(
    theatre_id: int,
    payload: schemas.ScreenWithSeatsCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify theatre ownership
        theatre = db.query(models.Theatre).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        if not theatre:
            raise HTTPException(status_code=403, detail="Unauthorized theatre access")

        # Check if screen name already exists in this theatre
        existing_screen = db.query(models.Screen).filter(
            models.Screen.theatre_id == theatre_id,
            models.Screen.screen_name == payload.screen_name
        ).first()
        if existing_screen:
            raise HTTPException(status_code=400, detail="Screen with this name already exists in this theatre")

        # Create screen
        new_screen = models.Screen(
            screen_name=payload.screen_name,
            theatre_id=theatre_id,
            rows=payload.rows,
            columns=payload.columns,
            screen_type=payload.screen_type,
            capacity=payload.rows * payload.columns,
            is_active=True
        )
        db.add(new_screen)
        db.flush()

        # Create seat categories and seats
        current_row_index = 0
        seats = []
        
        for cat in payload.categories:
            if current_row_index + cat.rows > payload.rows:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Category '{cat.name}' exceeds total rows. Available rows: {payload.rows - current_row_index}"
                )

            row_start = chr(65 + current_row_index)
            row_end = chr(65 + current_row_index + cat.rows - 1)
            
            # Create seat category
            new_category = models.SeatCategory(
                name=cat.name,
                price=cat.price,
                row_start=row_start,
                row_end=row_end,
                screen_id=new_screen.id,
                theatre_id=theatre_id
            )
            db.add(new_category)
            db.flush()

            # Create seats for this category
            for r_idx in range(ord(row_start), ord(row_end) + 1):
                row_letter = chr(r_idx)
                for col in range(1, payload.columns + 1):
                    seats.append(models.Seat(
                        screen_id=new_screen.id,
                        row=row_letter,
                        column=col,
                        seat_label=f"{row_letter}{col}",
                        seat_type_id=new_category.id,
                        is_active=True
                    ))
            
            current_row_index += cat.rows

        if current_row_index != payload.rows:
            raise HTTPException(
                status_code=400, 
                detail=f"Category rows ({current_row_index}) don't match total screen rows ({payload.rows})"
            )

        db.bulk_save_objects(seats)
        db.commit()
        
        # Refresh with relationships
        new_screen = db.query(models.Screen).options(
            joinedload(models.Screen.seat_categories).joinedload(models.SeatCategory.seats)
        ).filter(models.Screen.id == new_screen.id).first()

        # Build response
        categories_info = []
        for cat in new_screen.seat_categories:
            seats_info = [
                schemas.SeatInfo(
                    seat_label=s.seat_label,
                    row=s.row,
                    column=s.column,
                    category_name=cat.name
                ) for s in cat.seats
            ]
            categories_info.append(
                schemas.SeatCategoryInfo(
                    name=cat.name,
                    price=cat.price,
                    row_start=cat.row_start,
                    row_end=cat.row_end,
                    seats=seats_info
                )
            )

        return schemas.ScreenWithSeatsInfo(
            id=new_screen.id,
            screen_name=new_screen.screen_name,
            rows=new_screen.rows,
            columns=new_screen.columns,
            categories=categories_info
        )

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating screen: {str(e)}")

@router.get("/theatres/{theatre_id}/screens", response_model=List[schemas.ScreenWithSeatsInfo])
def get_screens_with_seats(
    theatre_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify theatre ownership
        theatre = db.query(models.Theatre).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        if not theatre:
            raise HTTPException(status_code=403, detail="Unauthorized theatre access")

        screens = db.query(models.Screen).options(
            joinedload(models.Screen.seat_categories).joinedload(models.SeatCategory.seats)
        ).filter(models.Screen.theatre_id == theatre_id).all()

        result = []
        for screen in screens:
            categories_info = []
            for cat in screen.seat_categories:
                seats_info = [
                    schemas.SeatInfo(
                        seat_label=s.seat_label,
                        row=s.row,
                        column=s.column,
                        category_name=cat.name
                    ) for s in cat.seats
                ]
                categories_info.append(
                    schemas.SeatCategoryInfo(
                        name=cat.name,
                        price=cat.price,
                        row_start=cat.row_start,
                        row_end=cat.row_end,
                        seats=seats_info
                    )
                )
            result.append(
                schemas.ScreenWithSeatsInfo(
                    id=screen.id,
                    screen_name=screen.screen_name,
                    rows=screen.rows,
                    columns=screen.columns,
                    categories=categories_info
                )
            )

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching screens: {str(e)}")

@router.put("/theatres/{theatre_id}/screens/{screen_id}", response_model=schemas.ScreenWithSeatsInfo)
def update_screen_with_seats(
    theatre_id: int,
    screen_id: int,
    payload: schemas.ScreenWithSeatsCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify theatre ownership
        theatre = db.query(models.Theatre).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        if not theatre:
            raise HTTPException(status_code=403, detail="Unauthorized theatre access")

        screen = db.query(models.Screen).filter(
            models.Screen.id == screen_id,
            models.Screen.theatre_id == theatre.id
        ).first()
        if not screen:
            raise HTTPException(status_code=404, detail="Screen not found")

        # Update screen
        screen.screen_name = payload.screen_name
        screen.rows = payload.rows
        screen.columns = payload.columns
        screen.screen_type = payload.screen_type
        screen.capacity = payload.rows * payload.columns

        # Delete old categories & seats
        db.query(models.Seat).filter(models.Seat.screen_id == screen.id).delete()
        db.query(models.SeatCategory).filter(models.SeatCategory.screen_id == screen.id).delete()

        # Re-create categories & seats
        current_row_index = 0
        seats = []
        for cat in payload.categories:
            row_start = chr(65 + current_row_index)
            row_end = chr(65 + current_row_index + cat.rows - 1)
            current_row_index += cat.rows

            new_category = models.SeatCategory(
                name=cat.name,
                price=cat.price,
                row_start=row_start,
                row_end=row_end,
                screen_id=screen.id,
                theatre_id=theatre.id
            )
            db.add(new_category)
            db.flush()

            for r_idx in range(ord(row_start), ord(row_end) + 1):
                row_letter = chr(r_idx)
                for col in range(1, payload.columns + 1):
                    seats.append(models.Seat(
                        screen_id=screen.id,
                        row=row_letter,
                        column=col,
                        seat_label=f"{row_letter}{col}",
                        seat_type_id=new_category.id,
                        is_active=True
                    ))
        db.bulk_save_objects(seats)
        db.commit()
        
        # Refresh with relationships
        screen = db.query(models.Screen).options(
            joinedload(models.Screen.seat_categories).joinedload(models.SeatCategory.seats)
        ).filter(models.Screen.id == screen.id).first()

        # Build response
        categories_info = []
        for cat in screen.seat_categories:
            seats_info = [
                schemas.SeatInfo(
                    seat_label=s.seat_label,
                    row=s.row,
                    column=s.column,
                    category_name=cat.name
                ) for s in cat.seats
            ]
            categories_info.append(
                schemas.SeatCategoryInfo(
                    name=cat.name,
                    price=cat.price,
                    row_start=cat.row_start,
                    row_end=cat.row_end,
                    seats=seats_info
                )
            )

        return schemas.ScreenWithSeatsInfo(
            id=screen.id,
            screen_name=screen.screen_name,
            rows=screen.rows,
            columns=screen.columns,
            categories=categories_info
        )

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error updating screen: {str(e)}")

@router.delete("/theatres/{theatre_id}/screens/{screen_id}")
def delete_screen(
    theatre_id: int,
    screen_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify theatre ownership
        theatre = db.query(models.Theatre).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        if not theatre:
            raise HTTPException(status_code=403, detail="Unauthorized theatre access")

        screen = db.query(models.Screen).filter(
            models.Screen.id == screen_id,
            models.Screen.theatre_id == theatre.id
        ).first()
        if not screen:
            raise HTTPException(status_code=404, detail="Screen not found")

        db.delete(screen)
        db.commit()
        return {"message": f"Screen '{screen.screen_name}' and all associated seats/categories deleted successfully"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error deleting screen: {str(e)}")

# ------------------------------- SHOW MANAGEMENT -------------------------------

@router.post("/shows/bulk", response_model=List[schemas.ShowResponse])
def create_shows(
    payload: schemas.ShowScheduleRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify screen ownership AND that it belongs to the specified theatre
        screen = db.query(models.Screen).join(models.Theatre).filter(
            models.Screen.id == payload.screen_id,
            models.Theatre.owner_id == current_user.id,
            models.Theatre.id == payload.theatre_id
        ).first()
        if not screen:
            raise HTTPException(status_code=403, detail="Unauthorized or invalid screen")

        # Verify movie exists and is active
        movie = db.query(models.Movie).filter(
            models.Movie.id == payload.movie_id,
            models.Movie.is_active == True
        ).first()
        if not movie:
            raise HTTPException(status_code=404, detail="Movie not found or inactive")

        # Check screen format support
        if payload.format not in screen.screen_type:
            raise HTTPException(
                status_code=400, 
                detail=f"Screen doesn't support {payload.format} format. Supported: {screen.screen_type}"
            )

        # Generate dates for the schedule
        current_date = payload.start_date
        dates_to_schedule = []
        
        while current_date <= payload.end_date:
            dates_to_schedule.append(current_date)
            current_date += timedelta(days=1)

        # Check for existing show conflicts
        existing_shows = db.query(models.Show).filter(
            models.Show.screen_id == payload.screen_id,
            models.Show.date.in_(dates_to_schedule)
        ).all()

        shows_to_create = []
        
        for schedule_date in dates_to_schedule:
            # Check time conflicts for this date
            conflicting_show = None
            for existing_show in existing_shows:
                if existing_show.date == schedule_date:
                    if not (payload.end_time <= existing_show.start_time or payload.start_time >= existing_show.end_time):
                        conflicting_show = existing_show
                        break
            
            if conflicting_show:
                raise HTTPException(
                    status_code=400,
                    detail=f"Time conflict with existing show ID {conflicting_show.id} on {schedule_date}"
                )

            # Create show
            shows_to_create.append(models.Show(
                screen_id=payload.screen_id,
                movie_id=payload.movie_id,
                theatre_id=payload.theatre_id,
                start_time=payload.start_time,
                end_time=payload.end_time,
                date=schedule_date,
                format=payload.format,
                price=payload.price,
                available_seats=screen.capacity,
                is_active=True
            ))

        db.bulk_save_objects(shows_to_create)
        db.commit()

        # Return created shows with relationships
        created_shows = db.query(models.Show).options(
            joinedload(models.Show.movie),
            joinedload(models.Show.screen),
            joinedload(models.Show.theatre)
        ).filter(
            models.Show.screen_id == payload.screen_id,
            models.Show.movie_id == payload.movie_id,
            models.Show.date.between(payload.start_date, payload.end_date)
        ).all()

        return created_shows

    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating shows: {str(e)}")

@router.get("/shows", response_model=List[schemas.ShowResponse])
def get_shows(
    screen_id: Optional[int] = None,
    movie_id: Optional[int] = None,
    theatre_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        query = db.query(models.Show).join(models.Screen).join(models.Theatre).options(
            joinedload(models.Show.movie),
            joinedload(models.Show.screen),
            joinedload(models.Show.theatre)
        ).filter(
            models.Theatre.owner_id == current_user.id
        )
        
        if screen_id:
            query = query.filter(models.Show.screen_id == screen_id)
        if movie_id:
            query = query.filter(models.Show.movie_id == movie_id)
        if theatre_id:
            query = query.filter(models.Theatre.id == theatre_id)

        return query.order_by(models.Show.date, models.Show.start_time).all()
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching shows: {str(e)}")

@router.put("/shows/{show_id}", response_model=schemas.ShowResponse)
def update_single_show(
    show_id: int,
    payload: schemas.ShowUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify show ownership
        show = db.query(models.Show).join(models.Screen).join(models.Theatre).options(
            joinedload(models.Show.movie),
            joinedload(models.Show.screen),
            joinedload(models.Show.theatre)
        ).filter(
            models.Show.id == show_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        
        if not show:
            raise HTTPException(status_code=404, detail="Show not found or unauthorized")

        # Update fields
        update_data = payload.dict(exclude_unset=True)
        for attr, value in update_data.items():
            setattr(show, attr, value)

        db.commit()
        db.refresh(show)
        return show
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error updating show: {str(e)}")

@router.delete("/shows/{show_id}")
def delete_show(
    show_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify show ownership
        show = db.query(models.Show).join(models.Screen).join(models.Theatre).filter(
            models.Show.id == show_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        
        if not show:
            raise HTTPException(status_code=404, detail="Show not found or unauthorized")

        db.delete(show)
        db.commit()
        return {"message": f"Show {show_id} deleted successfully"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error deleting show: {str(e)}")

# ------------------------------- DASHBOARD -------------------------------

@router.get("/{theatre_id}/dashboard")
async def get_theatre_dashboard(
    theatre_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_theater_admin)
):
    try:
        # Verify theatre ownership
        theatre = db.query(models.Theatre).filter(
            models.Theatre.id == theatre_id,
            models.Theatre.owner_id == current_user.id
        ).first()
        if not theatre:
            raise HTTPException(status_code=403, detail="Not authorized to access this theatre")

        # Total bookings
        total_bookings = db.query(models.Booking).join(models.Show).filter(
            models.Show.theatre_id == theatre_id
        ).count()
        
        # Total revenue
        revenue_result = db.query(func.sum(models.Booking.total_amount)).join(models.Show).filter(
            models.Show.theatre_id == theatre_id,
            models.Booking.status == "booked"
        ).scalar()
        total_revenue = revenue_result or 0
        
        # Upcoming shows (today and future)
        upcoming_shows = db.query(models.Show).filter(
            models.Show.theatre_id == theatre_id,
            models.Show.date >= datetime.now().date(),
            models.Show.is_active == True
        ).count()
        
        # Total screens
        total_screens = db.query(models.Screen).filter(
            models.Screen.theatre_id == theatre_id,
            models.Screen.is_active == True
        ).count()

        # Recent bookings (last 7 days)
        recent_bookings = db.query(models.Booking).join(models.Show).filter(
            models.Show.theatre_id == theatre_id,
            models.Booking.booking_time >= datetime.now() - timedelta(days=7)
        ).count()

        return {
            "totalBookings": total_bookings,
            "revenue": float(total_revenue),
            "upcomingShows": upcoming_shows,
            "totalScreens": total_screens,
            "recentBookings": recent_bookings,
            "theaterName": theatre.theatre_name,
            "status": theatre.is_approved
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching dashboard data: {str(e)}")