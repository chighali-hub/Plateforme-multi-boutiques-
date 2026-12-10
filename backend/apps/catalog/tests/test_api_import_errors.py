"""Liste 2 de l'import : lignes en erreur, correction et « Publier cette collection ».

Voir 03-reference-api.md section 7 et RG-34 a RG-36.
"""

import pytest
from django.core.files.storage import default_storage
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.catalog import services
from apps.catalog.models import Category, ImportErrorRow, Product
from apps.catalog.tests.factories import (
    CategoryFactory,
    ImportErrorRowFactory,
    ImportJobFactory,
    ProductFactory,
)
from apps.catalog.tests.import_helpers import (
    ERRORS_URL,
    PUBLISH_URL,
    error_codes,
    error_url,
    image_bytes,
    row,
)

pytestmark = pytest.mark.django_db

ROW_FIELDS = {
    "id",
    "job_id",
    "row_number",
    "name_fr",
    "name_ar",
    "description_fr",
    "description_ar",
    "price_raw",
    "category_raw",
    "image_filename",
    "image_url",
    "thumbnail_url",
    "errors",
    "created_at",
    "updated_at",
}
STATE_MATRIX = [
    ("ONBOARDING", "SHOP_STATE_FORBIDDEN"),
    ("PENDING", "SHOP_STATE_FORBIDDEN"),
    ("REJECTED", "SHOP_STATE_FORBIDDEN"),
    ("EXPIRED", "SHOP_EXPIRED"),
    ("BLOCKED", "SHOP_BLOCKED"),
]
PHOTOS = {"melhfa1.jpg": image_bytes()}


def error(response) -> dict:
    return response.json()["error"]


def make_row(shop, job=None, **fields) -> ImportErrorRow:
    """Ligne d'erreur sans image, avec des erreurs au format stocke par l'import."""
    job = job or ImportJobFactory(shop=shop, status="COMPLETED")
    defaults = {
        "name_fr": "Voile noir",
        "price_raw": "huit cents",
        "image_filename": "voile9.jpg",
        "errors": [
            {"field": "price", "code": "INVALID_PRICE"},
            {
                "field": "image",
                "code": "IMAGE_NOT_FOUND_IN_ZIP",
                "params": {"filename": "voile9.jpg"},
            },
        ],
    }
    return ImportErrorRowFactory(job=job, shop=shop, **{**defaults, **fields})


@pytest.fixture
def row_with_image(shop_client, run_import):
    """Vraie ligne d'erreur issue d'un import : prix invalide, photo valide conservee."""
    job = run_import(shop_client, [row(prix="deux mille", categorie="Voiles")], PHOTOS)
    return ImportErrorRow.objects.get(job=job)


def patch(client, row_id: int, data: dict, fmt: str = "json", **extra):
    return client.patch(error_url(row_id), data, format=fmt, **extra)


# --- Liste ------------------------------------------------------------------------
def test_error_list_returns_rows_in_reference_format(shop_client):
    error_row = make_row(shop_client.shop, row_number=42, category_raw="Voiles")

    response = shop_client.get(ERRORS_URL)

    assert response.status_code == 200
    [item] = response.json()["results"]
    assert set(item) == ROW_FIELDS
    assert item["id"] == error_row.id
    assert item["job_id"] == error_row.job_id
    assert (item["row_number"], item["price_raw"], item["category_raw"]) == (
        42,
        "huit cents",
        "Voiles",
    )
    assert item["image_url"] is None and item["thumbnail_url"] is None
    assert item["errors"] == [
        {
            "field": "price",
            "code": "INVALID_PRICE",
            "message": "Le prix doit être un nombre entier.",
        },
        {
            "field": "image",
            "code": "IMAGE_NOT_FOUND_IN_ZIP",
            "message": "Le fichier « voile9.jpg » est absent du ZIP.",
        },
    ]


def test_error_messages_are_translated_when_read(shop_client):
    make_row(shop_client.shop)

    response = shop_client.get(ERRORS_URL, HTTP_ACCEPT_LANGUAGE="ar")

    messages = [item["message"] for item in response.json()["results"][0]["errors"]]
    assert messages == [
        "يجب أن يكون السعر عددًا صحيحًا.",
        "الملف « voile9.jpg » غير موجود في أرشيف ZIP.",
    ]


def test_error_list_is_sorted_by_job_then_row_number(shop_client):
    first_job = ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    second_job = ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    late = make_row(shop_client.shop, job=second_job, row_number=2)
    b = make_row(shop_client.shop, job=first_job, row_number=9)
    a = make_row(shop_client.shop, job=first_job, row_number=3)

    response = shop_client.get(ERRORS_URL)

    assert [item["id"] for item in response.json()["results"]] == [a.id, b.id, late.id]


def test_error_list_filter_by_job(shop_client):
    job = ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    wanted = make_row(shop_client.shop, job=job)
    make_row(shop_client.shop)

    response = shop_client.get(ERRORS_URL, {"job": job.id})

    assert [item["id"] for item in response.json()["results"]] == [wanted.id]


def test_error_list_excludes_other_shop_rows_even_with_its_job_id(shop_client, other_shop_client):
    foreign = make_row(other_shop_client.shop)

    unfiltered = shop_client.get(ERRORS_URL).json()
    filtered = shop_client.get(ERRORS_URL, {"job": foreign.job_id}).json()

    assert unfiltered["count"] == 0
    assert filtered["count"] == 0


@pytest.mark.parametrize("value", ["abc", "0", "-1", "2.5"])
def test_error_list_invalid_job_filter_returns_400(shop_client, value):
    response = shop_client.get(ERRORS_URL, {"job": value})

    assert response.status_code == 400
    assert error(response)["code"] == "VALIDATION_ERROR"
    assert "job" in error(response)["details"]


def test_error_list_query_count_is_constant(shop_client, row_with_image):
    def count_queries() -> int:
        with CaptureQueriesContext(connection) as context:
            assert shop_client.get(ERRORS_URL).status_code == 200
        return len(context)

    with_one = count_queries()
    for _ in range(29):
        make_row(shop_client.shop, job=row_with_image.job)

    assert count_queries() == with_one


def test_error_row_detail(shop_client, row_with_image):
    response = shop_client.get(error_url(row_with_image.id))

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == row_with_image.id
    assert body["image_url"].startswith("http://testserver/media/products/")
    assert body["thumbnail_url"].startswith("http://testserver/media/products/")
    assert error_codes(body["errors"]) == ["INVALID_PRICE"]


def test_error_row_detail_of_other_shop_returns_404(shop_client, other_shop_client):
    foreign = make_row(other_shop_client.shop)

    response = shop_client.get(error_url(foreign.id))

    assert response.status_code == 404
    assert error(response)["code"] == "NOT_FOUND"


# --- Correction (PATCH) -----------------------------------------------------------
def test_patch_fixing_price_recomputes_errors(shop_client, row_with_image):
    response = patch(shop_client, row_with_image.id, {"price_raw": " 2 000 "})

    assert response.status_code == 200
    assert response.json()["errors"] == []
    assert response.json()["price_raw"] == "2 000"
    row_with_image.refresh_from_db()
    assert row_with_image.errors == []


def test_patch_keeps_zip_image_error_until_an_image_is_sent(shop_client):
    error_row = make_row(shop_client.shop)

    response = patch(shop_client, error_row.id, {"price_raw": "800"})

    assert error_codes(response.json()["errors"]) == ["IMAGE_NOT_FOUND_IN_ZIP"]


def test_patch_without_image_column_requires_image(shop_client):
    error_row = make_row(
        shop_client.shop,
        image_filename="",
        price_raw="800",
        errors=[{"field": "image", "code": "IMAGE_REQUIRED"}],
    )

    response = patch(shop_client, error_row.id, {"name_fr": "Voile"})

    assert error_codes(response.json()["errors"]) == ["IMAGE_REQUIRED"]


def test_patch_with_image_and_price_makes_row_valid(shop_client, image_file):
    error_row = make_row(shop_client.shop)

    response = patch(
        shop_client, error_row.id, {"price_raw": "800", "image": image_file()}, fmt="multipart"
    )

    assert response.status_code == 200
    body = response.json()
    assert body["errors"] == []
    assert body["image_url"].endswith(".webp")
    error_row.refresh_from_db()
    assert default_storage.exists(error_row.image.name)
    assert default_storage.exists(error_row.thumbnail.name)


def test_patch_new_image_replaces_old_files_after_commit(
    shop_client, row_with_image, image_file, django_capture_on_commit_callbacks
):
    old_image, old_thumbnail = row_with_image.image.name, row_with_image.thumbnail.name

    with django_capture_on_commit_callbacks(execute=True):
        response = patch(shop_client, row_with_image.id, {"image": image_file()}, fmt="multipart")

    assert response.status_code == 200
    row_with_image.refresh_from_db()
    assert row_with_image.image.name != old_image
    assert not default_storage.exists(old_image)
    assert not default_storage.exists(old_thumbnail)
    assert default_storage.exists(row_with_image.image.name)


def test_patch_still_invalid_row_lists_remaining_errors(shop_client):
    error_row = make_row(shop_client.shop)

    response = patch(shop_client, error_row.id, {"name_fr": "", "price_raw": "0"})

    assert error_codes(response.json()["errors"]) == [
        "NAME_REQUIRED",
        "PRICE_OUT_OF_RANGE",
        "IMAGE_NOT_FOUND_IN_ZIP",
    ]


def test_patch_messages_follow_accept_language(shop_client):
    error_row = make_row(shop_client.shop)

    response = patch(shop_client, error_row.id, {"price_raw": ""}, HTTP_ACCEPT_LANGUAGE="ar")

    assert response.json()["errors"][0]["message"] == "السعر إلزامي."


def test_patch_fake_image_returns_400_and_keeps_row(shop_client, fake_image_file):
    error_row = make_row(shop_client.shop)

    response = patch(shop_client, error_row.id, {"image": fake_image_file}, fmt="multipart")

    assert response.status_code == 400
    assert "image" in error(response)["details"]
    error_row.refresh_from_db()
    assert not error_row.image


def test_patch_image_too_large_returns_413(shop_client, image_file, settings):
    settings.UPLOAD_IMAGE_MAX_BYTES = 100
    error_row = make_row(shop_client.shop)

    response = patch(shop_client, error_row.id, {"image": image_file()}, fmt="multipart")

    assert response.status_code == 413
    assert error(response)["details"]["field"] == "image"


@pytest.mark.parametrize(
    "field_name, length",
    [
        ("name_fr", 151),
        ("name_ar", 151),
        ("description_fr", 2001),
        ("price_raw", 51),
        ("category_raw", 61),
    ],
)
def test_patch_too_long_values_return_400(shop_client, field_name, length):
    error_row = make_row(shop_client.shop)

    response = patch(shop_client, error_row.id, {field_name: "x" * length})

    assert response.status_code == 400
    assert field_name in error(response)["details"]


def test_patch_ignores_read_only_fields(shop_client, other_shop_client):
    error_row = make_row(shop_client.shop, row_number=7)
    foreign_job = ImportJobFactory(shop=other_shop_client.shop)

    response = patch(
        shop_client,
        error_row.id,
        {
            "row_number": 1,
            "job_id": foreign_job.id,
            "shop": other_shop_client.shop.id,
            "errors": [],
            "image_filename": "autre.jpg",
        },
    )

    assert response.status_code == 200
    error_row.refresh_from_db()
    assert (error_row.row_number, error_row.shop, error_row.image_filename) == (
        7,
        shop_client.shop,
        "voile9.jpg",
    )
    assert error_row.job.shop == shop_client.shop
    assert error_row.errors != []


def test_patch_other_shop_row_returns_404_and_leaves_it(shop_client, other_shop_client):
    foreign = make_row(other_shop_client.shop)

    response = patch(shop_client, foreign.id, {"price_raw": "800"})

    assert response.status_code == 404
    foreign.refresh_from_db()
    assert foreign.price_raw == "huit cents"


# --- Abandon (DELETE) -------------------------------------------------------------
def test_delete_row_removes_it_and_its_images(
    shop_client, row_with_image, django_capture_on_commit_callbacks
):
    image, thumbnail = row_with_image.image.name, row_with_image.thumbnail.name

    with django_capture_on_commit_callbacks(execute=True):
        response = shop_client.delete(error_url(row_with_image.id))

    assert response.status_code == 204
    assert not ImportErrorRow.objects.filter(pk=row_with_image.pk).exists()
    assert not default_storage.exists(image)
    assert not default_storage.exists(thumbnail)


def test_delete_other_shop_row_returns_404(shop_client, other_shop_client):
    foreign = make_row(other_shop_client.shop)

    response = shop_client.delete(error_url(foreign.id))

    assert response.status_code == 404
    assert ImportErrorRow.objects.filter(pk=foreign.pk).exists()


# --- « Publier cette collection » (RG-35) -----------------------------------------
def test_publish_creates_published_products_and_reports_remaining(
    shop_client, row_with_image, image_file
):
    valid = row_with_image
    patch(shop_client, valid.id, {"price_raw": "2000"})
    still_invalid = make_row(shop_client.shop)

    response = shop_client.post(PUBLISH_URL, {"ids": [valid.id, still_invalid.id]}, format="json")

    assert response.status_code == 200
    body = response.json()
    assert body["published_count"] == 1
    [product_id] = body["product_ids"]
    assert body["remaining"] == [
        {
            "id": still_invalid.id,
            "errors": [
                {
                    "field": "price",
                    "code": "INVALID_PRICE",
                    "message": "Le prix doit être un nombre entier.",
                },
                {
                    "field": "image",
                    "code": "IMAGE_NOT_FOUND_IN_ZIP",
                    "message": "Le fichier « voile9.jpg » est absent du ZIP.",
                },
            ],
        }
    ]
    product = Product.objects.get(pk=product_id)
    assert product.shop == shop_client.shop
    assert (product.name_fr, product.price) == ("Melhfa bleue", 2000)
    assert product.status == Product.Status.PUBLISHED
    assert product.published_at is not None
    assert product.source == Product.Source.IMPORT
    assert product.import_job_id == valid.job_id
    assert product.image.name == valid.image.name
    assert default_storage.exists(product.image.name)
    assert product.category.name_fr == "Voiles"
    assert product.search_text_fr
    assert not ImportErrorRow.objects.filter(pk=valid.pk).exists()
    assert ImportErrorRow.objects.filter(pk=still_invalid.pk).exists()


def test_publish_updates_stored_errors_of_remaining_rows(shop_client):
    error_row = make_row(shop_client.shop, errors=[{"field": "price", "code": "INVALID_PRICE"}])

    shop_client.post(PUBLISH_URL, {"ids": [error_row.id]}, format="json")

    error_row.refresh_from_db()
    assert error_codes(error_row.errors) == ["INVALID_PRICE", "IMAGE_REQUIRED"]


def test_publish_without_ids_processes_all_rows_of_the_shop(
    shop_client, other_shop_client, run_import
):
    job = run_import(shop_client, [row(nom_fr="A", prix="x"), row(nom_fr="B", prix="y")], PHOTOS)
    ImportErrorRow.objects.filter(job=job).update(price_raw="1500")
    foreign = make_row(other_shop_client.shop, price_raw="900")

    response = shop_client.post(PUBLISH_URL, {}, format="json")

    assert response.json()["published_count"] == 2
    assert response.json()["remaining"] == []
    assert not ImportErrorRow.objects.filter(shop=shop_client.shop).exists()
    assert ImportErrorRow.objects.filter(pk=foreign.pk).exists()


def test_publish_ignores_ids_of_other_shop(shop_client, other_shop_client, image_file):
    foreign = make_row(other_shop_client.shop, price_raw="900")
    patch(other_shop_client, foreign.id, {"image": image_file()}, fmt="multipart")

    response = shop_client.post(PUBLISH_URL, {"ids": [foreign.id, 999_999]}, format="json")

    assert response.status_code == 200
    assert response.json() == {"published_count": 0, "product_ids": [], "remaining": []}
    assert ImportErrorRow.objects.filter(pk=foreign.pk).exists()
    assert not Product.objects.exists()


def test_publish_respects_product_limit(shop_client, run_import, monkeypatch):
    job = run_import(shop_client, [row(nom_fr="A", prix="x"), row(nom_fr="B", prix="y")], PHOTOS)
    ImportErrorRow.objects.filter(job=job).update(price_raw="1500")
    monkeypatch.setattr(services, "MAX_PRODUCTS", 1)

    response = shop_client.post(PUBLISH_URL, {}, format="json")

    body = response.json()
    assert body["published_count"] == 1
    [remaining] = body["remaining"]
    assert error_codes(remaining["errors"]) == ["PRODUCT_LIMIT_REACHED"]
    assert Product.objects.filter(shop=shop_client.shop).count() == 1


def test_publish_respects_category_limit(shop_client, row_with_image, monkeypatch):
    patch(shop_client, row_with_image.id, {"price_raw": "2000", "category_raw": "Nouvelle"})
    CategoryFactory(shop=shop_client.shop, name_fr="Voiles")
    monkeypatch.setattr(services, "MAX_CATEGORIES", 1)

    response = shop_client.post(PUBLISH_URL, {"ids": [row_with_image.id]}, format="json")

    [remaining] = response.json()["remaining"]
    assert error_codes(remaining["errors"]) == ["CATEGORY_LIMIT_REACHED"]
    assert "Nouvelle" in remaining["errors"][0]["message"]


def test_publish_reuses_existing_category(shop_client, row_with_image):
    voiles = CategoryFactory(shop=shop_client.shop, name_fr="VOILES")
    patch(shop_client, row_with_image.id, {"price_raw": "2000"})

    response = shop_client.post(PUBLISH_URL, {"ids": [row_with_image.id]}, format="json")

    product = Product.objects.get(pk=response.json()["product_ids"][0])
    assert product.category == voiles
    assert Category.objects.filter(shop=shop_client.shop).count() == 1


def test_publish_nothing_returns_empty_result(shop_client):
    response = shop_client.post(PUBLISH_URL, {}, format="json")

    assert response.status_code == 200
    assert response.json() == {"published_count": 0, "product_ids": [], "remaining": []}


def test_publish_remaining_messages_in_arabic(shop_client):
    error_row = make_row(shop_client.shop)

    response = shop_client.post(
        PUBLISH_URL, {"ids": [error_row.id]}, format="json", HTTP_ACCEPT_LANGUAGE="ar"
    )

    assert response.json()["remaining"][0]["errors"][0]["message"] == (
        "يجب أن يكون السعر عددًا صحيحًا."
    )


@pytest.mark.parametrize(
    "payload",
    [{"ids": []}, {"ids": [0]}, {"ids": ["abc"]}, {"ids": list(range(1, 1002))}, {"ids": "1"}],
    ids=["vide", "zero", "texte", "1001-ids", "pas-une-liste"],
)
def test_publish_invalid_ids_return_400(shop_client, payload):
    response = shop_client.post(PUBLISH_URL, payload, format="json")

    assert response.status_code == 400
    assert "ids" in error(response)["details"]


def test_publish_duplicate_ids_are_counted_once(shop_client, row_with_image):
    patch(shop_client, row_with_image.id, {"price_raw": "2000"})

    response = shop_client.post(
        PUBLISH_URL, {"ids": [row_with_image.id, row_with_image.id]}, format="json"
    )

    assert response.json()["published_count"] == 1


def test_publish_is_limited_to_1000_rows_per_call(shop_client, monkeypatch):
    monkeypatch.setattr(services, "IMPORT_ERRORS_PUBLISH_MAX", 2)
    rows = [make_row(shop_client.shop) for _ in range(3)]

    response = shop_client.post(PUBLISH_URL, {}, format="json")

    assert [item["id"] for item in response.json()["remaining"]] == [rows[0].id, rows[1].id]


def test_published_product_survives_its_row_deletion_with_files(
    shop_client, row_with_image, django_capture_on_commit_callbacks
):
    patch(shop_client, row_with_image.id, {"price_raw": "2000"})

    with django_capture_on_commit_callbacks(execute=True):
        response = shop_client.post(PUBLISH_URL, {"ids": [row_with_image.id]}, format="json")

    product = Product.objects.get(pk=response.json()["product_ids"][0])
    assert default_storage.exists(product.image.name)
    assert default_storage.exists(product.thumbnail.name)


def test_published_products_count_towards_existing_products(shop_client, row_with_image):
    ProductFactory.create_batch(2, shop=shop_client.shop)
    patch(shop_client, row_with_image.id, {"price_raw": "2000"})

    shop_client.post(PUBLISH_URL, {}, format="json")

    assert Product.objects.filter(shop=shop_client.shop).count() == 3


# --- Matrice des etats ------------------------------------------------------------
@pytest.mark.parametrize("state, expected_code", STATE_MATRIX)
def test_error_endpoints_by_shop_state(make_shop_client, state, expected_code):
    client = make_shop_client(state)
    error_row = make_row(client.shop)

    responses = [
        client.get(ERRORS_URL),
        client.get(error_url(error_row.id)),
        patch(client, error_row.id, {"price_raw": "800"}),
        client.delete(error_url(error_row.id)),
        client.post(PUBLISH_URL, {}, format="json"),
    ]

    for response in responses:
        assert response.status_code == 403
        assert error(response)["code"] == expected_code
    error_row.refresh_from_db()
    assert error_row.price_raw == "huit cents"
