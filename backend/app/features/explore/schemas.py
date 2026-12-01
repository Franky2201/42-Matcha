import strawberry


@strawberry.type
class ExploreProfileNode:
    id: str
    firstname: str
    lastname: str
    age: int
    gender: str | None
    fameRating: float
    distanceKm: int | None
    city: str | None
    commonTagsCount: int
    tags: list[str]
    photos: list[str]
    latitude: float | None
    longitude: float | None
