"""Coherent fame rating calculation for Matcha users.

Fame rating scale: 0.00 to 5.00
Criteria:
- Profile completeness (up to 1.00 pt):
  * Has at least 1 photo: +0.35
  * Has non-empty biography: +0.25
  * Has at least 1 tag: +0.20
  * Has gender and coordinates: +0.20
- Community engagement (up to 4.00 pts):
  * Unique profile views received: min(1.00, views_count * 0.05)
  * Unique likes received: min(2.00, likes_received * 0.20)
  * Mutual matches: min(1.00, matches_count * 0.25)
- Negative signals penalty:
  * Blocks received: -0.50 per block
  * Reports received: -1.00 per report
The resulting score is clamped to [0.00, 5.00].
"""

from psycopg2.extras import RealDictCursor


def compute_fame_score(
    has_photo: bool,
    has_bio: bool,
    has_tags: bool,
    has_geo_and_gender: bool,
    views_count: int,
    likes_received: int,
    matches_count: int,
    blocks_received: int,
    reports_received: int,
) -> float:
    """Compute a deterministic fame rating in [0.00, 5.00] from profile signals."""
    completeness = 0.0
    if has_photo:
        completeness += 0.35
    if has_bio:
        completeness += 0.25
    if has_tags:
        completeness += 0.20
    if has_geo_and_gender:
        completeness += 0.20

    views_score = min(1.0, views_count * 0.05)
    likes_score = min(2.0, likes_received * 0.20)
    matches_score = min(1.0, matches_count * 0.25)

    penalty = (blocks_received * 0.50) + (reports_received * 1.00)

    raw_score = completeness + views_score + likes_score + matches_score - penalty
    return round(max(0.0, min(5.0, raw_score)), 2)


def recalculate_fame_rating(pool, user_id: int) -> float | None:
    """Recompute and persist the fame_rating for a given user."""
    query = """
        SELECT
            u.photos,
            u.biography,
            u.tags,
            u.gender,
            u.latitude,
            u.longitude,
            (
                SELECT COUNT(*) FROM profile_views pv WHERE pv.viewed_id = u.id
            ) AS views_count,
            (
                SELECT COUNT(*) FROM profile_likes pl WHERE pl.liked_id = u.id
            ) AS likes_received,
            (
                SELECT COUNT(*)
                FROM profile_likes pl1
                JOIN profile_likes pl2
                  ON pl1.liker_id = pl2.liked_id
                 AND pl1.liked_id = pl2.liker_id
                WHERE pl1.liker_id = u.id
            ) AS matches_count,
            (
                SELECT COUNT(*) FROM user_blocks ub WHERE ub.blocked_id = u.id
            ) AS blocks_received,
            (
                SELECT COUNT(*) FROM user_reports ur WHERE ur.reported_id = u.id
            ) AS reports_received
        FROM users u
        WHERE u.id = %s;
    """
    conn = pool.getconn()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, (user_id,))
            row = cur.fetchone()
            if not row:
                return None

            score = compute_fame_score(
                has_photo=bool(row.get("photos")),
                has_bio=bool((row.get("biography") or "").strip()),
                has_tags=bool(row.get("tags")),
                has_geo_and_gender=(
                    row.get("gender") is not None
                    and row.get("latitude") is not None
                    and row.get("longitude") is not None
                ),
                views_count=int(row.get("views_count") or 0),
                likes_received=int(row.get("likes_received") or 0),
                matches_count=int(row.get("matches_count") or 0),
                blocks_received=int(row.get("blocks_received") or 0),
                reports_received=int(row.get("reports_received") or 0),
            )

            cur.execute(
                "UPDATE users SET fame_rating = %s WHERE id = %s;",
                (score, user_id),
            )
            conn.commit()
            return score
    finally:
        pool.putconn(conn)
