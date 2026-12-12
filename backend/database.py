"""SQLAlchemy database engine and session management (SQLite dev / PostgreSQL ready)."""

from __future__ import annotations

from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from ai_engine.config import BASE_DIR, get_secret

DEFAULT_DB_URL = f"sqlite:///{(BASE_DIR / 'interiorforge.db').as_posix()}"
DATABASE_URL = get_secret("DATABASE_URL", DEFAULT_DB_URL) or DEFAULT_DB_URL

# Normalize postgres:// to postgresql:// if provided by hosting platforms
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    """Yield a transactional SQLAlchemy database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create tables if needed and seed curated interior design gallery examples."""
    import backend.models  # noqa: F401
    from backend.seed import seed_curated_gallery

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_curated_gallery(db)
    finally:
        db.close()
