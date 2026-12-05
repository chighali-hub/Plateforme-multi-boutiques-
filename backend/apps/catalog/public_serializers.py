"""Produits du site public. Voir 03-reference-api.md section 10.

`name` et `description` sont dans la langue demandee (`context["lang"]`) et,
si le champ est vide, dans l'autre langue (repli, apps.core.i18n.pick).
"""

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.core.i18n import pick
from apps.core.views import absolute_url

from .models import Product


class PublicProductCategorySerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()


class PublicProductSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    category = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "name", "price", "image_url", "thumbnail_url", "category"]
        read_only_fields = fields

    def _lang(self) -> str:
        return self.context.get("lang", "fr")

    def get_name(self, product: Product) -> str:
        return pick(product, "name", self._lang())

    @extend_schema_field(OpenApiTypes.URI)
    def get_image_url(self, product: Product) -> str | None:
        return absolute_url(self.context.get("request"), product.image.url)

    @extend_schema_field(OpenApiTypes.URI)
    def get_thumbnail_url(self, product: Product) -> str | None:
        return absolute_url(self.context.get("request"), product.thumbnail.url)

    @extend_schema_field(PublicProductCategorySerializer(allow_null=True))
    def get_category(self, product: Product) -> dict | None:
        if product.category is None:
            return None
        return {"id": product.category.id, "name": pick(product.category, "name", self._lang())}


class PublicProductDetailSerializer(PublicProductSerializer):
    description = serializers.SerializerMethodField()

    class Meta(PublicProductSerializer.Meta):
        fields = [*PublicProductSerializer.Meta.fields, "description"]
        read_only_fields = fields

    def get_description(self, product: Product) -> str:
        return pick(product, "description", self._lang())
