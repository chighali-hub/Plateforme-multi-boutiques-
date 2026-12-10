"""Lectures du catalogue de l'espace boutique.

Voir 03-reference-api.md section 6 et 05-aspects-transversaux.md sections 4.3 et 6.
Toute lecture part de la boutique connectee : jamais de queryset global.
"""

from django.db.models import Count, IntegerField, Max, Min, OuterRef, Q, QuerySet, Subquery, Value
from django.db.models.functions import Coalesce

from apps.shops.models import Shop

from .models import Category, ImportErrorRow, ImportJob, Product


def get_shop_categories(shop: Shop) -> QuerySet[Category]:
    """Categories de la boutique, avec `products_count`, dans l'ordre d'affichage.

    Tri : `sort_order`, puis `name_fr`, puis `id` (ordre stable). Le compteur est
    calcule par une seule requete (`annotate`), brouillons compris.
    """
    return (
        Category.objects.filter(shop=shop)
        .annotate(products_count=Count("products"))
        .order_by("sort_order", "name_fr", "id")
    )


def get_shop_products(shop: Shop) -> QuerySet[Product]:
    """Produits de la boutique (brouillons compris), du plus recent au plus ancien.

    La categorie est chargee dans la meme requete (`select_related`) : le nombre
    de requetes d'une page ne depend pas du nombre de produits.
    """
    return (
        Product.objects.filter(shop=shop).select_related("category").order_by("-created_at", "-id")
    )


# --- Site public (RG-41) ----------------------------------------------------------
VISIBLE = Q(status=Product.Status.PUBLISHED, is_available=True)


def get_public_products(shop: Shop) -> QuerySet[Product]:
    """Produits visibles d'une boutique : publies et disponibles (RG-41).

    Categorie chargee dans la meme requete ; ordre par defaut : publication la
    plus recente d'abord, puis `id` (ordre stable entre les pages).
    """
    return (
        Product.objects.filter(VISIBLE, shop=shop)
        .select_related("category")
        .order_by("-published_at", "-id")
    )


def visible_products_count() -> Coalesce:
    """Sous-requete : nombre de produits visibles de la boutique `OuterRef("pk")`.

    Une sous-requete plutot qu'une jointure : la liste des boutiques reste a
    nombre de requetes constant et sans doublons.
    """
    counts = (
        Product.objects.filter(VISIBLE, shop=OuterRef("pk"))
        .order_by()
        .values("shop")
        .annotate(total=Count("pk"))
        .values("total")
    )
    return Coalesce(Subquery(counts, output_field=IntegerField()), Value(0))


def get_public_categories(shop: Shop) -> QuerySet[Category]:
    """Categories qui contiennent au moins un produit visible, avec `products_count`."""
    visible_in_category = Q(products__status=Product.Status.PUBLISHED, products__is_available=True)
    return (
        Category.objects.filter(shop=shop)
        .annotate(products_count=Count("products", filter=visible_in_category))
        .filter(products_count__gt=0)
        .order_by("sort_order", "name_fr", "id")
    )


def get_public_catalog_summary(shop: Shop) -> dict:
    """Compteurs du catalogue visible, en une requete : total, sans categorie, prix min/max."""
    summary = Product.objects.filter(VISIBLE, shop=shop).aggregate(
        products_count=Count("pk"),
        uncategorized_count=Count("pk", filter=Q(category__isnull=True)),
        min_price=Min("price"),
        max_price=Max("price"),
    )
    price_range = None
    if summary["products_count"]:
        price_range = {"min": summary["min_price"], "max": summary["max_price"]}
    return {
        "products_count": summary["products_count"],
        "has_uncategorized_products": summary["uncategorized_count"] > 0,
        "price_range": price_range,
    }


def get_shop_import_jobs(shop: Shop) -> QuerySet[ImportJob]:
    """Imports de la boutique, du plus recent au plus ancien (ordre stable par `id`)."""
    return ImportJob.objects.filter(shop=shop).order_by("-created_at", "-id")


def get_shop_import_error_rows(shop: Shop) -> QuerySet[ImportErrorRow]:
    """Lignes d'import en erreur de la boutique (liste 2), par import puis numero de ligne."""
    return ImportErrorRow.objects.filter(shop=shop).order_by("job_id", "row_number", "id")
