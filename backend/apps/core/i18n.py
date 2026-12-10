"""Choix de la langue des champs traduits. Voir 05-aspects-transversaux.md section 7.3."""

from typing import Any

from django.utils.translation import get_language
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import ValidationError

SUPPORTED_LANGUAGES = ("fr", "ar")
LANGUAGE_INVALID = _("Langue inconnue : utilisez « fr » ou « ar ».")
DEFAULT_LANGUAGE = "fr"


def normalize_language(lang: str | None) -> str:
    """Ramene une valeur libre (en-tete, parametre) a 'fr' ou 'ar'."""
    if lang:
        short = str(lang).split("-")[0].lower()
        if short in SUPPORTED_LANGUAGES:
            return short
    return DEFAULT_LANGUAGE


def pick(obj: Any, field: str, lang: str | None) -> str:
    """Renvoie `<field>_<lang>`, sinon le champ de l'autre langue."""
    primary = normalize_language(lang)
    other = "ar" if primary == "fr" else "fr"
    value = getattr(obj, f"{field}_{primary}", "") or ""
    return value or (getattr(obj, f"{field}_{other}", "") or "")


def request_language(request) -> str:
    """Langue des champs traduits et de la recherche du site public (03 section 10).

    Le parametre `lang` (`fr` ou `ar`) l'emporte sur `Accept-Language` ; une autre
    valeur leve ValidationError (400). Sans `lang`, la langue active de la requete
    (LocaleMiddleware) est utilisee.
    """
    raw = request.query_params.get("lang")
    if raw is None or raw == "":
        return normalize_language(get_language())
    value = raw.strip().lower()
    if value not in SUPPORTED_LANGUAGES:
        raise ValidationError({"lang": [LANGUAGE_INVALID]})
    return value
