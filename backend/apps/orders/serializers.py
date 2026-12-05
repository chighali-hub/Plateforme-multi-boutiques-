"""Panier du site public. Voir 03-reference-api.md section 10 (RG-43, RG-44).

Le format des lignes (`items`) est partage par le devis (phase 7) et la
soumission de commande (phase 8).
"""

import json
import re

from django.core.files.storage import default_storage
from django.urls import reverse
from django.utils import timezone
from django.utils.translation import gettext
from django.utils.translation import gettext_lazy as _
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.accounts.serializers import ImageUploadField, PhoneField
from apps.core.i18n import pick
from apps.core.views import absolute_url
from apps.core.whatsapp import build_whatsapp_url
from apps.shops.models import BankAccount

from .models import ORDER_ITEM_MAX_QUANTITY, ORDER_MAX_LINES, Order, OrderItem
from .selectors import current_month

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


# --- Soumission d'une commande (RG-45) ----------------------------------------------
ITEMS_NOT_JSON = _("Le panier doit être une liste JSON de produits.")
BANK_UNKNOWN = _("Cette banque n'existe pas dans cette boutique.")
# Plafond d'un entier PostgreSQL : un montant plus grand serait refuse par la base.
AMOUNT_MAX = 2_147_483_647


class OrderSubmitSerializer(serializers.Serializer):
    """Corps multipart de POST /public/shops/{slug}/orders/.

    `items` est une chaine JSON au format du devis. `bank_account_id` est cherche
    dans la boutique passee en contexte (`context["shop"]`). Le total, l'acompte
    et les prix ne sont jamais lus : le serveur les recalcule.
    """

    items = serializers.CharField(
        help_text='Chaîne JSON, ex. `[{"product_id": 120, "quantity": 2}]`.'
    )
    customer_name = serializers.CharField(min_length=2, max_length=100)
    customer_phone = PhoneField()
    amount_paid = serializers.IntegerField(min_value=1, max_value=AMOUNT_MAX)
    payment_proof = ImageUploadField()
    bank_account_id = serializers.IntegerField(required=False, allow_null=True)
    delivery_address = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def validate_items(self, value: str) -> list[dict]:
        try:
            parsed = json.loads(value)
        except (TypeError, ValueError):
            raise serializers.ValidationError(ITEMS_NOT_JSON) from None
        cart = CartSerializer(data={"items": parsed})
        if not cart.is_valid():
            raise serializers.ValidationError(cart.errors["items"])
        return cart.validated_data["items"]

    def validate_bank_account_id(self, value: int | None) -> BankAccount | None:
        if value is None:
            return None
        bank = BankAccount.objects.filter(shop=self.context["shop"], pk=value).first()
        if bank is None:
            raise serializers.ValidationError(BANK_UNKNOWN)
        return bank

    def validate(self, attrs: dict) -> dict:
        if "bank_account_id" in attrs:
            attrs["bank_account"] = attrs.pop("bank_account_id")
        return attrs


class OrderShopContactSerializer(serializers.Serializer):
    name = serializers.CharField()
    phone = serializers.CharField()
    whatsapp = serializers.CharField()
    whatsapp_url = serializers.URLField()


class OrderCreatedSerializer(serializers.ModelSerializer):
    """Reponse 201 : reference, montants et contact WhatsApp de la boutique."""

    remaining_amount = serializers.IntegerField(read_only=True)
    shop = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "reference",
            "status",
            "total_amount",
            "deposit_required",
            "amount_paid",
            "remaining_amount",
            "created_at",
            "shop",
        ]
        read_only_fields = fields

    @extend_schema_field(OrderShopContactSerializer)
    def get_shop(self, order: Order) -> dict:
        shop = order.shop
        text = gettext("Bonjour, j'ai passé la commande %(reference)s.") % {
            "reference": order.reference
        }
        return {
            "name": shop.name,
            "phone": shop.phone,
            "whatsapp": shop.whatsapp,
            "whatsapp_url": build_whatsapp_url(shop.whatsapp, text),
        }


# --- Suivi sans compte (RG-49) ------------------------------------------------------
TRACK_MAX_REFERENCES = 20


class TrackRequestSerializer(serializers.Serializer):
    customer_phone = PhoneField()
    references = serializers.ListField(
        child=serializers.CharField(max_length=20),
        allow_empty=False,
        max_length=TRACK_MAX_REFERENCES,
    )

    def validate_references(self, value: list[str]) -> list[str]:
        """Sans espaces, en majuscules, doublons retires (ordre conserve)."""
        return list(dict.fromkeys(reference.strip().upper() for reference in value))


class TrackedShopSerializer(serializers.Serializer):
    name = serializers.CharField()
    slug = serializers.CharField()
    phone = serializers.CharField()
    whatsapp_url = serializers.URLField()


class TrackedOrderSerializer(serializers.ModelSerializer):
    shop = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "reference",
            "status",
            "rejection_reason",
            "total_amount",
            "amount_paid",
            "created_at",
            "updated_at",
            "shop",
        ]
        read_only_fields = fields

    @extend_schema_field(TrackedShopSerializer)
    def get_shop(self, order: Order) -> dict:
        shop = order.shop
        return {
            "name": shop.name,
            "slug": shop.slug,
            "phone": shop.phone,
            "whatsapp_url": build_whatsapp_url(shop.whatsapp),
        }


class TrackResponseSerializer(serializers.Serializer):
    results = TrackedOrderSerializer(many=True)


# --- Espace boutique ----------------------------------------------------------------
class OrderSummarySerializer(serializers.ModelSerializer):
    """Objet `OrderSummary` ; `items_count` vient de l'annotation du selecteur."""

    remaining_amount = serializers.IntegerField(read_only=True)
    items_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "reference",
            "customer_name",
            "customer_phone",
            "total_amount",
            "deposit_required",
            "amount_paid",
            "remaining_amount",
            "status",
            "items_count",
            "created_at",
        ]
        read_only_fields = fields


class OrderItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(read_only=True, allow_null=True)
    product_thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "product_id",
            "product_name_fr",
            "product_name_ar",
            "product_thumbnail_url",
            "unit_price",
            "quantity",
            "line_total",
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.URLField(allow_null=True))
    def get_product_thumbnail_url(self, item: OrderItem) -> str | None:
        """Copie du chemin au moment de l'achat ; absente pour une ancienne commande."""
        if not item.product_thumbnail:
            return None
        url = default_storage.url(item.product_thumbnail)
        return absolute_url(self.context.get("request"), url)


class OrderDetailSerializer(OrderSummarySerializer):
    """Objet `OrderDetail` (= `OrderSummary` + details, lignes et liens)."""

    bank_name = serializers.CharField(source="bank_name_snapshot", read_only=True)
    payment_proof_url = serializers.SerializerMethodField()
    customer_whatsapp_url = serializers.SerializerMethodField()
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta(OrderSummarySerializer.Meta):
        fields = [
            *OrderSummarySerializer.Meta.fields,
            "delivery_address",
            "bank_name",
            "deposit_percent",
            "payment_proof_url",
            "customer_whatsapp_url",
            "rejection_reason",
            "confirmed_at",
            "delivered_at",
            "rejected_at",
            "updated_at",
            "items",
        ]
        read_only_fields = fields

    @extend_schema_field(OpenApiTypes.URI)
    def get_payment_proof_url(self, order: Order) -> str:
        url = reverse("orders-shop-payment-proof", kwargs={"pk": order.pk})
        return absolute_url(self.context.get("request"), url)

    @extend_schema_field(OpenApiTypes.URI)
    def get_customer_whatsapp_url(self, order: Order) -> str:
        text = gettext("Bonjour %(name)s, concernant votre commande %(reference)s.") % {
            "name": order.customer_name,
            "reference": order.reference,
        }
        return build_whatsapp_url(order.customer_phone, text)


class OrderRejectSerializer(serializers.Serializer):
    reason = serializers.CharField(min_length=5, max_length=500)


# --- Tableau de bord ----------------------------------------------------------------
MONTH_INVALID = _("Saisissez un mois au format AAAA-MM.")
MONTH_IN_FUTURE = _("Le mois demandé n'a pas encore commencé.")


class DashboardQuerySerializer(serializers.Serializer):
    """`month` facultatif (`AAAA-MM`) ; defaut : mois en cours, fuseau Africa/Nouakchott."""

    month = serializers.CharField(required=False, allow_blank=True)

    def validate_month(self, value: str) -> tuple[int, int]:
        if not value:
            return current_month()
        match = re.fullmatch(r"(\d{4})-(\d{2})", value.strip())
        if not match or not 1 <= int(match.group(2)) <= 12 or int(match.group(1)) < 2000:
            raise serializers.ValidationError(MONTH_INVALID)
        year, month = int(match.group(1)), int(match.group(2))
        if (year, month) > current_month(timezone.now()):
            raise serializers.ValidationError(MONTH_IN_FUTURE)
        return year, month


class DailyRevenueSerializer(serializers.Serializer):
    date = serializers.DateField()
    amount = serializers.IntegerField()


class RevenueSerializer(serializers.Serializer):
    month = serializers.CharField()
    amount = serializers.IntegerField()
    delivered_orders = serializers.IntegerField()
    previous_month_amount = serializers.IntegerField()
    daily = DailyRevenueSerializer(many=True)


class SubscriptionSerializer(serializers.Serializer):
    expires_at = serializers.DateTimeField(allow_null=True)
    days_left = serializers.IntegerField()
    level = serializers.ChoiceField(choices=["OK", "WARNING", "DANGER"])
    whatsapp_url = serializers.CharField(allow_blank=True)


class OrderCountersSerializer(serializers.Serializer):
    submitted = serializers.IntegerField()
    confirmed = serializers.IntegerField()


class ProductCountersSerializer(serializers.Serializer):
    published = serializers.IntegerField()
    draft = serializers.IntegerField()
    import_errors = serializers.IntegerField()


class DashboardSerializer(serializers.Serializer):
    revenue = RevenueSerializer()
    subscription = SubscriptionSerializer()
    orders = OrderCountersSerializer()
    products = ProductCountersSerializer()
