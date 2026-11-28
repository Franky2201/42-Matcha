import os

from flask import Request, Response
from psycopg2.pool import SimpleConnectionPool

_db_pool: SimpleConnectionPool | None = None


def get_db_pool() -> SimpleConnectionPool:
    global _db_pool

    if _db_pool is None:
        db_url = os.getenv("DATABASE_URL")

        if not db_url:
            raise RuntimeError("DATABASE_URL is not set")

        _db_pool = SimpleConnectionPool(
            minconn=1,
            maxconn=10,
            dsn=db_url,
        )

    return _db_pool


def close_db_pool() -> None:
    global _db_pool

    if _db_pool is not None:
        _db_pool.closeall()
        _db_pool = None


def ensure_schema(pool: SimpleConnectionPool) -> None:
    """Apply idempotent schema updates for GDPR, location, and popularity tables."""
    statements = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(120);",
        (
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS "
            "gdpr_consent BOOLEAN DEFAULT FALSE;"
        ),
        (
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS "
            "gdpr_consent_at TIMESTAMP WITH TIME ZONE;"
        ),
        (
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS "
            "location_consent BOOLEAN DEFAULT FALSE;"
        ),
        """
        CREATE TABLE IF NOT EXISTS profile_views (
            id SERIAL PRIMARY KEY,
            viewer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            viewed_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (viewer_id, viewed_id)
        );
        """,
        """
        CREATE TABLE IF NOT EXISTS profile_likes (
            id SERIAL PRIMARY KEY,
            liker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            liked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (liker_id, liked_id)
        );
        """,
        """
        CREATE TABLE IF NOT EXISTS user_blocks (
            id SERIAL PRIMARY KEY,
            blocker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            blocked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (blocker_id, blocked_id)
        );
        """,
        """
        CREATE TABLE IF NOT EXISTS user_reports (
            id SERIAL PRIMARY KEY,
            reporter_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            reported_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            reason TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (reporter_id, reported_id)
        );
        """,
    ]
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            for stmt in statements:
                cur.execute(stmt)
            conn.commit()
    finally:
        pool.putconn(conn)


class GraphQLContext:
    def __init__(
        self,
        db_pool: SimpleConnectionPool,
        request: Request,
        response: Response,
    ):
        self.db_pool = db_pool
        self.request = request
        self.response = response
