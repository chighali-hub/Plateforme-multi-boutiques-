"""Taches Celery du catalogue. Voir 05-aspects-transversaux.md section 13.

Une tache recoit des identifiants, jamais des objets, et peut etre relancee
sans creer de doublon.
"""

from celery import shared_task

from . import services


@shared_task(name="catalog.process_import_job")
def process_import_job(job_id: int) -> str | None:
    """Traite un import Excel + ZIP (RG-33 a RG-36). Renvoie le statut final du job."""
    job = services.run_import_job(job_id)
    return job.status if job is not None else None


@shared_task(name="catalog.cleanup_import_files")
def cleanup_import_files() -> int:
    """Supprime les fichiers des imports termines depuis 7 jours. Tous les jours a 03:00."""
    return services.cleanup_import_files()
