"""Routes de l'application Commandes et paiements.

Voir docs/Documentation-API/03-reference-api.md section 10.
"""

from django.urls import path

from . import views

urlpatterns = [
    path(
        "public/shops/<slug:slug>/cart/quote/",
        views.CartQuoteView.as_view(),
        name="public-cart-quote",
    ),
]
