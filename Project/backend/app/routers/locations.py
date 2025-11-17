from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from ..db import models, schemas, database
from ..core import dependencies
from sqlalchemy import func

router = APIRouter(prefix="/api/locations", tags=["locations"])

# Dependency to verify superadmin
def get_superadmin(current_user: schemas.UserOut = Depends(dependencies.get_current_user)):
    if current_user.role != "superadmin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions. Superadmin access required."
        )
    return current_user

@router.post("/", response_model=schemas.LocationOut, dependencies=[Depends(get_superadmin)])
def create_location(location: schemas.LocationCreate, db: Session = Depends(database.get_db)):
    """Create a new location (SuperAdmin only)"""
    # Check if location already exists
    existing_location = db.query(models.Location).filter(
        models.Location.name == location.name,
        models.Location.state == location.state
    ).first()
    
    if existing_location:
        raise HTTPException(status_code=400, detail="Location already exists")
    
    db_location = models.Location(**location.dict())
    db.add(db_location)
    db.commit()
    db.refresh(db_location)
    return db_location

@router.get("/", response_model=List[schemas.LocationOut])
def get_locations(
    popular_only: bool = False,
    metro_only: bool = False,
    db: Session = Depends(database.get_db)
):
    """Get all locations with theater counts using SQL COUNT"""
    query = db.query(
        models.Location,
        func.count(models.Theatre.id).label('theater_count')
    ).outerjoin(
        models.Theatre, 
        models.Location.id == models.Theatre.location_id
    ).group_by(models.Location.id)
    
    if popular_only:
        query = query.filter(models.Location.is_popular == True)
    if metro_only:
        query = query.filter(models.Location.is_metro == True)
    
    results = query.order_by(models.Location.name).all()
    
    locations_out = []
    for location, theater_count in results:
        location_data = schemas.LocationOut(
            id=location.id,
            name=location.name,
            state=location.state,
            is_popular=location.is_popular,
            is_metro=location.is_metro,
            theaters_count=theater_count
        )
        locations_out.append(location_data)
    
    return locations_out    

@router.get("/popular", response_model=List[schemas.LocationOut])
def get_popular_locations(db: Session = Depends(database.get_db)):
    """Get popular locations for homepage (Public access)"""
    locations = db.query(models.Location).filter(
        models.Location.is_popular == True
    ).order_by(models.Location.name).all()
    
    # Update theater counts
    for location in locations:
        location.theaters_count = len(location.theatres)
    
    return locations

@router.get("/search", response_model=List[schemas.LocationOut])
def search_locations(
    q: str = Query(..., description="Search query for location name or state"),
    db: Session = Depends(database.get_db)
):
    """Search locations by name or state (Public access)"""
    if not q or len(q.strip()) < 2:
        return []
    
    search_query = f"%{q.strip()}%"
    locations = db.query(models.Location).filter(
        (models.Location.name.ilike(search_query)) |
        (models.Location.state.ilike(search_query))
    ).order_by(models.Location.name).all()
    
    # Update theater counts
    for location in locations:
        location.theaters_count = len(location.theatres)
    
    return locations

@router.get("/{location_id}", response_model=schemas.LocationOut)
def get_location(location_id: int, db: Session = Depends(database.get_db)):
    """Get specific location by ID (Public access)"""
    location = db.query(models.Location).filter(models.Location.id == location_id).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    
    location.theaters_count = len(location.theatres)
    return location

@router.put("/{location_id}", response_model=schemas.LocationOut, dependencies=[Depends(get_superadmin)])
def update_location(
    location_id: int, 
    location_update: schemas.LocationCreate,
    db: Session = Depends(database.get_db)
):
    """Update location details (SuperAdmin only)"""
    db_location = db.query(models.Location).filter(models.Location.id == location_id).first()
    if not db_location:
        raise HTTPException(status_code=404, detail="Location not found")
    
    # Update fields
    for field, value in location_update.dict().items():
        setattr(db_location, field, value)
    
    db.commit()
    db.refresh(db_location)
    return db_location

@router.delete("/{location_id}", dependencies=[Depends(get_superadmin)])
def delete_location(location_id: int, db: Session = Depends(database.get_db)):
    """Delete location (SuperAdmin only) - Only if no theaters exist"""
    location = db.query(models.Location).filter(models.Location.id == location_id).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    
    if location.theatres:
        raise HTTPException(
            status_code=400, 
            detail="Cannot delete location with existing theaters. Delete theaters first."
        )
    
    db.delete(location)
    db.commit()
    return {"message": "Location deleted successfully"}

def _get_location_with_theater_count(db: Session, location: models.Location) -> dict:
    """Helper function to convert location with theater count"""
    location_dict = {
        "id": location.id,
        "name": location.name,
        "state": location.state,
        "is_popular": location.is_popular,
        "is_metro": location.is_metro,
        "theaters_count": len(location.theatres)  # Count theaters from relationship
    }
    return location_dict

@router.get("/admin/stats", response_model=dict, dependencies=[Depends(get_superadmin)])
def get_location_stats(db: Session = Depends(database.get_db)):
    """Get location statistics for superadmin dashboard"""
    total_locations = db.query(models.Location).count()
    metro_locations = db.query(models.Location).filter(models.Location.is_metro == True).count()
    popular_locations = db.query(models.Location).filter(models.Location.is_popular == True).count()
    total_theaters = db.query(models.Theatre).count()
    
    # Locations with most theaters
    locations_with_counts = db.query(
        models.Location, 
        db.func.count(models.Theatre.id).label('theater_count')
    ).outerjoin(models.Theatre).group_by(models.Location.id).order_by(
        db.func.count(models.Theatre.id).desc()
    ).limit(10).all()
    
    top_locations = [
        {
            "id": loc.id,
            "name": loc.name,
            "state": loc.state,
            "theaters_count": theater_count
        }
        for loc, theater_count in locations_with_counts
    ]
    
    return {
        "total_locations": total_locations,
        "metro_locations": metro_locations,
        "popular_locations": popular_locations,
        "total_theaters": total_theaters,
        "top_locations": top_locations
    }