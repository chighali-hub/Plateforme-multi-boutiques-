"""Panier du site public : devis recalcule par le serveur (RG-43, RG-44).

Voir 03-reference-api.md section 10.
"""

from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.i18n import request_language
from apps.core.models import PlatformSettings
from apps.core.openapi import LANG_PARAMETER, error_responses
from apps.core.views import PublicEndpointMixin
from apps.shops.selectors import get_public_shop

from . import serializers
from .pricing import compute_cart, compute_deposit

TAG_PUBLIC_CART = "Public - Panier"


class CartQuoteView(PublicEndpointMixin, APIView):
    @extend_schema(
        tags=[TAG_PUBLIC_CART],
        summary="Devis du panier",
        description="Recalcule le panier d'une boutique à partir des prix de la base : les "
        "prix envoyés par le client sont ignorés. Les produits supprimés, dépubliés, "
        "indisponibles ou d'une autre boutique sont exclus du total et renvoyés dans "
        "`unavailable_product_ids`. `deposit_amount` = arrondi supérieur de "
        "`total_amount × deposit_percent / 100`.",
        parameters=[LANG_PARAMETER],
        request=serializers.CartSerializer,
        responses={
            200: serializers.CartQuoteSerializer,
            **error_responses("400 VALIDATION_ERROR", "404 NOT_FOUND", "429 THROTTLED"),
        },
    )
    def post(self, request, slug: str):
        lang = request_language(request)
        shop = get_public_shop(slug)
        cart = serializers.CartSerializer(data=request.data)
        cart.is_valid(raise_exception=True)
        result = compute_cart(shop, cart.validated_data["items"])
        deposit_percent = PlatformSettings.load().deposit_percent
        data = {
            "items": result.lines,
            "unavailable_product_ids": result.unavailable_product_ids,
            "total_amount": result.total_amount,
            "deposit_percent": deposit_percent,
            "deposit_amount": compute_deposit(result.total_amount, deposit_percent),
            "banks": shop.bank_accounts.order_by("id"),
            "shop": shop,
        }
        context = {"request": request, "lang": lang}
        return Response(serializers.CartQuoteSerializer(data, context=context).data)
