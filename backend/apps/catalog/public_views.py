"""Produits du site public : liste filtree et detail.

Voir 03-reference-api.md section 10. Seuls les produits visibles (RG-41 : publies
et disponibles) d'une boutique visible (RG-40) sont lus ; sinon 404.
"""

from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.i18n import request_language
from apps.core.openapi import LANG_PARAMETER, error_responses
from apps.core.pagination import PublicPagination
from apps.core.views import PublicEndpointMixin
from apps.shops.selectors import get_public_shop

from . import public_serializers as serializers
from . import selectors
from .filters import PublicProductFilterSet
from .models import Product

TAG_PUBLIC_PRODUCTS = "Public - Produits"


class PublicProductListView(PublicEndpointMixin, ListAPIView):
    serializer_class = serializers.PublicProductSerializer
    pagination_class = PublicPagination
    filter_backends = [DjangoFilterBackend]
    filterset_class = PublicProductFilterSet

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Product.objects.none()
        return selectors.get_public_products(self.request.public_shop)

    def get_serializer_context(self):
        return {**super().get_serializer_context(), "lang": self.request.public_lang}

    @extend_schema(
        tags=[TAG_PUBLIC_PRODUCTS],
        summary="Produits d'une boutique",
        description="Produits publiés et disponibles. Les filtres se combinent (ET logique) ; "
        "une valeur invalide renvoie 400 VALIDATION_ERROR.",
        parameters=[
            OpenApiParameter("category", int, description="Catégorie de cette boutique."),
            OpenApiParameter("min_price", int, description="Prix minimum, inclus (≥ 0)."),
            OpenApiParameter(
                "max_price",
                int,
                description="Prix maximum, inclus (≥ 0) ; `min_price > max_price` → 400.",
            ),
            LANG_PARAMETER,
        ],
        responses={
            200: serializers.PublicProductSerializer(many=True),
            **error_responses("400 VALIDATION_ERROR", "404 NOT_FOUND", "429 THROTTLED"),
        },
    )
    def get(self, request, slug: str):
        request.public_lang = request_language(request)
        request.public_shop = get_public_shop(slug)
        return super().get(request, slug=slug)


class PublicProductDetailView(PublicEndpointMixin, APIView):
    @extend_schema(
        tags=[TAG_PUBLIC_PRODUCTS],
        summary="Détail d'un produit",
        description="Un produit brouillon, indisponible ou d'une autre boutique renvoie 404.",
        parameters=[LANG_PARAMETER],
        responses={
            200: serializers.PublicProductDetailSerializer,
            **error_responses("400 VALIDATION_ERROR", "404 NOT_FOUND", "429 THROTTLED"),
        },
    )
    def get(self, request, slug: str, pk: int):
        lang = request_language(request)
        shop = get_public_shop(slug)
        product = get_object_or_404(selectors.get_public_products(shop), pk=pk)
        context = {"request": request, "lang": lang}
        return Response(serializers.PublicProductDetailSerializer(product, context=context).data)
