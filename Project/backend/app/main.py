# backend/app/main.py
import traceback
import re
import logging
from fastapi import FastAPI, Request, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError
import os
from contextlib import asynccontextmanager
import asyncio  # ✅ ADD THIS IMPORT

from .db.database import engine, Base, SessionLocal
from .db import models
from .core import security
from .routers import auth, admin, superadmin, movies, booking, theater_admin, theater_selection, locations, seat_selection, payment_router, auth, booking, payment_router, users ,payment_callback, offer, reviews
from .routers import cinebot
from .core.seat_lock_manager import seat_lock_manager  # ✅ ADD THIS IMPORT

# Pydantic model for AI request
from pydantic import BaseModel

class AIRequest(BaseModel):
    question: str

# -------------------------------
# Create tables (only once, in dev)
# -------------------------------
Base.metadata.create_all(bind=engine)

# -------------------------------
# Function to create superadmin safely
# -------------------------------
def create_superadmin():
    db: Session = SessionLocal()
    try:
        superadmin_exists = db.query(models.User).filter(models.User.role == "superadmin").first()
        if not superadmin_exists:
            name = "P99Soft"
            email = "vishwajeetsabale152515@gmail.com"
            password = "superadmin"
            mobile = '9322914471'

            hashed_password = security.hash_password(password)
            new_superadmin = models.User(
                name=name,
                email=email,
                mobile_number=mobile,
                password=hashed_password,
                role="superadmin",
                is_verified=True,
                is_approved=True
            )
            db.add(new_superadmin)
            db.commit()
            db.refresh(new_superadmin)
            print(f"[Startup] Superadmin created: {email}")
        else:
            print("[Startup] Superadmin already exists")
    finally:
        db.close()

# -------------------------------
# Mock functions for AI and database schema (replace with actual implementations)
# -------------------------------
async def get_sql_from_ai(question: str) -> str:
    """
    Mock function - replace with actual AI service call
    """
    # This is a placeholder - implement your AI service here
    return f"SELECT * FROM movies WHERE title ILIKE '%{question}%' LIMIT 5;"

async def get_database_schema() -> dict:
    """
    Mock function - replace with actual schema retrieval
    """
    # This is a placeholder - implement your schema retrieval here
    return {
        "movies": {
            "columns": ["id", "title", "release_date", "rating", "genres"],
            "foreign_keys": ["id → casts.movie_id"]
        },
        "casts": {
            "columns": ["id", "movie_id", "name", "character"],
            "foreign_keys": ["movie_id → movies.id"]
        }
    }

# -------------------------------
# Lifespan event for FastAPI
# -------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Starting application...")
    
    # Simple startup - don't start cleanup task here
    # The seat_lock_manager will handle its own cleanup
    
    yield
    
    # Shutdown
    print("🛑 Shutting down...")
# -------------------------------
# App initialization
# -------------------------------
app = FastAPI(title="Movie Ticket Booking System", lifespan=lifespan)

# ✅ Allow React (Vite) frontend
# ✅ CORS Configuration - FIXED
origins = [
    "http://localhost:5173",   # Vite dev server
    "http://127.0.0.1:5173",
    "http://localhost:3000",   # Create React App
    "http://127.0.0.1:3000",
    "http://localhost:8080",   # Other common dev ports
    "http://127.0.0.1:8080",
    "http://16.170.168.34"
]

origins = [
    "http://localhost:5173",   # This allows your frontend
    "http://127.0.0.1:5173",
]
# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins, 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers (removed duplicates)
app.include_router(movies.router)
app.include_router(reviews.router)
app.include_router(auth.router)
app.include_router(superadmin.router)
app.include_router(admin.router)
app.include_router(theater_admin.router)
app.include_router(theater_selection.router)
app.include_router(seat_selection.router) 
# app.include_router(websocket.router)
app.include_router(booking.router)
app.include_router(locations.router)
app.include_router(payment_callback.router)
app.include_router(payment_router.router)
app.include_router(users.router) 
app.include_router(offer.router) 


    
app.include_router(cinebot.router)


@app.middleware("http")
async def log_exceptions(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as e:
        print("🚨 Exception occurred:")
        traceback.print_exc()
        raise e



# No need for separate WebSocket route - it's already in seat_selection.router

# # ----------------------------------------------------------
# # 🎬 Helper: Extract movie name
# # ----------------------------------------------------------
# def extract_movie_name(question: str) -> str:
#     patterns = [
#         r"\bof\s+([A-Za-z0-9:,' ]+)",
#         r"\bin\s+([A-Za-z0-9:,' ]+)",
#         r"\bfor\s+([A-Za-z0-9:,' ]+)",
#         r"\bmovie\s+([A-Za-z0-9:,' ]+)",
#         r"\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b",
#     ]
#     for pattern in patterns:
#         match = re.search(pattern, question, re.IGNORECASE)
#         if match:
#             name = match.group(1).strip(" ?.,")
#             if len(name) > 2 and name.lower() not in ["movie", "cast", "people"]:
#                 return name
#     return ""

# # ----------------------------------------------------------
# # 🧠 Helper: Auto SQL Validator / Fixer
# # ----------------------------------------------------------
# def validate_and_fix_sql(sql: str, schema: dict):
#     """
#     Detects missing JOINs or invalid columns in the SQL query
#     and auto-fixes them using foreign key relationships.
#     Returns (fixed_sql, info_message)
#     """
#     def get_main_table(query: str):
#         match = re.search(r"\bFROM\s+([A-Za-z_][A-Za-z0-9_]*)", query, re.IGNORECASE)
#         return match.group(1).lower() if match else None
    
#     main_table = get_main_table(sql)
#     if not main_table or main_table not in schema:
#         return None, "Main table not found in schema."
    
#     main_columns = [c.split(" (")[0].lower() for c in schema[main_table]["columns"]]
#     foreign_keys = schema[main_table]["foreign_keys"]
#     used_columns = re.findall(r"\b([A-Za-z_][A-Za-z0-9_]*)\b", sql)
#     fixes = []
    
#     for col in used_columns:
#         if col.lower() in main_columns:
#             continue  # column exists in main table
        
#         # find column in another table
#         for other_table, info in schema.items():
#             other_cols = [c.split(" (")[0].lower() for c in info["columns"]]
#             if col.lower() in other_cols:
#                 # check FK connection
#                 for fk in foreign_keys:
#                     if "→" in fk and fk.split("→")[1].strip().startswith(other_table):
#                         fk_col = fk.split("→")[0].strip()
#                         ref_col = fk.split("→")[1].split(".")[1].strip()
#                         alias = other_table[0]
#                         fixed_sql = re.sub(
#                             rf"FROM\s+{main_table}",
#                             f"FROM {main_table} JOIN {other_table} {alias} ON {main_table}.{fk_col} = {alias}.{ref_col}",
#                             sql,
#                             flags=re.IGNORECASE,
#                         )
#                         fixed_sql = re.sub(rf"\b{col}\b", f"{alias}.{col}", fixed_sql)
#                         fixes.append(f"Added JOIN {other_table} for missing column '{col}'")
#                         return fixed_sql, fixes
#                 return None, f"Column '{col}' found in '{other_table}' but no FK relationship exists."
    
#     return sql, "No fixes needed."

# # ----------------------------------------------------------
# # 🧩 MAIN ENDPOINT — AI Assistant
# # ----------------------------------------------------------
# @app.post("/ask-ai", response_class=PlainTextResponse)
# async def ask_ai(body: AIRequest):
#     user_question = body.question.strip()
#     logging.info(f"🎯 Question: {user_question}")
    
#     movie_name = extract_movie_name(user_question)
#     logging.info(f"🎬 Movie Detected: {movie_name}")
    
#     sql_query_raw = await get_sql_from_ai(user_question)
#     clean_text = re.sub(r"(?i)sql\s*[:\-]?", "", sql_query_raw)
#     clean_text = clean_text.replace("```", "").strip()
    
#     match = re.search(r"\b(SELECT|INSERT|UPDATE|DELETE)\b.*?;", clean_text, re.DOTALL | re.IGNORECASE)
#     sql_query = match.group(0).strip() if match else clean_text
    
#     # 🎭 Handle cast-related questions manually
#     if re.search(r"\b(cast|actor|people|crew|performer|role|character)\b", user_question, re.IGNORECASE):
#         if movie_name:
#             sql_query = f"""
#             SELECT c.name AS actor, c.character
#             FROM casts c
#             JOIN movies m ON c.movie_id = m.id
#             WHERE LOWER(m.title) ILIKE LOWER('%{movie_name}%')
#             ORDER BY c.name ASC;
#             """
#         else:
#             return PlainTextResponse("AI says: Please specify a movie name (e.g., 'cast of Kantara').")
    
#     # 🎞️ Handle genre-related queries manually
#     if re.search(r"\bdrama|comedy|action|romance|thriller|horror|sci[- ]?fi|fantasy\b", user_question, re.IGNORECASE):
#         genre_match = re.search(r"\b(drama|comedy|action|romance|thriller|horror|sci[- ]?fi|fantasy)\b", user_question, re.IGNORECASE)
#         if genre_match:
#             genre = genre_match.group(1).lower()
#             sql_query = f"""
#             SELECT title, release_date, rating
#             FROM movies
#             WHERE LOWER(genres) ILIKE LOWER('%{genre}%')
#             ORDER BY rating DESC;
#             """
    
#     sql_query = sql_query.strip("; \n\t")
#     logging.info(f"🧩 Final SQL:\n{sql_query}\n")
    
#     # ✅ Execute the SQL safely (with auto-fix retry)
#     try:
#         async with engine.connect() as conn:
#             try:
#                 result = await conn.execute(text(sql_query))
#                 rows = result.mappings().all()
#             except ProgrammingError as pe:
#                 logging.warning(f"⚠️ SQL Error: {pe}")
#                 schema = await get_database_schema()
#                 fixed_sql, info = validate_and_fix_sql(sql_query, schema)
#                 if not fixed_sql:
#                     return PlainTextResponse(f"Error executing query: {info}")
#                 logging.info(f"🔧 Auto-fix applied: {info}")
#                 result = await conn.execute(text(fixed_sql))
#                 rows = result.mappings().all()
            
#             if not rows:
#                 return PlainTextResponse("AI says: No results found.")
            
#             output = "AI says:\n"
#             for row in rows:
#                 output += " | ".join(str(v) for v in row.values()) + "\n"
#             output += f"\nTotal records: {len(rows)}"
#             logging.info(f"\n✅ Executed SQL:\n{sql_query}\n")
#             return PlainTextResponse(output.strip())
#     except Exception as e:
#         logging.error(f"❌ Error executing query: {e}")
#         return PlainTextResponse(f"Error executing query: {str(e)}")

# Health check endpoint
@app.get("/")
async def root():
    return {"message": "Movie Ticket Booking System API is running!"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "Server is running smoothly"}