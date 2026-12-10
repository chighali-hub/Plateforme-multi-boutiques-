"""Fabriques de fichiers pour les tests de l'import Excel + ZIP (phase 6).

Les fichiers sont construits en memoire : de vrais classeurs openpyxl, de vraies
archives ZIP et de vraies images Pillow.
"""

import io
import zipfile
from collections.abc import Iterable

from django.core.files.uploadedfile import SimpleUploadedFile
from openpyxl import Workbook
from PIL import Image

HEADERS = ["nom_fr", "nom_ar", "description_fr", "description_ar", "prix", "categorie", "image"]
IMPORT_URL = "/api/v1/shop/products/import/"
TEMPLATE_URL = "/api/v1/shop/products/import/template/"
JOBS_URL = "/api/v1/shop/products/import/jobs/"
ERRORS_URL = "/api/v1/shop/products/import/errors/"
PUBLISH_URL = "/api/v1/shop/products/import/errors/publish/"


def job_url(job_id: int) -> str:
    return f"{JOBS_URL}{job_id}/"


def error_url(row_id: int) -> str:
    return f"{ERRORS_URL}{row_id}/"


def image_bytes(fmt: str = "JPEG", size: tuple[int, int] = (40, 30)) -> bytes:
    buffer = io.BytesIO()
    mode = "RGBA" if fmt == "PNG" else "RGB"
    Image.new(mode, size, (200, 30, 60)).save(buffer, format=fmt)
    return buffer.getvalue()


def row(
    nom_fr="Melhfa bleue",
    nom_ar="",
    description_fr="",
    description_ar="",
    prix=2500,
    categorie="",
    image="melhfa1.jpg",
) -> list:
    """Une ligne de la feuille `Produits`, dans l'ordre des en-tetes du modele."""
    return [nom_fr, nom_ar, description_fr, description_ar, prix, categorie, image]


def excel_bytes(
    rows: Iterable[list] = (),
    *,
    headers: list | None = None,
    sheet: str = "Produits",
    extra_sheets: Iterable[str] = (),
) -> bytes:
    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = sheet
    worksheet.append(HEADERS if headers is None else headers)
    for values in rows:
        worksheet.append(list(values))
    for name in extra_sheets:
        workbook.create_sheet(name)
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def zip_bytes(files: dict[str, bytes]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, content in files.items():
            archive.writestr(name, content)
    return buffer.getvalue()


def excel_upload(rows: Iterable[list] = (), name: str = "produits.xlsx", **kwargs):
    return SimpleUploadedFile(name, excel_bytes(rows, **kwargs))


def zip_upload(files: dict[str, bytes] | None = None, name: str = "photos.zip"):
    if files is None:
        files = {"melhfa1.jpg": image_bytes()}
    return SimpleUploadedFile(name, zip_bytes(files))


def raw_upload(content: bytes, name: str):
    return SimpleUploadedFile(name, content)


def post_import(client, excel=None, archive=None, **extra):
    """POST multipart de l'import ; par defaut une ligne valide et sa photo."""
    payload = {
        "excel_file": excel if excel is not None else excel_upload([row()]),
        "zip_file": archive if archive is not None else zip_upload(),
    }
    return client.post(IMPORT_URL, payload, format="multipart", **extra)


def error_codes(response_or_errors) -> list[str]:
    errors = response_or_errors
    if hasattr(response_or_errors, "json"):
        errors = response_or_errors.json()["errors"]
    return [error["code"] for error in errors]
