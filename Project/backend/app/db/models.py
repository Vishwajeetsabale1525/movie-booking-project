from typing import Optional
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Float, Boolean, Date, Time, Enum, JSON, Text
from sqlalchemy.orm import relationship
from .database import Base
import datetime
from enum import Enum as PyEnum

# -------------------------------
# Movie Table - UPDATED
# -------------------------------
class Movie(Base):
    __tablename__ = "movies"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String)  # Short description
    full_description = Column(Text)  # Full detailed description
    duration = Column(String)  # Changed from Integer to String for "2h 30m" format
    language = Column(String)
    genre = Column(JSON)  # Store as JSON array ["Action", "Adventure"]
    director = Column(String)
    cast = Column(JSON)  # Store as JSON array of objects
    crew = Column(JSON)  # Store as JSON array of objects
    rating = Column(Float)
    poster_url = Column(String)
    backdrop_url = Column(String)  # New field for backdrop image
    trailer_url = Column(String)
    release_date = Column(Date)
    is_upcoming = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    budget = Column(String)  # New field
    # box_office = Column(String)  # New field
    age_rating = Column(String)  # New field (PG-13, R, etc.)
    created_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc))
    updated_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc), onupdate=datetime.datetime.now(datetime.timezone.utc))

    shows = relationship("Show", back_populates="movie")
    reviews = relationship("Review", back_populates="movie")

# FIX ReviewType enum - ADD NEUTRAL
class ReviewType(PyEnum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    NEUTRAL = "neutral"  

class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    movie_id = Column(Integer, ForeignKey("movies.id"))
    # REMOVE THIS: rating = Column(Integer, nullable=False)
    comment = Column(Text)
    review_type = Column(Enum(ReviewType), nullable=False, default="neutral")  
    date = Column(Date, default=datetime.date.today)
    username = Column(String)

    user = relationship("User", back_populates="reviews")
    movie = relationship("Movie", back_populates="reviews")
# -------------------------------
# Location Table - UPDATED
# -------------------------------
class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    state = Column(String, nullable=False)
    is_popular = Column(Boolean, default=False)
    is_metro = Column(Boolean, default=False)

    theatres = relationship("Theatre", back_populates="location")

# -------------------------------
# Theatre Table - UPDATED
# -------------------------------
class Theatre(Base):
    __tablename__ = "theatres"

    id = Column(Integer, primary_key=True, index=True)
    theatre_name = Column(String, nullable=False)
    location_id = Column(Integer, ForeignKey("locations.id"))
    address = Column(String)
    owner_id = Column(Integer, ForeignKey("users.id"))
    # rating = Column(Float)
    # review_count = Column(Integer, default=0)
    amenities = Column(JSON)  # ["parking", "food", "wifi", "premium"]
    map_link = Column(String)
    government_id = Column(String)
    gst_number = Column(String)
    is_approved = Column(String, default="Pending")
    created_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc))
    updated_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc), onupdate=datetime.datetime.now(datetime.timezone.utc))

    owner = relationship("User", back_populates="theatres")
    location = relationship("Location", back_populates="theatres")
    screens = relationship("Screen", back_populates="theatre")
    shows = relationship("Show", back_populates="theatre")  # ADDED direct relationship

# -------------------------------
# Screen Table
# -------------------------------
class Screen(Base):
    __tablename__ = "screens"

    id = Column(Integer, primary_key=True, index=True)
    screen_name = Column(String, nullable=False)
    theatre_id = Column(Integer, ForeignKey("theatres.id", ondelete="CASCADE"))
    rows = Column(Integer, nullable=False)
    columns = Column(Integer, nullable=False)
    capacity = Column(Integer)  # Add this field
    screen_type = Column(JSON)  # Add this line for screen formats
    is_active = Column(Boolean, default=True)

    theatre = relationship("Theatre", back_populates="screens")
    seats = relationship("Seat", back_populates="screen", cascade="all, delete-orphan")
    seat_categories = relationship("SeatCategory", back_populates="screen", cascade="all, delete-orphan")
    shows = relationship("Show", back_populates="screen", cascade="all, delete-orphan")
# -------------------------------
# Seat Category Table
# -------------------------------
class SeatCategory(Base):
    __tablename__ = "seat_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    row_start = Column(String, nullable=False)
    row_end = Column(String, nullable=False)
    screen_id = Column(Integer, ForeignKey("screens.id"))
    theatre_id = Column(Integer, ForeignKey("theatres.id"), nullable=False)

    screen = relationship("Screen", back_populates="seat_categories")
    seats = relationship("Seat", back_populates="seat_type")
    theatre = relationship("Theatre")

# -------------------------------
# Seat Table
# -------------------------------
class Seat(Base):
    __tablename__ = "seats"

    id = Column(Integer, primary_key=True, index=True)
    screen_id = Column(Integer, ForeignKey("screens.id"))
    seat_type_id = Column(Integer, ForeignKey("seat_categories.id"), nullable=True)
    row = Column(String, nullable=False)
    column = Column(Integer, nullable=False)
    seat_label = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)  # ADDED: For seat availability

    screen = relationship("Screen", back_populates="seats")
    seat_type = relationship("SeatCategory", back_populates="seats")
    show_seats = relationship("ShowSeat", back_populates="seat")

# -------------------------------
# Show Table - UPDATED
# -------------------------------
class Show(Base):
    __tablename__ = "shows"

    id = Column(Integer, primary_key=True, index=True)
    screen_id = Column(Integer, ForeignKey("screens.id"))
    movie_id = Column(Integer, ForeignKey("movies.id"))
    theatre_id = Column(Integer, ForeignKey("theatres.id"))  # ADDED: Direct theatre reference
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    date = Column(Date, nullable=False)
    format = Column(String)  # 2D, 3D, IMAX, 4DX
    price = Column(Float)  # Base price for this show
    available_seats = Column(Integer)  # Available seats count
    is_active = Column(Boolean, default=True)  # ADDED: For show availability

    screen = relationship("Screen", back_populates="shows")
    movie = relationship("Movie", back_populates="shows")
    theatre = relationship("Theatre", back_populates="shows")  # ADDED relationship
    bookings = relationship("Booking", back_populates="show")
    show_seats = relationship("ShowSeat", back_populates="show", cascade="all, delete-orphan")

# -------------------------------
# Show Seat Table
# -------------------------------
class ShowSeat(Base):
    __tablename__ = "show_seats"

    id = Column(Integer, primary_key=True, index=True)
    show_id = Column(Integer, ForeignKey("shows.id"))
    seat_id = Column(Integer, ForeignKey("seats.id"))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # ADD THIS LINE
    is_booked = Column(Boolean, default=False)
    reserved_until = Column(DateTime, nullable=True)
    price = Column(Float, nullable=True)   # Price at time of booking (in case prices change)
    
    is_locked = Column(Boolean, default=False)
    locked_by = Column(String(100), nullable=True)  # user session or user_id
    locked_at = Column(DateTime, nullable=True)
    lock_expires_at = Column(DateTime, nullable=True)
    

    show = relationship("Show", back_populates="show_seats")
    seat = relationship("Seat", back_populates="show_seats")
    user = relationship("User", back_populates="show_seats")  # UPDATED THIS LINE
    
# -------------------------------
# Booking Table - UPDATED
# -------------------------------
class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    show_id = Column(Integer, ForeignKey("shows.id"), nullable=False)
    total_amount = Column(Float, nullable=False)  # CHANGED: Total for all seats
    status = Column(Enum("booked", "cancelled", name="booking_status_enum"), default="booked")
    booking_time = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc))
    payment_status = Column(Enum("pending", "completed", "failed", name="payment_status_enum"), default="pending")
    booking_reference = Column(String, unique=True)  # ADDED: For ticket reference

    user = relationship("User", back_populates="bookings")
    show = relationship("Show", back_populates="bookings")
    booking_seats = relationship("BookingSeat", back_populates="booking", cascade="all, delete-orphan")

# -------------------------------
# Booking Seat Table - NEW
# -------------------------------
class BookingSeat(Base):
    __tablename__ = "booking_seats"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"))
    seat_id = Column(Integer, ForeignKey("seats.id"))
    price = Column(Float, nullable=False)

    booking = relationship("Booking", back_populates="booking_seats")
    seat = relationship("Seat")

# -------------------------------
# User Table (Keep as is, but add relationships)
# -------------------------------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    mobile_number = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)
    role = Column(String, default="customer")
    is_verified = Column(String, default="Pending")
    is_approved = Column(String, default="Pending")

    # Relationships
    otps = relationship("OTP", back_populates="user", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="user")
    theatres = relationship("Theatre", back_populates="owner")
    reviews = relationship("Review", back_populates="user")
    show_seats = relationship("ShowSeat", back_populates="user")

# -------------------------------
# OTP Table (Keep as is)
# -------------------------------
class OTP(Base):
    __tablename__ = "otps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    otp = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True),default=lambda: datetime.datetime.now(datetime.timezone.utc))
    expires_at = Column(DateTime(timezone=True),nullable=False)

    user = relationship("User", back_populates="otps")
    
    
# Make sure your PaymentStatus enum matches the database
class PaymentStatus(PyEnum):
    PENDING = "PENDING"    # Uppercase
    SUCCESS = "SUCCESS"    # Uppercase  
    FAILED = "FAILED"      # Uppercase
    REFUNDED = "REFUNDED"  # Uppercase

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String, unique=True, index=True)
    payment_id = Column(String, nullable=True)
    signature = Column(String, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    show_id = Column(Integer, ForeignKey("shows.id"))
    seat_ids = Column(JSON)
    amount = Column(Float)
    status = Column(Enum(PaymentStatus), default=PaymentStatus.PENDING)  # This will now use "PENDING"
    offer_id = Column(Integer, ForeignKey("offers.id"), nullable=True)
    discount_amount = Column(Float, default=0)
    original_amount = Column(Float, nullable=True)  # Amount before discount
    created_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc))
    updated_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc), onupdate=datetime.datetime.now(datetime.timezone.utc))
    
    user = relationship("User")
    show = relationship("Show")
    offer = relationship("Offer")  # NEW: Relationship with Offer model
    ticket = relationship("Ticket", back_populates="payment", uselist=False)
# -------------------------------
# Ticket Model
# -------------------------------
class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(String, unique=True, index=True) # Short UUID
    user_id = Column(Integer, ForeignKey("users.id"))
    show_id = Column(Integer, ForeignKey("shows.id"))
    payment_id = Column(Integer, ForeignKey("payments.id"))
    qr_token = Column(String)
    seat_labels = Column(JSON)
    expires_at = Column(DateTime)
    is_used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc))
    
    payment = relationship("Payment", back_populates="ticket")

# ---------------------------------------
# Coupon Model
# ---------------------------------------
# Add to your existing models
# In your models.py, update the Offer model:

class Offer(Base):
    __tablename__ = "offers"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    subtitle = Column(String(300))
    discount_type = Column(String(50), nullable=False)  # percentage, flat, bogo, free_item
    discount_value = Column(Float, nullable=True)  # For percentage/flat discounts
    description = Column(Text)
    offer_code = Column(String(100), unique=True, nullable=True)  # Added this field
    
    
    # Conditional fields
    valid_days = Column(JSON, nullable=True)  # ["Monday", "Friday"] or ["All"]
    valid_time_start = Column(Time, nullable=True)
    valid_time_end = Column(Time, nullable=True)
    min_tickets_required = Column(Integer, default=1)
    subscription_required = Column(Boolean, default=False)
    requires_id_proof = Column(Boolean, default=False)
    
    # Usage limits
    usage_limit = Column(Integer, default=100)
    used_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    expires_at = Column(DateTime, nullable=False)
    
    # FIXED: Use timezone-aware datetime like other models
    created_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc))
    updated_at = Column(DateTime, default=datetime.datetime.now(datetime.timezone.utc), onupdate=datetime.datetime.now(datetime.timezone.utc))