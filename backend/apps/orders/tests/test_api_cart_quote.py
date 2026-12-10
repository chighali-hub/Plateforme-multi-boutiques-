"""Devis du panier (03-reference-api.md section 10, RG-43, RG-44)."""

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.catalog.tests.factories import ProductFactory
from apps.core.models import PlatformSettings
from apps.shops.tests.factories import BankAccountFactory, ShopFactory

pytestmark = pytest.mark.django_db


def public_shop(**kwargs):
    shop = ShopFactory(active=True, **kwargs)
    BankAccountFactory(shop=shop, bank_name="Bankily", payment_code="22334455")
    return shop


def quote_url(shop) -> str:
    return f"/api/v1/public/shops/{shop.slug}/cart/quote/"


def quote(client, shop, items, **extra):
    return client.post(quote_url(shop), {"items": items}, format="json", **extra)


@pytest.fixture
def shop():
    return public_shop(name="Aïcha Mode", phone="36123456", whatsapp="36998877")


def test_quote_recalculates_total_deposit_and_lists_banks(api_client, shop):
    """README scenario P3 : 6 000 MRU, acompte 1 800 MRU (30 %)."""
    BankAccountFactory(shop=shop, bank_name="Sedad", payment_code="44556677")
    melhfa = ProductFactory(shop=shop, name_fr="Melhfa bleue royale", price=2500)
    voile = ProductFactory(shop=shop, name_fr="Voile noir", price=1000)

    response = quote(
        api_client,
        shop,
        [{"product_id": melhfa.id, "quantity": 2}, {"product_id": voile.id, "quantity": 1}],
    )

    assert response.status_code == 200
    body = response.json()
    assert body["items"] == [
        {
            "product_id": melhfa.id,
            "name": "Melhfa bleue royale",
            "thumbnail_url": f"http://testserver/media/{melhfa.thumbnail.name}",
            "unit_price": 2500,
            "quantity": 2,
            "line_total": 5000,
        },
        {
            "product_id": voile.id,
            "name": "Voile noir",
            "thumbnail_url": f"http://testserver/media/{voile.thumbnail.name}",
            "unit_price": 1000,
            "quantity": 1,
            "line_total": 1000,
        },
    ]
    assert body["unavailable_product_ids"] == []
    assert (body["total_amount"], body["deposit_percent"], body["deposit_amount"]) == (
        6000,
        30,
        1800,
    )
    assert [(bank["bank_name"], bank["payment_code"]) for bank in body["banks"]] == [
        ("Bankily", "22334455"),
        ("Sedad", "44556677"),
    ]
    assert set(body["banks"][0]) == {"id", "bank_name", "payment_code"}
    assert body["shop"] == {"name": "Aïcha Mode", "phone": "36123456", "whatsapp": "36998877"}


def test_prices_sent_by_client_are_ignored(api_client, shop):
    product = ProductFactory(shop=shop, price=2500)

    response = api_client.post(
        quote_url(shop),
        {
            "items": [{"product_id": product.id, "quantity": 1, "unit_price": 1}],
            "total_amount": 1,
            "deposit_percent": 1,
        },
        format="json",
    )

    body = response.json()
    assert (body["total_amount"], body["deposit_amount"]) == (2500, 750)


def test_unavailable_products_are_excluded_and_listed_in_cart_order(api_client, shop):
    kept = ProductFactory(shop=shop, price=1000)
    draft = ProductFactory(shop=shop, status="DRAFT")
    unavailable = ProductFactory(shop=shop, is_available=False)
    foreign = ProductFactory(shop=public_shop())
    deleted_id = ProductFactory(shop=shop).id
    ProductFactory._meta.model.objects.filter(pk=deleted_id).delete()

    response = quote(
        api_client,
        shop,
        [
            {"product_id": draft.id, "quantity": 1},
            {"product_id": kept.id, "quantity": 3},
            {"product_id": foreign.id, "quantity": 1},
            {"product_id": unavailable.id, "quantity": 1},
            {"product_id": deleted_id, "quantity": 1},
        ],
    )

    body = response.json()
    assert [line["product_id"] for line in body["items"]] == [kept.id]
    assert body["unavailable_product_ids"] == [draft.id, foreign.id, unavailable.id, deleted_id]
    assert body["total_amount"] == 3000


def test_cart_with_only_unavailable_products_totals_zero(api_client, shop):
    draft = ProductFactory(shop=shop, status="DRAFT")

    body = quote(api_client, shop, [{"product_id": draft.id, "quantity": 1}]).json()

    assert (body["items"], body["total_amount"], body["deposit_amount"]) == ([], 0, 0)


@pytest.mark.parametrize("total, expected", [(1001, 301), (1, 1), (6000, 1800), (999, 300)])
def test_deposit_is_rounded_up(api_client, shop, total, expected):
    product = ProductFactory(shop=shop, price=total)

    body = quote(api_client, shop, [{"product_id": product.id, "quantity": 1}]).json()

    assert body["deposit_amount"] == expected


def test_deposit_percent_comes_from_platform_settings(api_client, shop):
    settings_row = PlatformSettings.load()
    settings_row.deposit_percent = 50
    settings_row.save()  # invalide le cache, comme PATCH /admin/settings/
    product = ProductFactory(shop=shop, price=1001)

    body = quote(api_client, shop, [{"product_id": product.id, "quantity": 1}]).json()

    assert (body["deposit_percent"], body["deposit_amount"]) == (50, 501)


def test_names_follow_lang_with_fallback(api_client, shop):
    both = ProductFactory(shop=shop, name_fr="Melhfa", name_ar="ملحفة")
    french_only = ProductFactory(shop=shop, name_fr="Voile", name_ar="")

    body = quote(
        api_client,
        shop,
        [{"product_id": both.id, "quantity": 1}, {"product_id": french_only.id, "quantity": 1}],
        HTTP_ACCEPT_LANGUAGE="ar",
    ).json()

    assert [line["name"] for line in body["items"]] == ["ملحفة", "Voile"]


@pytest.mark.parametrize(
    "payload, field",
    [
        ({}, "items"),
        ({"items": []}, "items"),
        ({"items": "abc"}, "items"),
        ({"items": [{"product_id": 1}]}, "items"),
        ({"items": [{"product_id": 1, "quantity": 0}]}, "items"),
        ({"items": [{"product_id": 1, "quantity": 100}]}, "items"),
        ({"items": [{"product_id": 0, "quantity": 1}]}, "items"),
        ({"items": [{"product_id": 1, "quantity": 1}, {"product_id": 1, "quantity": 2}]}, "items"),
        ({"items": [{"product_id": index, "quantity": 1} for index in range(1, 52)]}, "items"),
    ],
    ids=[
        "absent",
        "vide",
        "pas-une-liste",
        "quantite-absente",
        "quantite-0",
        "quantite-100",
        "produit-0",
        "doublon",
        "51-lignes",
    ],
)
def test_invalid_cart_returns_400(api_client, shop, payload, field):
    response = api_client.post(quote_url(shop), payload, format="json")

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert field in response.json()["error"]["details"]


def test_cart_limits_are_inclusive(api_client, shop):
    product = ProductFactory(shop=shop, price=10)
    items = [{"product_id": product.id, "quantity": 99}] + [
        {"product_id": 100_000 + index, "quantity": 1} for index in range(49)
    ]

    response = quote(api_client, shop, items)

    assert response.status_code == 200
    assert response.json()["total_amount"] == 990


@pytest.mark.parametrize("state", ["PENDING", "EXPIRED", "BLOCKED"])
def test_quote_for_hidden_shop_returns_404(api_client, make_shop, state):
    shop = make_shop(state)
    BankAccountFactory(shop=shop)
    product = ProductFactory(shop=shop)

    response = quote(api_client, shop, [{"product_id": product.id, "quantity": 1}])

    assert response.status_code == 404


def test_quote_needs_no_account_and_ignores_stale_token(api_client, shop):
    product = ProductFactory(shop=shop)
    api_client.credentials(HTTP_AUTHORIZATION="Bearer jeton-perime")

    assert quote(api_client, shop, [{"product_id": product.id, "quantity": 1}]).status_code == 200


def test_quote_query_count_does_not_depend_on_cart_size(api_client, shop):
    products = ProductFactory.create_batch(30, shop=shop)

    def count(size: int) -> int:
        items = [{"product_id": product.id, "quantity": 1} for product in products[:size]]
        with CaptureQueriesContext(connection) as context:
            assert quote(api_client, shop, items).status_code == 200
        return len(context)

    count(1)  # met en cache les parametres de la plateforme
    assert count(1) == count(30)
