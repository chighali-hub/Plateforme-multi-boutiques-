"""Site public : liste, recherche, suggestions et page d'une boutique.

Voir 03-reference-api.md section 10, RG-40 a RG-42, et 06-strategie-de-tests.md
section 5 (phase 7).
"""

from datetime import timedelta

import pytest
from django.core.cache import cache
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from apps.catalog.tests.factories import CategoryFactory, ProductFactory
from apps.shops.models import Shop, generate_unique_slug
from apps.shops.tests.factories import BankAccountFactory, ShopFactory, ThemeTemplateFactory

pytestmark = pytest.mark.django_db

LIST_URL = "/api/v1/public/shops/"
SUGGEST_URL = "/api/v1/public/shops/suggest/"
CARD_FIELDS = {
    "id",
    "name",
    "slug",
    "description",
    "logo_url",
    "primary_color",
    "accent_color",
    "products_count",
}
NOT_VISIBLE = ["ONBOARDING", "PENDING", "REJECTED", "EXPIRED", "BLOCKED"]


def detail_url(slug: str) -> str:
    return f"{LIST_URL}{slug}/"


def public_shop(**kwargs) -> Shop:
    """Boutique visible : ACTIVE avec une banque (RG-40)."""
    shop = ShopFactory(active=True, **kwargs)
    BankAccountFactory(shop=shop)
    return shop


def names(response) -> list[str]:
    body = response.json()
    items = body["results"] if isinstance(body, dict) else body
    return [item["name"] for item in items]


def search(api_client, text: str, lang: str = "fr") -> list[str]:
    response = api_client.get(LIST_URL, {"search": text, "lang": lang})
    assert response.status_code == 200, response.json()
    return names(response)


# --- Visibilite (RG-40) -----------------------------------------------------------
@pytest.mark.parametrize("state", NOT_VISIBLE)
def test_shop_not_active_is_absent_and_its_page_404(api_client, make_shop, state):
    shop = make_shop(state)
    BankAccountFactory(shop=shop)

    assert names(api_client.get(LIST_URL)) == []
    assert api_client.get(detail_url(shop.slug)).status_code == 404
    assert search(api_client, shop.name) == []
    assert api_client.get(SUGGEST_URL, {"q": shop.name}).json() == []


def test_active_shop_without_bank_is_not_visible(api_client):
    shop = ShopFactory(active=True)

    assert names(api_client.get(LIST_URL)) == []
    response = api_client.get(detail_url(shop.slug))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


def test_shop_expiring_now_disappears_at_once(api_client, freeze_now):
    shop = public_shop()
    freeze_now(shop.expires_at + timedelta(seconds=1))

    assert api_client.get(detail_url(shop.slug)).status_code == 404


# --- Liste ------------------------------------------------------------------------
def test_list_returns_cards_in_reference_format(api_client):
    shop = public_shop(name="Aïcha Mode", primary_color="#7C2D5B", accent_color="#D4A52A")

    response = api_client.get(LIST_URL)

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"count", "next", "previous", "results"}
    [card] = body["results"]
    assert set(card) == CARD_FIELDS
    assert (card["id"], card["name"], card["slug"]) == (shop.id, "Aïcha Mode", shop.slug)
    assert card["logo_url"] == f"http://testserver/media/{shop.logo.name}"
    assert (card["primary_color"], card["accent_color"]) == ("#7C2D5B", "#D4A52A")


def test_list_counts_only_visible_products(api_client):
    shop = public_shop()
    ProductFactory.create_batch(3, shop=shop)
    ProductFactory(shop=shop, status="DRAFT")
    ProductFactory(shop=shop, is_available=False)
    ProductFactory()

    card = api_client.get(LIST_URL).json()["results"][0]

    assert card["products_count"] == 3


def test_list_is_sorted_by_approval_date_most_recent_first(api_client):
    now = timezone.now()
    old = public_shop(approved_at=now - timedelta(days=10))
    recent = public_shop(approved_at=now - timedelta(days=1))
    middle = public_shop(approved_at=now - timedelta(days=5))

    ids = [card["id"] for card in api_client.get(LIST_URL).json()["results"]]

    assert ids == [recent.id, middle.id, old.id]


def test_list_page_size_defaults_to_24_and_is_adjustable(api_client):
    for _ in range(26):
        public_shop()

    first = api_client.get(LIST_URL).json()
    custom = api_client.get(LIST_URL, {"page_size": 5}).json()

    assert (first["count"], len(first["results"])) == (26, 24)
    assert first["next"] is not None
    assert len(custom["results"]) == 5


@pytest.mark.parametrize(
    "lang, header, expected",
    [
        ("fr", None, "Melhfas et voiles"),
        ("ar", None, "ملاحف و خمارات"),
        (None, "ar", "ملاحف و خمارات"),
        (None, None, "Melhfas et voiles"),
        ("fr", "ar", "Melhfas et voiles"),
    ],
)
def test_list_description_follows_lang_then_accept_language(api_client, lang, header, expected):
    public_shop(description_fr="Melhfas et voiles", description_ar="ملاحف و خمارات")
    params = {"lang": lang} if lang else {}
    extra = {"HTTP_ACCEPT_LANGUAGE": header} if header else {}

    card = api_client.get(LIST_URL, params, **extra).json()["results"][0]

    assert card["description"] == expected


@pytest.mark.parametrize("url", [LIST_URL, SUGGEST_URL])
def test_unknown_lang_returns_400(api_client, url):
    response = api_client.get(url, {"lang": "en", "q": "melhfa"})

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert "lang" in response.json()["error"]["details"]


def test_list_query_count_is_constant(api_client):
    def count() -> int:
        cache.clear()
        with CaptureQueriesContext(connection) as context:
            assert api_client.get(LIST_URL, {"search": "boutique"}).status_code == 200
        return len(context)

    shop = public_shop()
    ProductFactory(shop=shop)
    with_one = count()
    for _ in range(20):
        ProductFactory.create_batch(2, shop=public_shop())

    assert count() == with_one


def test_public_endpoints_ignore_invalid_bearer_token(api_client):
    """Un jeton perime envoye par le navigateur ne doit pas casser une page publique."""
    shop = public_shop()
    api_client.credentials(HTTP_AUTHORIZATION="Bearer jeton-perime")

    assert api_client.get(LIST_URL).status_code == 200
    assert api_client.get(detail_url(shop.slug)).status_code == 200
    assert api_client.get(SUGGEST_URL, {"q": "boutique"}).status_code == 200


# --- Recherche (RG-42) ------------------------------------------------------------
@pytest.fixture
def catalog_of_shops():
    """Jeu de donnees fixe de 06-strategie-de-tests.md section 5 (phase 7)."""
    return {
        "aicha": public_shop(
            name="Aïcha Mode",
            description_fr="Melhfas, voiles et parfums de qualité.",
            description_ar="ملاحف و خمارات و عطور فاخرة.",
        ),
        "tech": public_shop(
            name="Tech Nouakchott",
            description_fr="Téléphones et accessoires.",
            description_ar="هواتف و إكسسوارات.",
        ),
        "dar": public_shop(
            name="Dar Salam",
            description_fr="Épices et dattes.",
            description_ar="بهارات و تمور.",
        ),
    }


@pytest.mark.parametrize(
    "text, lang, expected",
    [
        ("melehfa", "fr", ["Aïcha Mode"]),
        ("MELHFA", "fr", ["Aïcha Mode"]),
        ("mel7fa", "fr", ["Aïcha Mode"]),
        ("telefone", "fr", ["Tech Nouakchott"]),
        ("acesoire", "fr", ["Tech Nouakchott"]),
        ("ملحفة", "ar", ["Aïcha Mode"]),
        ("مَلْحَفَة", "ar", ["Aïcha Mode"]),
        ("عطر", "ar", ["Aïcha Mode"]),
        ("voiture", "fr", []),
    ],
)
def test_search_expected_results(api_client, catalog_of_shops, text, lang, expected):
    assert search(api_client, text, lang) == expected


def test_search_ranks_name_before_description(api_client):
    public_shop(name="Chez Fatma", description_fr="Nous vendons des melhfas.")
    public_shop(name="Melhfa Store", description_fr="Tissus de qualité.")

    assert search(api_client, "melhfa") == ["Melhfa Store", "Chez Fatma"]


def test_search_lang_fr_uses_only_french_description(api_client):
    public_shop(name="Boutique A", description_fr="Parfums", description_ar="ملاحف")

    assert search(api_client, "ملحفة", "fr") == []
    assert search(api_client, "parfums", "ar") == []
    assert search(api_client, "ملحفة", "ar") == ["Boutique A"]


def test_search_finds_shop_name_in_both_languages(api_client, catalog_of_shops):
    assert search(api_client, "aicha", "fr") == ["Aïcha Mode"]
    assert search(api_client, "aicha", "ar") == ["Aïcha Mode"]


def test_search_every_word_must_be_found(api_client, catalog_of_shops):
    assert search(api_client, "voiles parfums") == ["Aïcha Mode"]
    assert search(api_client, "voiles telephones") == []


def test_search_ties_are_ordered_by_approval_date(api_client):
    now = timezone.now()
    public_shop(name="Melhfa Ouest", approved_at=now - timedelta(days=3))
    public_shop(name="Melhfa Est", approved_at=now - timedelta(days=1))

    assert search(api_client, "melhfa") == ["Melhfa Est", "Melhfa Ouest"]


@pytest.mark.parametrize("text", ["a", " ", "!", "é"])
def test_search_shorter_than_2_characters_is_ignored(api_client, catalog_of_shops, text):
    assert len(search(api_client, text)) == 3


def test_search_over_100_characters_returns_400(api_client):
    response = api_client.get(LIST_URL, {"search": "m" * 101})

    assert response.status_code == 400
    assert "search" in response.json()["error"]["details"]


# --- Cache de la liste sans recherche ----------------------------------------------
def test_list_without_search_is_cached_60_seconds(api_client, django_assert_num_queries):
    public_shop(name="Premiere")
    api_client.get(LIST_URL)
    public_shop(name="Nouvelle")

    with django_assert_num_queries(0):
        cached = api_client.get(LIST_URL)

    assert names(cached) == ["Premiere"]
    cache.clear()
    assert set(names(api_client.get(LIST_URL))) == {"Premiere", "Nouvelle"}


def test_list_cache_is_separate_per_language_and_page(api_client):
    public_shop(description_fr="Voiles", description_ar="خمارات")
    french = api_client.get(LIST_URL, {"lang": "fr"}).json()
    arabic = api_client.get(LIST_URL, {"lang": "ar"}).json()
    header = api_client.get(LIST_URL, HTTP_ACCEPT_LANGUAGE="ar").json()

    assert french["results"][0]["description"] == "Voiles"
    assert arabic["results"][0]["description"] == "خمارات"
    assert header["results"][0]["description"] == "خمارات"


def test_search_results_are_never_cached(api_client):
    public_shop(name="Melhfa Une")
    search(api_client, "melhfa")
    public_shop(name="Melhfa Deux")

    assert set(search(api_client, "melhfa")) == {"Melhfa Une", "Melhfa Deux"}


# --- Suggestions ------------------------------------------------------------------
def test_suggest_returns_at_most_8_by_relevance(api_client):
    for index in range(10):
        public_shop(name=f"Boutique melhfas {index}")
    best = public_shop(name="Melhfa")

    response = api_client.get(SUGGEST_URL, {"q": "melhfa"})

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 8
    assert body[0] == {
        "name": "Melhfa",
        "slug": best.slug,
        "logo_url": f"http://testserver/media/{best.logo.name}",
    }


def test_suggest_tolerates_typing_in_progress(api_client, catalog_of_shops):
    assert names(api_client.get(SUGGEST_URL, {"q": "melf"})) == ["Aïcha Mode"]


@pytest.mark.parametrize("params", [{}, {"q": "m"}, {"q": "m" * 101}])
def test_suggest_q_must_have_2_to_100_characters(api_client, params):
    response = api_client.get(SUGGEST_URL, params)

    assert response.status_code == 400
    assert "q" in response.json()["error"]["details"]


def test_suggest_without_useful_word_returns_empty_list(api_client, catalog_of_shops):
    response = api_client.get(SUGGEST_URL, {"q": "a b"})

    assert response.status_code == 200
    assert response.json() == []


# --- Page d'une boutique ----------------------------------------------------------
def test_shop_page_returns_reference_format(api_client):
    theme = ThemeTemplateFactory(code="elegant", layout="MAGAZINE")
    shop = public_shop(
        name="Aïcha Mode",
        theme=theme,
        address="Tevragh Zeina, Nouakchott",
        phone="36123456",
        whatsapp="36123456",
    )

    response = api_client.get(detail_url(shop.slug))

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {
        "id",
        "name",
        "slug",
        "description",
        "logo_url",
        "address",
        "phone",
        "whatsapp",
        "whatsapp_url",
        "theme",
        "primary_color",
        "accent_color",
        "categories",
        "has_multiple_categories",
        "has_uncategorized_products",
        "price_range",
        "products_count",
    }
    assert body["theme"] == {"code": "elegant", "layout": "MAGAZINE"}
    assert body["whatsapp_url"] == "https://wa.me/22236123456"
    assert body["address"] == "Tevragh Zeina, Nouakchott"
    assert "owner_full_name" not in body and "expires_at" not in body


def test_shop_page_lists_only_categories_with_visible_products(api_client):
    shop = public_shop()
    melhfas = CategoryFactory(shop=shop, name_fr="Melhfas", name_ar="ملاحف", sort_order=1)
    voiles = CategoryFactory(shop=shop, name_fr="Voiles", name_ar="", sort_order=2)
    drafts_only = CategoryFactory(shop=shop, name_fr="Brouillons")
    CategoryFactory(shop=shop, name_fr="Vide")
    ProductFactory.create_batch(2, shop=shop, category=melhfas)
    ProductFactory(shop=shop, category=voiles)
    ProductFactory(shop=shop, category=voiles, is_available=False)
    ProductFactory(shop=shop, category=drafts_only, status="DRAFT")

    french = api_client.get(detail_url(shop.slug), {"lang": "fr"}).json()
    arabic = api_client.get(detail_url(shop.slug), {"lang": "ar"}).json()

    assert french["categories"] == [
        {"id": melhfas.id, "name": "Melhfas", "products_count": 2},
        {"id": voiles.id, "name": "Voiles", "products_count": 1},
    ]
    assert [item["name"] for item in arabic["categories"]] == ["ملاحف", "Voiles"]
    assert french["has_multiple_categories"] is True
    assert french["products_count"] == 3


def test_shop_page_single_category_means_no_category_filter(api_client):
    shop = public_shop()
    category = CategoryFactory(shop=shop)
    ProductFactory.create_batch(3, shop=shop, category=category)

    body = api_client.get(detail_url(shop.slug)).json()

    assert len(body["categories"]) == 1
    assert body["has_multiple_categories"] is False
    assert body["has_uncategorized_products"] is False


def test_shop_page_uncategorized_products_and_price_range(api_client):
    shop = public_shop()
    ProductFactory(shop=shop, price=500)
    ProductFactory(shop=shop, price=45_000, category=CategoryFactory(shop=shop))
    ProductFactory(shop=shop, price=1, status="DRAFT")
    ProductFactory(shop=shop, price=99_999_999, is_available=False)

    body = api_client.get(detail_url(shop.slug)).json()

    assert body["has_uncategorized_products"] is True
    assert body["price_range"] == {"min": 500, "max": 45_000}


def test_shop_page_without_visible_product(api_client):
    shop = public_shop()
    ProductFactory(shop=shop, status="DRAFT")

    body = api_client.get(detail_url(shop.slug)).json()

    assert body["price_range"] is None
    assert body["products_count"] == 0
    assert body["categories"] == []
    assert body["has_uncategorized_products"] is False


def test_shop_page_unknown_slug_returns_404(api_client):
    assert api_client.get(detail_url("inconnue")).status_code == 404


def test_shop_page_query_count_does_not_depend_on_catalog_size(api_client):
    shop = public_shop()

    def count() -> int:
        with CaptureQueriesContext(connection) as context:
            assert api_client.get(detail_url(shop.slug)).status_code == 200
        return len(context)

    ProductFactory(shop=shop, category=CategoryFactory(shop=shop))
    with_one = count()
    for _ in range(10):
        ProductFactory.create_batch(3, shop=shop, category=CategoryFactory(shop=shop))

    assert count() == with_one


# --- Slug reserve -----------------------------------------------------------------
def test_reserved_slug_is_never_given_to_a_shop(db):
    assert generate_unique_slug("Suggest") == "suggest-2"


def test_shop_named_suggest_keeps_a_reachable_page(api_client):
    shop = public_shop(name="Suggest")

    assert shop.slug == "suggest-2"
    assert api_client.get(detail_url(shop.slug)).json()["name"] == "Suggest"
