import re

EMAIL_MAX_LENGTH = 255
NAME_MIN_LENGTH = 2
NAME_MAX_LENGTH = 100
USERNAME_MIN_LENGTH = 3
USERNAME_MAX_LENGTH = 30
PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_BYTES = 72

FORBIDDEN_PASSWORDS = {"password", "admin", "qwerty", "123456", "welcome", "love"}
ALLOWED_GENDERS = {"male", "female"}
ALLOWED_PREFERENCES = {"male", "female", "all"}

EMAIL_REGEX = re.compile(
    r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$"
)
USERNAME_REGEX = re.compile(r"^[a-zA-Z0-9_.-]+$")


def normalize_email(email: str | None) -> str:
    return (email or "").strip().lower()


def normalize_name(value: str | None) -> str:
    return " ".join((value or "").strip().split())


def normalize_username(username: str | None) -> str:
    return (username or "").strip()


def normalize_choice(value: str | None) -> str:
    return (value or "").strip().lower()


def validate_email(email: str | None) -> str | None:
    clean = normalize_email(email)
    if not clean:
        return "L'adresse email est obligatoire."
    if len(clean) > EMAIL_MAX_LENGTH:
        return "L'adresse email est trop longue."
    if not EMAIL_REGEX.match(clean):
        return "Format d'adresse email invalide."
    return None


def validate_password(password: str | None) -> str | None:
    if not password:
        return "Le mot de passe est obligatoire."
    if len(password) < PASSWORD_MIN_LENGTH:
        return "Le mot de passe doit contenir au moins 8 caractères."
    if len(password.encode("utf-8")) > PASSWORD_MAX_BYTES:
        return "Le mot de passe ne doit pas dépasser 72 octets."
    if (
        not re.search(r"[a-z]", password)
        or not re.search(r"[A-Z]", password)
        or not re.search(r"\d", password)
    ):
        return (
            "Le mot de passe doit contenir au moins une majuscule, "
            "une minuscule et un chiffre."
        )
    if any(word in password.lower() for word in FORBIDDEN_PASSWORDS):
        return "Votre mot de passe contient un mot courant interdit."
    return None


def validate_name(value: str | None, field_label: str) -> str | None:
    clean = normalize_name(value)
    if not clean:
        return f"Le {field_label} est obligatoire."
    if len(clean) < NAME_MIN_LENGTH:
        return f"Le {field_label} doit contenir au moins 2 caractères."
    if len(clean) > NAME_MAX_LENGTH:
        return f"Le {field_label} ne doit pas dépasser 100 caractères."
    if not clean[0].isalpha() or not all(
        ch.isalpha() or ch in (" ", "-", "'", "’") for ch in clean
    ):
        return f"Le {field_label} contient des caractères invalides."
    return None


def validate_username(username: str | None) -> str | None:
    clean = normalize_username(username)
    if not clean:
        return "Le nom d'utilisateur est obligatoire."
    if len(clean) < USERNAME_MIN_LENGTH:
        return "Le nom d'utilisateur doit contenir au moins 3 caractères."
    if len(clean) > USERNAME_MAX_LENGTH:
        return "Le nom d'utilisateur ne doit pas dépasser 30 caractères."
    if not USERNAME_REGEX.match(clean):
        return (
            "Le nom d'utilisateur ne peut contenir que des lettres, "
            "chiffres, '.', '_' ou '-'."
        )
    return None


def validate_gender(gender: str | None) -> str | None:
    clean = normalize_choice(gender)
    if clean not in ALLOWED_GENDERS:
        return "Veuillez sélectionner votre genre."
    return None


def validate_preference(preference: str | None) -> str | None:
    clean = normalize_choice(preference)
    if clean not in ALLOWED_PREFERENCES:
        return "Veuillez sélectionner votre préférence."
    return None


def validate_gdpr_consent(gdpr_consent: bool | None) -> str | None:
    if gdpr_consent is not True:
        return (
            "Vous devez accepter le traitement de vos données (RGPD) "
            "pour vous inscrire."
        )
    return None
