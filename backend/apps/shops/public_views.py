"""Vues du site public : liste, suggestions et page d'une boutique.

Voir 03-reference-api.md section 10. Endpoints sans compte (🌐) ; une boutique
non visible (RG-40) renvoie 404 sur toutes ses routes.
"""

import hashlib

from django.core.cache import cache
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.selectors import get_public_catalog_summary, get_public_categories
from apps.core.i18n import request_language
from apps.core.openapi import LANG_PARAMETER, error_responses
from apps.core.pagination import PublicPagination
from apps.core.search import parse_search
from apps.core.views import PublicEndpointMixin

from . import public_serializers as serializers
from . import selectors

TAG_PUBLIC_SHOPS = "Public - Boutiques"
# Liste sans recherche mise en cache 60 s (02-phases.md, phase 7).
SHOP_LIST_CACHE_SECONDS = 60
SHOP_LIST_CACHE_PREFIX = "public:shops:"


def shop_list_cache_key(request, lang: str) -> str:
    """Cle de cache : langue + URL complete (hote, page, taille de page)."""
    raw = f"{lang}|{request.build_absolute_uri()}"
    return SHOP_LIST_CACHE_PREFIX + hashlib.sha256(raw.encode()).hexdigest()


class PublicShopListView(PublicEndpointMixin, ListAPIView):
    serializer_class = serializers.PublicShopCardSerializer
    pagination_class = PublicPagination
    filter_backends: list = []

    @extend_schema(
        tags=[TAG_PUBLIC_SHOPS],
        summary="Boutiques (page d'accueil)",
        description="Boutiques visibles, présentées en cartes. Avec `search` : recherche "
        "insensible à la casse, aux accents et aux fautes de frappe dans le nom et la "
        "description de la langue active, triée par pertinence (RG-42). Sans `search` : "
        "validées le plus récemment d'abord ; la liste est mise en cache 60 s.",
        parameters=[
            OpenApiParameter(
                "search",
                str,
                description="Texte recherché (100 caractères max) ; ignoré s'il fait moins "
                "de 2 caractères après normalisation.",
            ),
            LANG_PARAMETER,
        ],
        responses={
            200: serializers.PublicShopCardSerializer(many=True),
            **error_responses("400 VALIDATION_ERROR", "404 NOT_FOUND", "429 THROTTLED"),
        },
    )
    def get(self, request, *args, **kwargs):
        lang = request_language(request)
        params = serializers.ShopSearchQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        query = parse_search(params.validated_data.get("search"))

        cache_key = None if query else shop_list_cache_key(request, lang)
        if cache_key and (cached := cache.get(cache_key)) is not None:
            return Response(cached)

        page = self.paginate_queryset(selectors.get_public_shops(lang, query))
        context = {"request": request, "lang": lang}
        data = self.get_paginated_response(
            serializers.PublicShopCardSerializer(page, many=True, context=context).data
        ).data
        if cache_key:
            cache.set(cache_key, data, SHOP_LIST_CACHE_SECONDS)
        return Response(data)


class PublicShopSuggestView(PublicEndpointMixin, APIView):
    @extend_schema(
        tags=[TAG_PUBLIC_SHOPS],
        summary="Suggestions pendant la frappe",
        description="8 boutiques au plus, triées par pertinence. Même recherche que la liste.",
        parameters=[
            OpenApiParameter("q", str, required=True, description="2 à 100 caractères."),
            LANG_PARAMETER,
        ],
        responses={
            200: serializers.PublicShopSuggestionSerializer(many=True),
            **error_responses("400 VALIDATION_ERROR", "429 THROTTLED"),
        },
    )
    def get(self, request):
        lang = request_language(request)
        params = serializers.ShopSuggestQuerySerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        shops = selectors.suggest_shops(lang, parse_search(params.validated_data["q"]))
        context = {"request": request, "lang": lang}
        return Response(
            serializers.PublicShopSuggestionSerializer(shops, many=True, context=context).data
        )


class PublicShopDetailView(PublicEndpointMixin, APIView):
    @extend_schema(
        tags=[TAG_PUBLIC_SHOPS],
        summary="Page d'une boutique",
        description="Coordonnées, design, catégories qui contiennent au moins un produit "
        "visible, bornes de prix et compteurs. `has_multiple_categories` est faux s'il y a "
        "moins de deux catégories visibles : le front n'affiche alors pas de filtre de "
        "catégories.",
        parameters=[LANG_PARAMETER],
        responses={
            200: serializers.PublicShopDetailSerializer,
            **error_responses("400 VALIDATION_ERROR", "404 NOT_FOUND", "429 THROTTLED"),
        },
    )
    def get(self, request, slug: str):
        lang = request_language(request)
        shop = selectors.get_public_shop(slug)
        context = {
            "request": request,
            "lang": lang,
            "categories": list(get_public_categories(shop)),
            "summary": get_public_catalog_summary(shop),
        }
        return Response(serializers.PublicShopDetailSerializer(shop, context=context).data)
