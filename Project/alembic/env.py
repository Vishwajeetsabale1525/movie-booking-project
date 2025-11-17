from logging.config import fileConfig

from sqlalchemy import create_engine, pool
from alembic import context

# ✅ Import your SQLAlchemy Base (adjust the path as per your project structure!)
from backend.app.db.database import Base

# ==========================================
# Alembic Config
# ==========================================
config = context.config

# ✅ Enable Alembic logging
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# ✅ Metadata used for autogenerate
target_metadata = Base.metadata

# ✅ Direct DB URL (bypasses alembic.ini)
DATABASE_URL = "postgresql+psycopg2://postgres:1111@127.0.0.1:5432/movietime"


# ==========================================
# OFFLINE MIGRATIONS (generate SQL only)
# ==========================================
def run_migrations_offline() -> None:
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,   # ✅ detect column type changes
    )

    with context.begin_transaction():
        context.run_migrations()


# ==========================================
# ONLINE MIGRATIONS (apply to DB)
# ==========================================
def run_migrations_online() -> None:
    engine = create_engine(
        DATABASE_URL,
        poolclass=pool.NullPool,
    )

    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,   # ✅ detect column type changes
        )

        with context.begin_transaction():
            context.run_migrations()


# ==========================================
# RUN MODE CHECK
# ==========================================
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
