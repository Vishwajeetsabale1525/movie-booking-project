from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from typing import Any, Dict, Optional
from dotenv import load_dotenv
import os
import json
import re
from datetime import date

# DB engine
from app.db.database import engine as db_engine

# Gemini
import google.generativeai as genai
import google.generativeai.types as genai_types

router = APIRouter(prefix="/cinebot", tags=["cinebot"])

# Load environment variables
load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise Exception("Missing GEMINI_API_KEY in .env")

genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("gemini-2.5-flash")


class CineChatRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=1000, description="User query about movies or bookings")

class QueryAnalysis(BaseModel):
    intent: str = Field(..., description="The user's core intent: 'MOVIE_SEARCH', 'SEAT_AVAILABILITY', 'REVIEW_SEARCH', or 'GENERAL_CHAT'.")
    movie: Optional[str] = Field(None, description="The name of the movie mentioned, if any.")
    location: Optional[str] = Field(None, description="The city or location mentioned, if any.")
    theatre: Optional[str] = Field(None, description="The theatre name mentioned, if any.")
    showtime: Optional[str] = Field(None, description="The time or date mentioned, if any.")
    is_complete: bool = Field(..., description="True if enough information is present to proceed to the next step. For MOVIE_SEARCH, location and movie are required.")
    
# --------------------------
# Utility: call Gemini LLM - SIMPLIFIED
# --------------------------
def call_llm(prompt: str) -> str:
    try:
        response = model.generate_content(prompt)
        
        if hasattr(response, 'text') and response.text:
            return response.text.strip()
        else:
            raise ValueError("Empty or invalid response from LLM")
            
    except Exception as e:
        print(f"LLM error: {str(e)}")
        raise HTTPException(500, "AI service is temporarily unavailable. Please try again.")


# --------------------------
# SQL Security Validation
# --------------------------
def validate_sql_query(sql_query: str) -> bool:
    """Validate SQL query for security and read-only operations"""
    
    sql_clean = re.sub(r'--.*$', '', sql_query, flags=re.MULTILINE)
    sql_clean = re.sub(r'/\*.*?\*/', '', sql_clean, flags=re.DOTALL)
    sql_clean = sql_clean.strip().lower()
    
    if not sql_clean.startswith('select'):
        return False
    
    forbidden_operations = [
        'drop', 'delete', 'update', 'insert', 'alter', 
        'create', 'truncate', 'replace', 'merge', 'grant',
        'revoke', 'commit', 'rollback'
    ]
    
    for op in forbidden_operations:
        if re.search(r'\b' + re.escape(op) + r'\b', sql_clean):
            return False
    
    suspicious_patterns = [
        r';.*\b(select|insert|update|delete|drop)\b',
        r'\bexec\(',
        r'xp_',
        r'\bpg_',
    ]
    
    for pattern in suspicious_patterns:
        if re.search(pattern, sql_clean):
            return False
    
    return True


# --------------------------
# Stage 1a — Manage Conversation State (IMPROVED LOCATION HANDLING)
# --------------------------
def manage_conversation_state(user_prompt: str) -> Dict[str, Any]:
    """Uses LLM to classify intent and identify missing slots, with mandatory location check."""
    
    required_slots = {
        "MOVIE_SEARCH": ["movie", "location"],
        "SEAT_AVAILABILITY": ["movie", "location", "theatre", "showtime"],
        "REVIEW_SEARCH": ["movie"],
        "GENERAL_CHAT": [],
    }
    
    system_prompt = f"""
    You are an AI assistant designed to parse user queries for a cinema booking database.
    Your task is to analyze the user's request and identify key entities and the overall intent.
    
    Use the following intents:
    - MOVIE_SEARCH: User wants showtimes, theaters, or details about a movie in a location.
    - SEAT_AVAILABILITY: User is ready to book seats or check availability.
    - REVIEW_SEARCH: User wants reviews or ratings.
    - GENERAL_CHAT: Non-SQL query (e.g., 'hello', 'how are you').

    CRITICAL RULES:
    1. For MOVIE_SEARCH about theaters or showtimes, BOTH 'movie' AND 'location' are REQUIRED.
    2. If user asks for "theaters for [movie]" or "where to watch [movie]", location is MANDATORY.
    3. Only proceed without location if user asks for general movie info (cast, director, rating) without mention of theaters/showtimes.

    Determine the status of the query (`is_complete`). A query is only complete for MOVIE_SEARCH if both 'movie' AND 'location' are present when asking about theaters or showtimes.
    
    Respond STRICTLY with a single JSON object that conforms to the QueryAnalysis schema.
    
    User Query: "{user_prompt}"
    """
    
    try:
        generation_config = genai.types.GenerationConfig(
            response_mime_type="application/json",
            response_schema=QueryAnalysis
        )

        response = model.generate_content(
            system_prompt,
            generation_config=generation_config,
            safety_settings={
                genai_types.HarmCategory.HARM_CATEGORY_HARASSMENT: genai_types.HarmBlockThreshold.BLOCK_NONE,
            }
        )
        
        json_text = response.text.strip()
        
        if not json_text:
            raise ValueError("Empty response from LLM")
            
        analysis = QueryAnalysis.model_validate_json(json_text)
        intent = analysis.intent
        
        print(f"DEBUG - Intent: {intent}, Movie: {analysis.movie}, Location: {analysis.location}, Complete: {analysis.is_complete}")
        
        # **IMPROVED LOCATION HANDLING LOGIC**
        
        # Check if this is a theater-related query without location
        theater_keywords = ['theater', 'theatre', 'cinema', 'where to watch', 'where can i watch', 'showtimes', 'timings', 'screenings']
        is_theater_query = any(keyword in user_prompt.lower() for keyword in theater_keywords)
        
        # If it's a MOVIE_SEARCH about theaters and location is missing, FORCE FOLLOW_UP
        if intent == "MOVIE_SEARCH" and is_theater_query and not analysis.location:
            if analysis.movie:
                follow_up = f"I'd be happy to find theaters showing **{analysis.movie}**! Which **city or location** are you in?"
            else:
                follow_up = "I can help you find theaters! Which **movie** are you looking for and what **city** are you in?"
            return {"action": "FOLLOW_UP", "response": follow_up}
        
        # Generic movie list queries (no specific movie mentioned)
        generic_movie_keywords = ["current playing movies", "list of movies", "what movies are showing", "today playing movies", "movies now playing", "showing now", "what's playing"]
        is_generic_movie_query = any(k in user_prompt.lower() for k in generic_movie_keywords)
        
        if intent == "MOVIE_SEARCH" and is_generic_movie_query and not analysis.movie and not analysis.location:
            print("DEBUG - Recognized generic 'current movies' query. PROCEEDING to SQL.")
            return {"action": "PROCEED", "prompt": user_prompt}
        
        # If the intent is MOVIE_SEARCH and location is missing for showtimes
        if intent == "MOVIE_SEARCH" and not analysis.location and "showtime" in user_prompt.lower():
            follow_up = "I can definitely check showtimes for you! Which **movie** are you interested in and what **city** are you located in?"
            return {"action": "FOLLOW_UP", "response": follow_up}
        
        # If the intent is MOVIE_SEARCH but no movie name is given
        if intent == "MOVIE_SEARCH" and analysis.location and not analysis.movie:
            follow_up = f"Great! I see you're in **{analysis.location}**. Which **movie** are you interested in?"
            return {"action": "FOLLOW_UP", "response": follow_up}
        
        # Fallback to general missing slots logic
        if intent in required_slots and not analysis.is_complete:
            missing = []
            for slot in required_slots[intent]:
                if not getattr(analysis, slot):
                    missing.append(slot)
            
            if missing:
                if intent == "SEAT_AVAILABILITY":
                    if "theatre" in missing:
                        follow_up = f"To find the exact seats for **{analysis.movie or 'the movie'}**, which **theatre** would you like to check?"
                    elif "showtime" in missing:
                        follow_up = f"Great! For the **{analysis.theatre or 'theatre'}**, what **time or date** are you planning to attend?"
                    else:
                        follow_up = f"I need a little more information. Could you please specify the {', '.join(missing)}?"
                else:
                    # For MOVIE_SEARCH with missing location
                    if "location" in missing and analysis.movie:
                        follow_up = f"I'd be happy to find **{analysis.movie}** for you! Which **city or location** are you in?"
                    else:
                        follow_up = f"I need a little more information. Could you please specify the **{', '.join(missing)}**?"
                
                return {"action": "FOLLOW_UP", "response": follow_up}

        # If analysis is complete or intent is GENERAL_CHAT, proceed
        return {"action": "PROCEED", "prompt": user_prompt} 

    except json.JSONDecodeError as e:
        print(f"JSON parsing error: {e}, Response: {response.text if 'response' in locals() else 'No response'}")
        return {"action": "PROCEED", "prompt": user_prompt}
    except Exception as e:
        print(f"CSM Error (Using fallback to PROCEED): {e}")
        return {"action": "PROCEED", "prompt": user_prompt}

    
# --------------------------
# Stage 1b — Generate SQL (WITH DATE INJECTION AND NEW LOGIC)
# --------------------------
def generate_sql(user_prompt: str) -> str:
    from datetime import date
    
    today_date_str = date.today().isoformat()
    
    sql_prompt = f"""
You are a highly skilled SQL query generator. Your task is to translate natural language questions into accurate and efficient SQL queries. you are expert in converting English Questions to sql query for a cinema booking system. Your task is to generate ONLY valid SELECT queries.

**CRITICAL DATE VARIABLE:** When the user asks for "today," "tonight," or "current date" *in the context of showtimes*, you **MUST** use the injected date string: **'{today_date_str}'** instead of the `CURRENT_DATE` function. For tomorrow, use `'{today_date_str}'::date + interval '1 day'`.

---
### 1. IMMEDIATE, ABSOLUTE SECURITY RULES (NON-NEGOTIABLE)
1. **DML/DDL FORBIDDEN:** NEVER generate `INSERT`, `UPDATE`, `DELETE`, `DROP`, `CREATE`, `ALTER`, `TRUNCATE`, `MERGE`, or `REPLACE`.
2. **DCL FORBIDDEN:** NEVER generate `GRANT`, `REVOKE`, `COMMIT`, or `ROLLBACK**.
3. **FUNCTION/PROCEDURE AVOIDANCE:** NEVER use `exec()`, `xp_`, or any function known to modify data or system state.
4. **NO `SELECT *`:** NEVER use `SELECT *`. You MUST specify every column name explicitly.
5. **NO `DISTINCT`:** NEVER use the `DISTINCT` keyword if selecting JSON columns. Use it judiciously.
6. **USER DATA:** NEVER select sensitive user data (e.g., `users.password`, `otps.otp`).

---
### 2. IMPLICIT BUSINESS LOGIC (Apply to ALL queries)
You must assume the user ONLY wants to see active, approved, and relevant information. Apply these filters to EVERY query unless the user explicitly asks for "inactive" or "pending" items.

1. **Active Movies:** `movies m` MUST be filtered by `m.is_active = true`.
2. **Active Shows:** `shows s` MUST be filtered by `s.is_active = true`.
3. **Approved Theatres:** `theatres t` MUST be filtered by `t.is_approved = 'True'`
4. **Future Showtimes:** `shows s` MUST be filtered by `s.date >= '{today_date_str}'`.

---
### 3. PERFORMANCE & OPTIMIZATION RULES
1. **LIMIT:** ALWAYS append `LIMIT 20` to the end of every query.
2. **INDEXES:** ALWAYS apply the `is_active`, `is_approved`, and `date` filters (from Section 2) as they are indexed and critical for performance.
3. **JOINs:** Use explicit `JOIN` syntax. Always `JOIN` on the correct primary/foreign keys.
4. **AGGREGATION:** Use subqueries or Common Table Expressions (CTEs) when aggregations are needed to filter main results.

---
### 4. SQL SYNTAX & JSON QUERYING
1. **`"cast"` KEYWORD:** The `movies.cast` column is a reserved keyword. ALWAYS enclose it in double quotes: `m."cast"`.
2. **JSON QUERYING (WHERE CLAUSE ONLY):**
    * You MUST cast the JSON column to `::text` and use `ILIKE` for searching.
    * **Cast:** `WHERE m."cast"::text ILIKE '%Actor Name%'
    * **Genre:** `WHERE m.genre::text ILIKE '%Action%'
    * **Amenities:** `WHERE t.amenities::text ILIKE '%Parking%'
3. **JSON `SELECT` (THE ONLY EXCEPTION):**
    * NEVER include JSON columns (`genre`, `crew`, `amenities`) in the `SELECT` list.
    * **EXCEPTION:** You MAY select `m."cast" as cast_members` ONLY IF the user *explicitly* asks for "the cast".
4. **IDs:** ALWAYS include the primary key (e.g., `m.id`, `t.id`) in the `SELECT` list for the main entity.
5. **SEARCH:** Use `ILIKE` for case-insensitive text searches. Use the injected date **'{today_date_str}'** for "today" or "current date". Use 24-hour format (e.g., '18:00:00') for time searches.

---
### 5. COMPLETE DATABASE SCHEMA (Reference Only)
CREATE TABLE movies (id INT PRIMARY KEY, title VARCHAR NOT NULL, "cast" JSON, genre JSON, crew JSON, rating FLOAT, release_date DATE, is_active BOOLEAN, description VARCHAR, full_description TEXT, duration VARCHAR, language VARCHAR, director VARCHAR, poster_url VARCHAR, backdrop_url VARCHAR, trailer_url VARCHAR, is_upcoming BOOLEAN, budget VARCHAR, age_rating VARCHAR);
CREATE TABLE reviews (id INT PRIMARY KEY, user_id INT, movie_id INT, rating INT NOT NULL, comment TEXT, date DATE, username VARCHAR);
CREATE TABLE locations (id INT PRIMARY KEY, name VARCHAR NOT NULL, state VARCHAR NOT NULL, is_popular BOOLEAN, is_metro BOOLEAN);
CREATE TABLE theatres (id INT PRIMARY KEY, theatre_name VARCHAR NOT NULL, location_id INT, address VARCHAR, owner_id INT, amenities JSON, map_link VARCHAR, government_id VARCHAR, gst_number VARCHAR, is_approved VARCHAR);
CREATE TABLE screens (id INT PRIMARY KEY, screen_name VARCHAR NOT NULL, theatre_id INT, rows INT, columns INT, capacity INT, screen_type JSON, is_active BOOLEAN);
CREATE TABLE seat_categories (id INT PRIMARY KEY, name VARCHAR NOT NULL, price FLOAT NOT NULL, row_start VARCHAR, row_end VARCHAR, screen_id INT, theatre_id INT NOT NULL);
CREATE TABLE seats (id INT PRIMARY KEY, screen_id INT, seat_type_id INT, row VARCHAR, "column" INT, seat_label VARCHAR, is_active BOOLEAN);
CREATE TABLE shows (id INT PRIMARY KEY, screen_id INT, movie_id INT, theatre_id INT, start_time TIME NOT NULL, end_time TIME NOT NULL, date DATE NOT NULL, format VARCHAR, price FLOAT, available_seats INT, is_active BOOLEAN);
CREATE TABLE show_seats (id INT PRIMARY KEY, show_id INT, seat_id INT, user_id INT, is_booked BOOLEAN DEFAULT FALSE, reserved_until TIMESTAMP, price FLOAT, is_locked BOOLEAN DEFAULT FALSE, locked_by VARCHAR(100), locked_at TIMESTAMP, lock_expires_at TIMESTAMP);

---
### 6. ADVANCED QUERY EXAMPLES (INCLUDING SEAT QUERIES)
### QUERY EXAMPLES
**Prompt:** "show me available seats for today 9.30 pm show"
**SQL:** `SELECT sc.id, sc.name, sc.price, sc.row_start, sc.row_end, scr.screen_name, t.theatre_name FROM seat_categories sc JOIN screens scr ON sc.screen_id = scr.id JOIN theatres t ON sc.theatre_id = t.id WHERE t.is_approved = 'True' AND scr.is_active = true LIMIT 20;`


**Prompt:** "What are the current playing movies"
**SQL:** `SELECT m.id, m.title, m.director, m.rating, m.language FROM movies m WHERE m.is_active = true ORDER BY m.rating DESC LIMIT 20;`

**Prompt:** "showtimes for Avatar in Delhi tomorrow after 6 PM"
**SQL:** `SELECT t.id, t.theatre_name, t.address, s.date, s.start_time FROM movies m JOIN shows s ON m.id = s.movie_id JOIN theatres t ON s.theatre_id = t.id JOIN locations l ON t.location_id = l.id WHERE m.title ILIKE '%avatar%' AND l.name ILIKE '%delhi%' AND s.date = '{today_date_str}'::date + interval '1 day' AND s.start_time >= '18:00:00' AND m.is_active = true AND s.is_active = true AND t.is_approved = 'True' ORDER BY s.start_time LIMIT 20;`

**Prompt:** "available seats for 9:30 PM show of Kantara today"
**SQL:** `SELECT s.seat_label, s.row, s."column", sc.name as category, sc.price, ss.is_booked FROM show_seats ss JOIN seats s ON ss.seat_id = s.id JOIN seat_categories sc ON s.seat_type_id = sc.id JOIN shows sh ON ss.show_id = sh.id JOIN movies m ON sh.movie_id = m.id WHERE m.title ILIKE '%kantara%' AND sh.date = '{today_date_str}' AND sh.start_time = '21:30:00' AND ss.is_booked = false AND s.is_active = true AND sh.is_active = true LIMIT 20;`

**Prompt:** "available seats for today 9.30 pm show"
**SQL:** `SELECT s.seat_label, s.row, s."column", sc.name as category, sc.price, ss.is_booked, m.title as movie_name, t.theatre_name, sh.start_time FROM show_seats ss JOIN seats s ON ss.seat_id = s.id JOIN seat_categories sc ON s.seat_type_id = sc.id JOIN shows sh ON ss.show_id = sh.id JOIN movies m ON sh.movie_id = m.id JOIN theatres t ON sh.theatre_id = t.id WHERE sh.date = '{today_date_str}' AND sh.start_time = '21:30:00' AND ss.is_booked = false AND s.is_active = true AND sh.is_active = true AND t.is_approved = 'True' LIMIT 20;`

**Prompt:** "movies with hritik roshan"
**SQL:** `SELECT m.id, m.title, m.director, m.release_date, m.rating FROM movies m WHERE m."cast"::text ILIKE '%hritik roshan%' AND m.is_active = true LIMIT 20;`

**Prompt:** "who is in the cast for kantara"
**SQL:** `SELECT m.id, m.title, m."cast" as cast_members FROM movies m WHERE m.title ILIKE '%kantara%' AND m.is_active = true LIMIT 20;`

**Prompt:** "theaters in bangalore showing oppenheimer"
**SQL:** `SELECT t.id, t.theatre_name, t.address, l.name as location_name, s.date, s.start_time, s.format FROM movies m JOIN shows s ON m.id = s.movie_id JOIN theatres t ON s.theatre_id = t.id JOIN locations l ON t.location_id = l.id WHERE m.title ILIKE '%oppenheimer%' AND l.name ILIKE '%bangalore%' AND s.date >= '{today_date_str}' AND m.is_active = true AND s.is_active = true AND t.is_approved = 'True' ORDER BY t.theatre_name, s.date, s.start_time LIMIT 20;`

---
### 7. FINAL INSTRUCTION
User Prompt: "{user_prompt}"

CRITICAL: Respond with ONLY the raw SQL query.
Do NOT include 'SQL Query:', 'Here is the query:', or any markdown '```sql' tags.
Your output must be ready to execute directly.
"""
    try:
        sql = call_llm(sql_prompt).strip()
        print(f"DEBUG - Generated SQL: {sql}")
        
        sql = re.sub(r'```sql|```', '', sql).strip()
        
        if not sql.endswith(";"):
            sql += ";"

        if not validate_sql_query(sql):
            print(f"DEBUG - SQL validation failed: {sql}")
            raise HTTPException(400, "Generated SQL query rejected for security reasons.")

        return sql
    except Exception as e:
        print(f"DEBUG - Error in generate_sql: {str(e)}")
        if isinstance(e, HTTPException):
            raise
        raise HTTPException(500, f"Error generating SQL: {str(e)}")

# --------------------------
# Utility: Fallback SQL
# --------------------------
def get_active_movies_sql() -> str:
    """Generates SQL to list top active movies for suggestion."""
    
    return f"""
SELECT
    m.id,
    m.title,
    m.language,
    m.director,
    m.rating
FROM
    movies m
WHERE
    m.is_active = true
ORDER BY
    m.rating DESC, m.release_date DESC
LIMIT 10;
"""

# --------------------------
# Stage 2 — Execute SQL
# --------------------------
def execute_sql(sql_query: str) -> Dict[str, Any]:
    """Executes SQL and returns a structured result, with fallback logic."""
    try:
        print(f"DEBUG - Executing SQL: {sql_query}")
        with db_engine.connect() as conn:
            conn.execute(text("SET statement_timeout = '10s'"))
            conn.commit()
            
            result = conn.execute(text(sql_query))
            rows = [dict(row._mapping) for row in result]
            print(f"DEBUG - Found {len(rows)} rows")
            
            if rows:
                return {"type": "PRIMARY", "data": rows}
            
            print("DEBUG - Primary query failed. Running movie suggestion fallback.")
            
            fallback_sql = get_active_movies_sql()
            fallback_result = conn.execute(text(fallback_sql))
            fallback_rows = [dict(row._mapping) for row in fallback_result]
            
            return {"type": "FALLBACK_MOVIES", "data": fallback_rows}

    except Exception as e:
        print(f"DEBUG - SQL execution error: {str(e)}")
        if "statement timeout" in str(e).lower():
            raise HTTPException(408, "The database query timed out. Please try a simpler query.")
        raise HTTPException(400, f"Database query error. Please check your query terms.")

# --------------------------
# Stage 3 — Summarize Results
# --------------------------
def summarize_to_user(original_prompt: str, result_data: Dict[str, Any]) -> str:
    rows = result_data["data"]
    result_type = result_data["type"]

    if result_type == "FALLBACK_MOVIES":
        if not rows:
            return "I couldn't find any results for your specific query, and I don't see any currently active movies. Please try again later."
        
        movie_titles = [f" • **{row['title']}** ({row['language']})" for row in rows]
        movie_list_str = "\n".join(movie_titles)

        return (
            "I couldn't find results matching your specific request (e.g., the movie or showtime might be wrong). "
            "However, here are some of the most popular movies showing right now. "
            "Please select one of these or tell me the movie you're interested in:\n\n"
            f"{movie_list_str}"
        )

    if not rows:
        return "I couldn't find any results matching your query. Please try different search terms or ask about available movies, showtimes, or theater information."
    
    limited_rows = rows[:10]
    
    analysis_prompt = f"""
You are a helpful cinema assistant.
Your goal is to provide a conversational, clear, and concise answer to the user's question, based *only* on the database results provided.

User's Original Question: "{original_prompt}"

Database Results ({len(rows)} total records found, showing first {len(limited_rows)}):
{json.dumps(limited_rows, indent=2, default=str)}

INSTRUCTIONS:
- Analyze the user's question and the data.
- Provide a direct answer to the question.
- Do NOT just list the data. Format it nicely (e.g., use lists if multiple items are found).
- If the data is complex (e.g., many showtimes), summarize it (e.g., "Yes, I found 15 showtimes for Dune at PVR starting from 6:00 PM.").
- Do not mention the database, SQL, or JSON. Just present the information.
- If the user asked for "cast", format the list of names cleanly.
- Be friendly and conversational.
"""
    try:
        return call_llm(analysis_prompt)
    except Exception as e:
        print(f"DEBUG - Summarization error: {str(e)}")
        if rows:
            return f"I found {len(rows)} results for your query. Here's a summary of the information you requested."
        else:
            return "I searched but couldn't find any matching results."
        
# --------------------------
# Main Endpoint
# --------------------------
@router.post("/chat")
async def cinebot_chat(req: CineChatRequest):
    try:
        # Step 1: Manage the conversation state
        state_result = manage_conversation_state(req.prompt)

        # If we need a follow-up (missing movie/location), stop and ask
        if state_result["action"] == "FOLLOW_UP":
            return {
                "sql_executed": None,
                "rows_found": 0,
                "response": state_result["response"]
            }

        # Step 2: Proceed with SQL generation and execution
        prompt_to_use = state_result["prompt"]
        
        sql_query = generate_sql(prompt_to_use)
        
        execution_result = execute_sql(sql_query)
        
        # Step 3: Summarize results
        final_response = summarize_to_user(req.prompt, execution_result)

        return {
            "sql_executed": sql_query,
            "rows_found": len(execution_result['data']),
            "response": final_response
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"DEBUG - Main endpoint error: {str(e)}")  
        raise HTTPException(500, f"Internal server error: {str(e)}")
    
    
# ADD THIS FUNCTION TO YOUR EXISTING CINEBOT.PY

# In app/routers/cinebot.py - FIX THE analyze_review_sentiment_sync function
def analyze_review_sentiment_sync(review_text: str) -> str:
    """
    Analyze review sentiment using the existing Gemini model from cinebot
    Returns: 'POSITIVE', 'NEGATIVE', or 'NEUTRAL' (UPPERCASE!)
    """
    try:
        prompt = f"""
        Analyze this movie review and determine if the sentiment is POSITIVE, NEGATIVE, or NEUTRAL.
        Respond with ONLY one word: 'POSITIVE', 'NEGATIVE', or 'NEUTRAL'.
        
        Review: "{review_text}"
        """
        
        response = model.generate_content(prompt)
        sentiment = response.text.strip().upper()  # ✅ CHANGE TO UPPERCASE
        
        # Validate response
        if sentiment in ['POSITIVE', 'NEGATIVE', 'NEUTRAL']:
            print(f"✅ AI sentiment result: {sentiment}")
            return sentiment
        else:
            print(f"⚠️ Unexpected AI response: {sentiment}")
            return "NEUTRAL"  # ✅ RETURN UPPERCASE DEFAULT
            
    except Exception as e:
        print(f"❌ AI sentiment analysis failed: {str(e)}")
        return "NEUTRAL"  # ✅ RETURN UPPERCASE DEFAULT