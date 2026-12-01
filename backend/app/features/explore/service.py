from app.features.explore.repository import (
    count_filtered_profiles,
    get_filtered_profiles,
)
from app.features.explore.schemas import ExploreProfileNode


def get_explore_profiles(
    pool, current_user: dict, filters: dict
) -> list[ExploreProfileNode]:
    records = get_filtered_profiles(pool, current_user, filters)

    return [
        ExploreProfileNode(
            id=str(r["id"]),
            firstname=r["firstname"],
            lastname=r["lastname"],
            age=int(r.get("age") or 18),
            gender=r.get("gender"),
            fameRating=float(r.get("fame_rating") or 0.0),
            distanceKm=r.get("distance_km"),
            city=r.get("city"),
            commonTagsCount=int(r.get("common_tags_count") or 0),
            tags=r.get("tags") or [],
            photos=r.get("photos") or [],
            latitude=r.get("latitude"),
            longitude=r.get("longitude"),
        )
        for r in records
    ]


def get_explore_profiles_count(pool, current_user: dict, filters: dict) -> int:
    return count_filtered_profiles(pool, current_user, filters)
