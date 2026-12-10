"""Traitement d'un import en arriere-plan (RG-33 a RG-36).

Voir 03-reference-api.md section 7 (regles de traitement d'une ligne) et
06-strategie-de-tests.md section 5 (phase 6).
"""

import os
from datetime import timedelta

import pytest
from django.core.files.storage import default_storage
from django.utils import timezone, translation
from PIL import Image

from apps.catalog import services
from apps.catalog.models import Category, ImportErrorRow, ImportJob, Product
from apps.catalog.tests.factories import CategoryFactory, ImportJobFactory, ProductFactory
from apps.catalog.tests.import_helpers import (
    ERRORS_URL,
    error_codes,
    excel_bytes,
    image_bytes,
    row,
    zip_bytes,
)
from apps.core.text import normalize_search_text
from apps.notifications.models import Notification, NotificationType
from apps.notifications.services import render

pytestmark = pytest.mark.django_db

PHOTOS = {
    "melhfa1.jpg": image_bytes(),
    "melhfa2.jpg": image_bytes(),
    "parfum.png": image_bytes("PNG"),
}


def media_files() -> list[str]:
    root = default_storage.location
    return sorted(
        os.path.relpath(os.path.join(folder, name), root)
        for folder, _dirs, names in os.walk(root)
        for name in names
    )


def error_rows(job: ImportJob) -> list[ImportErrorRow]:
    return list(ImportErrorRow.objects.filter(job=job).order_by("row_number"))


def stored_job(shop, rows, images) -> ImportJob:
    """Job PENDING avec ses fichiers, sans passer par l'API (tests du service)."""
    from django.core.files.base import ContentFile

    job = ImportJob(shop=shop)
    job.excel_file.save("produits.xlsx", ContentFile(excel_bytes(rows)), save=False)
    job.zip_file.save("photos.zip", ContentFile(zip_bytes(images)), save=False)
    job.save()
    return job


# --- Cas nominal ------------------------------------------------------------------
def test_valid_rows_become_drafts_from_import(shop_client, run_import):
    job = run_import(
        shop_client,
        [
            row(nom_fr="Melhfa bleue", nom_ar="ملحفة زرقاء", description_fr="Voile coton"),
            row(nom_fr="", nom_ar="عطر", prix="3 000", image="parfum.png"),
        ],
        PHOTOS,
    )

    products = list(Product.objects.filter(shop=shop_client.shop).order_by("price"))
    assert [(p.name_fr, p.name_ar, p.price) for p in products] == [
        ("Melhfa bleue", "ملحفة زرقاء", 2500),
        ("", "عطر", 3000),
    ]
    for product in products:
        assert product.status == Product.Status.DRAFT
        assert product.source == Product.Source.IMPORT
        assert product.import_job_id == job.id
        assert product.published_at is None
        assert product.is_available is True
        assert product.category is None
    assert products[0].search_text_fr == normalize_search_text("Melhfa bleue Voile coton")
    assert products[0].search_text_ar == normalize_search_text("ملحفة زرقاء")


def test_imported_images_are_webp_files_with_thumbnail(shop_client, run_import):
    run_import(shop_client, [row()], PHOTOS)

    product = Product.objects.get(shop=shop_client.shop)
    assert product.image.name.startswith("products/") and product.image.name.endswith(".webp")
    assert "melhfa1" not in product.image.name
    with Image.open(default_storage.open(product.image.name)) as image:
        assert image.format == "WEBP"
    assert default_storage.exists(product.thumbnail.name)


def test_job_counters_timestamps_and_notification(shop_client, run_import):
    job = run_import(
        shop_client,
        [row(), row(nom_fr="", image=""), row(image="melhfa2.jpg"), row(prix="abc")],
        PHOTOS,
    )

    assert job.status == ImportJob.Status.COMPLETED
    assert (job.total_rows, job.success_count, job.error_count) == (4, 2, 2)
    assert job.started_at is not None and job.finished_at >= job.started_at
    assert job.failure_reason == ""
    notification = Notification.objects.get(recipient=shop_client.user)
    assert notification.type == NotificationType.IMPORT_COMPLETED
    assert notification.data == {"job_id": job.id, "success_count": 2, "error_count": 2}


def test_list_1_shows_drafts_of_the_import(shop_client, run_import):
    ProductFactory(shop=shop_client.shop, status=Product.Status.DRAFT)
    job = run_import(shop_client, [row(), row(image="melhfa2.jpg")], PHOTOS)

    response = shop_client.get("/api/v1/shop/products/", {"status": "DRAFT", "import_job": job.id})

    assert response.status_code == 200
    results = response.json()["results"]
    assert len(results) == 2
    assert {item["source"] for item in results} == {"IMPORT"}
    assert {item["import_job_id"] for item in results} == {job.id}


def test_list_1_publish_selection_publishes_drafts(shop_client, run_import):
    job = run_import(shop_client, [row(), row(image="melhfa2.jpg")], PHOTOS)
    first = Product.objects.filter(import_job=job).order_by("id").first()

    response = shop_client.post(
        "/api/v1/shop/products/bulk-publish/", {"ids": [first.id]}, format="json"
    )

    assert response.json()["published_ids"] == [first.id]
    assert Product.objects.filter(import_job=job, status="PUBLISHED").count() == 1


# --- Lignes invalides (RG-34) -----------------------------------------------------
def test_row_with_several_errors_lists_them_all(shop_client, run_import):
    job = run_import(
        shop_client,
        [row(nom_fr="", nom_ar="", prix="huit cents", categorie="Voiles", image="voile9.jpg")],
        PHOTOS,
    )

    [error_row] = error_rows(job)
    assert error_codes(error_row.errors) == [
        "NAME_REQUIRED",
        "INVALID_PRICE",
        "IMAGE_NOT_FOUND_IN_ZIP",
    ]
    assert (error_row.price_raw, error_row.category_raw) == ("huit cents", "Voiles")
    assert error_row.image_filename == "voile9.jpg"
    assert error_row.row_number == 2
    assert error_row.shop == shop_client.shop
    assert not Product.objects.filter(shop=shop_client.shop).exists()
    # La categorie d'une ligne invalide n'est pas creee.
    assert not Category.objects.filter(shop=shop_client.shop).exists()


def test_error_row_numbers_follow_excel_lines_with_empty_rows(shop_client, run_import):
    empty = row(nom_fr="", prix=None, image="")
    job = run_import(shop_client, [row(), empty, empty, row(prix=0)], PHOTOS)

    assert [item.row_number for item in error_rows(job)] == [5]
    assert job.total_rows == 2


def test_error_row_keeps_valid_image_found_in_zip(shop_client, run_import):
    job = run_import(shop_client, [row(prix="")], PHOTOS)

    [error_row] = error_rows(job)
    assert error_codes(error_row.errors) == ["PRICE_REQUIRED"]
    assert error_row.image.name.endswith(".webp")
    assert default_storage.exists(error_row.image.name)
    assert default_storage.exists(error_row.thumbnail.name)
    body = shop_client.get(ERRORS_URL).json()["results"][0]
    assert body["image_url"].startswith("http://testserver/media/products/")


def test_error_row_stores_long_values_truncated(shop_client, run_import):
    job = run_import(
        shop_client,
        [row(nom_fr="N" * 200, description_fr="D" * 2500, prix="9" * 80, categorie="C" * 90)],
        PHOTOS,
    )

    [error_row] = error_rows(job)
    assert error_codes(error_row.errors) == [
        "NAME_TOO_LONG",
        "DESCRIPTION_TOO_LONG",
        "PRICE_OUT_OF_RANGE",
        "CATEGORY_TOO_LONG",
    ]
    assert len(error_row.name_fr) == 150
    assert len(error_row.description_fr) == 2500
    assert len(error_row.price_raw) == 50
    assert len(error_row.category_raw) == 60


@pytest.mark.parametrize(
    "price, expected",
    [(2500, 2500), (2500.0, 2500), ("2 500", 2500), ("2500.0", 2500), (" 750 ", 750)],
)
def test_price_formats_accepted_in_excel(shop_client, run_import, price, expected):
    run_import(shop_client, [row(prix=price)], PHOTOS)

    assert Product.objects.get(shop=shop_client.shop).price == expected


@pytest.mark.parametrize(
    "price, code",
    [
        (2500.5, "INVALID_PRICE"),
        ("abc", "INVALID_PRICE"),
        (0, "PRICE_OUT_OF_RANGE"),
        (-10, "PRICE_OUT_OF_RANGE"),
        (None, "PRICE_REQUIRED"),
    ],
)
def test_price_formats_refused_in_excel(shop_client, run_import, price, code):
    job = run_import(shop_client, [row(prix=price)], PHOTOS)

    assert error_codes(error_rows(job)[0].errors) == [code]


# --- Photos -----------------------------------------------------------------------
def test_image_found_despite_case_and_folders(shop_client, run_import):
    run_import(shop_client, [row(image="melhfa1.jpg")], {"Photos/Ete/MELHFA1.JPG": image_bytes()})

    assert Product.objects.filter(shop=shop_client.shop).count() == 1


def test_duplicate_image_name_in_zip_is_ambiguous(shop_client, run_import):
    images = {"a/melhfa1.jpg": image_bytes(), "b/melhfa1.jpg": image_bytes()}

    job = run_import(shop_client, [row()], images)

    assert error_codes(error_rows(job)[0].errors) == ["IMAGE_AMBIGUOUS"]


@pytest.mark.parametrize(
    "image, images, code",
    [
        ("", PHOTOS, "IMAGE_REQUIRED"),
        ("absente.jpg", PHOTOS, "IMAGE_NOT_FOUND_IN_ZIP"),
        ("faux.jpg", {"faux.jpg": b"<?php echo 1; ?>"}, "IMAGE_INVALID"),
        ("anim.gif", {"anim.gif": image_bytes("GIF")}, "IMAGE_INVALID"),
    ],
)
def test_image_errors(shop_client, run_import, image, images, code):
    job = run_import(shop_client, [row(image=image)], images)

    assert error_codes(error_rows(job)[0].errors) == [code]


def test_same_photo_for_two_rows_gives_two_independent_files(shop_client, run_import):
    run_import(shop_client, [row(nom_fr="A"), row(nom_fr="B")], PHOTOS)

    first, second = Product.objects.filter(shop=shop_client.shop)
    assert first.image.name != second.image.name


# --- Categories (RG-36) -----------------------------------------------------------
def test_unknown_categories_are_created_once_in_their_language(shop_client, run_import):
    run_import(
        shop_client,
        [
            row(nom_fr="A", categorie="Voiles"),
            row(nom_fr="B", categorie="voiles"),
            row(nom_fr="C", categorie="عطور"),
            row(nom_fr="D", categorie=""),
        ],
        PHOTOS,
    )

    categories = Category.objects.filter(shop=shop_client.shop).order_by("id")
    assert [(c.name_fr, c.name_ar) for c in categories] == [("Voiles", ""), ("", "عطور")]
    by_name = {p.name_fr: p.category for p in Product.objects.filter(shop=shop_client.shop)}
    assert by_name["A"] == by_name["B"] == categories[0]
    assert by_name["C"] == categories[1]
    assert by_name["D"] is None


def test_existing_category_is_matched_case_insensitively_in_both_names(shop_client, run_import):
    voiles = CategoryFactory(shop=shop_client.shop, name_fr="Voiles", name_ar="ملاحف")

    run_import(
        shop_client,
        [row(nom_fr="A", categorie="VOILES"), row(nom_fr="B", categorie="ملاحف")],
        PHOTOS,
    )

    assert Category.objects.filter(shop=shop_client.shop).count() == 1
    assert set(Product.objects.values_list("category", flat=True)) == {voiles.id}


def test_category_of_other_shop_is_never_used(shop_client, other_shop_client, run_import):
    CategoryFactory(shop=other_shop_client.shop, name_fr="Voiles")

    run_import(shop_client, [row(categorie="Voiles")], PHOTOS)

    product = Product.objects.get(shop=shop_client.shop)
    assert product.category.shop == shop_client.shop


def test_category_limit_reached_puts_row_in_error(shop_client, run_import, monkeypatch):
    monkeypatch.setattr(services, "MAX_CATEGORIES", 1)
    CategoryFactory(shop=shop_client.shop, name_fr="Voiles")

    job = run_import(
        shop_client,
        [row(nom_fr="A", categorie="Voiles"), row(nom_fr="B", categorie="Parfums")],
        PHOTOS,
    )

    assert Product.objects.get(shop=shop_client.shop).name_fr == "A"
    [error_row] = error_rows(job)
    assert error_row.errors == [
        {"field": "category", "code": "CATEGORY_LIMIT_REACHED", "params": {"category": "Parfums"}}
    ]
    assert error_row.image  # la photo valide est conservee


# --- Limite de produits -----------------------------------------------------------
def test_product_limit_reached_during_processing(
    shop_client, monkeypatch, django_capture_on_commit_callbacks
):
    """Le quota est revu a chaque lot : des produits crees pendant l'import comptent."""
    monkeypatch.setattr(services, "MAX_PRODUCTS", 3)
    from apps.catalog.tests.import_helpers import excel_upload, post_import, zip_upload

    with django_capture_on_commit_callbacks() as callbacks:
        response = post_import(
            shop_client,
            excel_upload([row(nom_fr="A"), row(nom_fr="B"), row(nom_fr="C")]),
            zip_upload(PHOTOS),
        )
    assert response.status_code == 202
    ProductFactory(shop=shop_client.shop)
    for callback in callbacks:
        callback()

    job = ImportJob.objects.get(pk=response.json()["id"])
    assert (job.success_count, job.error_count) == (2, 1)
    [error_row] = error_rows(job)
    assert error_row.errors == [{"field": "product", "code": "PRODUCT_LIMIT_REACHED"}]
    assert error_row.name_fr == "C" and error_row.image


# --- Lots, idempotence, echecs ----------------------------------------------------
def test_rows_are_processed_in_batches_of_100(shop_client, run_import, monkeypatch):
    batches = []
    original = services._import_batch

    def spy(job, batch, images, categories):
        batches.append(len(batch))
        return original(job, batch, images, categories)

    monkeypatch.setattr(services, "_import_batch", spy)
    rows = [row(nom_fr=f"P{index}", categorie=f"C{index % 3}") for index in range(230)]
    rows[150] = row(nom_fr="", image="")

    job = run_import(shop_client, rows, PHOTOS)

    assert batches == [100, 100, 30]
    assert (job.total_rows, job.success_count, job.error_count) == (230, 229, 1)
    assert Category.objects.filter(shop=shop_client.shop).count() == 3


def test_running_the_same_job_twice_creates_no_duplicate(shop_client, run_import):
    job = run_import(shop_client, [row()], PHOTOS)

    again = services.run_import_job(job.id)

    assert again.status == ImportJob.Status.COMPLETED
    assert Product.objects.filter(shop=shop_client.shop).count() == 1
    assert Notification.objects.filter(recipient=shop_client.user).count() == 1


def test_run_unknown_job_returns_none():
    assert services.run_import_job(999_999) is None


def test_failed_job_is_not_processed(shop_client):
    job = stored_job(shop_client.shop, [row()], PHOTOS)
    ImportJob.objects.filter(pk=job.pk).update(status=ImportJob.Status.FAILED)

    services.run_import_job(job.id)

    assert not Product.objects.exists()


def test_unreadable_files_fail_the_job_and_notify(shop_client):
    job = stored_job(shop_client.shop, [row()], PHOTOS)
    job.zip_file.storage.delete(job.zip_file.name)

    result = services.run_import_job(job.id)

    assert result.status == ImportJob.Status.FAILED
    assert result.failure_reason == services.IMPORT_FAILURE_UNREADABLE
    assert result.finished_at is not None
    notification = Notification.objects.get(recipient=shop_client.user)
    assert notification.type == NotificationType.IMPORT_FAILED
    assert notification.data == {"job_id": job.id, "failure_reason": result.failure_reason}


def test_corrupted_excel_at_processing_fails_the_job(shop_client):
    from django.core.files.base import ContentFile

    job = ImportJob(shop=shop_client.shop)
    job.excel_file.save("produits.xlsx", ContentFile(b"corrompu"), save=False)
    job.zip_file.save("photos.zip", ContentFile(zip_bytes(PHOTOS)), save=False)
    job.save()

    result = services.run_import_job(job.id)

    assert result.status == ImportJob.Status.FAILED
    assert result.failure_reason == services.IMPORT_FAILURE_UNREADABLE


def test_unexpected_error_keeps_committed_batches_and_removes_failed_batch_images(
    shop_client, monkeypatch
):
    rows = [row(nom_fr=f"P{index}", categorie="Voiles") for index in range(150)]
    job = stored_job(shop_client.shop, rows, PHOTOS)
    original = services._CategoryResolver.resolve
    calls = {"count": 0}

    def failing_resolve(self, raw):
        calls["count"] += 1
        if calls["count"] > 100:
            raise RuntimeError("panne de la base")
        return original(self, raw)

    monkeypatch.setattr(services._CategoryResolver, "resolve", failing_resolve)

    result = services.run_import_job(job.id)

    assert result.status == ImportJob.Status.FAILED
    assert result.failure_reason == services.IMPORT_FAILURE_UNEXPECTED
    assert (result.success_count, result.error_count) == (100, 0)
    assert Product.objects.filter(shop=shop_client.shop).count() == 100
    # Seules les images des 100 produits enregistres restent (image + miniature).
    assert len(media_files()) == 200
    notification = Notification.objects.get(recipient=shop_client.user)
    assert notification.type == NotificationType.IMPORT_FAILED


def test_import_failed_notification_is_rendered_in_both_languages(shop_client):
    job = stored_job(shop_client.shop, [row()], PHOTOS)
    job.zip_file.storage.delete(job.zip_file.name)
    services.run_import_job(job.id)
    notification = Notification.objects.get(recipient=shop_client.user)

    _title, french = render(notification, "fr")
    _title, arabic = render(notification, "ar")

    assert french == ("L'import n'a pas pu être traité : Les fichiers de l'import sont illisibles.")
    assert "ملفات الاستيراد غير قابلة للقراءة." in arabic


def test_import_completed_notification_counts_in_both_languages(shop_client, run_import):
    run_import(shop_client, [row(), row(prix="x")], PHOTOS)
    notification = Notification.objects.get(recipient=shop_client.user)

    with translation.override("fr"):
        _title, message = render(notification)

    assert message == "Produits créés en brouillon : 1. Lignes en erreur : 1."


# --- Imports bloques --------------------------------------------------------------
def test_fail_stale_import_jobs_fails_only_old_active_jobs(make_shop):
    now = timezone.now()
    shops = [make_shop("ACTIVE") for _ in range(5)]
    old_processing = ImportJobFactory(
        shop=shops[0], status="PROCESSING", started_at=now - timedelta(minutes=61)
    )
    old_pending = ImportJobFactory(shop=shops[1])
    ImportJob.objects.filter(pk=old_pending.pk).update(created_at=now - timedelta(hours=3))
    recent_processing = ImportJobFactory(
        shop=shops[2], status="PROCESSING", started_at=now - timedelta(minutes=30)
    )
    recent_pending = ImportJobFactory(shop=shops[3])
    completed = ImportJobFactory(shop=shops[4], status="COMPLETED", finished_at=now)
    ImportJob.objects.filter(pk=completed.pk).update(created_at=now - timedelta(days=3))

    failed = services.fail_stale_import_jobs(now=now)

    assert failed == 2
    statuses = dict(ImportJob.objects.values_list("pk", "status"))
    assert statuses[old_processing.pk] == statuses[old_pending.pk] == "FAILED"
    assert statuses[recent_processing.pk] == "PROCESSING"
    assert statuses[recent_pending.pk] == "PENDING"
    assert statuses[completed.pk] == "COMPLETED"
    assert Notification.objects.filter(type=NotificationType.IMPORT_FAILED).count() == 2


def test_stale_pending_job_picked_late_by_worker_is_skipped(shop_client):
    job = stored_job(shop_client.shop, [row()], PHOTOS)
    ImportJob.objects.filter(pk=job.pk).update(created_at=timezone.now() - timedelta(hours=2))
    services.fail_stale_import_jobs()

    result = services.run_import_job(job.id)

    assert result.status == ImportJob.Status.FAILED
    assert not Product.objects.exists()


# --- Concurrence ------------------------------------------------------------------
def test_category_created_concurrently_is_reused(shop_client, monkeypatch):
    """Une categorie creee entre la recherche et l'insertion : la contrainte UNIQUE tranche."""
    existing = CategoryFactory(shop=shop_client.shop, name_fr="Voiles", name_ar="")
    resolver = services._CategoryResolver(shop_client.shop)
    original_find = services._CategoryResolver._find
    calls = {"count": 0}

    def find_missing_first(self, name):
        calls["count"] += 1
        return None if calls["count"] == 1 else original_find(self, name)

    monkeypatch.setattr(services._CategoryResolver, "_find", find_missing_first)

    category, category_error = resolver.resolve("voiles")

    assert (category, category_error) == (existing, None)
    assert Category.objects.filter(shop=shop_client.shop).count() == 1


def test_finishing_an_already_finished_job_changes_nothing(shop_client):
    job = ImportJobFactory(shop=shop_client.shop, status="COMPLETED", finished_at=timezone.now())

    assert services._finish_import(job.id) is False
    job.refresh_from_db()
    assert job.status == "COMPLETED"
    assert not Notification.objects.exists()


def test_failed_row_correction_removes_the_new_image(shop_client, image_file, monkeypatch):
    job = ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    error_row = ImportErrorRow.objects.create(
        job=job, shop=shop_client.shop, row_number=2, name_fr="Voile", price_raw="x"
    )

    def broken(row):
        raise RuntimeError("panne")

    monkeypatch.setattr(services, "_revalidate_error_row", broken)

    with pytest.raises(RuntimeError):
        services.update_import_error_row(error_row, {}, image_file())

    assert media_files() == []
    error_row.refresh_from_db()
    assert not error_row.image
