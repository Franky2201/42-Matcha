from psycopg2 import errors
from psycopg2.extras import RealDictCursor

USER_SELECT_FIELDS = """
    id, email, username, lastname, firstname, is_verified,
    age, gender::text, preference::text, biography,
    fame_rating, latitude, longitude, city,
    gdpr_consent, gdpr_consent_at, location_consent,
    last_connection, is_online, updated_at, created_at, tags, photos
"""


def create_user_in_db(
    pool,
    email: str,
    username: str,
    firstname: str,
    lastname: str,
    password_hash: str,
    gender: str,
    preference: str,
    gdpr_consent: bool = False,
) -> dict | None:
    query = f"""
        INSERT INTO users (
            email,
            username,
            firstname,
            lastname,
            password_hash,
            gender,
            preference,
            gdpr_consent,
            gdpr_consent_at,
            tags,
            photos
        )
        VALUES (
            %s, %s, %s, %s, %s, %s::user_gender, %s::user_preference, %s,
            CASE WHEN %s THEN NOW() ELSE NULL END,
            '{{}}', '{{}}'
        )
        RETURNING {USER_SELECT_FIELDS};
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            try:
                cur.execute(
                    query,
                    (
                        email,
                        username,
                        firstname,
                        lastname,
                        password_hash,
                        gender,
                        preference,
                        gdpr_consent,
                        gdpr_consent,
                    ),
                )
                record = cur.fetchone()
                conn.commit()
                return dict(record) if record else None
            except errors.UniqueViolation:
                conn.rollback()
                return None
    finally:
        pool.putconn(conn)


def get_user_by_id(pool, user_id: int) -> dict | None:
    query = f"""
        SELECT {USER_SELECT_FIELDS}
        FROM users
        WHERE id = %s;
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (user_id,))
            record = cur.fetchone()
            return dict(record) if record else None
    finally:
        pool.putconn(conn)


def set_user_online_status(pool, user_id: int, is_online: bool) -> None:
    query = """
        UPDATE users
        SET is_online = %s,
            last_connection = NOW()
        WHERE id = %s;
    """
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (is_online, user_id))
            conn.commit()
    finally:
        pool.putconn(conn)


def touch_user_activity(pool, user_id: int) -> None:
    query = """
        UPDATE users
        SET is_online = TRUE,
            last_connection = NOW()
        WHERE id = %s
          AND (
              is_online IS DISTINCT FROM TRUE
              OR last_connection IS NULL
              OR last_connection < NOW() - INTERVAL '60 seconds'
          );
    """
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (user_id,))
            conn.commit()
    finally:
        pool.putconn(conn)


def verify_user_in_db(pool, email: str) -> bool:
    query = (
        "UPDATE users SET is_verified = TRUE "
        "WHERE LOWER(email) = LOWER(%s) RETURNING id;"
    )
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (email,))
            record = cur.fetchone()
            conn.commit()
            return bool(record)
    finally:
        pool.putconn(conn)


def check_user_exists_by_email(pool, email: str) -> bool:
    query = "SELECT id FROM users WHERE LOWER(email) = LOWER(%s);"
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (email,))
            record = cur.fetchone()
            return bool(record)
    finally:
        pool.putconn(conn)


def check_user_exists_by_username(pool, username: str) -> bool:
    query = "SELECT id FROM users WHERE LOWER(username) = LOWER(%s);"
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (username,))
            record = cur.fetchone()
            return bool(record)
    finally:
        pool.putconn(conn)


def update_user_password(pool, email: str, new_password_hash: str) -> bool:
    query = (
        "UPDATE users SET password_hash = %s "
        "WHERE LOWER(email) = LOWER(%s) RETURNING id;"
    )
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (new_password_hash, email))
            record = cur.fetchone()
            conn.commit()
            return bool(record)
    finally:
        pool.putconn(conn)


def update_user_profile_in_db(
    pool,
    user_id: int,
    firstname: str,
    lastname: str,
    email: str,
    age: int,
    gender: str | None,
    preference: str | None,
    biography: str | None,
    tags: list[str],
    photos: list[str],
) -> dict | None:
    query = f"""
        UPDATE users SET
            firstname = %s,
            lastname = %s,
            email = %s,
            age = %s,
            gender = %s,
            preference = COALESCE(%s, 'all'::user_preference),
            biography = %s,
            tags = %s,
            photos = %s,
            updated_at = NOW()
        WHERE id = %s
        RETURNING {USER_SELECT_FIELDS};
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            try:
                cur.execute(
                    query,
                    (
                        firstname,
                        lastname,
                        email,
                        age,
                        gender,
                        preference,
                        biography,
                        tags,
                        photos,
                        user_id,
                    ),
                )
                record = cur.fetchone()
                conn.commit()
                return dict(record) if record else None
            except errors.UniqueViolation:
                conn.rollback()
                raise ValueError("Email already in use")
    finally:
        pool.putconn(conn)


def update_user_location_in_db(
    pool,
    user_id: int,
    latitude: float,
    longitude: float,
    city: str | None = None,
    location_consent: bool = True,
) -> dict | None:
    query = f"""
        UPDATE users
        SET latitude = %s,
            longitude = %s,
            city = %s,
            location_consent = %s,
            updated_at = NOW()
        WHERE id = %s
        RETURNING {USER_SELECT_FIELDS};
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (latitude, longitude, city, location_consent, user_id))
            record = cur.fetchone()
            conn.commit()
            return dict(record) if record else None
    finally:
        pool.putconn(conn)


def clear_user_location_in_db(pool, user_id: int) -> dict | None:
    query = f"""
        UPDATE users
        SET latitude = NULL,
            longitude = NULL,
            city = NULL,
            location_consent = FALSE,
            updated_at = NOW()
        WHERE id = %s
        RETURNING {USER_SELECT_FIELDS};
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (user_id,))
            record = cur.fetchone()
            conn.commit()
            return dict(record) if record else None
    finally:
        pool.putconn(conn)


def update_gdpr_consent_in_db(pool, user_id: int, consent: bool) -> dict | None:
    query = f"""
        UPDATE users
        SET gdpr_consent = %s,
            gdpr_consent_at = CASE WHEN %s THEN NOW() ELSE NULL END,
            updated_at = NOW()
        WHERE id = %s
        RETURNING {USER_SELECT_FIELDS};
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (consent, consent, user_id))
            record = cur.fetchone()
            conn.commit()
            return dict(record) if record else None
    finally:
        pool.putconn(conn)
