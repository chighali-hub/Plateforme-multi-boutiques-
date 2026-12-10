"""Routes de l'application Catalogue produits.

Voir docs/Documentation-API/03-reference-api.md section 6. Les routes
litterales de `shop/products/` (`bulk-publish/`, `import/...`) se declarent
dans PRODUCT_LITERAL_ROUTES, donc avant `shop/products/<int:pk>/` (section 1).
"""

from django.urls import path

from . import public_views, views

CATEGORY_ROUTES = [
    path(
        "shop/categories/",
        views.CategoryListCreateView.as_view(),
        name="catalog-categories-list",
    ),
    path(
        "shop/categories/<int:pk>/",
        views.CategoryDetailView.as_view(),
        name="catalog-categories-detail",
    ),
]

# `errors/publish/` est declaree avant `errors/<int:pk>/` (section 1).
IMPORT_ROUTES = [
    path(
        "shop/products/import/template/",
        views.ImportTemplateView.as_view(),
        name="catalog-import-template",
    ),
    path("shop/products/import/", views.ImportCreateView.as_view(), name="catalog-import"),
    path(
        "shop/products/import/jobs/",
        views.ImportJobListView.as_view(),
        name="catalog-import-jobs-list",
    ),
    path(
        "shop/products/import/jobs/<int:pk>/",
        views.ImportJobDetailView.as_view(),
        name="catalog-import-jobs-detail",
    ),
    path(
        "shop/products/import/errors/",
        views.ImportErrorListView.as_view(),
        name="catalog-import-errors-list",
    ),
    path(
        "shop/products/import/errors/publish/",
        views.ImportErrorPublishView.as_view(),
        name="catalog-import-errors-publish",
    ),
    path(
        "shop/products/import/errors/<int:pk>/",
        views.ImportErrorDetailView.as_view(),
        name="catalog-import-errors-detail",
    ),
]

PRODUCT_LITERAL_ROUTES = [
    path(
        "shop/products/bulk-publish/",
        views.ProductBulkPublishView.as_view(),
        name="catalog-products-bulk-publish",
    ),
    path(
        "shop/products/bulk-update/",
        views.ProductBulkUpdateView.as_view(),
        name="catalog-products-bulk-update",
    ),
    path(
        "shop/products/bulk-delete/",
        views.ProductBulkDeleteView.as_view(),
        name="catalog-products-bulk-delete",
    ),
    *IMPORT_ROUTES,
]

PRODUCT_ROUTES = [
    path("shop/products/", views.ProductListCreateView.as_view(), name="catalog-products-list"),
    *PRODUCT_LITERAL_ROUTES,
    path(
        "shop/products/<int:pk>/",
        views.ProductDetailView.as_view(),
        name="catalog-products-detail",
    ),
]

PUBLIC_ROUTES = [
    path(
        "public/shops/<slug:slug>/products/",
        public_views.PublicProductListView.as_view(),
        name="public-products-list",
    ),
    path(
        "public/shops/<slug:slug>/products/<int:pk>/",
        public_views.PublicProductDetailView.as_view(),
        name="public-products-detail",
    ),
]

urlpatterns = [*CATEGORY_ROUTES, *PRODUCT_ROUTES, *PUBLIC_ROUTES]
