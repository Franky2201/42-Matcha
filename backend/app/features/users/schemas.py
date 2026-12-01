from datetime import datetime

import strawberry


@strawberry.type
class User:
    id: int
    email: str
    username: str
    lastname: str
    firstname: str
    is_verified: bool
    age: int
    gender: str | None
    preference: str
    biography: str | None
    fame_rating: float
    latitude: float | None
    longitude: float | None
    city: str | None
    gdpr_consent: bool
    gdpr_consent_at: datetime | None
    location_consent: bool
    last_connection: datetime | None
    is_online: bool
    updated_at: datetime
    created_at: datetime
    tags: list[str]
    photos: list[str]


@strawberry.type
class FieldError:
    field: str
    message: str


@strawberry.type
class StepValidationPayload:
    valid: bool
    message: str | None = None
    errors: list[FieldError] = strawberry.field(default_factory=list)


@strawberry.type
class UserPayload:
    user: User | None
    message: str
    errors: list[FieldError] = strawberry.field(default_factory=list)
