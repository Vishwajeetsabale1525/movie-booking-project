from dotenv import load_dotenv
load_dotenv()
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
# -------------------------------
# Environment variables (fallbacks included)
# -------------------------------
POSTGRES_USER = os.getenv("POSTGRES_USER", "postgres")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "1111")
POSTGRES_DB = os.getenv("POSTGRES_DB", "movietime")
POSTGRES_HOST = os.getenv("POSTGRES_HOST", "movie_postgres")  # Docker service name
POSTGRES_PORT = os.getenv("POSTGRES_PORT", "5432")

# -------------------------------
# SQLAlchemy database URL
# -------------------------------
DATABASE_URL = f"postgresql+psycopg2://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"
# DATABASE_URL = "postgresql+psycopg2://postgres:1111@127.0.0.1:5432/movietime"

# -------------------------------
# Engine & session
# -------------------------------
engine = create_engine(DATABASE_URL, echo=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()  # <-- single Base used everywhere

# Dependency for FastAPI routes
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()