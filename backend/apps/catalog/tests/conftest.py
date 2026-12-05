"""Fixtures du catalogue : execution complete d'un import Excel + ZIP."""

import pytest

from apps.catalog.models import ImportJob
from apps.catalog.tests.import_helpers import excel_upload, post_import, zip_upload


@pytest.fixture
def run_import(django_capture_on_commit_callbacks):
    """run_import(client, rows, images) : envoie l'import puis execute sa tache.

    La tache est envoyee apres la validation de la transaction (on_commit) et
    s'execute immediatement en test (CELERY_TASK_ALWAYS_EAGER). Renvoie le job relu.
    """

    def _run(client, rows, images: dict[str, bytes]) -> ImportJob:
        with django_capture_on_commit_callbacks(execute=True):
            response = post_import(client, excel_upload(rows), zip_upload(images))
        assert response.status_code == 202, response.json()
        return ImportJob.objects.get(pk=response.json()["id"])

    return _run
