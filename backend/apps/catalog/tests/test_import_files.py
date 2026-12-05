"""Fichiers de l'import : lecture de l'Excel, securite du ZIP, validation des lignes.

Voir 03-reference-api.md section 7 et 07-securite.md sections 4.1 et 4.2.
"""

import io
import stat
import zipfile
from datetime import datetime

import pytest
from django.utils import translation
from openpyxl import Workbook, load_workbook
from PIL import Image

from apps.catalog import import_files
from apps.catalog.import_files import (
    ImportFileError,
    RowData,
    RowErrorCode,
    ZipImages,
    build_template,
    cell_text,
    check_zip_archive,
    excel_safe,
    parse_price,
    read_product_rows,
    render_row_errors,
    row_error,
    validate_row_fields,
)
from apps.catalog.tests.import_helpers import (
    HEADERS,
    excel_bytes,
    image_bytes,
    row,
    zip_bytes,
)


def as_file(content: bytes) -> io.BytesIO:
    return io.BytesIO(content)


def read_error(content: bytes) -> str:
    with pytest.raises(ImportFileError) as error:
        read_product_rows(as_file(content))
    return str(error.value.message)


def zip_error(content: bytes) -> str:
    with pytest.raises(ImportFileError) as error:
        check_zip_archive(as_file(content))
    return str(error.value.message)


# --- Prix -----------------------------------------------------------------------
@pytest.mark.parametrize(
    "value, expected",
    [
        (2500, 2500),
        ("2500", 2500),
        ("2 500", 2500),
        ("2\u00a0500", 2500),
        ("2\u202f500", 2500),
        (2500.0, 2500),
        ("2500.0", 2500),
        ("2500,00", 2500),
        ("  2500  ", 2500),
        ("+2500", 2500),
        ("0002500", 2500),
        (1, 1),
        (100_000_000, 100_000_000),
    ],
)
def test_parse_price_accepts_integer_forms(value, expected):
    assert parse_price(value) == (expected, None)


@pytest.mark.parametrize(
    "value, code",
    [
        (None, RowErrorCode.PRICE_REQUIRED),
        ("", RowErrorCode.PRICE_REQUIRED),
        ("   ", RowErrorCode.PRICE_REQUIRED),
        (2500.5, RowErrorCode.INVALID_PRICE),
        ("2500.5", RowErrorCode.INVALID_PRICE),
        ("2,5", RowErrorCode.INVALID_PRICE),
        ("abc", RowErrorCode.INVALID_PRICE),
        ("huit cents", RowErrorCode.INVALID_PRICE),
        ("12a", RowErrorCode.INVALID_PRICE),
        ("1e3", RowErrorCode.INVALID_PRICE),
        (True, RowErrorCode.INVALID_PRICE),
        (float("nan"), RowErrorCode.INVALID_PRICE),
        (float("inf"), RowErrorCode.INVALID_PRICE),
        (0, RowErrorCode.PRICE_OUT_OF_RANGE),
        ("0", RowErrorCode.PRICE_OUT_OF_RANGE),
        (-5, RowErrorCode.PRICE_OUT_OF_RANGE),
        ("-5", RowErrorCode.PRICE_OUT_OF_RANGE),
        (100_000_001, RowErrorCode.PRICE_OUT_OF_RANGE),
        ("9" * 5000, RowErrorCode.PRICE_OUT_OF_RANGE),
    ],
)
def test_parse_price_rejects_invalid_values_with_code(value, code):
    assert parse_price(value) == (None, code)


@pytest.mark.parametrize(
    "value, expected",
    [
        (None, ""),
        ("  Melhfa  ", "Melhfa"),
        (2500, "2500"),
        (2500.0, "2500"),
        (2500.5, "2500.5"),
        (True, "TRUE"),
        (datetime(2026, 11, 21, 10, 0), "2026-11-21T10:00:00"),
    ],
)
def test_cell_text_reads_cells_as_plain_text(value, expected):
    assert cell_text(value) == expected


# --- Validation d'une ligne -------------------------------------------------------
def test_validate_row_valid_row_has_no_error_and_sets_price():
    data = RowData(name_fr="Melhfa", price_raw="2 500")

    assert validate_row_fields(data) == []
    assert data.price == 2500


def test_validate_row_lists_every_error_not_only_the_first():
    data = RowData(
        name_fr="",
        name_ar="",
        description_fr="x" * 2001,
        price_raw="huit cents",
        category_raw="c" * 61,
    )

    errors = validate_row_fields(data)

    assert [(error["field"], error["code"]) for error in errors] == [
        ("name", RowErrorCode.NAME_REQUIRED),
        ("description_fr", RowErrorCode.DESCRIPTION_TOO_LONG),
        ("price", RowErrorCode.INVALID_PRICE),
        ("category", RowErrorCode.CATEGORY_TOO_LONG),
    ]
    assert data.price is None


def test_validate_row_too_long_names_and_descriptions_are_reported_per_field():
    data = RowData(
        name_fr="n" * 151,
        name_ar="ن" * 151,
        description_ar="و" * 2001,
        price_raw="",
    )

    errors = validate_row_fields(data)

    assert [(error["field"], error["code"]) for error in errors] == [
        ("name_fr", RowErrorCode.NAME_TOO_LONG),
        ("name_ar", RowErrorCode.NAME_TOO_LONG),
        ("description_ar", RowErrorCode.DESCRIPTION_TOO_LONG),
        ("price", RowErrorCode.PRICE_REQUIRED),
    ]


def test_validate_row_limits_are_inclusive():
    data = RowData(
        name_fr="n" * 150,
        description_fr="d" * 2000,
        price_raw="100000000",
        category_raw="c" * 60,
    )

    assert validate_row_fields(data) == []


def test_validate_row_uses_raw_cell_value_for_price():
    data = RowData.from_cells(2, {"name_fr": "Voile", "price": 2500.5})

    errors = validate_row_fields(data)

    assert data.price_raw == "2500.5"
    assert [error["code"] for error in errors] == [RowErrorCode.INVALID_PRICE]


# --- Messages des erreurs ---------------------------------------------------------
def test_render_row_errors_formats_message_in_french():
    errors = [row_error("image", RowErrorCode.IMAGE_NOT_FOUND_IN_ZIP, filename="voile9.jpg")]

    with translation.override("fr"):
        rendered = render_row_errors(errors)

    assert rendered == [
        {
            "field": "image",
            "code": "IMAGE_NOT_FOUND_IN_ZIP",
            "message": "Le fichier « voile9.jpg » est absent du ZIP.",
        }
    ]


def test_render_row_errors_translates_message_in_arabic():
    errors = [row_error("price", RowErrorCode.INVALID_PRICE)]

    with translation.override("ar"):
        message = render_row_errors(errors)[0]["message"]

    assert message
    assert message != "Le prix doit être un nombre entier."
    assert import_files.has_arabic_letters(message)


def test_every_row_error_code_has_a_message_in_both_languages():
    for code in vars(RowErrorCode).values():
        if not isinstance(code, str) or not code.isupper():
            continue
        error = row_error("field", code, filename="a.jpg", category="Voiles")
        with translation.override("fr"):
            french = render_row_errors([error])[0]["message"]
        with translation.override("ar"):
            arabic = render_row_errors([error])[0]["message"]
        assert french and arabic and french != arabic, code


def test_render_row_errors_unknown_code_keeps_stored_message():
    errors = [{"field": "price", "code": "OLD_CODE", "message": "Ancien message."}]

    assert render_row_errors(errors)[0]["message"] == "Ancien message."


def test_render_row_errors_missing_param_gives_empty_text():
    errors = [{"field": "image", "code": RowErrorCode.IMAGE_AMBIGUOUS}]

    with translation.override("fr"):
        message = render_row_errors(errors)[0]["message"]

    assert message == "Plusieurs fichiers du ZIP portent le nom «  »."


# --- Lecture de l'Excel -----------------------------------------------------------
def test_read_rows_returns_data_rows_with_excel_row_numbers():
    content = excel_bytes(
        [
            row(nom_fr="Melhfa", prix=2500),
            row(nom_fr="", nom_ar="", description_fr="", prix=None, categorie="", image=""),
            row(nom_fr="Parfum", prix="3 000", categorie="Parfums", image="parfum.png"),
        ]
    )

    rows = read_product_rows(as_file(content))

    assert [(item.row_number, item.name_fr) for item in rows] == [(2, "Melhfa"), (4, "Parfum")]
    assert rows[1].price_raw == "3 000"
    assert rows[1].category_raw == "Parfums"
    assert rows[1].image_filename == "parfum.png"


def test_read_rows_ignores_trailing_empty_rows_and_extra_columns():
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Produits"
    sheet.append([*HEADERS, "remarque"])
    sheet.append([*row(), "à ignorer"])
    sheet.cell(row=50, column=1, value=None)
    sheet.cell(row=51, column=8, value="colonne inconnue seule")
    buffer = io.BytesIO()
    workbook.save(buffer)

    rows = read_product_rows(as_file(buffer.getvalue()))

    assert [item.row_number for item in rows] == [2]


def test_read_rows_matches_headers_whatever_order_case_and_accents():
    headers = [
        "Image",
        "PRIX",
        " Nom FR ",
        "nom-ar",
        "Catégorie",
        "Description_AR",
        "description_fr",
    ]
    content = excel_bytes(
        [["melhfa1.jpg", 2500, "Melhfa", "ملحفة", "Voiles", "وصف", "Desc"]], headers=headers
    )

    data = read_product_rows(as_file(content))[0]

    assert (data.name_fr, data.name_ar, data.price_raw) == ("Melhfa", "ملحفة", "2500")
    assert (data.category_raw, data.image_filename) == ("Voiles", "melhfa1.jpg")
    assert (data.description_fr, data.description_ar) == ("Desc", "وصف")


def test_read_rows_finds_products_sheet_whatever_its_case_and_position():
    content = excel_bytes([row()], sheet="PRODUITS", extra_sheets=["Notes"])

    assert len(read_product_rows(as_file(content))) == 1


def test_read_rows_does_not_evaluate_formulas():
    """07 section 4.2 : data_only, aucune formule evaluee (valeur en cache absente)."""
    content = excel_bytes([row(prix="=1000+1500", nom_fr='=HYPERLINK("http://x")')])

    data = read_product_rows(as_file(content))[0]

    assert data.price_raw == ""
    assert validate_row_fields(data)[-1]["code"] == RowErrorCode.PRICE_REQUIRED


def test_read_rows_missing_products_sheet_is_refused():
    content = excel_bytes([row()], sheet="Feuil1")

    assert read_error(content) == "La feuille « Produits » est absente du fichier Excel."


def test_read_rows_missing_headers_are_listed():
    content = excel_bytes([["Melhfa", 2500]], headers=["nom_fr", "prix"])

    message = read_error(content)

    assert message == (
        "Colonnes manquantes dans la feuille « Produits » : "
        "nom_ar, description_fr, description_ar, categorie, image."
    )


def test_read_rows_sheet_without_any_cell_reports_missing_headers():
    workbook = Workbook()
    workbook.active.title = "Produits"
    buffer = io.BytesIO()
    workbook.save(buffer)

    assert read_error(buffer.getvalue()).startswith("Colonnes manquantes")


def test_read_rows_zero_data_rows_is_refused():
    content = excel_bytes([row(nom_fr="", prix=None, image="")])

    assert read_error(content) == "La feuille « Produits » ne contient aucune ligne de produit."


def test_read_rows_accepts_1000_rows():
    content = excel_bytes([row(nom_fr=f"Produit {index}") for index in range(1000)])

    assert len(read_product_rows(as_file(content))) == 1000


def test_read_rows_refuses_1001_rows():
    content = excel_bytes([row(nom_fr=f"Produit {index}") for index in range(1001)])

    assert read_error(content) == (
        "La feuille « Produits » contient plus de 1000 lignes de produits."
    )


@pytest.mark.parametrize(
    "content",
    [
        b"nom_fr;prix\nMelhfa;2500\n",
        zip_bytes({"hello.txt": b"pas un classeur"}),
        b"",
    ],
    ids=["csv", "zip-sans-classeur", "vide"],
)
def test_read_rows_unreadable_file_is_refused(content):
    assert read_error(content) == "Le fichier Excel est illisible ou endommagé."


def test_read_rows_refuses_workbook_too_large_once_decompressed(monkeypatch):
    monkeypatch.setattr(import_files, "EXCEL_MAX_UNCOMPRESSED_BYTES", 1000)

    message = read_error(excel_bytes([row()]))

    assert message == "Le fichier Excel est trop volumineux une fois décompressé."


def test_read_rows_rewinds_the_file():
    file = as_file(excel_bytes([row()]))

    read_product_rows(file)

    assert file.tell() == 0


# --- Controles du ZIP -------------------------------------------------------------
def test_check_zip_accepts_valid_archive():
    check_zip_archive(as_file(zip_bytes({"photos/melhfa1.jpg": image_bytes()})))


@pytest.mark.parametrize(
    "content",
    [b"ceci n'est pas un zip", b"PK\x03\x04tronque", b""],
    ids=["texte", "en-tete-tronque", "vide"],
)
def test_check_zip_refuses_corrupted_archive(content):
    assert zip_error(content) == "L'archive ZIP est illisible ou endommagée."


@pytest.mark.parametrize(
    "name",
    ["../evil.jpg", "photos/../../evil.jpg", "/etc/evil.jpg", "C:/evil.jpg", "..\\evil.jpg"],
)
def test_check_zip_refuses_dangerous_paths(name):
    content = zip_bytes({"ok.jpg": image_bytes(), name: image_bytes()})

    assert zip_error(content).startswith("L'archive ZIP contient une entrée interdite")


def test_check_zip_refuses_symbolic_links():
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        link = zipfile.ZipInfo("melhfa1.jpg")
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        archive.writestr(link, "/etc/passwd")

    assert zip_error(buffer.getvalue()).startswith("L'archive ZIP contient une entrée interdite")


def encrypted_zip() -> bytes:
    """ZIP dont l'entree porte le drapeau « chiffre » (bit 0 du champ general purpose).

    zipfile ne sait pas ecrire d'archive chiffree : le drapeau est pose dans
    l'en-tete local (octet 6) et dans le repertoire central (octet 8).
    """
    content = bytearray(zip_bytes({"melhfa1.jpg": image_bytes()}))
    for signature, offset in ((b"PK", 6), (b"PK", 8)):
        position = content.index(signature) + offset
        content[position] |= 0x1
    return bytes(content)


def test_check_zip_refuses_encrypted_entries():
    assert zip_error(encrypted_zip()) == "L'archive ZIP est protégée par un mot de passe."


def test_check_zip_accepts_2000_entries_and_refuses_2001():
    def archive(count: int) -> bytes:
        return zip_bytes({f"f{index}.txt": b"" for index in range(count)})

    check_zip_archive(as_file(archive(2000)))
    assert zip_error(archive(2001)) == "L'archive ZIP contient plus de 2000 fichiers."


def test_check_zip_refuses_zip_bomb_over_500_mb_once_decompressed():
    """06 section 5 : archive reelle, tres compressible, de plus de 500 Mo decompressee."""
    buffer = io.BytesIO()
    chunk = b"\0" * (1024 * 1024)
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        with archive.open("bombe.jpg", "w", force_zip64=True) as entry:
            for _ in range(501):
                entry.write(chunk)

    assert len(buffer.getvalue()) < 2 * 1024 * 1024
    assert zip_error(buffer.getvalue()) == "Une fois décompressée, l'archive ZIP dépasse 500 Mo."


# --- Photos du ZIP ----------------------------------------------------------------
def lookup(files: dict[str, bytes], filename: str):
    with ZipImages(as_file(zip_bytes(files))) as images:
        return images.lookup(filename)


def codes(result) -> list[str]:
    return [error["code"] for error in result.errors]


def test_lookup_ignores_case_and_folders():
    result = lookup({"Photos/Ete/MELHFA1.JPG": image_bytes()}, "melhfa1.jpg")

    assert result.errors == []
    assert result.image is not None


def test_lookup_ignores_folder_written_in_excel():
    result = lookup({"melhfa1.jpg": image_bytes()}, "C:\\Photos\\Melhfa1.jpg")

    assert result.errors == []


def test_lookup_produces_webp_image_and_thumbnail():
    result = lookup({"melhfa1.png": image_bytes("PNG", size=(1200, 900))}, "melhfa1.png")

    with Image.open(result.image.image) as image:
        assert image.format == "WEBP"
    with Image.open(result.image.thumbnail) as thumbnail:
        assert thumbnail.format == "WEBP"
        assert max(thumbnail.size) == 400


@pytest.mark.parametrize("fmt, extension", [("JPEG", "jpeg"), ("PNG", "png"), ("WEBP", "webp")])
def test_lookup_accepts_supported_formats(fmt, extension):
    result = lookup({f"photo.{extension}": image_bytes(fmt)}, f"photo.{extension}")

    assert result.errors == []


def test_lookup_missing_file_reports_not_found_with_filename():
    result = lookup({"melhfa1.jpg": image_bytes()}, "voile9.jpg")

    assert result.errors == [
        {
            "field": "image",
            "code": RowErrorCode.IMAGE_NOT_FOUND_IN_ZIP,
            "params": {"filename": "voile9.jpg"},
        }
    ]


def test_lookup_same_name_in_two_folders_is_ambiguous():
    files = {"a/melhfa1.jpg": image_bytes(), "b/MELHFA1.jpg": image_bytes()}

    assert codes(lookup(files, "melhfa1.jpg")) == [RowErrorCode.IMAGE_AMBIGUOUS]


def test_lookup_ignores_macos_metadata_folder():
    files = {"melhfa1.jpg": image_bytes(), "__MACOSX/melhfa1.jpg": b"\0\5\x16\x07"}

    assert lookup(files, "melhfa1.jpg").errors == []


def test_lookup_empty_filename_requires_an_image():
    assert codes(lookup({"melhfa1.jpg": image_bytes()}, "  ")) == [RowErrorCode.IMAGE_REQUIRED]


def test_lookup_unsupported_extension_is_invalid():
    result = lookup({"melhfa1.gif": image_bytes("GIF")}, "melhfa1.gif")

    assert codes(result) == [RowErrorCode.IMAGE_INVALID]


def test_lookup_fake_image_is_invalid():
    result = lookup({"melhfa1.jpg": b"<?php echo 'x'; ?>"}, "melhfa1.jpg")

    assert codes(result) == [RowErrorCode.IMAGE_INVALID]


def test_lookup_entry_over_5_mb_is_too_large(monkeypatch):
    monkeypatch.setattr(import_files, "ZIP_IMAGE_MAX_BYTES", 100)

    result = lookup({"melhfa1.jpg": image_bytes()}, "melhfa1.jpg")

    assert codes(result) == [RowErrorCode.IMAGE_TOO_LARGE]


def test_lookup_image_over_dimension_limit_is_invalid(settings):
    settings.UPLOAD_IMAGE_MAX_DIMENSION = 20

    result = lookup({"melhfa1.jpg": image_bytes(size=(40, 30))}, "melhfa1.jpg")

    assert codes(result) == [RowErrorCode.IMAGE_INVALID]


def test_zip_images_refuses_unsafe_archive():
    with pytest.raises(ImportFileError):
        ZipImages(as_file(zip_bytes({"../evil.jpg": image_bytes()})))


# --- Modele Excel -----------------------------------------------------------------
def open_template(categories=()):
    return load_workbook(io.BytesIO(build_template(categories)))


def test_template_has_products_instructions_and_categories_sheets():
    workbook = open_template()

    assert workbook.sheetnames == ["Produits", "Instructions", "Catégories"]


def test_template_products_sheet_has_headers_frozen_and_no_data():
    sheet = open_template()["Produits"]

    assert [cell.value for cell in sheet[1]] == HEADERS
    assert sheet.freeze_panes == "A2"
    assert sheet.max_row == 1
    assert sheet.column_dimensions["A"].width == 30
    assert sheet["A1"].font.bold


def test_template_instructions_are_in_french_and_arabic_with_an_example():
    sheet = open_template()["Instructions"]
    values = [cell.value for column in sheet.iter_cols() for cell in column if cell.value]

    assert any("prix" in str(value) for value in values)
    assert any(import_files.has_arabic_letters(str(value)) for value in values)
    assert "melhfa1.jpg" in values
    assert 2500 in values


def test_template_lists_categories_and_neutralizes_formulas():
    workbook = open_template(
        [("Voiles", "ملاحف"), ('=HYPERLINK("http://x")', ""), ("+1", "-2"), ("@SUM(A1)", "")]
    )
    sheet = workbook["Catégories"]

    assert [cell.value for cell in sheet[1]] == ["name_fr", "name_ar"]
    assert [(a.value, b.value) for a, b in sheet.iter_rows(min_row=2, max_col=2)] == [
        ("Voiles", "ملاحف"),
        ('\'=HYPERLINK("http://x")', None),
        ("'+1", "'-2"),
        ("'@SUM(A1)", None),
    ]
    assert all(cell.data_type == "s" for cell in sheet["A"][1:])


@pytest.mark.parametrize(
    "value, expected",
    [("Voiles", "Voiles"), ("=1+1", "'=1+1"), ("\tx", "'\tx"), (12, 12), ("", "")],
)
def test_excel_safe_prefixes_only_formula_starts(value, expected):
    assert excel_safe(value) == expected


def test_empty_template_is_refused_as_import_without_rows():
    assert read_error(build_template()) == (
        "La feuille « Produits » ne contient aucune ligne de produit."
    )


def test_filled_template_is_read_back():
    workbook = open_template()
    workbook["Produits"].append(row(nom_fr="Melhfa", prix=2500))
    buffer = io.BytesIO()
    workbook.save(buffer)

    rows = read_product_rows(as_file(buffer.getvalue()))

    assert [(item.name_fr, item.price_raw) for item in rows] == [("Melhfa", "2500")]


def test_check_zip_refuses_corrupted_central_directory():
    """La fin d'archive est valide (is_zipfile) mais le repertoire central est abime."""
    content = bytearray(zip_bytes({"melhfa1.jpg": image_bytes()}))
    position = content.index(b"PK\x01\x02")
    content[position : position + 4] = b"XXXX"

    assert zip_error(bytes(content)) == "L'archive ZIP est illisible ou endommagée."


def test_lookup_corrupted_entry_data_is_invalid():
    """Donnees compressees abimees : erreur CRC a la lecture, pas une erreur 500."""
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_STORED) as archive:
        archive.writestr("melhfa1.jpg", image_bytes())
    content = bytearray(buffer.getvalue())
    data_start = content.index(b"\xff\xd8")
    content[data_start + 20 : data_start + 40] = b"\0" * 20

    with ZipImages(as_file(bytes(content))) as images:
        result = images.lookup("melhfa1.jpg")

    assert codes(result) == [RowErrorCode.IMAGE_INVALID]


def test_lookup_image_over_platform_image_limit_is_too_large(settings):
    settings.UPLOAD_IMAGE_MAX_BYTES = 100

    result = lookup({"melhfa1.jpg": image_bytes()}, "melhfa1.jpg")

    assert codes(result) == [RowErrorCode.IMAGE_TOO_LARGE]
