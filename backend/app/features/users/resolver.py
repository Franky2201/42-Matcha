import strawberry
from strawberry.types import Info

from app.core.security import verify_email_token
from app.features.users.repository import verify_user_in_db
from app.features.users.schemas import StepValidationPayload, User, UserPayload
from app.features.users.service import (
    get_me,
    process_clear_location,
    process_password_reset,
    process_password_reset_request,
    process_update_gdpr_consent,
    process_update_location,
    process_update_profile,
    register_user,
    validate_register_step,
)


@strawberry.type
class UserMutation:
    @strawberry.mutation
    def validate_register_step(
        self,
        info: Info,
        step: int,
        email: str | None = None,
        password: str | None = None,
        firstname: str | None = None,
        lastname: str | None = None,
        username: str | None = None,
        gender: str | None = None,
        preference: str | None = None,
        gdpr_consent: bool | None = None,
    ) -> StepValidationPayload:
        return validate_register_step(
            pool=info.context.db_pool,
            step=step,
            email=email,
            password=password,
            firstname=firstname,
            lastname=lastname,
            username=username,
            gender=gender,
            preference=preference,
            gdpr_consent=gdpr_consent,
        )

    @strawberry.mutation
    def register(
        self,
        info: Info,
        email: str,
        username: str,
        firstname: str,
        lastname: str,
        password: str,
        gender: str,
        preference: str,
        gdpr_consent: bool = False,
    ) -> UserPayload:
        return register_user(
            info.context.db_pool,
            email,
            username,
            firstname,
            lastname,
            password,
            gender,
            preference,
            gdpr_consent,
        )

    @strawberry.mutation
    def verify_email(self, info: Info, token: str) -> str:
        email = verify_email_token(token)
        if not email:
            return "Invalid or expired token."

        success = verify_user_in_db(info.context.db_pool, email)
        if not success:
            return "User not found."

        return "Email verified successfully."

    @strawberry.mutation
    def request_password_reset(self, info: Info, email: str) -> str:
        return process_password_reset_request(info.context.db_pool, email)

    @strawberry.mutation
    def reset_password(self, info: Info, token: str, new_password: str) -> str:
        return process_password_reset(info.context.db_pool, token, new_password)

    @strawberry.mutation
    def update_profile(
        self,
        info: strawberry.Info,
        firstname: str,
        lastname: str,
        email: str,
        age: int,
        gender: str | None = None,
        preference: str | None = None,
        biography: str | None = None,
        tags: list[str] | None = None,
        new_photos: list[str] | None = None,
        photo_mapping: str | None = None,
    ) -> UserPayload:
        try:
            user = process_update_profile(
                pool=info.context.db_pool,
                request=info.context.request,
                firstname=firstname,
                lastname=lastname,
                email=email,
                age=age,
                gender=gender,
                preference=preference,
                biography=biography,
                tags=tags,
                new_photos=new_photos,
                photo_mapping=photo_mapping,
            )
            return UserPayload(user=user, message="Profil mis à jour avec succès")
        except Exception as e:
            return UserPayload(user=None, message=str(e))

    @strawberry.mutation
    def update_location(
        self,
        info: Info,
        latitude: float,
        longitude: float,
        city: str | None = None,
        location_consent: bool = True,
    ) -> User:
        return process_update_location(
            info.context.db_pool,
            info.context.request,
            latitude,
            longitude,
            city,
            location_consent,
        )

    @strawberry.mutation
    def clear_location(self, info: Info) -> User:
        return process_clear_location(
            info.context.db_pool,
            info.context.request,
        )

    @strawberry.mutation
    def update_gdpr_consent(self, info: Info, consent: bool) -> User:
        return process_update_gdpr_consent(
            info.context.db_pool,
            info.context.request,
            consent,
        )


@strawberry.type
class UserQuery:
    @strawberry.field
    def me(self, info: Info) -> User | None:
        return get_me(info.context.db_pool, info.context.request)
