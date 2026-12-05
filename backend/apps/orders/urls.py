"""Routes de l'application Commandes et paiements.

Voir docs/Documentation-API/03-reference-api.md sections 8 et 10.
"""

from django.urls import path

from . import views

PUBLIC_ROUTES = [
    path(
        "public/shops/<slug:slug>/cart/quote/",
        views.CartQuoteView.as_view(),
        name="public-cart-quote",
    ),
    path(
        "public/shops/<slug:slug>/orders/",
        views.OrderSubmitView.as_view(),
        name="public-orders-submit",
    ),
    path("public/orders/track/", views.OrderTrackView.as_view(), name="public-orders-track"),
]

SHOP_ROUTES = [
    path("shop/orders/", views.ShopOrderListView.as_view(), name="orders-shop-list"),
    path("shop/orders/<int:pk>/", views.ShopOrderDetailView.as_view(), name="orders-shop-detail"),
    path(
        "shop/orders/<int:pk>/payment-proof/",
        views.PaymentProofView.as_view(),
        name="orders-shop-payment-proof",
    ),
    path(
        "shop/orders/<int:pk>/confirm/",
        views.ConfirmOrderView.as_view(),
        name="orders-shop-confirm",
    ),
    path(
        "shop/orders/<int:pk>/deliver/",
        views.DeliverOrderView.as_view(),
        name="orders-shop-deliver",
    ),
    path(
        "shop/orders/<int:pk>/reject/", views.RejectOrderView.as_view(), name="orders-shop-reject"
    ),
    path("shop/dashboard/", views.ShopDashboardView.as_view(), name="orders-shop-dashboard"),
]

urlpatterns = [*PUBLIC_ROUTES, *SHOP_ROUTES]
