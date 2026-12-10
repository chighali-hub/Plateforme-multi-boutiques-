"""Vues des commandes : devis, soumission et suivi (site public), commandes et
tableau de bord (espace boutique).

Voir 03-reference-api.md sections 8 et 10 (RG-43 a RG-50).
"""

from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.i18n import request_language
from apps.core.models import PlatformSettings
from apps.core.openapi import LANG_PARAMETER, error_responses
from apps.core.permissions import IsShopOwner, ShopStateAllowed, admin_contact_details
from apps.core.storage import private_file_response
from apps.core.views import PublicEndpointMixin
from apps.shops.models import ShopState
from apps.shops.selectors import get_public_shop

from . import selectors, serializers, services
from .filters import OrderFilterSet
from .models import Order
from .pricing import compute_cart, compute_deposit
from .throttling import PhoneRateThrottle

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


# --- Commande et suivi (site public) ----------------------------------------------
TAG_PUBLIC_ORDERS = "Public - Commandes"
TAG_SHOP_ORDERS = "Boutique - Commandes"
TAG_SHOP_DASHBOARD = "Boutique - Tableau de bord"


class OrderSubmitView(PublicEndpointMixin, APIView):
    parser_classes = [MultiPartParser, FormParser]
    throttle_scope = "order_submit"
    # Limite par IP (portee `order_submit`, classes par defaut) + 10 commandes/jour par numero.
    throttle_classes = [*APIView.throttle_classes, PhoneRateThrottle]

    @extend_schema(
        tags=[TAG_PUBLIC_ORDERS],
        summary="Soumettre le paiement (passer la commande)",
        description="Le serveur recalcule le panier depuis la base. Si un produit est devenu "
        "indisponible : `409 CART_CHANGED` (`unavailable_product_ids`, `current_total`) ; le "
        "front rappelle alors le devis. Un montant payé inférieur à l'acompte est accepté "
        "(RG-44), supérieur au total il est refusé. Limites : 5 requêtes/heure par IP et 10 "
        "commandes/jour par numéro de téléphone.",
        parameters=[LANG_PARAMETER],
        request={"multipart/form-data": serializers.OrderSubmitSerializer},
        responses={
            201: serializers.OrderCreatedSerializer,
            **error_responses(
                "400 VALIDATION_ERROR",
                "404 NOT_FOUND",
                "409 CART_CHANGED",
                "413 FILE_TOO_LARGE",
                "429 THROTTLED",
            ),
        },
    )
    def post(self, request, slug: str):
        shop = get_public_shop(slug)
        serializer = serializers.OrderSubmitSerializer(data=request.data, context={"shop": shop})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        order = services.submit_order(
            shop, data["items"], data["payment_proof"], **services.order_fields_from(data)
        )
        return Response(
            serializers.OrderCreatedSerializer(order).data, status=status.HTTP_201_CREATED
        )


class OrderTrackView(PublicEndpointMixin, APIView):
    throttle_scope = "order_track"

    @extend_schema(
        tags=[TAG_PUBLIC_ORDERS],
        summary="Suivre mes commandes",
        description="Commandes dont la référence ET le téléphone correspondent (RG-49). Une "
        "référence inconnue ou dont le téléphone ne correspond pas est simplement absente. "
        "1 à 20 références ; 30 requêtes/minute par IP.",
        request=serializers.TrackRequestSerializer,
        responses={
            200: serializers.TrackResponseSerializer,
            **error_responses("400 VALIDATION_ERROR", "429 THROTTLED"),
        },
    )
    def post(self, request):
        serializer = serializers.TrackRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        orders = selectors.track_orders(
            serializer.validated_data["customer_phone"], serializer.validated_data["references"]
        )
        return Response({"results": serializers.TrackedOrderSerializer(orders, many=True).data})


# --- Espace boutique ----------------------------------------------------------------
SHOP_ERRORS = (
    "401 AUTHENTICATION_REQUIRED",
    "403 PERMISSION_DENIED",
    "403 SHOP_BLOCKED",
    "403 SHOP_EXPIRED",
    "403 SHOP_STATE_FORBIDDEN",
)


def _get_order(request, pk: int):
    """Commande de la boutique connectee ; celle d'une autre boutique renvoie 404."""
    return get_object_or_404(selectors.get_shop_order_detail(request.shop), pk=pk)


def _detail_response(request, pk: int) -> Response:
    order = _get_order(request, pk)
    return Response(serializers.OrderDetailSerializer(order, context={"request": request}).data)


class ShopOrderListView(ListAPIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    serializer_class = serializers.OrderSummarySerializer
    filter_backends = [DjangoFilterBackend]
    filterset_class = OrderFilterSet

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()
        return selectors.get_shop_orders(self.request.shop)

    @extend_schema(
        tags=[TAG_SHOP_ORDERS],
        summary="Mes commandes",
        description="Commandes reçues, les plus récentes d'abord. Les filtres se combinent ; une "
        "valeur invalide renvoie 400.",
        responses={
            200: serializers.OrderSummarySerializer(many=True),
            **error_responses("400 VALIDATION_ERROR", *SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class ShopOrderDetailView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_SHOP_ORDERS],
        summary="Détail d'une commande",
        responses={
            200: serializers.OrderDetailSerializer,
            **error_responses(*SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, pk: int):
        return _detail_response(request, pk)


class PaymentProofView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_SHOP_ORDERS],
        summary="Capture du paiement",
        description="Image privée, servie avec `Cache-Control: private, no-store`.",
        responses={
            (200, "image/*"): OpenApiResponse(OpenApiTypes.BINARY),
            **error_responses(*SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, pk: int):
        order = _get_order(request, pk)
        if not order.payment_proof:
            raise NotFound()
        return private_file_response(order.payment_proof)


TRANSITION_ERRORS = (*SHOP_ERRORS, "404 NOT_FOUND", "409 INVALID_STATE_TRANSITION")


class ConfirmOrderView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_SHOP_ORDERS],
        summary="Confirmer une commande",
        description="`SUBMITTED → CONFIRMED` : la capture a été vérifiée.",
        request=None,
        responses={200: serializers.OrderDetailSerializer, **error_responses(*TRANSITION_ERRORS)},
    )
    def post(self, request, pk: int):
        services.confirm_order(_get_order(request, pk))
        return _detail_response(request, pk)


class DeliverOrderView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_SHOP_ORDERS],
        summary="Marquer une commande livrée",
        description="`CONFIRMED → DELIVERED` : le total entre dans le revenu du mois (RG-50).",
        request=None,
        responses={200: serializers.OrderDetailSerializer, **error_responses(*TRANSITION_ERRORS)},
    )
    def post(self, request, pk: int):
        services.deliver_order(_get_order(request, pk))
        return _detail_response(request, pk)


class RejectOrderView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_SHOP_ORDERS],
        summary="Refuser une commande",
        description="`SUBMITTED` ou `CONFIRMED → REJECTED`, avec un motif (5 à 500 caractères) "
        "visible par le client dans le suivi.",
        request=serializers.OrderRejectSerializer,
        responses={
            200: serializers.OrderDetailSerializer,
            **error_responses("400 VALIDATION_ERROR", *TRANSITION_ERRORS),
        },
    )
    def post(self, request, pk: int):
        order = _get_order(request, pk)
        serializer = serializers.OrderRejectSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.reject_order(order, serializer.validated_data["reason"])
        return _detail_response(request, pk)


class ShopDashboardView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_SHOP_DASHBOARD],
        summary="Tableau de bord de la boutique",
        description="Revenu du mois (total des commandes livrées dans le mois, fuseau "
        "Africa/Nouakchott, RG-50), carte d'expiration, commandes à traiter, état du catalogue.",
        parameters=[
            OpenApiParameter(
                "month", str, description="`AAAA-MM` ; défaut : mois en cours. Pas de mois futur."
            )
        ],
        responses={
            200: serializers.DashboardSerializer,
            **error_responses("400 VALIDATION_ERROR", *SHOP_ERRORS),
        },
    )
    def get(self, request):
        params = serializers.DashboardQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        year, month = params.validated_data.get("month") or selectors.current_month()
        shop = request.shop
        days_left = shop.days_left()
        data = {
            "revenue": selectors.revenue(shop, year, month),
            "subscription": {
                "expires_at": shop.expires_at,
                "days_left": days_left,
                "level": selectors.subscription_level(days_left),
                "whatsapp_url": admin_contact_details(shop)["whatsapp_url"],
            },
            **selectors.dashboard_counters(shop),
        }
        return Response(serializers.DashboardSerializer(data).data)
