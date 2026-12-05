"""Lectures du site public : liste, suggestions et page d'une boutique.

Voir 03-reference-api.md section 10 et 05-aspects-transversaux.md section 9.
Seules les boutiques visibles (RG-40 : etat ACTIVE et au moins une banque) sont
lues ; une boutique non visible est introuvable (404), sans distinction.
"""

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404

from apps.catalog.selectors import visible_products_count
from apps.core.search import SearchQuery, filter_by_words, shop_relevance

from .models import Shop

SUGGEST_LIMIT = 8


def _search_field(lang: str) -> str:
    """Nom + description dans la langue active (RG-42, 05 section 9.5)."""
    return "search_text_ar" if lang == "ar" else "search_text_fr"


def get_public_shops(lang: str, query: SearchQuery | None = None) -> QuerySet[Shop]:
    """Boutiques visibles, avec `products_count` (produits visibles).

    Sans recherche : validees le plus recemment d'abord. Avec recherche (RG-42) :
    chaque mot doit etre trouve dans le nom ou la description de la langue
    active, tri par pertinence (annotation `relevance`), puis date de validation.
    """
    shops = Shop.objects.publicly_visible().annotate(products_count=visible_products_count())
    if not query:
        return shops.order_by("-approved_at", "-id")
    field = _search_field(lang)
    return (
        filter_by_words(shops, field, query)
        .annotate(relevance=shop_relevance(query, field))
        .order_by("-relevance", "-approved_at", "-id")
    )


def suggest_shops(lang: str, query: SearchQuery) -> list[Shop]:
    """Autocompletion : 8 boutiques au plus, par pertinence ; liste vide sans mot utile."""
    if not query:
        return []
    field = _search_field(lang)
    shops = (
        filter_by_words(Shop.objects.publicly_visible(), field, query)
        .annotate(relevance=shop_relevance(query, field))
        .order_by("-relevance", "-approved_at", "-id")
        .only("name", "slug", "logo")
    )
    return list(shops[:SUGGEST_LIMIT])


def get_public_shop(slug: str) -> Shop:
    """Boutique visible par son slug, design compris ; sinon 404 (RG-40)."""
    return get_object_or_404(Shop.objects.publicly_visible().select_related("theme"), slug=slug)
