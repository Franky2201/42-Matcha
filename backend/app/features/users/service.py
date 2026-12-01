import base64
import json
import os
import re
import uuid

from flask import Request

from app.core.mailer import send_password_reset_email, send_verification_email
from app.core.security import (
    create_email_verification_token,
    create_password_reset_token,
    get_current_user_id,
    get_password_hash,
    verify_password_reset_token,
)
from app.features.social.repository import (
    create_profile_completion_notification_if_missing,
    mark_profile_completion_notifications_read,
)
from app.features.users.popularity import recalculate_fame_rating
from app.features.users.repository import (
    check_user_exists_by_email,
    check_user_exists_by_username,
    clear_user_location_in_db,
    create_user_in_db,
    get_user_by_id,
    touch_user_activity,
    update_gdpr_consent_in_db,
    update_user_location_in_db,
    update_user_password,
    update_user_profile_in_db,
)
from app.features.users.schemas import (
    FieldError,
    StepValidationPayload,
    User,
    UserPayload,
)
from app.features.users.validators import (
    FORBIDDEN_PASSWORDS,
    PASSWORD_MAX_BYTES,
    normalize_choice,
    normalize_email,
    normalize_name,
    normalize_username,
    validate_email,
    validate_gdpr_consent,
    validate_gender,
    validate_name,
    validate_password,
    validate_preference,
    validate_username,
)

UPLOAD_FOLDER = "uploads"


def is_profile_incomplete(user_record: dict) -> bool:
    return (
        not user_record.get("gender")
        or not (user_record.get("biography") or "").strip()
        or not (user_record.get("tags") or [])
        or not (user_record.get("photos") or [])
        or not bool(user_record.get("gdpr_consent", False))
    )


def ensure_profile_completion_notification(
    pool, user_record: dict, is_oauth: bool = False
) -> None:
    if not user_record or not is_profile_incomplete(user_record):
        return
    if is_oauth or not user_record.get("gender"):
        message = (
            "Bienvenue sur Matcha ! Complétez votre profil (genre, "
            "préférences, bio, centres d'intérêt et photos) pour commencer à matcher."
        )
    else:
        message = (
            "Complétez votre profil (bio, centres d'intérêt et photos) "
            "pour optimiser vos rencontres sur Matcha."
        )
    create_profile_completion_notification_if_missing(pool, user_record["id"], message)


def _build_user(user_record: dict) -> User:
    user_kwargs = {k: v for k, v in user_record.items() if k not in ["tags", "photos"]}
    user_kwargs["gdpr_consent"] = bool(user_kwargs.get("gdpr_consent", False))
    user_kwargs["location_consent"] = bool(user_kwargs.get("location_consent", False))
    return User(
        tags=user_record.get("tags") or [],
        photos=user_record.get("photos") or [],
        **user_kwargs,
    )


def _validate_step_1(pool, email: str | None, password: str | None) -> list[FieldError]:
    errors: list[FieldError] = []
    email_error = validate_email(email)
    if email_error:
        errors.append(FieldError(field="email", message=email_error))
    elif check_user_exists_by_email(pool, normalize_email(email)):
        errors.append(
            FieldError(
                field="email",
                message="Cette adresse email est déjà utilisée.",
            )
        )

    password_error = validate_password(password)
    if password_error:
        errors.append(FieldError(field="password", message=password_error))
    return errors


def _validate_step_2(
    pool,
    firstname: str | None,
    lastname: str | None,
    username: str | None,
) -> list[FieldError]:
    errors: list[FieldError] = []
    firstname_error = validate_name(firstname, "prénom")
    if firstname_error:
        errors.append(FieldError(field="firstname", message=firstname_error))

    lastname_error = validate_name(lastname, "nom")
    if lastname_error:
        errors.append(FieldError(field="lastname", message=lastname_error))

    username_error = validate_username(username)
    if username_error:
        errors.append(FieldError(field="username", message=username_error))
    elif check_user_exists_by_username(pool, normalize_username(username)):
        errors.append(
            FieldError(
                field="username",
                message="Ce nom d'utilisateur est déjà utilisé.",
            )
        )
    return errors


def _validate_step_3(
    gender: str | None,
    preference: str | None,
    gdpr_consent: bool | None,
) -> list[FieldError]:
    errors: list[FieldError] = []
    gender_error = validate_gender(gender)
    if gender_error:
        errors.append(FieldError(field="gender", message=gender_error))

    preference_error = validate_preference(preference)
    if preference_error:
        errors.append(FieldError(field="preference", message=preference_error))

    gdpr_error = validate_gdpr_consent(gdpr_consent)
    if gdpr_error:
        errors.append(FieldError(field="gdprConsent", message=gdpr_error))
    return errors


def validate_register_step(
    pool,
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
    validators_by_step = {
        1: lambda: _validate_step_1(pool, email, password),
        2: lambda: _validate_step_2(pool, firstname, lastname, username),
        3: lambda: _validate_step_3(gender, preference, gdpr_consent),
    }
    validator = validators_by_step.get(step)
    if not validator:
        return StepValidationPayload(
            valid=False,
            message="Étape d'inscription invalide.",
            errors=[],
        )

    errors = validator()
    return StepValidationPayload(
        valid=len(errors) == 0,
        message=errors[0].message if errors else None,
        errors=errors,
    )


def register_user(
    pool,
    email: str,
    username: str,
    firstname: str,
    lastname: str,
    password: str,
    gender: str = "",
    preference: str = "",
    gdpr_consent: bool = False,
) -> UserPayload:
    errors = [
        *_validate_step_1(pool, email, password),
        *_validate_step_2(pool, firstname, lastname, username),
        *_validate_step_3(gender, preference, gdpr_consent),
    ]
    if errors:
        return UserPayload(
            user=None,
            message=errors[0].message,
            errors=errors,
        )

    clean_email = normalize_email(email)
    clean_username = normalize_username(username)
    clean_firstname = normalize_name(firstname)
    clean_lastname = normalize_name(lastname)
    clean_gender = normalize_choice(gender)
    clean_preference = normalize_choice(preference)

    password_hash = get_password_hash(password)
    user_record = create_user_in_db(
        pool,
        clean_email,
        clean_username,
        clean_firstname,
        clean_lastname,
        password_hash,
        clean_gender,
        clean_preference,
        gdpr_consent,
    )

    if not user_record:
        return UserPayload(
            user=None,
            message="Ce nom d'utilisateur ou cette adresse email est déjà utilisé.",
            errors=[],
        )

    token = create_email_verification_token(clean_email)
    send_verification_email(clean_email, token)
    ensure_profile_completion_notification(pool, user_record)

    return UserPayload(
        user=_build_user(user_record),
        message="Inscription réussie. Veuillez vérifier votre boîte mail.",
        errors=[],
    )


def get_me(pool, request: Request) -> User | None:
    user_id = get_current_user_id(request)
    if not user_id:
        return None

    user_record = get_user_by_id(pool, user_id)
    if not user_record:
        return None

    touch_user_activity(pool, user_id)
    return _build_user(user_record)


def process_password_reset_request(pool, email: str) -> str:
    user_exists = check_user_exists_by_email(pool, email)

    if user_exists:
        token = create_password_reset_token(email)
        send_password_reset_email(email, token)

    return "Un lien de réinitialisation a été envoyé."


def process_password_reset(pool, token: str, new_password: str) -> str:
    email = verify_password_reset_token(token)
    if not email:
        return "Le lien de réinitialisation est invalide ou a expiré."

    if (
        len(new_password) < 8
        or len(new_password.encode("utf-8")) > PASSWORD_MAX_BYTES
        or any(word in new_password.lower() for word in FORBIDDEN_PASSWORDS)
    ):
        return "Le mot de passe est trop faible, trop long ou contient un mot courant."

    new_password_hash = get_password_hash(new_password)
    success = update_user_password(pool, email, new_password_hash)

    if not success:
        return "Erreur lors de la mise à jour du mot de passe."

    return "Votre mot de passe a été réinitialisé avec succès."


def process_update_profile(
    pool,
    request: Request,
    firstname: str,
    lastname: str,
    email: str,
    age: int,
    gender: str | None,
    preference: str | None,
    biography: str | None,
    tags: list[str] | None,
    new_photos: list[str] | None,
    photo_mapping: str | None,
) -> User:
    user_id = get_current_user_id(request)
    if not user_id:
        raise Exception("Unauthorized")

    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email):
        raise ValueError("Invalid email format")
    if not firstname.strip() or not lastname.strip():
        raise ValueError("Firstname and lastname are required")
    if age < 18 or age > 99:
        raise ValueError("L'âge doit être compris entre 18 et 99 ans")
    if gender not in ["male", "female", None]:
        raise ValueError("Invalid gender")
    if preference not in ["male", "female", "all", None]:
        raise ValueError("Invalid preference")
    if biography and len(biography) > 500:
        raise ValueError("Biography too long")

    preference = preference or "all"
    tags = tags or []
    tags = [tag.strip().lower() for tag in tags if tag.strip()]

    mapping = json.loads(photo_mapping) if photo_mapping else []
    photo_urls = []
    new_photo_idx = 0

    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    for item in mapping:
        if item == "NEW":
            if new_photos and new_photo_idx < len(new_photos):
                photo_b64 = new_photos[new_photo_idx]
                if photo_b64 and "," in photo_b64:
                    header, encoded = photo_b64.split(",", 1)
                    ext = header.split(";")[0].split("/")[1]
                    ext = re.sub(r"[^a-zA-Z0-9]", "", ext) or "png"
                    filename = f"{user_id}_{uuid.uuid4().hex}.{ext}"
                    filepath = os.path.join(UPLOAD_FOLDER, filename)
                    with open(filepath, "wb") as f:
                        f.write(base64.b64decode(encoded))
                    photo_urls.append(f"/{UPLOAD_FOLDER}/{filename}")
                new_photo_idx += 1
        elif item:
            photo_urls.append(item)

    try:
        user_record = update_user_profile_in_db(
            pool,
            user_id,
            firstname,
            lastname,
            email,
            age,
            gender,
            preference,
            biography,
            tags,
            photo_urls,
        )
    except ValueError as e:
        raise Exception(str(e))

    if not user_record:
        raise Exception("User not found")

    recalculate_fame_rating(pool, user_id)
    refreshed = get_user_by_id(pool, user_id) or user_record
    if not is_profile_incomplete(refreshed):
        mark_profile_completion_notifications_read(pool, user_id)
    return _build_user(refreshed)


def process_update_location(
    pool,
    request: Request,
    latitude: float,
    longitude: float,
    city: str | None = None,
    location_consent: bool = True,
) -> User:
    user_id = get_current_user_id(request)
    if not user_id:
        raise Exception("Unauthorized")

    if not location_consent:
        raise ValueError(
            "Le consentement explicite est requis pour enregistrer votre localisation"
        )

    if not (-90 <= latitude <= 90) or not (-180 <= longitude <= 180):
        raise ValueError("Invalid coordinates")

    clean_city = city.strip()[:120] if city and city.strip() else None
    user_record = update_user_location_in_db(
        pool, user_id, latitude, longitude, clean_city, True
    )

    if not user_record:
        raise Exception("User not found")

    recalculate_fame_rating(pool, user_id)
    refreshed = get_user_by_id(pool, user_id) or user_record
    if not is_profile_incomplete(refreshed):
        mark_profile_completion_notifications_read(pool, user_id)
    return _build_user(refreshed)


def process_clear_location(pool, request: Request) -> User:
    user_id = get_current_user_id(request)
    if not user_id:
        raise Exception("Unauthorized")

    user_record = clear_user_location_in_db(pool, user_id)
    if not user_record:
        raise Exception("User not found")

    recalculate_fame_rating(pool, user_id)
    refreshed = get_user_by_id(pool, user_id) or user_record
    if not is_profile_incomplete(refreshed):
        mark_profile_completion_notifications_read(pool, user_id)
    return _build_user(refreshed)


def process_update_gdpr_consent(pool, request: Request, consent: bool) -> User:
    user_id = get_current_user_id(request)
    if not user_id:
        raise Exception("Unauthorized")

    user_record = update_gdpr_consent_in_db(pool, user_id, consent)
    if not user_record:
        raise Exception("User not found")

    if not is_profile_incomplete(user_record):
        mark_profile_completion_notifications_read(pool, user_id)

    return _build_user(user_record)
