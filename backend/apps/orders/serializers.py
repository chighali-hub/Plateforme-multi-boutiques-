"""Panier du site public. Voir 03-reference-api.md section 10 (RG-43, RG-44).

Le format des lignes (`items`) est partage par le devis (phase 7) et la
soumission de commande (phase 8).
"""

from django.utils.translation import gettext_lazy as _
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.core.i18n import pick
from apps.core.views import absolute_url

from .models import ORDER_ITEM_MAX_QUANTITY, ORDER_MAX_LINES

DUPLICATE_PRODUCT = _("Un même produit ne peut apparaître qu'une fois dans le panier.")


class CartItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=ORDER_ITEM_MAX_QUANTITY)


class CartSerializer(serializers.Serializer):
    """`items` : 1 a 50 lignes, quantite 1 a 99, chaque produit une seule fois.

    Seuls `product_id` et `quantity` sont lus : un prix envoye par le client est
    ignore (07-securite.md section 3).
    """

    items = CartItemSerializer(many=True, allow_empty=False, max_length=ORDER_MAX_LINES)

    def validate_items(self, items: list[dict]) -> list[dict]:
        product_ids = [item["product_id"] for item in items]
        if len(set(product_ids)) != len(product_ids):
            raise serializers.ValidationError(DUPLICATE_PRODUCT)
        return items


# --- Sortie du devis ----------------------------------------------------------------
class CartQuoteLineSerializer(serializers.Serializer):
    """Ligne recalculee (apps.orders.pricing.CartLine) ; nom dans la langue demandee."""

    product_id = serializers.IntegerField(source="product.id")
    name = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    unit_price = serializers.IntegerField()
    quantity = serializers.IntegerField()
    line_total = serializers.IntegerField()

    def get_name(self, line) -> str:
        return pick(line.product, "name", self.context.get("lang", "fr"))

    @extend_schema_field(OpenApiTypes.URI)
    def get_thumbnail_url(self, line) -> str | None:
        return absolute_url(self.context.get("request"), line.product.thumbnail.url)


class CartBankSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    bank_name = serializers.CharField()
    payment_code = serializers.CharField()


class CartShopSerializer(serializers.Serializer):
    name = serializers.CharField()
    phone = serializers.CharField()
    whatsapp = serializers.CharField()


class CartQuoteSerializer(serializers.Serializer):
    """Reponse de POST /public/shops/{slug}/cart/quote/."""

    items = CartQuoteLineSerializer(many=True)
    unavailable_product_ids = serializers.ListField(child=serializers.IntegerField())
    total_amount = serializers.IntegerField()
    deposit_percent = serializers.IntegerField()
    deposit_amount = serializers.IntegerField()
    banks = CartBankSerializer(many=True)
    shop = CartShopSerializer()
