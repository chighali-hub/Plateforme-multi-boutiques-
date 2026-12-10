"""Vues du catalogue de l'espace boutique : categories et produits.

Voir 03-reference-api.md section 6. Tous ces endpoints exigent l'etat ACTIVE
(matrice de la section 0.3) et partent toujours de `request.shop`.
"""

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.openapi import error_responses
from apps.core.permissions import IsShopOwner, ShopStateAllowed
from apps.shops.models import ShopState

from . import import_files, selectors, serializers, services
from .filters import ImportErrorRowFilterSet, ProductFilterSet
from .models import Category, ImportErrorRow, ImportJob, Product

TAG_CATEGORIES = "Boutique - Catégories"
TAG_PRODUCTS = "Boutique - Produits"
TAG_IMPORT = "Boutique - Import de produits"

SHOP_ERRORS = (
    "401 AUTHENTICATION_REQUIRED",
    "403 PERMISSION_DENIED",
    "403 SHOP_BLOCKED",
    "403 SHOP_EXPIRED",
    "403 SHOP_STATE_FORBIDDEN",
)


def _get_category(request, pk: int) -> Category:
    """Categorie de la boutique connectee, avec `products_count`.

    Une categorie d'une autre boutique renvoie 404, jamais 403.
    """
    return get_object_or_404(selectors.get_shop_categories(request.shop), pk=pk)


class CategoryListCreateView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_CATEGORIES],
        summary="Mes catégories",
        description="Liste non paginée, triée par `sort_order`, puis `name_fr`.",
        responses={
            200: serializers.CategorySerializer(many=True),
            **error_responses(*SHOP_ERRORS),
        },
    )
    def get(self, request):
        categories = selectors.get_shop_categories(request.shop)
        return Response(serializers.CategorySerializer(categories, many=True).data)

    @extend_schema(
        tags=[TAG_CATEGORIES],
        summary="Ajouter une catégorie",
        request=serializers.CategorySerializer,
        responses={
            201: serializers.CategorySerializer,
            **error_responses("400 VALIDATION_ERROR", *SHOP_ERRORS, "409 LIMIT_REACHED"),
        },
    )
    def post(self, request):
        serializer = serializers.CategorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        category = services.create_category(request.shop, serializer.validated_data)
        return Response(
            serializers.CategorySerializer(_get_category(request, category.pk)).data,
            status=status.HTTP_201_CREATED,
        )


class CategoryDetailView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_CATEGORIES],
        summary="Modifier une catégorie",
        request=serializers.CategorySerializer(partial=True),
        responses={
            200: serializers.CategorySerializer,
            **error_responses("400 VALIDATION_ERROR", *SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def patch(self, request, pk: int):
        category = _get_category(request, pk)
        serializer = serializers.CategorySerializer(category, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        services.update_category(category, serializer.validated_data)
        return Response(serializers.CategorySerializer(_get_category(request, pk)).data)

    @extend_schema(
        tags=[TAG_CATEGORIES],
        summary="Supprimer une catégorie",
        description="Les produits de la catégorie deviennent sans catégorie (RG-32).",
        responses={204: None, **error_responses(*SHOP_ERRORS, "404 NOT_FOUND")},
    )
    def delete(self, request, pk: int):
        services.delete_category(_get_category(request, pk))
        return Response(status=status.HTTP_204_NO_CONTENT)


# --- Produits ---------------------------------------------------------------------
PRODUCT_WRITE_ERRORS = ("400 VALIDATION_ERROR", *SHOP_ERRORS, "413 FILE_TOO_LARGE")


def _get_product(request, pk: int) -> Product:
    """Produit de la boutique connectee ; celui d'une autre boutique renvoie 404."""
    return get_object_or_404(selectors.get_shop_products(request.shop), pk=pk)


def _product_response(request, pk: int, http_status: int = status.HTTP_200_OK) -> Response:
    """Relit le produit (categorie comprise) et le renvoie au format `Product`."""
    product = _get_product(request, pk)
    data = serializers.ProductSerializer(product, context={"request": request}).data
    return Response(data, status=http_status)


class ProductListCreateView(ListAPIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    serializer_class = serializers.ProductSerializer
    # Filtres stricts (400 sur une valeur invalide) ; tri compris (`ordering`).
    filter_backends = [DjangoFilterBackend]
    filterset_class = ProductFilterSet

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            # Generation du schema Swagger : aucune boutique connectee.
            return Product.objects.none()
        return selectors.get_shop_products(self.request.shop)

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Mes produits",
        description="Page de produits de la boutique, brouillons compris. Les filtres se "
        "combinent (ET logique) ; une valeur invalide renvoie 400 VALIDATION_ERROR. Tri par "
        "défaut : du plus récent au plus ancien.",
        parameters=[
            OpenApiParameter(
                "import_job",
                int,
                description="Identifiant d'un import (entier ≥ 1) : produits issus de cet import "
                "(liste 1 : `?status=DRAFT&import_job=12`).",
            ),
            OpenApiParameter("min_price", int, description="Prix minimum, inclus (entier ≥ 0)."),
            OpenApiParameter(
                "max_price",
                int,
                description="Prix maximum, inclus (entier ≥ 0) ; `min_price > max_price` → 400.",
            ),
        ],
        responses={
            200: serializers.ProductSerializer(many=True),
            **error_responses("400 VALIDATION_ERROR", *SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Ajouter un produit",
        request={"multipart/form-data": serializers.ProductWriteSerializer},
        responses={
            201: serializers.ProductSerializer,
            **error_responses(*PRODUCT_WRITE_ERRORS, "409 LIMIT_REACHED"),
        },
    )
    def post(self, request):
        serializer = serializers.ProductWriteSerializer(
            data=request.data, context={"shop": request.shop}
        )
        serializer.is_valid(raise_exception=True)
        product = services.create_product_from_data(
            request.shop, serializer.product_fields(), serializer.validated_data["image"]
        )
        return _product_response(request, product.pk, status.HTTP_201_CREATED)


class ProductDetailView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Détail d'un produit",
        responses={
            200: serializers.ProductSerializer,
            **error_responses(*SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, pk: int):
        return _product_response(request, pk)

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Modifier un produit",
        description="Mêmes champs que la création, tous facultatifs. JSON accepté si aucune "
        "image n'est envoyée.",
        request={
            "multipart/form-data": serializers.ProductWriteSerializer(partial=True),
            "application/json": serializers.ProductWriteSerializer(partial=True),
        },
        responses={
            200: serializers.ProductSerializer,
            **error_responses(*PRODUCT_WRITE_ERRORS, "404 NOT_FOUND"),
        },
    )
    def patch(self, request, pk: int):
        product = _get_product(request, pk)
        serializer = serializers.ProductWriteSerializer(
            data=request.data, partial=True, context={"shop": request.shop}
        )
        serializer.is_valid(raise_exception=True)
        services.update_product(
            product, serializer.product_fields(), serializer.validated_data.get("image")
        )
        return _product_response(request, pk)

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Supprimer un produit",
        description="Suppression définitive ; les commandes gardent leurs copies.",
        responses={204: None, **error_responses(*SHOP_ERRORS, "404 NOT_FOUND")},
    )
    def delete(self, request, pk: int):
        services.delete_product(_get_product(request, pk))
        return Response(status=status.HTTP_204_NO_CONTENT)


# --- Actions groupees -------------------------------------------------------------
BULK_ERRORS = ("400 VALIDATION_ERROR", *SHOP_ERRORS, "405 METHOD_NOT_ALLOWED")


class ProductBulkPublishView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Publier la sélection",
        description="Publie les brouillons choisis (RG-35, liste 1 de l'import). Un identifiant "
        "inexistant ou d'une autre boutique est renvoyé dans `skipped` avec la raison "
        "`NOT_FOUND` ; un produit déjà publié avec `ALREADY_PUBLISHED`. `ids` : 1 à 1 000 "
        "entiers, doublons ignorés ; les listes suivent l'ordre des `ids`.",
        request=serializers.BulkIdsSerializer,
        responses={200: serializers.BulkPublishResultSerializer, **error_responses(*BULK_ERRORS)},
    )
    def post(self, request):
        serializer = serializers.BulkIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.bulk_publish_products(request.shop, serializer.validated_data["ids"])
        return Response(serializers.BulkPublishResultSerializer(result).data)


class ProductBulkUpdateView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Modifier la sélection",
        description="Change la catégorie (`category_id` : entier, ou `null` pour « sans "
        "catégorie ») et/ou la disponibilité (`is_available`) des produits choisis ; au "
        "moins un des deux champs. Les identifiants inexistants ou d'une autre boutique sont "
        "ignorés et non comptés. `ids` : 1 à 1 000 entiers, doublons ignorés.",
        request=serializers.BulkUpdateSerializer,
        responses={200: serializers.BulkUpdateResultSerializer, **error_responses(*BULK_ERRORS)},
    )
    def post(self, request):
        serializer = serializers.BulkUpdateSerializer(
            data=request.data, context={"shop": request.shop}
        )
        serializer.is_valid(raise_exception=True)
        updated = services.bulk_update_products(
            request.shop, serializer.validated_data["ids"], serializer.product_fields()
        )
        return Response({"updated_count": updated})


class ProductBulkDeleteView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_PRODUCTS],
        summary="Supprimer la sélection",
        description="Suppression définitive des produits choisis et de leurs images ; les "
        "commandes gardent leurs copies. Les identifiants inexistants ou d'une autre boutique "
        "sont ignorés et non comptés. `ids` : 1 à 1 000 entiers, doublons ignorés.",
        request=serializers.BulkIdsSerializer,
        responses={200: serializers.BulkDeleteResultSerializer, **error_responses(*BULK_ERRORS)},
    )
    def post(self, request):
        serializer = serializers.BulkIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        deleted = services.bulk_delete_products(request.shop, serializer.validated_data["ids"])
        return Response({"deleted_count": deleted})


# --- Import en masse Excel + ZIP --------------------------------------------------
class ImportTemplateView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Télécharger le modèle Excel",
        description="Fichier `modele-import-produits.xlsx` : feuille `Produits` (en-têtes "
        "`nom_fr`, `nom_ar`, `description_fr`, `description_ar`, `prix`, `categorie`, "
        "`image`), feuille `Instructions` (français et arabe, avec un exemple) et feuille "
        "`Catégories` (catégories existantes de la boutique).",
        responses={
            (200, import_files.XLSX_CONTENT_TYPE): OpenApiResponse(OpenApiTypes.BINARY),
            **error_responses(*SHOP_ERRORS),
        },
    )
    def get(self, request):
        names = selectors.get_shop_categories(request.shop).values_list("name_fr", "name_ar")
        content = import_files.build_template(names)
        response = HttpResponse(content, content_type=import_files.XLSX_CONTENT_TYPE)
        response["Content-Disposition"] = f'attachment; filename="{import_files.TEMPLATE_FILENAME}"'
        response["Cache-Control"] = "private, no-store"
        return response


class ImportCreateView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Importer des produits (Excel + ZIP)",
        description="Contrôle immédiat des fichiers (structure de l'Excel, sûreté du ZIP), "
        "puis traitement des lignes en arrière-plan. Le front interroge "
        "`GET /shop/products/import/jobs/{id}/` jusqu'à `COMPLETED` ou `FAILED`. Un import "
        "déjà en cours est signalé avant la lecture des fichiers.",
        request={"multipart/form-data": serializers.ImportUploadSerializer},
        responses={
            202: serializers.ImportJobSerializer,
            **error_responses(
                "400 VALIDATION_ERROR",
                *SHOP_ERRORS,
                "409 IMPORT_ALREADY_RUNNING",
                "409 LIMIT_REACHED",
                "413 FILE_TOO_LARGE",
            ),
        },
    )
    def post(self, request):
        services.ensure_no_active_import(request.shop)
        serializer = serializers.ImportUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        excel = serializer.validated_data["excel_file"]
        job = services.start_import(
            request.shop, excel.file, serializer.validated_data["zip_file"], excel.row_count
        )
        return Response(serializers.ImportJobSerializer(job).data, status=status.HTTP_202_ACCEPTED)


class ImportJobListView(ListAPIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    serializer_class = serializers.ImportJobSerializer

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ImportJob.objects.none()
        return selectors.get_shop_import_jobs(self.request.shop)

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Mes imports",
        description="Imports de la boutique, du plus récent au plus ancien.",
        responses={
            200: serializers.ImportJobSerializer(many=True),
            **error_responses(*SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class ImportJobDetailView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Suivre un import",
        description="État et compteurs d'un import ; à interroger toutes les 3 s pendant "
        "le traitement.",
        responses={
            200: serializers.ImportJobSerializer,
            **error_responses(*SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, pk: int):
        job = get_object_or_404(selectors.get_shop_import_jobs(request.shop), pk=pk)
        return Response(serializers.ImportJobSerializer(job).data)


def _get_error_row(request, pk: int) -> ImportErrorRow:
    """Ligne d'erreur de la boutique connectee ; celle d'une autre boutique renvoie 404."""
    return get_object_or_404(selectors.get_shop_import_error_rows(request.shop), pk=pk)


def _error_row_response(request, row: ImportErrorRow) -> Response:
    return Response(serializers.ImportErrorRowSerializer(row, context={"request": request}).data)


class ImportErrorListView(ListAPIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    serializer_class = serializers.ImportErrorRowSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_class = ImportErrorRowFilterSet

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ImportErrorRow.objects.none()
        return selectors.get_shop_import_error_rows(self.request.shop)

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Lignes en erreur (liste 2)",
        description="Lignes d'import à corriger, triées par import puis numéro de ligne. Les "
        "messages d'erreur sont traduits selon `Accept-Language`.",
        parameters=[
            OpenApiParameter("job", int, description="Identifiant d'un import (entier ≥ 1).")
        ],
        responses={
            200: serializers.ImportErrorRowSerializer(many=True),
            **error_responses("400 VALIDATION_ERROR", *SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class ImportErrorDetailView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Détail d'une ligne en erreur",
        responses={
            200: serializers.ImportErrorRowSerializer,
            **error_responses(*SHOP_ERRORS, "404 NOT_FOUND"),
        },
    )
    def get(self, request, pk: int):
        return _error_row_response(request, _get_error_row(request, pk))

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Corriger une ligne en erreur",
        description="Champs facultatifs ; la ligne est ensuite revalidée et `errors` "
        "recalculé (vide si la ligne est valide). JSON accepté si aucune image n'est envoyée.",
        request={
            "multipart/form-data": serializers.ImportErrorRowUpdateSerializer,
            "application/json": serializers.ImportErrorRowUpdateSerializer,
        },
        responses={
            200: serializers.ImportErrorRowSerializer,
            **error_responses(*PRODUCT_WRITE_ERRORS, "404 NOT_FOUND"),
        },
    )
    def patch(self, request, pk: int):
        row = _get_error_row(request, pk)
        serializer = serializers.ImportErrorRowUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        row = services.update_import_error_row(
            row, serializer.row_fields(), serializer.validated_data.get("image")
        )
        return _error_row_response(request, row)

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Abandonner une ligne en erreur",
        responses={204: None, **error_responses(*SHOP_ERRORS, "404 NOT_FOUND")},
    )
    def delete(self, request, pk: int):
        services.delete_import_error_row(_get_error_row(request, pk))
        return Response(status=status.HTTP_204_NO_CONTENT)


class ImportErrorPublishView(APIView):
    permission_classes = [IsShopOwner, ShopStateAllowed(ShopState.ACTIVE)]

    @extend_schema(
        tags=[TAG_IMPORT],
        summary="Publier cette collection",
        description="Revalide les lignes (`ids`, ou toutes les lignes de la boutique si `ids` "
        "est absent, 1 000 au plus) et crée un produit publié pour chaque ligne valide, qui "
        "quitte la liste 2 (RG-35). Les lignes encore invalides restent avec leurs erreurs "
        "dans `remaining`. Les identifiants inexistants ou d'une autre boutique sont ignorés.",
        request=serializers.ImportErrorPublishSerializer,
        responses={
            200: serializers.ImportErrorPublishResultSerializer,
            **error_responses(*BULK_ERRORS),
        },
    )
    def post(self, request):
        serializer = serializers.ImportErrorPublishSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.publish_import_error_rows(
            request.shop, serializer.validated_data.get("ids")
        )
        return Response(serializers.ImportErrorPublishResultSerializer(result).data)
