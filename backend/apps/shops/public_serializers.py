"""Sorties du site public : cartes, suggestions et page d'une boutique.

Voir 03-reference-api.md section 10. Les champs traduits suivent la langue
passee en contexte (`context["lang"]`, voir apps.core.i18n.request_language).
"""

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.core.i18n import pick
from apps.core.search import SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH
from apps.core.views import absolute_url
from apps.core.whatsapp import build_whatsapp_url

from .models import Shop


class _LangMixin:
    def _lang(self) -> str:
        return self.context.get("lang", "fr")

    def _url(self, field_file) -> str | None:
        return absolute_url(self.context.get("request"), field_file.url if field_file else None)


# --- Parametres ---------------------------------------------------------------------
class ShopSearchQuerySerializer(serializers.Serializer):
    """`search` facultatif, 100 caracteres au plus (RG-42)."""

    search = serializers.CharField(
        max_length=SEARCH_MAX_LENGTH, required=False, allow_blank=True, trim_whitespace=True
    )


class ShopSuggestQuerySerializer(serializers.Serializer):
    """`q` obligatoire, de 2 a 100 caracteres."""

    q = serializers.CharField(min_length=SEARCH_MIN_LENGTH, max_length=SEARCH_MAX_LENGTH)


# --- Sorties ------------------------------------------------------------------------
class PublicShopCardSerializer(_LangMixin, serializers.ModelSerializer):
    """Carte de la page d'accueil. `products_count` vient de l'annotation du selecteur."""

    description = serializers.SerializerMethodField()
    logo_url = serializers.SerializerMethodField()
    products_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Shop
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "logo_url",
            "primary_color",
            "accent_color",
            "products_count",
        ]
        read_only_fields = fields

    def get_description(self, shop: Shop) -> str:
        return pick(shop, "description", self._lang())

    @extend_schema_field(serializers.URLField(allow_null=True))
    def get_logo_url(self, shop: Shop) -> str | None:
        return self._url(shop.logo)


class PublicShopSuggestionSerializer(_LangMixin, serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Shop
        fields = ["name", "slug", "logo_url"]
        read_only_fields = fields

    @extend_schema_field(serializers.URLField(allow_null=True))
    def get_logo_url(self, shop: Shop) -> str | None:
        return self._url(shop.logo)


class PublicThemeSerializer(serializers.Serializer):
    code = serializers.CharField()
    layout = serializers.CharField()


class PublicCategorySerializer(_LangMixin, serializers.Serializer):
    """Categorie visible : nom dans la langue demandee, sinon l'autre (repli)."""

    id = serializers.IntegerField()
    name = serializers.SerializerMethodField()
    products_count = serializers.IntegerField()

    def get_name(self, category) -> str:
        return pick(category, "name", self._lang())


class PriceRangeSerializer(serializers.Serializer):
    min = serializers.IntegerField()
    max = serializers.IntegerField()


class PublicShopDetailSerializer(PublicShopCardSerializer):
    """Page d'une boutique. Le catalogue visible est passe en contexte :
    `context["categories"]` (categories visibles) et `context["summary"]`
    (apps.catalog.selectors.get_public_catalog_summary).
    """

    whatsapp_url = serializers.SerializerMethodField()
    theme = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()
    has_multiple_categories = serializers.SerializerMethodField()
    has_uncategorized_products = serializers.SerializerMethodField()
    price_range = serializers.SerializerMethodField()
    products_count = serializers.SerializerMethodField()

    class Meta:
        model = Shop
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "logo_url",
            "address",
            "phone",
            "whatsapp",
            "whatsapp_url",
            "theme",
            "primary_color",
            "accent_color",
            "categories",
            "has_multiple_categories",
            "has_uncategorized_products",
            "price_range",
            "products_count",
        ]
        read_only_fields = fields

    @extend_schema_field(OpenApiTypes.URI)
    def get_whatsapp_url(self, shop: Shop) -> str:
        return build_whatsapp_url(shop.whatsapp)

    @extend_schema_field(PublicThemeSerializer(allow_null=True))
    def get_theme(self, shop: Shop) -> dict | None:
        if shop.theme is None:
            return None
        return {"code": shop.theme.code, "layout": shop.theme.layout}

    @extend_schema_field(PublicCategorySerializer(many=True))
    def get_categories(self, shop: Shop) -> list[dict]:
        return PublicCategorySerializer(
            self.context["categories"], many=True, context=self.context
        ).data

    def get_has_multiple_categories(self, shop: Shop) -> bool:
        return len(self.context["categories"]) >= 2

    def get_has_uncategorized_products(self, shop: Shop) -> bool:
        return self.context["summary"]["has_uncategorized_products"]

    @extend_schema_field(PriceRangeSerializer(allow_null=True))
    def get_price_range(self, shop: Shop) -> dict | None:
        return self.context["summary"]["price_range"]

    def get_products_count(self, shop: Shop) -> int:
        return self.context["summary"]["products_count"]
