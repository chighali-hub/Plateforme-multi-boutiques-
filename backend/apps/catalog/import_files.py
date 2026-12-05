"""Import en masse Excel + ZIP : fichiers, controles et validation des lignes.

Voir 03-reference-api.md section 7 et 07-securite.md sections 4.1 et 4.2.
Ce module n'ecrit rien en base : il lit et controle les fichiers envoyes,
cherche les photos dans le ZIP et valide chaque ligne. Les ecritures sont
faites par apps/catalog/services.py.
"""

import io
import math
import posixpath
import re
import stat
import unicodedata
import zipfile
import zlib
from collections.abc import Iterable
from dataclasses import dataclass, field
from typing import Any

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.base import ContentFile
from django.utils.translation import gettext_lazy as _
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from PIL import Image

from apps.core.exceptions import FileTooLarge
from apps.core.images import process_product_image

from .models import PRODUCT_PRICE_MAX, PRODUCT_PRICE_MIN

MB = 1024 * 1024

# --- Limites (03-reference-api.md section 7, 07-securite.md section 4) ------------
EXCEL_MAX_BYTES = 5 * MB
# Un .xlsx est lui-meme un ZIP : sa taille decompressee est bornee aussi.
EXCEL_MAX_UNCOMPRESSED_BYTES = 50 * MB
ZIP_MAX_BYTES = 200 * MB
ZIP_MAX_UNCOMPRESSED_BYTES = 500 * MB
ZIP_MAX_ENTRIES = 2000
ZIP_IMAGE_MAX_BYTES = 5 * MB
IMPORT_MAX_ROWS = 1000

NAME_MAX_LENGTH = 150
DESCRIPTION_MAX_LENGTH = 2000
CATEGORY_MAX_LENGTH = 60
PRICE_RAW_MAX_LENGTH = 50
IMAGE_FILENAME_MAX_LENGTH = 255

EXCEL_EXTENSION = ".xlsx"
ZIP_EXTENSION = ".zip"
ZIP_IMAGE_EXTENSIONS = frozenset({".jpg", ".jpeg", ".png", ".webp"})
# Dossier technique ajoute par macOS dans les archives : jamais lu.
ZIP_IGNORED_PREFIX = "__macosx/"

SHEET_PRODUCTS = "Produits"
SHEET_INSTRUCTIONS = "Instructions"
SHEET_CATEGORIES = "Catégories"
TEMPLATE_FILENAME = "modele-import-produits.xlsx"
XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

# En-tete de colonne -> champ de la ligne, dans l'ordre du modele.
COLUMNS: dict[str, str] = {
    "nom_fr": "name_fr",
    "nom_ar": "name_ar",
    "description_fr": "description_fr",
    "description_ar": "description_ar",
    "prix": "price",
    "categorie": "category",
    "image": "image",
}
COLUMN_WIDTHS = {"nom_fr": 30, "nom_ar": 30, "description_fr": 45, "description_ar": 45}

# --- Messages des controles immediats (400 VALIDATION_ERROR) ----------------------
EXCEL_BAD_EXTENSION = _("Le fichier doit être un classeur Excel .xlsx.")
EXCEL_UNREADABLE = _("Le fichier Excel est illisible ou endommagé.")
EXCEL_TOO_LARGE_UNCOMPRESSED = _("Le fichier Excel est trop volumineux une fois décompressé.")
EXCEL_SHEET_MISSING = _("La feuille « Produits » est absente du fichier Excel.")
EXCEL_HEADERS_MISSING = _("Colonnes manquantes dans la feuille « Produits » : %(columns)s.")
EXCEL_NO_ROWS = _("La feuille « Produits » ne contient aucune ligne de produit.")
EXCEL_TOO_MANY_ROWS = _("La feuille « Produits » contient plus de %(max)s lignes de produits.")
ZIP_BAD_EXTENSION = _("Le fichier des photos doit être une archive .zip.")
ZIP_UNREADABLE = _("L'archive ZIP est illisible ou endommagée.")
ZIP_ENCRYPTED = _("L'archive ZIP est protégée par un mot de passe.")
ZIP_TOO_MANY_FILES = _("L'archive ZIP contient plus de %(max)s fichiers.")
ZIP_TOO_LARGE_UNCOMPRESSED = _("Une fois décompressée, l'archive ZIP dépasse %(max)s Mo.")
ZIP_UNSAFE_ENTRY = _(
    "L'archive ZIP contient une entrée interdite (chemin absolu, « .. » ou lien "
    "symbolique) : %(name)s"
)


class ImportFileError(Exception):
    """Fichier d'import refuse par un controle immediat (message traduisible)."""

    def __init__(self, message):
        super().__init__(str(message))
        self.message = message


def has_extension(name: str | None, extension: str) -> bool:
    return (name or "").lower().endswith(extension)


def ensure_max_size(upload, max_bytes: int, field_name: str) -> None:
    """Leve FileTooLarge (413) avec le champ et la limite si le fichier est trop gros."""
    if upload.size is not None and upload.size > max_bytes:
        raise FileTooLarge(details={"field": field_name, "max_bytes": max_bytes})


# --- Codes d'erreur d'une ligne (03-reference-api.md section 7) -------------------
class RowErrorCode:
    NAME_REQUIRED = "NAME_REQUIRED"
    NAME_TOO_LONG = "NAME_TOO_LONG"
    DESCRIPTION_TOO_LONG = "DESCRIPTION_TOO_LONG"
    PRICE_REQUIRED = "PRICE_REQUIRED"
    INVALID_PRICE = "INVALID_PRICE"
    PRICE_OUT_OF_RANGE = "PRICE_OUT_OF_RANGE"
    CATEGORY_TOO_LONG = "CATEGORY_TOO_LONG"
    CATEGORY_LIMIT_REACHED = "CATEGORY_LIMIT_REACHED"
    IMAGE_REQUIRED = "IMAGE_REQUIRED"
    IMAGE_NOT_FOUND_IN_ZIP = "IMAGE_NOT_FOUND_IN_ZIP"
    IMAGE_AMBIGUOUS = "IMAGE_AMBIGUOUS"
    IMAGE_INVALID = "IMAGE_INVALID"
    IMAGE_TOO_LARGE = "IMAGE_TOO_LARGE"
    PRODUCT_LIMIT_REACHED = "PRODUCT_LIMIT_REACHED"


# Erreurs d'image constatees dans le ZIP : elles restent vraies tant qu'aucune
# image n'est envoyee pour la ligne (le ZIP n'est plus relu apres l'import).
ZIP_IMAGE_ERROR_CODES = frozenset(
    {
        RowErrorCode.IMAGE_NOT_FOUND_IN_ZIP,
        RowErrorCode.IMAGE_AMBIGUOUS,
        RowErrorCode.IMAGE_INVALID,
        RowErrorCode.IMAGE_TOO_LARGE,
    }
)

ROW_ERROR_MESSAGES = {
    RowErrorCode.NAME_REQUIRED: _("Renseignez au moins un nom, en français ou en arabe."),
    RowErrorCode.NAME_TOO_LONG: _("Le nom ne doit pas dépasser 150 caractères."),
    RowErrorCode.DESCRIPTION_TOO_LONG: _("La description ne doit pas dépasser 2 000 caractères."),
    RowErrorCode.PRICE_REQUIRED: _("Le prix est obligatoire."),
    RowErrorCode.INVALID_PRICE: _("Le prix doit être un nombre entier."),
    RowErrorCode.PRICE_OUT_OF_RANGE: _("Le prix doit être compris entre 1 et 100 000 000 MRU."),
    RowErrorCode.CATEGORY_TOO_LONG: _("Le nom de la catégorie ne doit pas dépasser 60 caractères."),
    RowErrorCode.CATEGORY_LIMIT_REACHED: _(
        "La limite de 100 catégories est atteinte : la catégorie « %(category)s » ne peut pas "
        "être créée."
    ),
    RowErrorCode.IMAGE_REQUIRED: _("Une image est obligatoire."),
    RowErrorCode.IMAGE_NOT_FOUND_IN_ZIP: _("Le fichier « %(filename)s » est absent du ZIP."),
    RowErrorCode.IMAGE_AMBIGUOUS: _("Plusieurs fichiers du ZIP portent le nom « %(filename)s »."),
    RowErrorCode.IMAGE_INVALID: _(
        "Le fichier « %(filename)s » n'est pas une image JPEG, PNG ou WebP valide."
    ),
    RowErrorCode.IMAGE_TOO_LARGE: _("Le fichier « %(filename)s » dépasse 5 Mo."),
    RowErrorCode.PRODUCT_LIMIT_REACHED: _(
        "La limite de 5 000 produits de la boutique est atteinte."
    ),
}


def row_error(field_name: str, code: str, **params: Any) -> dict[str, Any]:
    """Erreur stockee dans `catalog_import_error_row.errors`.

    Le message n'est pas stocke : il est produit a la lecture, dans la langue de
    la requete (render_row_errors). `params` sert au formatage du message.
    """
    error: dict[str, Any] = {"field": field_name, "code": code}
    if params:
        error["params"] = params
    return error


class _Params(dict):
    """Parametres de formatage : une cle absente donne une chaine vide."""

    def __missing__(self, key: str) -> str:
        return ""


def render_row_errors(errors: Iterable[dict[str, Any]]) -> list[dict[str, str]]:
    """Erreurs au format de l'API : `field`, `code` et `message` dans la langue active.

    Un code inconnu garde le message stocke (s'il existe) : la lecture ne casse pas.
    """
    rendered = []
    for error in errors or []:
        code = str(error.get("code", ""))
        template = ROW_ERROR_MESSAGES.get(code)
        if template is None:
            message = str(error.get("message", ""))
        else:
            message = str(template) % _Params(error.get("params") or {})
        rendered.append({"field": str(error.get("field", "")), "code": code, "message": message})
    return rendered


# --- Valeurs des cellules ---------------------------------------------------------
_SPACES = re.compile(r"[\s   ]+")
_INTEGER = re.compile(r"^[+-]?\d+(?:[.,]0*)?$")
_DECIMAL = re.compile(r"^[+-]?\d*[.,]\d+$")
# Au-dela, la valeur depasse de toute facon le prix maximum.
_PRICE_MAX_DIGITS = 12
_ARABIC_LETTER = re.compile(r"[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]")


def cell_text(value: Any) -> str:
    """Valeur d'une cellule sous forme de texte, sans espaces autour.

    Les cellules sont lues comme du texte brut (07-securite.md section 4.2) ;
    un nombre entier ecrit en flottant par Excel (`2500.0`) devient `2500`.
    """
    if value is None:
        return ""
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, float) and math.isfinite(value) and value.is_integer():
        return str(int(value))
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value).strip()


def parse_price(value: Any) -> tuple[int | None, str | None]:
    """Prix en MRU : (valeur, None) ou (None, code d'erreur).

    Accepte `2500`, `2 500`, `2500.0` (nombre ou texte) ; refuse `2500.5` et
    `abc` (INVALID_PRICE), `0` et les valeurs negatives (PRICE_OUT_OF_RANGE).
    Une cellule vide donne PRICE_REQUIRED.
    """
    if value is None or (isinstance(value, str) and not value.strip()):
        return None, RowErrorCode.PRICE_REQUIRED
    if isinstance(value, bool):
        return None, RowErrorCode.INVALID_PRICE
    if isinstance(value, float):
        if not math.isfinite(value) or not value.is_integer():
            return None, RowErrorCode.INVALID_PRICE
        value = int(value)
    if isinstance(value, int):
        number = value
    else:
        text = _SPACES.sub("", str(value))
        if not _INTEGER.match(text):
            return None, RowErrorCode.INVALID_PRICE
        digits = re.split(r"[.,]", text)[0]
        if len(digits.lstrip("+-").lstrip("0")) > _PRICE_MAX_DIGITS:
            return None, RowErrorCode.PRICE_OUT_OF_RANGE
        number = int(digits)
    if not PRODUCT_PRICE_MIN <= number <= PRODUCT_PRICE_MAX:
        return None, RowErrorCode.PRICE_OUT_OF_RANGE
    return number, None


def has_arabic_letters(text: str) -> bool:
    return bool(_ARABIC_LETTER.search(text or ""))


def image_basename(name: str) -> str:
    """Nom du fichier sans dossier (`Photos\\MELHFA1.JPG` -> `MELHFA1.JPG`)."""
    return posixpath.basename((name or "").replace("\\", "/")).strip()


# --- Lignes -----------------------------------------------------------------------
@dataclass
class RowData:
    """Valeurs d'une ligne d'import, telles que lues (ou corrigees)."""

    row_number: int = 0
    name_fr: str = ""
    name_ar: str = ""
    description_fr: str = ""
    description_ar: str = ""
    price_raw: str = ""
    category_raw: str = ""
    image_filename: str = ""
    # Valeur brute de la cellule prix (nombre ou texte) ; a defaut, `price_raw`.
    price_value: Any = None
    price: int | None = None

    @classmethod
    def from_cells(cls, row_number: int, cells: dict[str, Any]) -> "RowData":
        price_value = cells.get("price")
        return cls(
            row_number=row_number,
            name_fr=cell_text(cells.get("name_fr")),
            name_ar=cell_text(cells.get("name_ar")),
            description_fr=cell_text(cells.get("description_fr")),
            description_ar=cell_text(cells.get("description_ar")),
            price_raw=cell_text(price_value),
            category_raw=cell_text(cells.get("category")),
            image_filename=cell_text(cells.get("image")),
            price_value=price_value,
        )


def validate_row_fields(row: RowData) -> list[dict[str, Any]]:
    """Controle les champs texte et le prix d'une ligne ; renvoie TOUTES les erreurs.

    L'image est controlee a part (ZIP a l'import, fichier envoye a la correction).
    Remplit `row.price` si le prix est valide.
    """
    errors = []
    if not row.name_fr and not row.name_ar:
        errors.append(row_error("name", RowErrorCode.NAME_REQUIRED))
    for name in ("name_fr", "name_ar"):
        if len(getattr(row, name)) > NAME_MAX_LENGTH:
            errors.append(row_error(name, RowErrorCode.NAME_TOO_LONG))
    for name in ("description_fr", "description_ar"):
        if len(getattr(row, name)) > DESCRIPTION_MAX_LENGTH:
            errors.append(row_error(name, RowErrorCode.DESCRIPTION_TOO_LONG))
    raw_price = row.price_value if row.price_value is not None else row.price_raw
    row.price, price_error = parse_price(raw_price)
    if price_error:
        errors.append(row_error("price", price_error))
    if len(row.category_raw) > CATEGORY_MAX_LENGTH:
        errors.append(row_error("category", RowErrorCode.CATEGORY_TOO_LONG))
    return errors


# --- Lecture de l'Excel -----------------------------------------------------------
def _normalize_label(value: Any) -> str:
    """`Catégorie` -> `categorie`, `Nom FR` -> `nom_fr` : en-tetes et noms de feuilles."""
    text = unicodedata.normalize("NFKD", cell_text(value)).encode("ascii", "ignore").decode()
    return re.sub(r"[\s\-]+", "_", text.strip().lower())


def _check_container(file, max_uncompressed: int) -> None:
    """Le .xlsx est un ZIP : il doit etre lisible et sa taille decompressee bornee."""
    try:
        file.seek(0)
        with zipfile.ZipFile(file) as container:
            total = sum(info.file_size for info in container.infolist())
    except (zipfile.BadZipFile, OSError, ValueError, EOFError):
        raise ImportFileError(EXCEL_UNREADABLE) from None
    finally:
        file.seek(0)
    if total > max_uncompressed:
        raise ImportFileError(EXCEL_TOO_LARGE_UNCOMPRESSED)


def _header_positions(header_row: tuple) -> dict[str, int]:
    """Position (0-based) de chaque champ connu ; la premiere occurrence l'emporte."""
    positions: dict[str, int] = {}
    for index, value in enumerate(header_row or ()):
        field_name = COLUMNS.get(_normalize_label(value))
        if field_name and field_name not in positions:
            positions[field_name] = index
    return positions


def read_product_rows(file, *, max_rows: int = IMPORT_MAX_ROWS) -> list[RowData]:
    """Lit la feuille `Produits` et renvoie ses lignes de donnees non vides.

    Ouverture sans evaluation des formules ni macros (07-securite.md section
    4.2). Les colonnes sont reperees par leur en-tete (casse, accents et
    espaces ignores, colonnes supplementaires ignorees). Une ligne dont les 7
    cellules sont vides est ignoree ; `row_number` est le numero de ligne Excel
    (en-tete = ligne 1).

    Leve ImportFileError : fichier illisible, feuille ou colonnes absentes,
    aucune ligne, plus de `max_rows` lignes.
    """
    _check_container(file, EXCEL_MAX_UNCOMPRESSED_BYTES)
    try:
        workbook = load_workbook(file, read_only=True, data_only=True, keep_links=False)
    except Exception:  # openpyxl leve des exceptions variees sur un fichier abime
        raise ImportFileError(EXCEL_UNREADABLE) from None
    try:
        sheet_name = next(
            (name for name in workbook.sheetnames if _normalize_label(name) == "produits"), None
        )
        if sheet_name is None:
            raise ImportFileError(EXCEL_SHEET_MISSING)
        return _read_sheet(workbook[sheet_name], max_rows)
    except ImportFileError:
        raise
    except Exception:
        raise ImportFileError(EXCEL_UNREADABLE) from None
    finally:
        workbook.close()
        file.seek(0)


def _read_sheet(sheet, max_rows: int) -> list[RowData]:
    header_row = next(sheet.iter_rows(min_row=1, max_row=1, values_only=True), ())
    positions = _header_positions(header_row)
    missing = [header for header, name in COLUMNS.items() if name not in positions]
    if missing:
        raise ImportFileError(EXCEL_HEADERS_MISSING % {"columns": ", ".join(missing)})

    last_column = max(positions.values()) + 1
    rows: list[RowData] = []
    for row_number, values in enumerate(
        sheet.iter_rows(min_row=2, max_col=last_column, values_only=True), start=2
    ):
        cells = {
            name: values[index] if index < len(values) else None
            for name, index in positions.items()
        }
        if all(cell_text(value) == "" for value in cells.values()):
            continue
        if len(rows) >= max_rows:
            raise ImportFileError(EXCEL_TOO_MANY_ROWS % {"max": max_rows})
        rows.append(RowData.from_cells(row_number, cells))
    if not rows:
        raise ImportFileError(EXCEL_NO_ROWS)
    return rows


# --- ZIP des photos ---------------------------------------------------------------
def _is_unsafe_entry(info: zipfile.ZipInfo) -> bool:
    """Chemin absolu, `..` ou lien symbolique (07-securite.md section 4.1)."""
    name = info.filename.replace("\\", "/")
    if name.startswith("/") or re.match(r"^[A-Za-z]:", name):
        return True
    if ".." in name.split("/"):
        return True
    return stat.S_ISLNK(info.external_attr >> 16)


def check_zip_archive(file) -> None:
    """Controles du ZIP AVANT toute lecture d'image (07-securite.md section 4.1).

    Archive valide, au plus 2 000 entrees, au plus 500 Mo une fois decompressee,
    aucune entree dangereuse, aucune entree chiffree. Leve ImportFileError.
    """
    try:
        file.seek(0)
        if not zipfile.is_zipfile(file):
            raise ImportFileError(ZIP_UNREADABLE)
        file.seek(0)
        with zipfile.ZipFile(file) as archive:
            entries = archive.infolist()
    except ImportFileError:
        raise
    except (zipfile.BadZipFile, OSError, ValueError, EOFError):
        raise ImportFileError(ZIP_UNREADABLE) from None
    finally:
        file.seek(0)

    if len(entries) > ZIP_MAX_ENTRIES:
        raise ImportFileError(ZIP_TOO_MANY_FILES % {"max": ZIP_MAX_ENTRIES})
    if sum(info.file_size for info in entries) > ZIP_MAX_UNCOMPRESSED_BYTES:
        max_megabytes = ZIP_MAX_UNCOMPRESSED_BYTES // MB
        raise ImportFileError(ZIP_TOO_LARGE_UNCOMPRESSED % {"max": max_megabytes})
    for info in entries:
        if _is_unsafe_entry(info):
            raise ImportFileError(ZIP_UNSAFE_ENTRY % {"name": info.filename[:100]})
        if info.flag_bits & 0x1:
            raise ImportFileError(ZIP_ENCRYPTED)


@dataclass(frozen=True)
class ProcessedRowImage:
    """Image trouvee dans le ZIP et traitee (WebP + miniature), pas encore ecrite."""

    image: ContentFile
    thumbnail: ContentFile


@dataclass
class ImageLookup:
    image: ProcessedRowImage | None = None
    errors: list[dict[str, Any]] = field(default_factory=list)


class ZipImages:
    """Index des photos d'un ZIP deja controle, par nom de fichier sans dossier.

    Seules les entrees .jpg, .jpeg, .png et .webp sont indexees ; la recherche
    ignore la casse et les dossiers. Les images sont lues en memoire (5 Mo au
    maximum par entree), jamais extraites sur le disque sous leur nom.
    """

    def __init__(self, file):
        check_zip_archive(file)
        self._archive = zipfile.ZipFile(file)
        self._index: dict[str, list[zipfile.ZipInfo]] = {}
        for info in self._archive.infolist():
            name = info.filename.replace("\\", "/")
            if info.is_dir() or name.lower().startswith(ZIP_IGNORED_PREFIX):
                continue
            basename = image_basename(name)
            if posixpath.splitext(basename)[1].lower() in ZIP_IMAGE_EXTENSIONS:
                self._index.setdefault(basename.lower(), []).append(info)

    def __enter__(self) -> "ZipImages":
        return self

    def __exit__(self, *exc_info) -> None:
        self.close()

    def close(self) -> None:
        self._archive.close()

    def lookup(self, filename: str) -> ImageLookup:
        """Cherche et traite la photo d'une ligne.

        Erreurs possibles (champ `image`) : IMAGE_REQUIRED (nom vide),
        IMAGE_NOT_FOUND_IN_ZIP, IMAGE_AMBIGUOUS (plusieurs fichiers de ce nom),
        IMAGE_TOO_LARGE (plus de 5 Mo), IMAGE_INVALID (extension non prise en
        charge, fichier illisible ou qui n'est pas une vraie image).
        """
        basename = image_basename(filename)
        params = {"filename": basename[:IMAGE_FILENAME_MAX_LENGTH]}
        if not basename:
            return ImageLookup(errors=[row_error("image", RowErrorCode.IMAGE_REQUIRED)])
        if posixpath.splitext(basename)[1].lower() not in ZIP_IMAGE_EXTENSIONS:
            return ImageLookup(errors=[row_error("image", RowErrorCode.IMAGE_INVALID, **params)])
        matches = self._index.get(basename.lower(), [])
        if not matches:
            code = RowErrorCode.IMAGE_NOT_FOUND_IN_ZIP
            return ImageLookup(errors=[row_error("image", code, **params)])
        if len(matches) > 1:
            return ImageLookup(errors=[row_error("image", RowErrorCode.IMAGE_AMBIGUOUS, **params)])
        code, processed = self._process(matches[0], basename)
        if code:
            return ImageLookup(errors=[row_error("image", code, **params)])
        return ImageLookup(image=processed)

    def _process(
        self, info: zipfile.ZipInfo, basename: str
    ) -> tuple[str | None, ProcessedRowImage | None]:
        if info.file_size > ZIP_IMAGE_MAX_BYTES:
            return RowErrorCode.IMAGE_TOO_LARGE, None
        try:
            with self._archive.open(info) as entry:
                # La taille annoncee peut mentir : on ne lit jamais plus que la limite + 1.
                data = entry.read(ZIP_IMAGE_MAX_BYTES + 1)
        except (
            zipfile.BadZipFile,
            RuntimeError,
            NotImplementedError,
            OSError,
            EOFError,
            zlib.error,
        ):
            return RowErrorCode.IMAGE_INVALID, None
        if len(data) > ZIP_IMAGE_MAX_BYTES:
            return RowErrorCode.IMAGE_TOO_LARGE, None
        try:
            processed = process_product_image(ContentFile(data, name=basename))
        except FileTooLarge:
            return RowErrorCode.IMAGE_TOO_LARGE, None
        except (
            DjangoValidationError,
            OSError,
            ValueError,
            SyntaxError,
            Image.DecompressionBombError,
        ):
            return RowErrorCode.IMAGE_INVALID, None
        return None, ProcessedRowImage(image=processed.image, thumbnail=processed.thumbnail)


# --- Modele Excel -----------------------------------------------------------------
_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")

INSTRUCTIONS = (
    ("Comment importer vos produits", "كيفية استيراد منتجاتك"),
    ("", ""),
    (
        "1. Remplissez la feuille « Produits » : une ligne par produit, à partir de la ligne 2.",
        "1. املأ ورقة « Produits »: سطر واحد لكل منتج، ابتداءً من السطر 2.",
    ),
    (
        "2. nom_fr ou nom_ar : au moins un des deux (150 caractères maximum).",
        "2. nom_fr أو nom_ar: واحد منهما على الأقل (150 حرفًا كحد أقصى).",
    ),
    (
        "3. description_fr et description_ar : facultatives (2 000 caractères maximum).",
        "3. description_fr و description_ar: اختيارية (2000 حرف كحد أقصى).",
    ),
    (
        "4. prix : obligatoire, nombre entier en MRU (exemple : 2500).",
        "4. prix: إلزامي، عدد صحيح بالأوقية (مثال: 2500).",
    ),
    (
        "5. categorie : facultative ; une catégorie inconnue est créée automatiquement.",
        "5. categorie: اختيارية؛ تُنشأ الفئة غير الموجودة تلقائيًا.",
    ),
    (
        "6. image : obligatoire, nom exact du fichier de la photo dans le ZIP "
        "(exemple : melhfa1.jpg).",
        "6. image: إلزامية، الاسم الدقيق لملف الصورة داخل ملف ZIP (مثال: melhfa1.jpg).",
    ),
    (
        "7. Mettez toutes les photos (JPEG, PNG ou WebP, 5 Mo maximum chacune) dans un "
        "dossier, compressez-le en ZIP, puis envoyez l'Excel et le ZIP.",
        "7. ضع كل الصور (JPEG أو PNG أو WebP، 5 ميغابايت كحد أقصى لكل صورة) في مجلد، "
        "واضغطه بصيغة ZIP، ثم أرسل ملف Excel وملف ZIP.",
    ),
    (
        "8. Maximum 1 000 lignes par import. Les produits valides sont créés en brouillon ; "
        "les lignes en erreur sont listées pour être corrigées.",
        "8. 1000 سطر كحد أقصى لكل استيراد. تُنشأ المنتجات الصحيحة كمسودات، "
        "وتُعرض الأسطر الخاطئة لتصحيحها.",
    ),
    ("", ""),
    ("Exemple", "مثال"),
)
EXAMPLE_ROW = (
    "Melhfa bleue",
    "ملحفة زرقاء",
    "Voile léger 100 % coton.",
    "ملحفة خفيفة من القطن.",
    2500,
    "Melhfas",
    "melhfa1.jpg",
)


def excel_safe(value: Any) -> Any:
    """Neutralise l'injection de formules dans un Excel genere (07 section 4.2)."""
    if isinstance(value, str) and value.startswith(_FORMULA_PREFIXES):
        return f"'{value}"
    return value


def _style_header(sheet, widths: dict[str, int] | None = None) -> None:
    bold = Font(bold=True, color="FFFFFF")
    fill = PatternFill("solid", fgColor="064E3B")
    for cell in sheet[1]:
        cell.font = bold
        cell.fill = fill
        cell.alignment = Alignment(horizontal="center")
        header = str(cell.value or "")
        sheet.column_dimensions[cell.column_letter].width = (widths or {}).get(header, 18)
    sheet.freeze_panes = "A2"


def build_template(category_names: Iterable[tuple[str, str]] = ()) -> bytes:
    """Classeur modele : feuilles `Produits`, `Instructions` et `Catégories`.

    `Produits` : en-tetes figes, colonnes elargies, aucune donnee. `Instructions` :
    explications en francais et en arabe, avec un exemple. `Catégories` : les
    categories existantes de la boutique (`name_fr`, `name_ar`), ecrites avec
    protection contre l'injection de formules.
    """
    workbook = Workbook()
    products = workbook.active
    products.title = SHEET_PRODUCTS
    products.append(list(COLUMNS))
    _style_header(products, COLUMN_WIDTHS)

    instructions = workbook.create_sheet(SHEET_INSTRUCTIONS)
    instructions.append(["Français", "العربية"])
    for line in INSTRUCTIONS:
        instructions.append(list(line))
    instructions.append(list(COLUMNS))
    instructions.append(list(EXAMPLE_ROW))
    _style_header(instructions)
    instructions.column_dimensions["A"].width = 90
    instructions.column_dimensions["B"].width = 90

    categories = workbook.create_sheet(SHEET_CATEGORIES)
    categories.append(["name_fr", "name_ar"])
    for name_fr, name_ar in category_names:
        categories.append([excel_safe(name_fr), excel_safe(name_ar)])
    _style_header(categories, {"name_fr": 30, "name_ar": 30})

    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()
