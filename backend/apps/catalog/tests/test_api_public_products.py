"""Site public : produits d'une boutique (03-reference-api.md section 10, RG-41)."""

from datetime import timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from apps.catalog.tests.factories import CategoryFactory, ProductFactory
from apps.shops.tests.factories import BankAccountFactory, ShopFactory

pytestmark = pytest.mark.django_db

PRODUCT_FIELDS = {"id", "name", "price", "image_url", "thumbnail_url", "category"}


def public_shop(**kwargs):
    shop = ShopFactory(active=True, **kwargs)
    BankAccountFactory(shop=shop)
    return shop


def list_url(shop) -> str:
    return f"/api/v1/public/shops/{shop.slug}/products/"


def detail_url(shop, product) -> str:
    return f"{list_url(shop)}{product.id}/"


def ids(response) -> list[int]:
    assert response.status_code == 200, response.json()
    return [item["id"] for item in response.json()["results"]]


@pytest.fixture
def shop():
    return public_shop()


# --- Visibilite (RG-41) -----------------------------------------------------------
def test_only_published_and_available_products_are_listed(api_client, shop):
    visible = ProductFactory(shop=shop)
    ProductFactory(shop=shop, status="DRAFT")
    ProductFactory(shop=shop, is_available=False)
    ProductFactory(shop=public_shop())

    assert ids(api_client.get(list_url(shop))) == [visible.id]


@pytest.mark.parametrize(
    "fields", [{"status": "DRAFT"}, {"is_available": False}], ids=["brouillon", "indisponible"]
)
def test_hidden_product_detail_returns_404(api_client, shop, fields):
    product = ProductFactory(shop=shop, **fields)

    response = api_client.get(detail_url(shop, product))

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


def test_product_of_other_shop_returns_404_under_this_shop(api_client, shop):
    foreign = ProductFactory(shop=public_shop())

    assert api_client.get(detail_url(shop, foreign)).status_code == 404


@pytest.mark.parametrize("state", ["PENDING", "EXPIRED", "BLOCKED"])
def test_products_of_hidden_shop_return_404(api_client, make_shop, state):
    shop = make_shop(state)
    BankAccountFactory(shop=shop)
    product = ProductFactory(shop=shop)

    assert api_client.get(list_url(shop)).status_code == 404
    assert api_client.get(detail_url(shop, product)).status_code == 404


def test_products_of_shop_without_bank_return_404(api_client):
    shop = ShopFactory(active=True)

    assert api_client.get(list_url(shop)).status_code == 404


# --- Format et langue -------------------------------------------------------------
def test_product_list_item_format(api_client, shop):
    category = CategoryFactory(shop=shop, name_fr="Melhfas", name_ar="ملاحف")
    product = ProductFactory(shop=shop, name_fr="Melhfa bleue", price=2500, category=category)

    response = api_client.get(list_url(shop))

    body = response.json()
    assert set(body) == {"count", "next", "previous", "results"}
    [item] = body["results"]
    assert set(item) == PRODUCT_FIELDS
    assert item["name"] == "Melhfa bleue"
    assert item["price"] == 2500
    assert item["image_url"] == f"http://testserver/media/{product.image.name}"
    assert item["thumbnail_url"] == f"http://testserver/media/{product.thumbnail.name}"
    assert item["category"] == {"id": category.id, "name": "Melhfas"}


def test_product_detail_adds_description(api_client, shop):
    product = ProductFactory(shop=shop, description_fr="Voile en coton", description_ar="قطن")

    response = api_client.get(detail_url(shop, product))

    assert response.status_code == 200
    assert set(response.json()) == {*PRODUCT_FIELDS, "description"}
    assert response.json()["description"] == "Voile en coton"


@pytest.mark.parametrize(
    "lang, name, description",
    [("fr", "Melhfa", "Coton"), ("ar", "ملحفة", "قطن")],
)
def test_translated_fields_follow_lang(api_client, shop, lang, name, description):
    product = ProductFactory(
        shop=shop, name_fr="Melhfa", name_ar="ملحفة", description_fr="Coton", description_ar="قطن"
    )

    body = api_client.get(detail_url(shop, product), {"lang": lang}).json()

    assert (body["name"], body["description"]) == (name, description)


def test_empty_field_falls_back_to_other_language(api_client, shop):
    category = CategoryFactory(shop=shop, name_fr="Voiles", name_ar="")
    product = ProductFactory(
        shop=shop,
        name_fr="",
        name_ar="عطر",
        description_fr="Oud",
        description_ar="",
        category=category,
    )

    french = api_client.get(detail_url(shop, product), {"lang": "fr"}).json()
    arabic = api_client.get(detail_url(shop, product), {"lang": "ar"}).json()

    assert french["name"] == "عطر"
    assert arabic["description"] == "Oud"
    assert arabic["category"]["name"] == "Voiles"


def test_uncategorized_product_has_null_category(api_client, shop):
    ProductFactory(shop=shop, category=None)

    assert api_client.get(list_url(shop)).json()["results"][0]["category"] is None


def test_unknown_lang_returns_400(api_client, shop):
    response = api_client.get(list_url(shop), {"lang": "en"})

    assert response.status_code == 400
    assert "lang" in response.json()["error"]["details"]


# --- Filtres ----------------------------------------------------------------------
def test_filter_by_category(api_client, shop):
    melhfas = CategoryFactory(shop=shop)
    wanted = ProductFactory(shop=shop, category=melhfas)
    ProductFactory(shop=shop, category=CategoryFactory(shop=shop))
    ProductFactory(shop=shop)

    assert ids(api_client.get(list_url(shop), {"category": melhfas.id})) == [wanted.id]


def test_filter_uncategorized(api_client, shop):
    loose = ProductFactory(shop=shop, category=None)
    ProductFactory(shop=shop, category=CategoryFactory(shop=shop))

    assert ids(api_client.get(list_url(shop), {"uncategorized": "true"})) == [loose.id]


@pytest.mark.parametrize("value", ["999999", "abc"])
def test_unknown_category_returns_400(api_client, shop, value):
    response = api_client.get(list_url(shop), {"category": value})

    assert response.status_code == 400
    assert "category" in response.json()["error"]["details"]


def test_category_of_other_shop_returns_400(api_client, shop):
    foreign = CategoryFactory(shop=public_shop())

    response = api_client.get(list_url(shop), {"category": foreign.id})

    assert response.status_code == 400


def test_price_bounds_are_inclusive(api_client, shop):
    low = ProductFactory(shop=shop, price=1000)
    middle = ProductFactory(shop=shop, price=3000)
    high = ProductFactory(shop=shop, price=5000)
    ProductFactory(shop=shop, price=999)
    ProductFactory(shop=shop, price=5001)

    found = ids(api_client.get(list_url(shop), {"min_price": 1000, "max_price": 5000}))

    assert set(found) == {low.id, middle.id, high.id}


@pytest.mark.parametrize(
    "params, field",
    [
        ({"min_price": "abc"}, "min_price"),
        ({"max_price": "2.5"}, "max_price"),
        ({"min_price": "-1"}, "min_price"),
        ({"min_price": 5000, "max_price": 1000}, "min_price"),
        ({"ordering": "name"}, "ordering"),
        ({"uncategorized": "false"}, "uncategorized"),
        ({"search": "m" * 101}, "search"),
    ],
)
def test_invalid_parameters_return_400(api_client, shop, params, field):
    response = api_client.get(list_url(shop), params)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert field in response.json()["error"]["details"]


def test_filters_are_combined(api_client, shop):
    """README scenario P2 : categorie + plage de prix."""
    melhfas = CategoryFactory(shop=shop, name_fr="Melhfas")
    wanted = ProductFactory(shop=shop, category=melhfas, price=3000, name_fr="Melhfa bleue")
    ProductFactory(shop=shop, category=melhfas, price=9000, name_fr="Melhfa rouge")
    ProductFactory(shop=shop, category=melhfas, price=3000, name_fr="Voile noir")
    ProductFactory(shop=shop, price=3000, name_fr="Melhfa verte")

    params = {"category": melhfas.id, "min_price": 1000, "max_price": 5000, "search": "melhfa"}

    assert ids(api_client.get(list_url(shop), params)) == [wanted.id]


# --- Recherche et tri -------------------------------------------------------------
def test_search_tolerates_typos_in_requested_language(api_client, shop):
    melhfa = ProductFactory(shop=shop, name_fr="Melhfa bleue", name_ar="ملحفة زرقاء")
    ProductFactory(shop=shop, name_fr="Parfum oud", name_ar="عطر عود")

    assert ids(api_client.get(list_url(shop), {"search": "melehfa"})) == [melhfa.id]
    assert ids(api_client.get(list_url(shop), {"search": "مَلْحَفَة", "lang": "ar"})) == [melhfa.id]
    assert ids(api_client.get(list_url(shop), {"search": "voiture"})) == []


def test_search_uses_only_the_requested_language(api_client, shop):
    ProductFactory(shop=shop, name_fr="Parfum", name_ar="عطر", description_ar="")

    assert ids(api_client.get(list_url(shop), {"search": "عطر", "lang": "fr"})) == []
    assert ids(api_client.get(list_url(shop), {"search": "parfum", "lang": "ar"})) == []


def test_search_orders_by_relevance_by_default(api_client, shop):
    in_description = ProductFactory(shop=shop, name_fr="Voile", description_fr="Comme une melhfa")
    in_name = ProductFactory(shop=shop, name_fr="Melhfa bleue")

    found = ids(api_client.get(list_url(shop), {"search": "melhfa"}))

    assert found == [in_name.id, in_description.id]


def test_explicit_ordering_wins_over_relevance(api_client, shop):
    cheap = ProductFactory(shop=shop, name_fr="Voile", description_fr="melhfa", price=100)
    expensive = ProductFactory(shop=shop, name_fr="Melhfa", price=900)

    found = ids(api_client.get(list_url(shop), {"search": "melhfa", "ordering": "price"}))

    assert found == [cheap.id, expensive.id]


def test_default_ordering_is_most_recently_published_first(api_client, shop):
    now = timezone.now()
    old = ProductFactory(shop=shop, published_at=now - timedelta(days=3))
    recent = ProductFactory(shop=shop, published_at=now - timedelta(hours=1))
    middle = ProductFactory(shop=shop, published_at=now - timedelta(days=1))

    assert ids(api_client.get(list_url(shop))) == [recent.id, middle.id, old.id]


@pytest.mark.parametrize("ordering, expected", [("price", [1, 2, 3]), ("-price", [3, 2, 1])])
def test_ordering_by_price(api_client, shop, ordering, expected):
    products = {price: ProductFactory(shop=shop, price=price * 1000) for price in (2, 3, 1)}

    found = ids(api_client.get(list_url(shop), {"ordering": ordering}))

    assert found == [products[price].id for price in expected]


def test_short_search_is_ignored(api_client, shop):
    ProductFactory.create_batch(2, shop=shop)

    assert len(ids(api_client.get(list_url(shop), {"search": "a"}))) == 2


# --- Pagination et requetes -------------------------------------------------------
def test_page_size_defaults_to_24(api_client, shop):
    ProductFactory.create_batch(25, shop=shop)

    body = api_client.get(list_url(shop)).json()

    assert (body["count"], len(body["results"])) == (25, 24)


def test_query_count_is_constant(api_client, shop):
    def count() -> int:
        with CaptureQueriesContext(connection) as context:
            assert api_client.get(list_url(shop), {"search": "melhfa"}).status_code == 200
        return len(context)

    ProductFactory(shop=shop, category=CategoryFactory(shop=shop))
    with_one = count()
    for _ in range(29):
        ProductFactory(shop=shop, category=CategoryFactory(shop=shop))

    assert count() == with_one
