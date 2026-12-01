from psycopg2.extras import RealDictCursor

ONLINE_SQL = (
    "(COALESCE(u.is_online, FALSE) AND u.last_connection IS NOT NULL "
    "AND u.last_connection >= NOW() - INTERVAL '5 minutes')"
)

HAVERSINE_KM_PAIR = """(
    6371.0 * acos(
        LEAST(1.0, GREATEST(-1.0,
            cos(radians(%s)) * cos(radians(u.latitude)) *
            cos(radians(u.longitude) - radians(%s)) +
            sin(radians(%s)) * sin(radians(u.latitude))
        ))
    )
)"""


def _normalize_tags(tags: list[str] | None) -> list[str]:
    if not tags:
        return []
    return [t.strip().lower() for t in tags if t and t.strip()]


def get_relationship_flags(pool, current_user_id: int, target_user_id: int) -> dict:
    query = """
        SELECT
            EXISTS(
                SELECT 1 FROM profile_likes
                WHERE liker_id = %s AND liked_id = %s
            ) AS i_liked,
            EXISTS(
                SELECT 1 FROM profile_likes
                WHERE liker_id = %s AND liked_id = %s
            ) AS liked_me,
            EXISTS(
                SELECT 1 FROM user_blocks
                WHERE blocker_id = %s AND blocked_id = %s
            ) AS is_blocked_by_me,
            EXISTS(
                SELECT 1 FROM user_blocks
                WHERE blocker_id = %s AND blocked_id = %s
            ) AS has_blocked_me,
            EXISTS(
                SELECT 1 FROM user_reports
                WHERE reporter_id = %s AND reported_id = %s
            ) AS is_reported_by_me;
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                query,
                (
                    current_user_id,
                    target_user_id,
                    target_user_id,
                    current_user_id,
                    current_user_id,
                    target_user_id,
                    target_user_id,
                    current_user_id,
                    current_user_id,
                    target_user_id,
                ),
            )
            row = cur.fetchone()
            return dict(row) if row else {}
    finally:
        pool.putconn(conn)


def get_public_user_profile_record(
    pool, current_user: dict, target_user_id: int
) -> dict | None:
    my_lat = current_user.get("latitude")
    my_lng = current_user.get("longitude")
    my_tags = _normalize_tags(current_user.get("tags"))
    params: list = []

    if my_lat is not None and my_lng is not None:
        distance_expr = f"""CASE
            WHEN u.latitude IS NOT NULL AND u.longitude IS NOT NULL THEN
                ROUND({HAVERSINE_KM_PAIR})::int
            ELSE NULL
        END"""
        params.extend([float(my_lat), float(my_lng), float(my_lat)])
    else:
        distance_expr = "NULL::int"

    if my_tags:
        common_tags_expr = (
            "(SELECT COUNT(*) FROM unnest(COALESCE(u.tags, '{}')) AS t "
            "WHERE t = ANY(%s::text[]))::int"
        )
        params.append(my_tags)
    else:
        common_tags_expr = "0"

    params.append(target_user_id)

    query = f"""
        SELECT
            u.id,
            u.username,
            u.firstname,
            u.lastname,
            COALESCE(u.age, 18) AS age,
            u.gender::text AS gender,
            COALESCE(u.preference::text, 'all') AS preference,
            u.biography,
            COALESCE(u.fame_rating, 0.0)::float AS fame_rating,
            u.city,
            {ONLINE_SQL} AS is_online,
            u.last_connection,
            COALESCE(u.tags, '{{}}') AS tags,
            COALESCE(u.photos, '{{}}') AS photos,
            {distance_expr} AS distance_km,
            {common_tags_expr} AS common_tags_count
        FROM users u
        WHERE u.id = %s;
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, params)
            row = cur.fetchone()
            return dict(row) if row else None
    finally:
        pool.putconn(conn)


def create_profile_completion_notification_if_missing(
    pool, user_id: int, message: str
) -> None:
    """Insert a one-time profile completion notification if none exists yet."""
    query = """
        INSERT INTO notifications (user_id, actor_id, type, message)
        SELECT %s, %s, 'complete_profile', %s
        WHERE NOT EXISTS (
            SELECT 1 FROM notifications
            WHERE user_id = %s AND type = 'complete_profile'
        );
    """
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (user_id, user_id, message, user_id))
            conn.commit()
    finally:
        pool.putconn(conn)


def mark_profile_completion_notifications_read(pool, user_id: int) -> None:
    query = """
        UPDATE notifications
        SET is_read = TRUE
        WHERE user_id = %s
          AND type = 'complete_profile'
          AND is_read = FALSE;
    """
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (user_id,))
            conn.commit()
    finally:
        pool.putconn(conn)


def create_notification_if_allowed(
    pool, recipient_id: int, actor_id: int, notif_type: str, message: str
) -> None:
    """Create a notification unless blocked or recipient unliked actor."""
    if recipient_id == actor_id:
        return
    query = """
        INSERT INTO notifications (user_id, actor_id, type, message)
        SELECT %s, %s, %s, %s
        WHERE NOT EXISTS (
            SELECT 1 FROM user_blocks ub
            WHERE (ub.blocker_id = %s AND ub.blocked_id = %s)
               OR (ub.blocker_id = %s AND ub.blocked_id = %s)
        )
        AND NOT EXISTS (
            SELECT 1 FROM user_unlikes uu
            WHERE uu.unliker_id = %s AND uu.unliked_id = %s
        );
    """
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                query,
                (
                    recipient_id,
                    actor_id,
                    notif_type,
                    message,
                    recipient_id,
                    actor_id,
                    actor_id,
                    recipient_id,
                    recipient_id,
                    actor_id,
                ),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def upsert_profile_view(pool, viewer_id: int, viewed_id: int) -> bool:
    """Record or refresh a visit. Returns True if a fresh notification should fire."""
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO profile_views (viewer_id, viewed_id, created_at)
                VALUES (%s, %s, NOW())
                ON CONFLICT (viewer_id, viewed_id)
                DO UPDATE SET created_at = NOW();
                """,
                (viewer_id, viewed_id),
            )
            cur.execute(
                """
                SELECT 1 FROM notifications
                WHERE user_id = %s
                  AND actor_id = %s
                  AND type = 'visit'
                  AND created_at >= NOW() - INTERVAL '15 minutes'
                LIMIT 1;
                """,
                (viewed_id, viewer_id),
            )
            recent = cur.fetchone()
            conn.commit()
            return recent is None
    finally:
        pool.putconn(conn)


def add_like_in_db(pool, liker_id: int, liked_id: int) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO profile_likes (liker_id, liked_id)
                VALUES (%s, %s)
                ON CONFLICT (liker_id, liked_id) DO NOTHING;
                """,
                (liker_id, liked_id),
            )
            cur.execute(
                """
                DELETE FROM user_unlikes
                WHERE unliker_id = %s AND unliked_id = %s;
                """,
                (liker_id, liked_id),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def remove_like_in_db(pool, liker_id: int, liked_id: int) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                DELETE FROM profile_likes
                WHERE liker_id = %s AND liked_id = %s;
                """,
                (liker_id, liked_id),
            )
            cur.execute(
                """
                INSERT INTO user_unlikes (unliker_id, unliked_id, created_at)
                VALUES (%s, %s, NOW())
                ON CONFLICT (unliker_id, unliked_id)
                DO UPDATE SET created_at = NOW();
                """,
                (liker_id, liked_id),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def add_block_in_db(pool, blocker_id: int, blocked_id: int) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO user_blocks (blocker_id, blocked_id)
                VALUES (%s, %s)
                ON CONFLICT (blocker_id, blocked_id) DO NOTHING;
                """,
                (blocker_id, blocked_id),
            )
            cur.execute(
                """
                DELETE FROM profile_likes
                WHERE (liker_id = %s AND liked_id = %s)
                   OR (liker_id = %s AND liked_id = %s);
                """,
                (blocker_id, blocked_id, blocked_id, blocker_id),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def remove_block_in_db(pool, blocker_id: int, blocked_id: int) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                DELETE FROM user_blocks
                WHERE blocker_id = %s AND blocked_id = %s;
                """,
                (blocker_id, blocked_id),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def upsert_report_in_db(
    pool, reporter_id: int, reported_id: int, reason: str | None
) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO user_reports (reporter_id, reported_id, reason)
                VALUES (%s, %s, %s)
                ON CONFLICT (reporter_id, reported_id)
                DO UPDATE SET reason = EXCLUDED.reason, created_at = NOW();
                """,
                (reporter_id, reported_id, reason or "fake_account"),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def _fetch_summary_list(pool, query: str, params: tuple) -> list[dict]:
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, params)
            return [dict(row) for row in cur.fetchall()]
    finally:
        pool.putconn(conn)


def _summary_select(ts_col: str) -> str:
    return f"""
        u.id,
        u.username,
        u.firstname,
        u.lastname,
        COALESCE(u.age, 18) AS age,
        COALESCE(u.fame_rating, 0.0)::float AS fame_rating,
        u.city,
        {ONLINE_SQL} AS is_online,
        u.last_connection,
        u.photos[1] AS avatar_path,
        {ts_col} AS created_at
    """


NOT_BLOCKED_SQL = """
    NOT EXISTS (
        SELECT 1 FROM user_blocks ub
        WHERE (ub.blocker_id = %s AND ub.blocked_id = u.id)
           OR (ub.blocker_id = u.id AND ub.blocked_id = %s)
    )
"""


def get_visit_history(pool, user_id: int, limit: int = 20) -> list[dict]:
    query = f"""
        SELECT {_summary_select("pv.created_at")}
        FROM profile_views pv
        JOIN users u ON u.id = pv.viewed_id
        WHERE pv.viewer_id = %s
          AND {NOT_BLOCKED_SQL}
        ORDER BY pv.created_at DESC
        LIMIT %s;
    """
    return _fetch_summary_list(pool, query, (user_id, user_id, user_id, limit))


def get_visitors(pool, user_id: int, limit: int = 20) -> list[dict]:
    query = f"""
        SELECT {_summary_select("pv.created_at")}
        FROM profile_views pv
        JOIN users u ON u.id = pv.viewer_id
        WHERE pv.viewed_id = %s
          AND {NOT_BLOCKED_SQL}
        ORDER BY pv.created_at DESC
        LIMIT %s;
    """
    return _fetch_summary_list(pool, query, (user_id, user_id, user_id, limit))


def get_given_likes(pool, user_id: int, limit: int = 20) -> list[dict]:
    query = f"""
        SELECT {_summary_select("pl.created_at")}
        FROM profile_likes pl
        JOIN users u ON u.id = pl.liked_id
        WHERE pl.liker_id = %s
          AND {NOT_BLOCKED_SQL}
        ORDER BY pl.created_at DESC
        LIMIT %s;
    """
    return _fetch_summary_list(pool, query, (user_id, user_id, user_id, limit))


def get_received_likes(pool, user_id: int, limit: int = 20) -> list[dict]:
    query = f"""
        SELECT {_summary_select("pl.created_at")}
        FROM profile_likes pl
        JOIN users u ON u.id = pl.liker_id
        WHERE pl.liked_id = %s
          AND {NOT_BLOCKED_SQL}
        ORDER BY pl.created_at DESC
        LIMIT %s;
    """
    return _fetch_summary_list(pool, query, (user_id, user_id, user_id, limit))


def get_connections(pool, user_id: int, limit: int = 20) -> list[dict]:
    query = f"""
        SELECT {_summary_select("GREATEST(pl1.created_at, pl2.created_at)")}
        FROM profile_likes pl1
        JOIN profile_likes pl2
          ON pl1.liker_id = pl2.liked_id
         AND pl1.liked_id = pl2.liker_id
        JOIN users u ON u.id = pl1.liked_id
        WHERE pl1.liker_id = %s
          AND {NOT_BLOCKED_SQL}
        ORDER BY GREATEST(pl1.created_at, pl2.created_at) DESC
        LIMIT %s;
    """
    return _fetch_summary_list(pool, query, (user_id, user_id, user_id, limit))


def get_blocked_users(pool, user_id: int) -> list[dict]:
    query = f"""
        SELECT {_summary_select("ub.created_at")}
        FROM user_blocks ub
        JOIN users u ON u.id = ub.blocked_id
        WHERE ub.blocker_id = %s
        ORDER BY ub.created_at DESC;
    """
    return _fetch_summary_list(pool, query, (user_id,))


def get_chat_messages(
    pool, user_id: int, target_id: int, limit: int = 100
) -> list[dict]:
    query = """
        SELECT id, sender_id, receiver_id, content,
               COALESCE(is_read, FALSE) AS is_read, created_at
        FROM messages
        WHERE (sender_id = %s AND receiver_id = %s)
           OR (sender_id = %s AND receiver_id = %s)
        ORDER BY created_at ASC
        LIMIT %s;
    """
    return _fetch_summary_list(
        pool, query, (user_id, target_id, target_id, user_id, limit)
    )


def insert_chat_message(pool, sender_id: int, receiver_id: int, content: str) -> dict:
    query = """
        INSERT INTO messages (sender_id, receiver_id, content, is_read)
        VALUES (%s, %s, %s, FALSE)
        RETURNING id, sender_id, receiver_id, content, is_read, created_at;
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (sender_id, receiver_id, content))
            row = cur.fetchone()
            conn.commit()
            return dict(row)
    finally:
        pool.putconn(conn)


def mark_messages_read_in_db(pool, user_id: int, sender_id: int) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE messages
                SET is_read = TRUE
                WHERE receiver_id = %s AND sender_id = %s AND is_read = FALSE;
                """,
                (user_id, sender_id),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def get_conversations(pool, user_id: int) -> list[dict]:
    query = f"""
        SELECT
            u.id AS user_id,
            u.username,
            u.firstname,
            u.lastname,
            COALESCE(u.age, 18) AS age,
            COALESCE(u.fame_rating, 0.0)::float AS fame_rating,
            u.city,
            {ONLINE_SQL} AS is_online,
            u.last_connection,
            u.photos[1] AS avatar_path,
            lm.content AS last_message,
            lm.sender_id AS last_message_sender_id,
            lm.created_at AS last_message_at,
            (
                SELECT COUNT(*)::int
                FROM messages m
                WHERE m.sender_id = u.id
                  AND m.receiver_id = %s
                  AND COALESCE(m.is_read, FALSE) = FALSE
            ) AS unread_count
        FROM profile_likes pl1
        JOIN profile_likes pl2
          ON pl1.liker_id = pl2.liked_id
         AND pl1.liked_id = pl2.liker_id
        JOIN users u ON u.id = pl1.liked_id
        LEFT JOIN LATERAL (
            SELECT m.content, m.sender_id, m.created_at
            FROM messages m
            WHERE (m.sender_id = %s AND m.receiver_id = u.id)
               OR (m.sender_id = u.id AND m.receiver_id = %s)
            ORDER BY m.created_at DESC
            LIMIT 1
        ) lm ON TRUE
        WHERE pl1.liker_id = %s
          AND {NOT_BLOCKED_SQL}
        ORDER BY COALESCE(
            lm.created_at,
            GREATEST(pl1.created_at, pl2.created_at)
        ) DESC;
    """
    return _fetch_summary_list(
        pool, query, (user_id, user_id, user_id, user_id, user_id, user_id)
    )


def get_unread_messages_count(pool, user_id: int) -> int:
    query = """
        SELECT COUNT(*)::int AS total
        FROM messages m
        WHERE m.receiver_id = %s
          AND COALESCE(m.is_read, FALSE) = FALSE
          AND EXISTS (
              SELECT 1 FROM profile_likes pl1
              JOIN profile_likes pl2
                ON pl1.liker_id = pl2.liked_id
               AND pl1.liked_id = pl2.liker_id
              WHERE pl1.liker_id = %s AND pl1.liked_id = m.sender_id
          )
          AND NOT EXISTS (
              SELECT 1 FROM user_blocks ub
              WHERE (ub.blocker_id = %s AND ub.blocked_id = m.sender_id)
                 OR (ub.blocker_id = m.sender_id AND ub.blocked_id = %s)
          );
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (user_id, user_id, user_id, user_id))
            row = cur.fetchone()
            return int(row["total"]) if row else 0
    finally:
        pool.putconn(conn)


def get_unread_notifications_count(pool, user_id: int) -> int:
    query = """
        SELECT COUNT(*)::int AS total
        FROM notifications n
        WHERE n.user_id = %s
          AND COALESCE(n.is_read, FALSE) = FALSE
          AND NOT EXISTS (
              SELECT 1 FROM user_blocks ub
              WHERE (ub.blocker_id = %s AND ub.blocked_id = n.actor_id)
                 OR (ub.blocker_id = n.actor_id AND ub.blocked_id = %s)
          );
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (user_id, user_id, user_id))
            row = cur.fetchone()
            return int(row["total"]) if row else 0
    finally:
        pool.putconn(conn)


def mark_single_notification_read_in_db(
    pool, user_id: int, notification_id: int
) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE notifications
                SET is_read = TRUE
                WHERE id = %s AND user_id = %s;
                """,
                (notification_id, user_id),
            )
            conn.commit()
    finally:
        pool.putconn(conn)


def get_notifications(pool, user_id: int, limit: int = 20) -> list[dict]:
    query = """
        SELECT
            n.id,
            n.actor_id,
            CONCAT(u.firstname, ' ', u.lastname) AS actor_name,
            u.photos[1] AS actor_avatar,
            n.type,
            n.message,
            n.is_read,
            n.created_at
        FROM notifications n
        JOIN users u ON u.id = n.actor_id
        WHERE n.user_id = %s
          AND NOT EXISTS (
              SELECT 1 FROM user_blocks ub
              WHERE (ub.blocker_id = %s AND ub.blocked_id = n.actor_id)
                 OR (ub.blocker_id = n.actor_id AND ub.blocked_id = %s)
          )
        ORDER BY n.created_at DESC
        LIMIT %s;
    """
    return _fetch_summary_list(pool, query, (user_id, user_id, user_id, limit))


def mark_notifications_read_in_db(pool, user_id: int) -> None:
    conn = pool.getconn()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE notifications SET is_read = TRUE WHERE user_id = %s;",
                (user_id,),
            )
            conn.commit()
    finally:
        pool.putconn(conn)
