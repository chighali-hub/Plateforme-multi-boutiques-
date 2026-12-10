"""Taches Celery du catalogue : traitement d'un import et nettoyage des fichiers.

Voir 05-aspects-transversaux.md section 13.
"""

from datetime import timedelta

import pytest
from django.conf import settings
from django.core.files.base import ContentFile
from django.utils import timezone

from apps.catalog.models import ImportJob, Product
from apps.catalog.tasks import cleanup_import_files, process_import_job
from apps.catalog.tests.factories import ImportJobFactory
from apps.catalog.tests.import_helpers import excel_bytes, image_bytes, row, zip_bytes

pytestmark = pytest.mark.django_db


def job_with_files(shop, **fields) -> ImportJob:
    job = ImportJob(shop=shop, **fields)
    job.excel_file.save("produits.xlsx", ContentFile(excel_bytes([row()])), save=False)
    job.zip_file.save(
        "photos.zip", ContentFile(zip_bytes({"melhfa1.jpg": image_bytes()})), save=False
    )
    job.save()
    return job


def files_exist(job: ImportJob) -> bool:
    storage = job.excel_file.storage
    return storage.exists(job.excel_file.name) and storage.exists(job.zip_file.name)


def finished(shop, days_ago: float, status: str = "COMPLETED") -> ImportJob:
    return job_with_files(
        shop, status=status, finished_at=timezone.now() - timedelta(days=days_ago)
    )


# --- catalog.process_import_job ---------------------------------------------------
def test_process_task_returns_final_status(make_shop):
    job = job_with_files(make_shop("ACTIVE"))

    status = process_import_job.delay(job.id).get()

    assert status == "COMPLETED"
    assert Product.objects.filter(import_job=job).count() == 1


def test_process_task_unknown_job_returns_none():
    assert process_import_job.delay(999_999).get() is None


def test_task_names():
    assert process_import_job.name == "catalog.process_import_job"
    assert cleanup_import_files.name == "catalog.cleanup_import_files"


# --- catalog.cleanup_import_files -------------------------------------------------
def test_cleanup_task_is_scheduled_every_day_at_3():
    entry = settings.CELERY_BEAT_SCHEDULE["catalog.cleanup_import_files"]

    assert entry["task"] == cleanup_import_files.name
    assert entry["schedule"].hour == {3} and entry["schedule"].minute == {0}
    assert settings.CELERY_TIMEZONE == "Africa/Nouakchott"


def test_cleanup_deletes_files_of_imports_finished_more_than_7_days_ago(make_shop):
    shop = make_shop("ACTIVE")
    old_completed = finished(shop, days_ago=8)
    old_failed = finished(make_shop("ACTIVE"), days_ago=7.1, status="FAILED")
    recent = finished(make_shop("ACTIVE"), days_ago=6)
    paths = [(job.excel_file.name, job.zip_file.name) for job in (old_completed, old_failed)]
    storage = old_completed.excel_file.storage

    cleaned = cleanup_import_files.delay().get()

    assert cleaned == 2
    for job in (old_completed, old_failed):
        job.refresh_from_db()
        assert (job.excel_file.name, job.zip_file.name) == ("", "")
    for excel_name, zip_name in paths:
        assert not storage.exists(excel_name) and not storage.exists(zip_name)
    recent.refresh_from_db()
    assert files_exist(recent)


def test_cleanup_keeps_job_rows_and_counters(make_shop):
    job = finished(make_shop("ACTIVE"), days_ago=10)
    ImportJob.objects.filter(pk=job.pk).update(total_rows=5, success_count=4, error_count=1)

    cleanup_import_files.delay().get()

    job.refresh_from_db()
    assert (job.status, job.total_rows, job.success_count, job.error_count) == (
        "COMPLETED",
        5,
        4,
        1,
    )


def test_cleanup_is_idempotent(make_shop):
    finished(make_shop("ACTIVE"), days_ago=8)

    assert cleanup_import_files.delay().get() == 1
    assert cleanup_import_files.delay().get() == 0


def test_cleanup_tolerates_files_already_missing(make_shop):
    job = finished(make_shop("ACTIVE"), days_ago=8)
    job.excel_file.storage.delete(job.excel_file.name)

    assert cleanup_import_files.delay().get() == 1
    job.refresh_from_db()
    assert job.zip_file.name == ""


def test_cleanup_never_touches_running_imports(make_shop):
    running = job_with_files(make_shop("ACTIVE"), status="PROCESSING", started_at=timezone.now())

    cleanup_import_files.delay().get()

    running.refresh_from_db()
    assert running.status == "PROCESSING"
    assert files_exist(running)


def test_cleanup_fails_stale_imports_first(make_shop):
    stale = ImportJobFactory(
        shop=make_shop("ACTIVE"),
        status="PROCESSING",
        started_at=timezone.now() - timedelta(hours=5),
    )

    cleanup_import_files.delay().get()

    stale.refresh_from_db()
    assert stale.status == "FAILED"
