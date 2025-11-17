from enum import Enum
from pydantic import BaseModel, EmailStr, Field, computed_field, field_validator, FieldValidationInfo, model_validator, model_validator 
from typing import List, Optional, Dict, Any
from datetime import datetime, date, time
from datetime import date as dt_date
import re

# -------------------------------
# GENRE ENUM - Fixed list of genres
# -------------------------------
class GenreEnum(str, Enum):
    ACTION = "Action"
    ADVENTURE = "Adventure"
    SCI_FI = "Sci-Fi"
    FANTASY = "Fantasy"
    THRILLER = "Thriller"
    CRIME = "Crime"
    ANIMATION = "Animation"
    COMEDY = "Comedy"
    FAMILY = "Family"
    SUPERHERO = "Superhero"
    BIOGRAPHY = "Biography"
    DRAMA = "Drama"
    HISTORY = "History"
    ROMANCE = "Romance"
    HORROR = "Horror"
    MYSTERY = "Mystery"
    MUSICAL = "Musical"
    WESTERN = "Western"

# -------------------------------
# REVIEW TYPE ENUM - ADD THIS
# -------------------------------
class ReviewType(str, Enum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    NEUTRAL = "neutral" 
# -------------------------------
# USER SCHEMAS
# -------------------------------
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    mobile_number: str
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    mobile_number: str
    role: str
    is_verified: str
    is_approved: str

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    mobile_number: Optional[str] = None
    password: Optional[str] = None

    class Config:
        from_attributes = True

class AdminApproval(BaseModel):
    user_id: int
    approve: bool

# -------------------------------
# ADMIN SCHEMAS
# -------------------------------
class AdminCreate(BaseModel):
    name: str
    email: EmailStr
    mobile_number: str
    password: str

    class Config:
        from_attributes = True

class AdminUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    mobile_number: Optional[str] = None
    password: Optional[str] = None

    class Config:
        from_attributes = True

# -------------------------------
# OTP SCHEMAS
# -------------------------------
class OTPRequest(BaseModel):
    email: EmailStr

class OTPVerify(BaseModel):
    email: EmailStr
    otp: str

# -------------------------------
# LOGIN SCHEMAS
# -------------------------------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

# -------------------------------
# MOVIE SCHEMAS - UPDATED
# -------------------------------
class CastMember(BaseModel):
    id: int
    name: str
    character: str
    image: str

    class Config:
        from_attributes = True

class CrewMember(BaseModel):
    name: str
    role: str

    class Config:
        from_attributes = True

# -------------------------------
# REVIEW SCHEMAS - UPDATED
# -------------------------------
class ReviewBase(BaseModel):
    id: int
    user_id: int
    username: str
    # REMOVE: rating: int
    comment: str
    review_type: ReviewType
    date: date

    class Config:
        from_attributes = True

class ReviewCreate(BaseModel):
    movie_id: int
    comment: str 


class ReviewOut(BaseModel):
    id: int
    user_id: int
    movie_id: int
    username: str
    comment: str
    review_type: ReviewType
    date: date

    class Config:
        from_attributes = True

# -------------------------------
# REVIEW STATS SCHEMAS - ADD THESE
# -------------------------------
class ReviewStats(BaseModel):
    total_reviews: int
    positive_reviews: int
    negative_reviews: int
    neutral_reviews: int

class MovieReviewsResponse(BaseModel):
    stats: ReviewStats
    positive_reviews: List[ReviewOut]
    negative_reviews: List[ReviewOut]
    neutral_reviews: List[ReviewOut]  
    user_review: Optional[ReviewOut] = None

    class Config:
        from_attributes = True

class MovieCreate(BaseModel):
    title: str
    description: Optional[str] = None
    full_description: Optional[str] = None
    duration: str  # Changed from Integer to String for "2h 30m" format
    language: str
    genre: List[GenreEnum]  # Using Enum list for validation
    director: Optional[str] = None
    cast: List[Dict[str, Any]] = []  # Store cast as list of objects
    crew: List[Dict[str, Any]] = []  # Store crew as list of objects
    rating: Optional[float] = None
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None  # New field for backdrop image
    trailer_url: Optional[str] = None
    release_date: Optional[date] = None
    is_upcoming: Optional[bool] = False
    is_active: bool = True
    budget: Optional[str] = None  # New field
    box_office: Optional[str] = None  # New field
    age_rating: Optional[str] = None  # New field

    @field_validator('genre')
    def validate_genre(cls, v):
        if not v:
            raise ValueError("At least one genre must be selected")
        return v

class MovieOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    full_description: Optional[str] = None
    duration: str
    language: str
    genre: List[str]
    director: Optional[str] = None
    cast: List[Dict[str, Any]] = []
    crew: List[Dict[str, Any]] = []
    rating: Optional[float] = None
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    trailer_url: Optional[str] = None
    release_date: Optional[date] = None
    is_upcoming: Optional[bool] = False
    is_active: bool = True
    budget: Optional[str] = None
    age_rating: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    reviews: List[ReviewBase] = []

    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat() if v else None,
            date: lambda v: v.isoformat() if v else None,
            time: lambda v: v.strftime("%H:%M:%S") if v else None
        }

# -------------------------------
# LOCATION SCHEMAS - NEW
# -------------------------------
class LocationBase(BaseModel):
    name: str
    state: str
    # Removed image_url

class LocationCreate(LocationBase):
    is_popular: bool = False
    is_metro: bool = False

class LocationOut(LocationBase):
    id: int
    is_popular: bool
    is_metro: bool
    theaters_count: int = 0  # ✅ Change to regular field

    class Config:
        from_attributes = True
        
# THEATRE SCHEMAS - UPDATED
# -------------------------------
class TheatreBase(BaseModel):
    theatre_name: str
    location_id: int
    address: str
    # rating: float
    # review_count: int
    amenities: List[str] = []
    map_link: Optional[str] = None

class TheatreCreate(BaseModel):
    theatre_name: str
    location_id: int
    address: str
    # rating: float = 0.0
    # review_count: int = 0
    amenities: List[str] = []
    map_link: Optional[str] = None
    user_name: str
    email: EmailStr
    mobile_number: str
    password: str
    government_id: str
    gst_number: str

class TheatreOut(BaseModel):
    id: int
    theatre_name: str
    location_id: int
    address: str
    # rating: float
    # review_count: int
    amenities: List[str]
    map_link: Optional[str] = None
    owner_id: int
    location: LocationOut
    government_id: Optional[str] = None
    gst_number: Optional[str] = None
    is_approved: str

    class Config:
        from_attributes = True

class TheatreUpdate(BaseModel):
    theatre_name: Optional[str] = None
    location_id: Optional[int] = None
    address: Optional[str] = None
    rating: Optional[float] = None
    amenities: Optional[List[str]] = None
    map_link: Optional[str] = None

class DeleteTheatre(BaseModel):
    message: str

# -------------------------------
# THEATER SELECTION SCHEMAS - NEW
# -------------------------------

class ShowTimeOut(BaseModel):
    id: int
    start_time: time
    end_time: time
    date: date
    format: str
    price: float
    available_seats: int
    screen_id: int
    screen_name: str

    class Config:
        from_attributes = True
        json_encoders = {
            time: lambda v: v.strftime("%I:%M %p") if v else None,
            date: lambda v: v.isoformat() if v else None
        }
        
class TheaterWithShowsOut(BaseModel):
    id: int
    theatre_name: str
    location: str 
    # rating: float
    # review_count: int
    amenities: List[str]
    map_link: Optional[str] = None
    shows: List[ShowTimeOut] = []

    class Config:
        from_attributes = True

class TheaterSelectionResponse(BaseModel):
    movie: MovieOut
    theaters: List[TheaterWithShowsOut]
    date_options: List[date]

    class Config:
        from_attributes = True
# -------------------------------
# SCREEN SCHEMAS
# -------------------------------
class ScreenBase(BaseModel):
    screen_name: str
    rows: int
    columns: int
    screen_type: List[str]  # List of supported formats

class ScreenCreate(ScreenBase):
    theatre_id: int

class ScreenUpdate(BaseModel):
    screen_name: Optional[str] = None
    rows: Optional[int] = None
    columns: Optional[int] = None


# -------------------------------
# SEAT CATEGORY SCHEMAS
# -------------------------------
class SeatCategoryBase(BaseModel):
    name: str
    price: float
    row_start: str
    row_end: str
    screen_id: int

class SeatCategoryCreate(SeatCategoryBase):
    pass

class SeatCategoryUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    row_start: Optional[str] = None
    row_end: Optional[str] = None

class SeatCategoryResponse(SeatCategoryBase):
    id: int

    class Config:
        from_attributes = True

# -------------------------------
# SEAT CATEGORY ALLOCATION (for bulk create/update)
# -------------------------------
class SeatCategoryAllocation(BaseModel):
    name: str
    price: float = Field(gt=0, description="Price must be positive")
    rows: int = Field(gt=0, description="Rows must be positive")

    @field_validator('price')
    def validate_price(cls, v):
        if v <= 0:
            raise ValueError("Price must be greater than 0")
        return round(v, 2)

# -------------------------------
# SCREEN CREATE/UPDATE WITH CATEGORIES
# -------------------------------
# In your schemas.py - Fix ScreenWithSeatsCreate
class ScreenWithSeatsCreate(BaseModel):
    screen_name: str
    rows: int = Field(gt=0, le=26, description="Rows must be between 1 and 26")
    columns: int = Field(gt=0, le=50, description="Columns must be between 1 and 50")
    screen_type: List[str] = ["2D"]
    categories: List[SeatCategoryAllocation]

    @field_validator('categories')
    def validate_categories(cls, v, values):
        if not v:
            raise ValueError("At least one category must be defined")
        
        total_rows = values.data.get('rows', 0)
        category_rows = sum(cat.rows for cat in v)
        
        if category_rows > total_rows:
            raise ValueError(f"Total category rows ({category_rows}) exceeds screen rows ({total_rows})")
        
        return v


class ScreenResponse(BaseModel):
    id: int
    screen_name: str
    rows: int
    columns: int
    screen_type: List[str]
    theatre_id: int

    class Config:
        from_attributes = True

# -------------------------------
# SEAT SCHEMAS
# -------------------------------
class SeatBase(BaseModel):
    id: int
    row: str
    number: int
    category: str
    is_available: bool
    is_locked: bool
    locked_by: Optional[str] = None

class SeatResponse(BaseModel):
    id: int
    seat_label: str
    row: str
    column: int
    category: str
    price: float
    is_booked: bool
    is_locked: bool
    locked_by: Optional[str]
    lock_expires_at: Optional[datetime]

    class Config:
        from_attributes = True


# Update the existing SeatResponse to include locking info
class EnhancedSeatLayout(BaseModel):
    row_label: str
    seats: List[SeatResponse]

class ShowSeatsEnhancedResponse(BaseModel):
    show: Dict[str, Any]
    screen: Dict[str, Any]
    seat_layout: List[EnhancedSeatLayout]
    categories: List[Dict[str, Any]]

    class Config:
        from_attributes = True


class SeatLockRequest(BaseModel):
    seat_id: int
    user_session: str

class SeatUnlockRequest(BaseModel):
    seat_id: int
    user_session: str

class SeatBookRequest(BaseModel):
    seat_ids: List[int]
    user_id: int
    user_session: str

class WebSocketMessage(BaseModel):
    type: str  # 'seat_locked', 'seat_unlocked', 'seat_booked', 'initial_state', 'error'
    data: Optional[Dict[str, Any]] = None
    message: Optional[str] = None

class SeatLockStatus(BaseModel):
    seat_id: int
    is_locked: bool
    locked_by: Optional[str] = None
    lock_expires_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ReservationResponse(BaseModel):
    id: int
    seat_id: int
    user_id: int
    booking_reference: str
    status: str
    created_at: datetime
    expires_at: Optional[datetime]
    
    class Config:
        from_attributes = True

# -------------------------------
# SEAT CATEGORY WITH SEATS (for GET)
# -------------------------------
class SeatInfo(BaseModel):
    seat_label: str
    row: str
    column: int
    category_name: str

    class Config:
        from_attributes = True
        
class SeatOut(BaseModel):
    id: int
    seat_label: str
    row: str
    column: int
    category: str
    price: float
    is_booked: bool

    class Config:
        from_attributes = True


class SeatCategoryInfo(BaseModel):
    name: str
    price: float
    row_start: str
    row_end: str
    seats: List[SeatInfo]

    class Config:
        from_attributes = True

class ScreenWithSeatsInfo(BaseModel):
    id: int
    screen_name: str
    rows: int
    columns: int
    categories: List[SeatCategoryInfo]

    class Config:
        from_attributes = True

# -------------------------------
# SHOW SCHEMAS - UPDATED
# -------------------------------
class ShowBase(BaseModel):
    screen_id: int
    movie_id: int
    theatre_id: int  # ADD THIS - it's required in your model
    start_time: time
    end_time: time
    date: date
    format: str  # 2D, 3D, IMAX, 4DX
    price: float  # Base price for this show
    available_seats: int  # Available seats count

    @field_validator("start_time", "end_time", mode="before")
    def parse_time(cls, value):
        if isinstance(value, str):
            # Try multiple time formats to be more flexible
            formats_to_try = [
                "%H:%M:%S",    # 14:30:00
                "%H:%M",       # 14:30
                "%I:%M %p",    # 02:30 PM
                "%I:%M%p"      # 02:30PM
            ]
            for fmt in formats_to_try:
                try:
                    return datetime.strptime(value.strip().upper(), fmt).time()
                except ValueError:
                    continue
            # If none work, try to parse just hours and minutes
            try:
                # Extract just HH:MM part
                time_part = value.split(':')
                if len(time_part) >= 2:
                    hours = int(time_part[0])
                    minutes = int(time_part[1])
                    if 0 <= hours <= 23 and 0 <= minutes <= 59:
                        return time(hour=hours, minute=minutes)
            except (ValueError, IndexError):
                pass
            raise ValueError(f"Invalid time format: {value}. Use 'HH:MM' or 'HH:MM:SS'")
        return value

    @field_validator("end_time")
    def validate_times(cls, v, info: FieldValidationInfo):
        # FIXED: Use info.data to access the values dictionary
        if info.data and "start_time" in info.data and v and info.data["start_time"]:
            if v <= info.data["start_time"]:
                raise ValueError("end_time must be after start_time")
        return v
    
class ShowUpdate(BaseModel):
    screen_id: Optional[int] = None
    movie_id: Optional[int] = None
    theatre_id: Optional[int] = None  # ADD THIS
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    date: Optional[dt_date] = None
    format: Optional[str] = None
    price: Optional[float] = None
    available_seats: Optional[int] = None

class ShowResponse(BaseModel):
    id: int
    screen_id: int
    movie_id: int
    theatre_id: int  # ADD THIS
    start_time: time
    end_time: time
    date: date
    format: str
    price: float
    available_seats: int
    is_active: bool = True  # ADD THIS
    movie: Optional[MovieOut] = None
    screen: Optional[ScreenResponse] = None
    theatre: Optional[TheatreOut] = None  # ADD THIS

    class Config:
        from_attributes = True
        json_encoders = {
            time: lambda v: v.strftime("%H:%M:%S") if v else None,  # Changed to 24-hour format
            date: lambda v: v.isoformat() if v else None
        }

from pydantic import BaseModel
from typing import List, Optional
from datetime import date, time
from decimal import Decimal

# ... your existing schemas ...

class ScreenWithShowsOut(BaseModel):
    id: int
    screen_name: str
    theatre_id: int
    capacity: Optional[int] = None  # Already correct in your schema
    shows: List['ShowTimeOut']
    
    class Config:
        from_attributes = True

class ShowDetailOut(BaseModel):
    id: int
    start_time: time
    end_time: time
    date: date
    format: str
    price: Decimal
    available_seats: int
    screen_id: int
    screen_name: str
    movie: Optional['MovieOut'] = None
    
    class Config:
        from_attributes = True

# -------------------------------
# SHOW SCHEDULING SCHEMAS - FIXED
# -------------------------------
class ShowScheduleRequest(BaseModel):
    screen_id: int
    movie_id: int
    theatre_id: int  # ADD THIS - required for your model
    start_time: time
    end_time: time
    start_date: date
    end_date: date
    format: str
    price: float

    @field_validator("start_time", "end_time", mode="before")
    def parse_time(cls, value):
        if isinstance(value, str):
            # Accept both 24-hour and 12-hour formats
            formats_to_try = [
                "%H:%M:%S",    # 14:30:00
                "%H:%M",       # 14:30
                "%I:%M %p",    # 02:30 PM
                "%I:%M%p"      # 02:30PM
            ]
            for fmt in formats_to_try:
                try:
                    return datetime.strptime(value.strip().upper(), fmt).time()
                except ValueError:
                    continue
            
            # Fallback: try to extract time from string
            try:
                time_match = re.search(r'(\d{1,2}):(\d{2})', value)
                if time_match:
                    hours = int(time_match.group(1))
                    minutes = int(time_match.group(2))
                    # Handle PM times without AM/PM indicator
                    if 'pm' in value.lower() and hours < 12:
                        hours += 12
                    if 0 <= hours <= 23 and 0 <= minutes <= 59:
                        return time(hour=hours, minute=minutes)
            except (ValueError, AttributeError):
                pass
                
            raise ValueError(f"Invalid time format: {value}. Use 'HH:MM' (24-hour) or 'HH:MM:SS'")
        return value

    @field_validator("end_time")
    def validate_times(cls, v, info: FieldValidationInfo):
        # FIXED: Use info.data to access the values dictionary
        if info.data and "start_time" in info.data and v and info.data["start_time"]:
            if v <= info.data["start_time"]:
                raise ValueError("end_time must be after start_time")
        return v
    
class ShowScheduleUpdateRequest(BaseModel):
    screen_id: int
    start_date: date
    end_date: date
    movie_id: Optional[int] = None
    theatre_id: Optional[int] = None  # ADD THIS
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    format: Optional[str] = None
    price: Optional[float] = None

    @field_validator("start_time", "end_time", mode="before")
    def parse_time(cls, value):
        if isinstance(value, str):
            # Same flexible parsing as above
            formats_to_try = [
                "%H:%M:%S", "%H:%M", "%I:%M %p", "%I:%M%p"
            ]
            for fmt in formats_to_try:
                try:
                    return datetime.strptime(value.strip().upper(), fmt).time()
                except ValueError:
                    continue
            # Fallback parsing
            try:
                time_match = re.search(r'(\d{1,2}):(\d{2})', value)
                if time_match:
                    hours = int(time_match.group(1))
                    minutes = int(time_match.group(2))
                    if 'pm' in value.lower() and hours < 12:
                        hours += 12
                    if 0 <= hours <= 23 and 0 <= minutes <= 59:
                        return time(hour=hours, minute=minutes)
            except (ValueError, AttributeError):
                pass
            raise ValueError(f"Invalid time format: {value}")
        return value

    @field_validator("end_time")
    def validate_times(cls, v, info: FieldValidationInfo):
        # FIXED: Use info.data to access the values dictionary
        if info.data and "start_time" in info.data and v and info.data["start_time"]:
            if v <= info.data["start_time"]:
                raise ValueError("end_time must be after start_time")
        return v
# -------------------------------
# SHOW SEAT SCHEMAS
# -------------------------------
class ShowSeatBase(BaseModel):
    show_id: int
    seat_id: int
    is_booked: Optional[bool] = False

class ShowSeatResponse(ShowSeatBase):
    id: int

    class Config:
        from_attributes = True

# -------------------------------
# BOOKING SCHEMAS
# -------------------------------
class BookingCreate(BaseModel):
    show_id: int
    seat_id: int
    screen_id: int
    theatre_id: int
    amount_paid: Optional[float] = None

class BookingCancel(BaseModel):
    booking_id: int

class BookingResponse(BaseModel):
    id: int
    user_id: int
    show_id: int
    seat_id: int
    screen_id: int
    theatre_id: int
    status: str
    booking_time: datetime
    amount_paid: Optional[float] = None

    class Config:
        from_attributes = True

# -------------------------------
# WEBSOCKET SCHEMAS
# -------------------------------
class SeatBookingWSRequest(BaseModel):
    action: str  # 'book' or 'cancel'
    seat_id: Optional[int] = None
    booking_id: Optional[int] = None
    amount_paid: Optional[float] = None

class SeatBookingWSResponse(BaseModel):
    event: str  # 'seat_booked', 'seat_cancelled', 'error'
    seat_id: Optional[int] = None
    user_id: Optional[int] = None
    message: Optional[str] = None

# -------------------------------
# GENRE LIST SCHEMA
# -------------------------------
class GenreListResponse(BaseModel):
    genres: List[str]
    
    class Config:
        from_attributes = True
        
# -------------------------------
# Payment Status Enum - UPDATED to match model
# -------------------------------
class PaymentStatusEnum(str, Enum):
    PENDING = "PENDING"    # Changed to uppercase
    SUCCESS = "SUCCESS"    # Changed to uppercase
    FAILED = "FAILED"      # Changed to uppercase
    REFUNDED = "REFUNDED"  # Changed to uppercase

# -------------------------------
# Payment Schemas - UPDATED
# -------------------------------
class PaymentBase(BaseModel):
    user_id: int
    show_id: int
    seat_ids: List[int]
    amount: float

class PaymentCreate(BaseModel):
    user_id: int
    show_id: int
    seat_ids: List[int]
    amount: float
    currency: str = "INR"
    offer_id: Optional[int] = None
    offer_code: Optional[str] = None
    original_amount: Optional[float] = None 
    discount_amount: Optional[float] = None  

    class Config:
        from_attributes = True
        
class PaymentUpdate(BaseModel):
    status: Optional[PaymentStatusEnum] = None
    payment_id: Optional[str] = None
    signature: Optional[str] = None

class PaymentOut(BaseModel):
    id: int
    order_id: str
    payment_id: Optional[str]
    user_id: int
    show_id: int
    seat_ids: List[int]
    amount: float
    original_amount: Optional[float]  
    discount_amount: Optional[float] 
    status: str
    offer_id: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True

# ✅ ADD THIS: Payment Verification Request Schema
class PaymentVerificationRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

# -------------------------------
# Ticket Schemas - UPDATED
# -------------------------------
class TicketBase(BaseModel):
    user_id: int
    show_id: int
    seat_labels: List[str]

class TicketCreate(TicketBase):
    payment_id: int
    expires_at: datetime

class TicketOut(BaseModel):
    id: int
    ticket_id: str
    user_id: int
    show_id: int
    payment_id: int
    qr_token: str
    seat_labels: List[str]
    expires_at: datetime
    is_used: bool
    created_at: datetime

    class Config:
        from_attributes = True  # Changed from orm_mode = True

# -------------------------------
# OFFER SCHEMAS - UPDATED with offer_code
# -------------------------------
class OfferBase(BaseModel):
    title: str
    subtitle: Optional[str] = None
    discount_type: str
    discount_value: Optional[float] = None
    description: Optional[str] = None
    offer_code: Optional[str] = None  # Added offer_code field
    valid_days: Optional[List[str]] = None
    valid_time_start: Optional[time] = None
    valid_time_end: Optional[time] = None
    min_tickets_required: int = 1
    subscription_required: bool = False
    requires_id_proof: bool = False
    usage_limit: int = 100
    expires_at: datetime

    @field_validator('offer_code')
    def validate_offer_code(cls, v):
        if v is not None and len(v) > 100:
            raise ValueError('Offer code must be less than 100 characters')
        return v

class OfferCreate(OfferBase):
    pass

class OfferUpdate(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[float] = None
    description: Optional[str] = None
    offer_code: Optional[str] = None  # Added offer_code field
    valid_days: Optional[List[str]] = None
    valid_time_start: Optional[time] = None
    valid_time_end: Optional[time] = None
    min_tickets_required: Optional[int] = None
    subscription_required: Optional[bool] = None
    requires_id_proof: Optional[bool] = None
    usage_limit: Optional[int] = None
    is_active: Optional[bool] = None
    expires_at: Optional[datetime] = None

class OfferOut(OfferBase):
    id: int
    used_count: int
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class OfferValidationRequest(BaseModel):
    offer_id: Optional[int] = None
    offer_code: Optional[str] = None
    amount: float
    ticket_count: int
    user_id: int
    booking_time: Optional[datetime] = None

    @model_validator(mode='after')
    def validate_offer_identifier(self):
        if self.offer_id is None and self.offer_code is None:
            raise ValueError('Either offer_id or offer_code must be provided')
        return self
    
class OfferApplicationRequest(BaseModel):
    offer_id: Optional[int] = None
    offer_code: Optional[str] = None
    amount: float
    ticket_count: int
    user_id: int
    booking_time: Optional[datetime] = None

    @model_validator(mode='after')
    def validate_offer_identifier(self):
        if self.offer_id is None and self.offer_code is None:
            raise ValueError('Either offer_id or offer_code must be provided')
        return self

class OfferApplicationResponse(BaseModel):
    offer: 'OfferOut'
    original_amount: float
    discount_amount: float
    final_amount: float
    message: str
    applied_conditions: List[str]

    class Config:
        from_attributes = True