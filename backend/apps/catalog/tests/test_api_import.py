"""Endpoints de l'import : modele Excel, envoi des fichiers, suivi des imports.

Voir 03-reference-api.md section 7 et 06-strategie-de-tests.md section 5 (phase 6).
"""

import io
import os
from datetime import timedelta

import pytest
from django.conf import settings
from django.utils import timezone
from openpyxl import load_workbook
from rest_framework.views import APIView

from apps.catalog import import_files, services, views
from apps.catalog.models import ImportJob, Product
from apps.catalog.tests.factories import CategoryFactory, ImportJobFactory, ProductFactory
from apps.catalog.tests.import_helpers import (
    IMPORT_URL,
    JOBS_URL,
    TEMPLATE_URL,
    excel_upload,
    image_bytes,
    job_url,
    post_import,
    raw_upload,
    row,
    zip_bytes,
    zip_upload,
)
from apps.notifications.models import Notification, NotificationType
from config.settings import base as base_settings

pytestmark = pytest.mark.django_db

JOB_FIELDS = {
    "id",
    "status",
    "total_rows",
    "success_count",
    "error_count",
    "failure_reason",
    "created_at",
    "started_at",
    "finished_at",
}
STATE_MATRIX = [
    ("ONBOARDING", 403, "SHOP_STATE_FORBIDDEN"),
    ("PENDING", 403, "SHOP_STATE_FORBIDDEN"),
    ("REJECTED", 403, "SHOP_STATE_FORBIDDEN"),
    ("EXPIRED", 403, "SHOP_EXPIRED"),
    ("BLOCKED", 403, "SHOP_BLOCKED"),
]


def error(response) -> dict:
    return response.json()["error"]


def private_files() -> list[str]:
    root = settings.PRIVATE_MEDIA_ROOT
    return [os.path.join(folder, name) for folder, _dirs, names in os.walk(root) for name in names]


# --- Modele Excel -----------------------------------------------------------------
def test_template_download_returns_xlsx_attachment(shop_client):
    response = shop_client.get(TEMPLATE_URL)

    assert response.status_code == 200
    assert response["Content-Type"] == import_files.XLSX_CONTENT_TYPE
    assert response["Content-Disposition"] == ('attachment; filename="modele-import-produits.xlsx"')
    assert response["Cache-Control"] == "private, no-store"
    workbook = load_workbook(io.BytesIO(response.content))
    assert workbook.sheetnames == ["Produits", "Instructions", "Catégories"]
    assert [cell.value for cell in workbook["Produits"][1]] == [
        "nom_fr",
        "nom_ar",
        "description_fr",
        "description_ar",
        "prix",
        "categorie",
        "image",
    ]


def test_template_lists_only_own_categories_with_formulas_neutralized(
    shop_client, other_shop_client
):
    CategoryFactory(shop=shop_client.shop, name_fr="Voiles", name_ar="ملاحف", sort_order=1)
    CategoryFactory(shop=shop_client.shop, name_fr='=HYPERLINK("x")', name_ar="", sort_order=2)
    CategoryFactory(shop=other_shop_client.shop, name_fr="Secret", name_ar="سر")

    response = shop_client.get(TEMPLATE_URL)

    sheet = load_workbook(io.BytesIO(response.content))["Catégories"]
    values = [(a.value, b.value) for a, b in sheet.iter_rows(min_row=2, max_col=2)]
    assert values == [("Voiles", "ملاحف"), ('\'=HYPERLINK("x")', None)]


@pytest.mark.parametrize("state, expected_status, expected_code", STATE_MATRIX)
def test_template_by_shop_state(make_shop_client, state, expected_status, expected_code):
    response = make_shop_client(state).get(TEMPLATE_URL)

    assert response.status_code == expected_status
    assert error(response)["code"] == expected_code


# --- Envoi : cas nominal ----------------------------------------------------------
def test_import_returns_202_with_pending_job(shop_client, django_capture_on_commit_callbacks):
    with django_capture_on_commit_callbacks() as callbacks:
        response = post_import(shop_client)

    assert response.status_code == 202
    body = response.json()
    assert set(body) == JOB_FIELDS
    assert body["status"] == "PENDING"
    assert (body["total_rows"], body["success_count"], body["error_count"]) == (0, 0, 0)
    assert body["failure_reason"] == ""
    assert body["started_at"] is None and body["finished_at"] is None
    job = ImportJob.objects.get(pk=body["id"])
    assert job.shop == shop_client.shop
    # La tache part apres la validation de la transaction : rien n'est encore traite.
    assert len(callbacks) == 1
    assert not Product.objects.filter(shop=shop_client.shop).exists()


def test_import_files_are_stored_privately_under_random_names(shop_client):
    response = post_import(
        shop_client,
        excel_upload([row()], name="mes-produits.xlsx"),
        zip_upload(name="mes-photos.zip"),
    )

    job = ImportJob.objects.get(pk=response.json()["id"])
    for field_file, extension in ((job.excel_file, ".xlsx"), (job.zip_file, ".zip")):
        assert field_file.name.startswith("imports/")
        assert field_file.name.endswith(extension)
        assert "mes-" not in field_file.name
        assert os.path.exists(os.path.join(settings.PRIVATE_MEDIA_ROOT, field_file.name))
        assert not os.path.exists(os.path.join(settings.MEDIA_ROOT, field_file.name))
        with pytest.raises(ValueError):
            field_file.url  # noqa: B018 (un fichier prive n'a pas d'URL)


def test_import_then_processing_completes_job(shop_client, run_import):
    job = run_import(
        shop_client, [row(), row(nom_fr="Voile", image="")], {"melhfa1.jpg": image_bytes()}
    )

    response = shop_client.get(job_url(job.id))

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "COMPLETED"
    assert (body["total_rows"], body["success_count"], body["error_count"]) == (2, 1, 1)
    assert body["started_at"] is not None and body["finished_at"] is not None


# --- Envoi : controles immediats (400) --------------------------------------------
@pytest.mark.parametrize(
    "excel, archive, field, message",
    [
        (
            lambda: raw_upload(b"nom_fr;prix", "produits.csv"),
            zip_upload,
            "excel_file",
            "Le fichier doit être un classeur Excel .xlsx.",
        ),
        (
            lambda: raw_upload(b"pas un classeur", "produits.xlsx"),
            zip_upload,
            "excel_file",
            "Le fichier Excel est illisible ou endommagé.",
        ),
        (
            lambda: excel_upload([row()], sheet="Feuil1"),
            zip_upload,
            "excel_file",
            "La feuille « Produits » est absente du fichier Excel.",
        ),
        (
            lambda: excel_upload([["Melhfa", 2500]], headers=["nom_fr", "prix"]),
            zip_upload,
            "excel_file",
            "Colonnes manquantes dans la feuille « Produits » : "
            "nom_ar, description_fr, description_ar, categorie, image.",
        ),
        (
            lambda: excel_upload([]),
            zip_upload,
            "excel_file",
            "La feuille « Produits » ne contient aucune ligne de produit.",
        ),
        (
            lambda: excel_upload([row(nom_fr=f"P{index}") for index in range(1001)]),
            zip_upload,
            "excel_file",
            "La feuille « Produits » contient plus de 1000 lignes de produits.",
        ),
        (
            lambda: excel_upload([row()]),
            lambda: raw_upload(zip_bytes({"a.jpg": image_bytes()}), "photos.rar"),
            "zip_file",
            "Le fichier des photos doit être une archive .zip.",
        ),
        (
            lambda: excel_upload([row()]),
            lambda: raw_upload(b"pas une archive", "photos.zip"),
            "zip_file",
            "L'archive ZIP est illisible ou endommagée.",
        ),
        (
            lambda: excel_upload([row()]),
            lambda: raw_upload(zip_bytes({"../../evil.jpg": image_bytes()}), "photos.zip"),
            "zip_file",
            "L'archive ZIP contient une entrée interdite (chemin absolu, « .. » ou lien "
            "symbolique) : ../../evil.jpg",
        ),
    ],
    ids=[
        "excel-extension",
        "excel-illisible",
        "feuille-absente",
        "en-tetes-manquants",
        "zero-ligne",
        "1001-lignes",
        "zip-extension",
        "zip-corrompu",
        "zip-chemin-dangereux",
    ],
)
def test_import_invalid_files_return_400_without_job(shop_client, excel, archive, field, message):
    response = post_import(shop_client, excel(), archive())

    assert response.status_code == 400
    assert error(response)["code"] == "VALIDATION_ERROR"
    assert error(response)["details"] == {field: [message]}
    assert not ImportJob.objects.exists()
    assert private_files() == []


def test_import_zip_bomb_over_500_mb_returns_400(shop_client):
    buffer = io.BytesIO()
    import zipfile

    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        with archive.open("bombe.jpg", "w", force_zip64=True) as entry:
            chunk = b"\0" * (1024 * 1024)
            for _ in range(501):
                entry.write(chunk)

    response = post_import(
        shop_client, excel_upload([row()]), raw_upload(buffer.getvalue(), "photos.zip")
    )

    assert response.status_code == 400
    assert error(response)["details"] == {
        "zip_file": ["Une fois décompressée, l'archive ZIP dépasse 500 Mo."]
    }


def test_import_without_files_lists_both_fields(shop_client):
    response = shop_client.post(IMPORT_URL, {}, format="multipart")

    assert response.status_code == 400
    assert set(error(response)["details"]) == {"excel_file", "zip_file"}


def test_import_both_files_invalid_lists_both_fields(shop_client):
    response = post_import(shop_client, raw_upload(b"x", "a.xlsx"), raw_upload(b"y", "b.zip"))

    assert response.status_code == 400
    assert set(error(response)["details"]) == {"excel_file", "zip_file"}


def test_import_error_message_follows_accept_language(shop_client):
    response = post_import(
        shop_client,
        excel_upload([row()]),
        raw_upload(b"x", "photos.zip"),
        HTTP_ACCEPT_LANGUAGE="ar",
    )

    assert response.status_code == 400
    assert error(response)["details"]["zip_file"] == ["أرشيف ZIP غير قابل للقراءة أو تالف."]


def test_import_json_body_is_refused(shop_client):
    response = shop_client.post(IMPORT_URL, {"excel_file": "x"}, format="json")

    assert response.status_code == 415
    assert error(response)["code"] == "UNSUPPORTED_MEDIA_TYPE"


# --- Envoi : fichiers trop gros (413) ---------------------------------------------
def test_import_excel_over_5_mb_returns_413(shop_client):
    oversized = raw_upload(b"\0" * (5 * 1024 * 1024 + 1), "produits.xlsx")

    response = post_import(shop_client, oversized, zip_upload())

    assert response.status_code == 413
    assert error(response)["code"] == "FILE_TOO_LARGE"
    assert error(response)["details"] == {"field": "excel_file", "max_bytes": 5 * 1024 * 1024}
    assert not ImportJob.objects.exists()


def test_import_zip_over_limit_returns_413(shop_client, monkeypatch):
    monkeypatch.setattr(import_files, "ZIP_MAX_BYTES", 100)

    response = post_import(shop_client)

    assert response.status_code == 413
    assert error(response)["details"] == {"field": "zip_file", "max_bytes": 100}
    assert not ImportJob.objects.exists()


def test_import_zip_limit_is_200_mb():
    assert import_files.ZIP_MAX_BYTES == 200 * 1024 * 1024
    assert import_files.ZIP_MAX_UNCOMPRESSED_BYTES == 500 * 1024 * 1024
    assert import_files.ZIP_MAX_ENTRIES == 2000


# --- Envoi : un seul import actif (409) -------------------------------------------
@pytest.mark.parametrize("active_status", ["PENDING", "PROCESSING"])
def test_import_already_running_returns_409_with_job_id(shop_client, active_status):
    running = ImportJobFactory(
        shop=shop_client.shop, status=active_status, started_at=timezone.now()
    )

    response = post_import(shop_client)

    assert response.status_code == 409
    assert error(response)["code"] == "IMPORT_ALREADY_RUNNING"
    assert error(response)["details"] == {"job_id": running.id}
    assert ImportJob.objects.count() == 1
    assert private_files() == []


def test_import_already_running_is_reported_before_reading_files(shop_client):
    running = ImportJobFactory(shop=shop_client.shop)

    response = post_import(shop_client, raw_upload(b"x", "a.csv"), raw_upload(b"y", "b.rar"))

    assert response.status_code == 409
    assert error(response)["details"] == {"job_id": running.id}


@pytest.mark.parametrize("finished_status", ["COMPLETED", "FAILED"])
def test_finished_import_does_not_block_a_new_one(shop_client, finished_status):
    ImportJobFactory(shop=shop_client.shop, status=finished_status, finished_at=timezone.now())

    response = post_import(shop_client)

    assert response.status_code == 202


def test_running_import_of_other_shop_does_not_block(shop_client, other_shop_client):
    ImportJobFactory(shop=other_shop_client.shop)

    assert post_import(shop_client).status_code == 202


def test_stale_import_is_failed_and_new_import_accepted(shop_client):
    stale = ImportJobFactory(
        shop=shop_client.shop,
        status="PROCESSING",
        started_at=timezone.now() - timedelta(hours=2),
    )

    response = post_import(shop_client)

    assert response.status_code == 202
    stale.refresh_from_db()
    assert stale.status == "FAILED"
    assert stale.failure_reason == services.IMPORT_FAILURE_STALE
    assert stale.finished_at is not None
    notification = Notification.objects.get(recipient=shop_client.user)
    assert notification.type == NotificationType.IMPORT_FAILED
    assert notification.data == {"job_id": stale.id, "failure_reason": stale.failure_reason}


def test_database_constraint_violation_becomes_409(shop_client, monkeypatch):
    """Course entre deux envois : la contrainte UNIQUE de la base tranche (04 section 5.3)."""
    ImportJobFactory(shop=shop_client.shop)
    monkeypatch.setattr(services, "get_active_import", lambda shop: None)

    response = post_import(shop_client)

    assert response.status_code == 409
    assert error(response)["code"] == "IMPORT_ALREADY_RUNNING"
    assert ImportJob.objects.count() == 1
    assert private_files() == []


# --- Envoi : quota de produits (409) ----------------------------------------------
def test_import_more_rows_than_remaining_quota_returns_409(shop_client, monkeypatch):
    monkeypatch.setattr(services, "MAX_PRODUCTS", 3)
    ProductFactory.create_batch(2, shop=shop_client.shop)

    response = post_import(shop_client, excel_upload([row(), row(nom_fr="Voile")]))

    assert response.status_code == 409
    assert error(response)["code"] == "LIMIT_REACHED"
    assert error(response)["details"] == {"limit": 3, "remaining": 1}
    assert not ImportJob.objects.exists()
    assert private_files() == []


def test_import_exactly_the_remaining_quota_is_accepted(shop_client, monkeypatch):
    monkeypatch.setattr(services, "MAX_PRODUCTS", 3)
    ProductFactory.create_batch(2, shop=shop_client.shop)
    ProductFactory.create_batch(5)

    response = post_import(shop_client, excel_upload([row()]))

    assert response.status_code == 202


def test_import_quota_is_5000_products():
    assert services.MAX_PRODUCTS == 5000
    assert import_files.IMPORT_MAX_ROWS == 1000


# --- Envoi : acces ----------------------------------------------------------------
@pytest.mark.parametrize("state, expected_status, expected_code", STATE_MATRIX)
def test_import_by_shop_state(make_shop_client, state, expected_status, expected_code):
    response = post_import(make_shop_client(state))

    assert response.status_code == expected_status
    assert error(response)["code"] == expected_code
    assert not ImportJob.objects.exists()


# --- Suivi des imports ------------------------------------------------------------
def test_jobs_list_is_paginated_newest_first(shop_client):
    old = ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    ImportJob.objects.filter(pk=old.pk).update(created_at=timezone.now() - timedelta(days=1))
    recent = ImportJobFactory(shop=shop_client.shop, status="FAILED")

    response = shop_client.get(JOBS_URL)

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"count", "next", "previous", "results"}
    assert [job["id"] for job in body["results"]] == [recent.id, old.id]
    assert set(body["results"][0]) == JOB_FIELDS


def test_jobs_list_excludes_other_shop_jobs(shop_client, other_shop_client):
    own = ImportJobFactory(shop=shop_client.shop)
    ImportJobFactory(shop=other_shop_client.shop)

    response = shop_client.get(JOBS_URL)

    assert [job["id"] for job in response.json()["results"]] == [own.id]


def test_jobs_list_query_count_is_constant(shop_client, django_assert_max_num_queries):
    def count_queries() -> int:
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        with CaptureQueriesContext(connection) as context:
            assert shop_client.get(JOBS_URL).status_code == 200
        return len(context)

    ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    with_one = count_queries()
    for _ in range(29):
        ImportJobFactory(shop=shop_client.shop, status="COMPLETED")
    with_thirty = count_queries()

    assert with_one == with_thirty
    with django_assert_max_num_queries(with_one):
        shop_client.get(JOBS_URL)


def test_job_failure_reason_is_translated_on_read(shop_client):
    job = ImportJobFactory(
        shop=shop_client.shop, status="FAILED", failure_reason=services.IMPORT_FAILURE_UNREADABLE
    )

    french = shop_client.get(job_url(job.id), HTTP_ACCEPT_LANGUAGE="fr").json()
    arabic = shop_client.get(job_url(job.id), HTTP_ACCEPT_LANGUAGE="ar").json()

    assert french["failure_reason"] == "Les fichiers de l'import sont illisibles."
    assert arabic["failure_reason"] == "ملفات الاستيراد غير قابلة للقراءة."


def test_job_detail_of_other_shop_returns_404(shop_client, other_shop_client):
    job = ImportJobFactory(shop=other_shop_client.shop)

    response = shop_client.get(job_url(job.id))

    assert response.status_code == 404
    assert error(response)["code"] == "NOT_FOUND"


def test_job_detail_unknown_returns_404(shop_client):
    assert shop_client.get(job_url(999_999)).status_code == 404


@pytest.mark.parametrize("state, expected_status, expected_code", STATE_MATRIX)
def test_jobs_endpoints_by_shop_state(make_shop_client, state, expected_status, expected_code):
    client = make_shop_client(state)
    job = ImportJobFactory(shop=client.shop)

    for url in (JOBS_URL, job_url(job.id)):
        response = client.get(url)
        assert response.status_code == expected_status
        assert error(response)["code"] == expected_code


# --- Roles et conventions communes a tous les endpoints de l'import ----------------
ALL_IMPORT_ENDPOINTS = [
    ("get", TEMPLATE_URL),
    ("post", IMPORT_URL),
    ("get", JOBS_URL),
    ("get", job_url(1)),
    ("get", "/api/v1/shop/products/import/errors/"),
    ("get", "/api/v1/shop/products/import/errors/1/"),
    ("patch", "/api/v1/shop/products/import/errors/1/"),
    ("delete", "/api/v1/shop/products/import/errors/1/"),
    ("post", "/api/v1/shop/products/import/errors/publish/"),
]


@pytest.mark.parametrize("method, url", ALL_IMPORT_ENDPOINTS)
def test_import_endpoints_require_authentication(api_client, method, url):
    response = getattr(api_client, method)(url)

    assert response.status_code == 401
    assert error(response)["code"] == "AUTHENTICATION_REQUIRED"


@pytest.mark.parametrize("method, url", ALL_IMPORT_ENDPOINTS)
def test_import_endpoints_refuse_admin(admin_client, method, url):
    response = getattr(admin_client, method)(url)

    assert response.status_code == 403
    assert error(response)["code"] == "PERMISSION_DENIED"


@pytest.mark.parametrize(
    "view_class",
    [
        views.ImportTemplateView,
        views.ImportCreateView,
        views.ImportJobListView,
        views.ImportJobDetailView,
        views.ImportErrorListView,
        views.ImportErrorDetailView,
        views.ImportErrorPublishView,
    ],
)
def test_import_views_keep_default_throttles(view_class):
    """07 section 6 : la limite par defaut des utilisateurs authentifies s'applique."""
    overriding = [klass for klass in view_class.__mro__ if "throttle_classes" in vars(klass)]

    assert overriding == [APIView]
    assert (
        "rest_framework.throttling.UserRateThrottle"
        in base_settings.REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"]
    )
