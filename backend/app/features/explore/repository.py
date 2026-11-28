from psycopg2.extras import RealDictCursor

HAVERSINE_KM_EXPR = """(
    6371.0 * acos(
        LEAST(1.0, GREATEST(-1.0,
            cos(radians(%s)) * cos(radians(u.latitude)) *
            cos(radians(u.longitude) - radians(%s)) +
            sin(radians(%s)) * sin(radians(u.latitude))
        ))
    )
)"""


def _resolve_reference_coords(
    current_user: dict, filters: dict
) -> tuple[float | None, float | None]:
    search_lat = filters.get("searchLat")
    search_lng = filters.get("searchLng")
    if search_lat is not None and search_lng is not None:
        return float(search_lat), float(search_lng)
    user_lat = current_user.get("latitude")
    user_lng = current_user.get("longitude")
    if user_lat is not None and user_lng is not None:
        return float(user_lat), float(user_lng)
    return None, None


def _normalize_tags(tags: list[str] | None) -> list[str]:
    if not tags:
        return []
    return [t.strip().lower() for t in tags if t and t.strip()]


def build_explore_query_and_params(
    current_user: dict,
    filters: dict,
    is_count: bool = False,
) -> tuple[str, list]:
    user_id = current_user["id"]
    my_gender = current_user.get("gender")
    my_pref = current_user.get("preference") or "all"
    my_tags = _normalize_tags(current_user.get("tags"))
    search_tags = _normalize_tags(filters.get("tags"))
    ref_lat, ref_lng = _resolve_reference_coords(current_user, filters)

    where_clauses = [
        "u.id != %s",
        "u.is_verified = TRUE",
        """NOT EXISTS (
            SELECT 1 FROM user_blocks ub
            WHERE (ub.blocker_id = %s AND ub.blocked_id = u.id)
               OR (ub.blocker_id = u.id AND ub.blocked_id = %s)
        )""",
    ]
    where_params: list = [user_id, user_id, user_id]

    # Orientation & sexual preference filtering (bidirectional compatibility)
    if my_pref == "male":
        where_clauses.append("u.gender = 'male'")
    elif my_pref == "female":
        where_clauses.append("u.gender = 'female'")
    else:
        where_clauses.append("u.gender IN ('male', 'female')")

    if my_gender in ("male", "female"):
        where_clauses.append(
            "(u.preference = %s OR u.preference = 'all' OR u.preference IS NULL)"
        )
        where_params.append(my_gender)
    else:
        where_clauses.append("(u.preference = 'all' OR u.preference IS NULL)")

    if filters.get("ageMin") is not None:
        where_clauses.append("u.age >= %s")
        where_params.append(filters["ageMin"])

    if filters.get("ageMax") is not None:
        where_clauses.append("u.age <= %s")
        where_params.append(filters["ageMax"])

    if filters.get("fameMin") is not None:
        where_clauses.append("u.fame_rating >= %s")
        where_params.append(filters["fameMin"])

    if filters.get("fameMax") is not None:
        where_clauses.append("u.fame_rating <= %s")
        where_params.append(filters["fameMax"])

    if search_tags:
        where_clauses.append("u.tags && %s::text[]")
        where_params.append(search_tags)

    common_tags_min = filters.get("commonTagsMin")
    if common_tags_min is not None and common_tags_min > 0:
        if my_tags:
            where_clauses.append(
                "(SELECT COUNT(*) FROM unnest(COALESCE(u.tags, '{}')) AS t "
                "WHERE t = ANY(%s::text[])) >= %s"
            )
            where_params.extend([my_tags, common_tags_min])
        else:
            where_clauses.append("FALSE")

    if (
        filters.get("distanceMax") is not None
        and ref_lat is not None
        and ref_lng is not None
    ):
        where_clauses.append(
            "u.latitude IS NOT NULL AND u.longitude IS NOT NULL "
            f"AND {HAVERSINE_KM_EXPR} <= %s"
        )
        where_params.extend([ref_lat, ref_lng, ref_lat, filters["distanceMax"]])

    search_city = (filters.get("searchCity") or "").strip()
    if search_city and (
        filters.get("searchLat") is None or filters.get("searchLng") is None
    ):
        where_clauses.append("u.city ILIKE %s")
        where_params.append(f"%{search_city}%")

    where_sql = " AND ".join(where_clauses)

    if is_count:
        return f"SELECT COUNT(*) AS total FROM users u WHERE {where_sql}", where_params

    select_params: list = []

    if ref_lat is not None and ref_lng is not None:
        distance_expr = f"""CASE
            WHEN u.latitude IS NOT NULL AND u.longitude IS NOT NULL THEN
                ROUND({HAVERSINE_KM_EXPR})::int
            ELSE NULL
        END"""
        select_params.extend([ref_lat, ref_lng, ref_lat])
    else:
        distance_expr = "NULL::int"

    if my_tags:
        common_tags_expr = (
            "(SELECT COUNT(*) FROM unnest(COALESCE(u.tags, '{}')) AS t "
            "WHERE t = ANY(%s::text[]))::int"
        )
        select_params.append(my_tags)
    else:
        common_tags_expr = "0"

    if search_tags:
        search_tags_expr = (
            "(SELECT COUNT(*) FROM unnest(COALESCE(u.tags, '{}')) AS t "
            "WHERE t = ANY(%s::text[]))::int"
        )
        select_params.append(search_tags)
    else:
        search_tags_expr = "0"

    sort_by = filters.get("sortBy")
    sort_order = "DESC" if filters.get("sortOrder") == "desc" else "ASC"

    if sort_by == "age":
        order_sql = f"ORDER BY age {sort_order} NULLS LAST, id ASC"
    elif sort_by == "fame":
        order_sql = f"ORDER BY fame_rating {sort_order} NULLS LAST, id ASC"
    elif sort_by == "distance":
        order_sql = f"ORDER BY distance_km {sort_order} NULLS LAST, id ASC"
    elif sort_by == "tags":
        if search_tags:
            order_sql = (
                f"ORDER BY search_tags_count {sort_order}, "
                f"common_tags_count {sort_order}, id ASC"
            )
        else:
            order_sql = (
                f"ORDER BY common_tags_count {sort_order}, fame_rating DESC, id ASC"
            )
    else:
        # Score: geographic zone priority + shared tags + fame rating
        order_sql = """ORDER BY (
            CASE
                WHEN distance_km IS NULL THEN 0.0
                WHEN distance_km <= 25 THEN 65.0 - (distance_km * 0.4)
                WHEN distance_km <= 100 THEN 55.0 - ((distance_km - 25.0) * 0.35)
                ELSE GREATEST(0.0, 28.75 - ((distance_km - 100.0) * 0.05))
            END
            + LEAST(25.0, common_tags_count * 5.0)
            + (fame_rating * 2.0)
        ) DESC,
        distance_km ASC NULLS LAST,
        common_tags_count DESC,
        fame_rating DESC,
        created_at DESC"""

    limit = filters.get("limit", 10)
    offset = filters.get("offset", 0)

    query = f"""
        WITH candidates AS (
            SELECT
                u.id,
                u.firstname,
                u.lastname,
                COALESCE(u.age, 18) AS age,
                u.gender::text AS gender,
                COALESCE(u.fame_rating, 0.0)::float AS fame_rating,
                u.city,
                COALESCE(u.tags, '{{}}') AS tags,
                COALESCE(u.photos, '{{}}') AS photos,
                u.created_at,
                {distance_expr} AS distance_km,
                {common_tags_expr} AS common_tags_count,
                {search_tags_expr} AS search_tags_count
            FROM users u
            WHERE {where_sql}
        )
        SELECT
            id, firstname, lastname, age, gender, fame_rating,
            distance_km, city, common_tags_count, tags, photos
        FROM candidates
        {order_sql}
        LIMIT %s OFFSET %s
    """

    params = [*select_params, *where_params, limit, offset]
    return query, params


def get_filtered_profiles(pool, current_user: dict, filters: dict) -> list[dict]:
    query, params = build_explore_query_and_params(
        current_user, filters, is_count=False
    )

    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, params)
            return [dict(record) for record in cur.fetchall()]
    finally:
        pool.putconn(conn)


def count_filtered_profiles(pool, current_user: dict, filters: dict) -> int:
    query, params = build_explore_query_and_params(current_user, filters, is_count=True)

    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, params)
            result = cur.fetchone()
            return result["total"] if result else 0
    finally:
        pool.putconn(conn)
