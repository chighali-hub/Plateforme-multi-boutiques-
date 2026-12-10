"""Ecritures du catalogue de l'espace boutique : categories et produits.

Voir 03-reference-api.md section 6, 04-schema-base-de-donnees.md sections 5.1,
5.2 et 9.5, et 01-vue-d-ensemble.md (RG-30 a RG-32). Les services appliquent
les regles ; les vues ne font qu'appeler.
"""

import logging
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from dataclasses import field as dataclass_field
from datetime import datetime, timedelta
from typing import Any

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.base import ContentFile, File
from django.db import IntegrityError, transaction
from django.db.models import F, Q, Value
from django.db.models.fields.files import FieldFile
from django.db.models.functions import Lower
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django.utils.translation import gettext_noop
from rest_framework.exceptions import ValidationError

from apps.core.exceptions import ImportAlreadyRunning, LimitReached
from apps.core.images import process_product_image
from apps.core.storage import delete_file_on_commit
from apps.notifications.models import NotificationType
from apps.notifications.services import notify
from apps.shops.models import Shop

from . import import_files
from .import_files import RowData, RowErrorCode, row_error
from .models import Category, ImportErrorRow, ImportJob, Product

logger = logging.getLogger(__name__)

MAX_CATEGORIES = 100
MAX_PRODUCTS = 5000
PRODUCT_NAME_FIELDS = ("name_fr", "name_ar")
PRODUCT_TEXT_FIELDS = frozenset({*PRODUCT_NAME_FIELDS, "description_fr", "description_ar"})
PRODUCT_FIELDS = frozenset({*PRODUCT_TEXT_FIELDS, "price", "category", "status", "is_available"})
PRODUCT_CATEGORY_UNKNOWN = _("Cette catégorie n'existe pas dans votre boutique.")
CATEGORY_NAME_FIELDS = ("name_fr", "name_ar")
CATEGORY_FIELDS = frozenset({*CATEGORY_NAME_FIELDS, "sort_order"})
UNIQUE_CONSTRAINT_FIELDS = {
    "catalog_category_unique_name_fr": "name_fr",
    "catalog_category_unique_name_ar": "name_ar",
}

NAME_REQUIRED = _("Renseignez au moins un nom, en français ou en arabe.")
CATEGORY_NAME_DUPLICATE = _("Une catégorie porte déjà ce nom dans votre boutique.")


def _lock_shop(shop: Shop) -> None:
    """Verrouille la ligne de la boutique (a appeler dans une transaction).

    Deux creations simultanees dans la meme boutique sont ainsi serialisees :
    le controle d'une limite (categories, produits) ne peut pas etre depasse.
    """
    Shop.objects.select_for_update().filter(pk=shop.pk).values_list("pk").get()


def _apply_fields(category: Category, data: dict[str, Any]) -> None:
    """Recopie les champs autorises ; les noms sont debarrasses des espaces."""
    for name, value in data.items():
        if name not in CATEGORY_FIELDS:
            continue
        if name in CATEGORY_NAME_FIELDS:
            value = (value or "").strip()
        setattr(category, name, value)


def _ensure_has_name(item: Category | Product) -> None:
    """Au moins un des deux noms, sur l'etat final de la categorie ou du produit."""
    if not (item.name_fr or item.name_ar):
        raise ValidationError({"non_field_errors": [NAME_REQUIRED]})


def _ensure_names_are_unique(category: Category) -> None:
    """Unicite insensible a la casse dans la boutique, nom par nom.

    La comparaison reprend l'expression des contraintes UNIQUE (`lower(...)`) ;
    un nom vide ne compte pas.
    """
    others = Category.objects.filter(shop_id=category.shop_id)
    if category.pk is not None:
        others = others.exclude(pk=category.pk)
    errors = {}
    for field in CATEGORY_NAME_FIELDS:
        value = getattr(category, field)
        if not value:
            continue
        duplicates = others.alias(normalized=Lower(field)).filter(normalized=Lower(Value(value)))
        if duplicates.exists():
            errors[field] = [CATEGORY_NAME_DUPLICATE]
    if errors:
        raise ValidationError(errors)


def _duplicate_field(error: IntegrityError) -> str | None:
    """Nom du champ vise par une violation d'unicite, d'apres la contrainte."""
    diag = getattr(error.__cause__, "diag", None)
    return UNIQUE_CONSTRAINT_FIELDS.get(getattr(diag, "constraint_name", None))


def _save_category(category: Category, update_fields: list[str] | None = None) -> Category:
    """Enregistre ; un doublon concurrent (contrainte UNIQUE) devient une erreur 400."""
    try:
        with transaction.atomic():
            category.save(update_fields=update_fields)
    except IntegrityError as error:
        field = _duplicate_field(error)
        if field is None:
            raise
        raise ValidationError({field: [CATEGORY_NAME_DUPLICATE]}) from None
    return category


def create_category(shop: Shop, data: dict[str, Any]) -> Category:
    """Cree une categorie dans la boutique.

    Regles : noms debarrasses des espaces, au moins un nom, unicite insensible a
    la casse de `name_fr` et de `name_ar` dans la boutique, 100 categories au
    maximum. La ligne de la boutique est verrouillee pour que deux creations
    simultanees ne depassent pas la limite.

    Leve LimitReached (409, `details = {"limit": 100}`) et ValidationError (400).
    """
    with transaction.atomic():
        _lock_shop(shop)
        if Category.objects.filter(shop=shop).count() >= MAX_CATEGORIES:
            raise LimitReached(details={"limit": MAX_CATEGORIES})
        category = Category(shop=shop)
        _apply_fields(category, data)
        _ensure_has_name(category)
        _ensure_names_are_unique(category)
        category = _save_category(category)
    logger.info("Categorie %s creee pour la boutique %s", category.pk, shop.pk)
    return category


def update_category(category: Category, data: dict[str, Any]) -> Category:
    """Modifie les noms et/ou l'ordre d'affichage d'une categorie.

    Les regles de `create_category` s'appliquent a l'etat final : un PATCH qui
    vide le seul nom renseigne est refuse.

    Leve ValidationError (400).
    """
    with transaction.atomic():
        category = Category.objects.select_for_update().get(pk=category.pk)
        _apply_fields(category, data)
        _ensure_has_name(category)
        _ensure_names_are_unique(category)
        fields = sorted(CATEGORY_FIELDS & set(data))
        return _save_category(category, update_fields=fields) if fields else category


def delete_category(category: Category) -> None:
    """Supprime une categorie ; ses produits deviennent sans categorie (RG-32).

    Aucun produit n'est supprime : la cle etrangere passe a NULL (SET NULL).
    """
    category_id = category.pk
    with transaction.atomic():
        category.delete()
    logger.info("Categorie %s supprimee", category_id)


# --- Produits ---------------------------------------------------------------------
def _apply_product_fields(product: Product, data: dict[str, Any]) -> None:
    """Recopie les champs modifiables ; noms et descriptions sans espaces autour.

    Les autres cles (`shop`, `source`, `import_job`, `published_at`...) sont ignorees.
    """
    for name, value in data.items():
        if name not in PRODUCT_FIELDS:
            continue
        if name in PRODUCT_TEXT_FIELDS:
            value = (value or "").strip()
        setattr(product, name, value)


def _ensure_category_in_shop(product: Product) -> None:
    """La categorie doit appartenir a la boutique du produit.

    Une categorie d'une autre boutique donne la meme erreur qu'une categorie
    inexistante : son existence n'est pas divulguee.
    """
    if product.category is not None and product.category.shop_id != product.shop_id:
        raise ValidationError({"category_id": [PRODUCT_CATEGORY_UNKNOWN]})


def _process_image(image_file: File) -> tuple[ContentFile, ContentFile]:
    """Image principale WebP (1 600 px) + miniature (400 px), sans metadonnees.

    Leve FileTooLarge (413) ou ValidationError (400, champ `image`).
    """
    try:
        processed = process_product_image(image_file)
    except DjangoValidationError as error:
        raise ValidationError({"image": error.messages}) from None
    return processed.image, processed.thumbnail


def _store_images(product: Product, image: ContentFile, thumbnail: ContentFile) -> list[FieldFile]:
    """Ecrit les fichiers sur le stockage (sans enregistrer la ligne).

    Renvoie les fichiers ecrits, a supprimer si l'enregistrement echoue ensuite.
    """
    product.image.save(image.name, image, save=False)
    product.thumbnail.save(thumbnail.name, thumbnail, save=False)
    return [product.image, product.thumbnail]


def _discard_files(files: list[FieldFile]) -> None:
    """Supprime tout de suite des fichiers ecrits pour une operation qui a echoue."""
    for field_file in files:
        try:
            field_file.storage.delete(field_file.name)
        except OSError:
            logger.exception("Fichier orphelin non supprime : %s", field_file.name)


def create_product_from_data(
    shop: Shop,
    data: dict[str, Any],
    image_file: File,
    *,
    source: str = Product.Source.MANUAL,
    import_job: ImportJob | None = None,
) -> Product:
    """Cree un produit dans la boutique (RG-30, RG-31).

    Reutilisable par l'import (phase 6), qui passe `source="IMPORT"` et le job.
    `data` contient les champs deja valides : `name_fr`, `name_ar`,
    `description_fr`, `description_ar`, `price`, `category` (instance de la
    boutique ou None), `status` (defaut PUBLISHED), `is_available` (defaut true).

    Regles : noms et descriptions debarrasses des espaces, au moins un nom,
    categorie de la boutique, 5 000 produits au maximum (brouillons compris),
    controle avant le traitement de l'image, sous verrou de la boutique.
    `published_at` est rempli si le produit est cree publie. Si l'operation
    echoue apres l'ecriture des images, les fichiers sont supprimes.

    Leve LimitReached (409, `details = {"limit": 5000}`), ValidationError (400)
    et FileTooLarge (413).
    """
    new_files: list[FieldFile] = []
    try:
        with transaction.atomic():
            _lock_shop(shop)
            if Product.objects.filter(shop=shop).count() >= MAX_PRODUCTS:
                raise LimitReached(details={"limit": MAX_PRODUCTS})
            product = Product(shop=shop, source=source, import_job=import_job)
            _apply_product_fields(product, data)
            _ensure_has_name(product)
            _ensure_category_in_shop(product)
            if product.status == Product.Status.PUBLISHED:
                product.published_at = timezone.now()
            image, thumbnail = _process_image(image_file)
            new_files = _store_images(product, image, thumbnail)
            product.save()
    except BaseException:
        _discard_files(new_files)
        raise
    logger.info("Produit %s cree pour la boutique %s (%s)", product.pk, shop.pk, source)
    return product


def update_product(
    product: Product, data: dict[str, Any], image_file: File | None = None
) -> Product:
    """Modifie un produit (RG-30, RG-31) ; tous les champs sont facultatifs.

    Les regles de la creation s'appliquent a l'etat final. Passer de DRAFT a
    PUBLISHED remplit `published_at` ; un produit qui reste publie garde sa date,
    et un retour en brouillon la conserve. Une nouvelle image remplace l'ancienne :
    les anciens fichiers sont supprimes apres la validation de la transaction,
    les nouveaux sont supprimes si l'operation echoue.

    Leve ValidationError (400) et FileTooLarge (413).
    """
    new_files: list[FieldFile] = []
    try:
        with transaction.atomic():
            product = (
                Product.objects.select_for_update(of=("self",))
                .select_related("category")
                .get(pk=product.pk)
            )
            was_published = product.status == Product.Status.PUBLISHED
            _apply_product_fields(product, data)
            _ensure_has_name(product)
            _ensure_category_in_shop(product)
            if product.status == Product.Status.PUBLISHED and not was_published:
                product.published_at = timezone.now()
            if image_file is not None:
                image, thumbnail = _process_image(image_file)
                delete_file_on_commit(product.image)
                delete_file_on_commit(product.thumbnail)
                new_files = _store_images(product, image, thumbnail)
            product.save()
    except BaseException:
        _discard_files(new_files)
        raise
    return product


def delete_product(product: Product) -> None:
    """Supprime un produit (suppression physique, 04 section 9.5).

    Les lignes de commande gardent leurs copies (`product_id` passe a NULL). Les
    fichiers image sont supprimes apres la validation de la transaction par le
    signal `post_delete` (apps/catalog/signals.py).
    """
    product_id = product.pk
    with transaction.atomic():
        product.delete()
    logger.info("Produit %s supprime", product_id)


# --- Actions groupees -------------------------------------------------------------
BULK_MAX_IDS = 1000
SKIP_NOT_FOUND = "NOT_FOUND"
SKIP_ALREADY_PUBLISHED = "ALREADY_PUBLISHED"
BULK_UPDATE_FIELDS = frozenset({"category", "is_available"})
BULK_UPDATE_NOTHING = _("Indiquez au moins un champ à modifier : category_id ou is_available.")


def bulk_publish_products(shop: Shop, ids: list[int]) -> dict[str, list]:
    """Publie les brouillons choisis (« Publier la selection », RG-35, liste 1).

    `ids` est deja valide et dedoublonne (1 a 1 000 entiers). Seuls les produits
    de `shop` sont lus : un identifiant inexistant ou d'une autre boutique est
    renvoye dans `skipped` avec la raison NOT_FOUND (meme raison dans les deux
    cas : aucune divulgation). Un produit deja publie est renvoye avec
    ALREADY_PUBLISHED et garde son `published_at`. Les brouillons passent en
    PUBLISHED avec le meme `published_at` et le meme `updated_at` ; `is_available`
    et les textes ne changent pas. Les listes suivent l'ordre de `ids`.

    Nombre de requetes constant : une lecture sous verrou, une mise a jour.
    Aucune exception metier : la reponse decrit le sort de chaque identifiant.
    """
    with transaction.atomic():
        statuses = dict(
            Product.objects.select_for_update()
            .filter(shop=shop, id__in=ids)
            .values_list("id", "status")
        )
        drafts = [pk for pk in ids if statuses.get(pk) == Product.Status.DRAFT]
        if drafts:
            now = timezone.now()
            Product.objects.filter(shop=shop, id__in=drafts).update(
                status=Product.Status.PUBLISHED, published_at=now, updated_at=now
            )
    skipped = [
        {"id": pk, "reason": SKIP_NOT_FOUND if pk not in statuses else SKIP_ALREADY_PUBLISHED}
        for pk in ids
        if statuses.get(pk) != Product.Status.DRAFT
    ]
    logger.info("Boutique %s : %s produit(s) publie(s) en groupe", shop.pk, len(drafts))
    return {"published_ids": drafts, "skipped": skipped}


def bulk_update_products(shop: Shop, ids: list[int], data: dict[str, Any]) -> int:
    """Change la categorie et/ou la disponibilite des produits choisis.

    `data` contient `category` (instance de la boutique ou None : sans categorie)
    et/ou `is_available` ; une cle absente ne change pas. Le statut,
    `published_at` et les textes ne sont jamais modifies ici.

    Traitement partiel (decision du responsable de la phase 5) : seuls les
    produits de `shop` sont mis a jour ; un identifiant inexistant ou d'une autre
    boutique est ignore, sans distinction (aucune divulgation). Renvoie le nombre
    de produits de la boutique trouves et mis a jour, meme si la valeur etait
    deja identique (0 si aucun). Une seule requete UPDATE, `updated_at` compris.

    Leve ValidationError (400, `category_id`) si la categorie n'est pas de la
    boutique (controle de defense : le serializer l'a deja verifie).
    """
    fields = {name: value for name, value in data.items() if name in BULK_UPDATE_FIELDS}
    category = fields.get("category")
    if category is not None and category.shop_id != shop.pk:
        raise ValidationError({"category_id": [PRODUCT_CATEGORY_UNKNOWN]})
    with transaction.atomic():
        updated = Product.objects.filter(shop=shop, id__in=ids).update(
            **fields, updated_at=timezone.now()
        )
    logger.info("Boutique %s : %s produit(s) modifie(s) en groupe", shop.pk, updated)
    return updated


def bulk_delete_products(shop: Shop, ids: list[int]) -> int:
    """Supprime les produits choisis (suppression physique, 04 section 9.5).

    Traitement partiel (decision du responsable de la phase 5) : seuls les
    produits de `shop` sont supprimes ; un identifiant inexistant ou d'une autre
    boutique est ignore, sans distinction. Les lignes de commande gardent leurs
    copies (`product_id` passe a NULL). Le signal `post_delete` supprime image et
    miniature de chaque produit apres la validation de la transaction : une
    transaction annulee ne supprime aucun fichier.

    Renvoie le nombre de produits supprimes (objets lies non comptes, 0 si aucun).
    """
    with transaction.atomic():
        _total, per_model = Product.objects.filter(shop=shop, id__in=ids).delete()
    deleted = per_model.get(Product._meta.label, 0)
    logger.info("Boutique %s : %s produit(s) supprime(s) en groupe", shop.pk, deleted)
    return deleted


# --- Import en masse Excel + ZIP (phase 6) ------------------------------------------
IMPORT_BATCH_SIZE = 100
IMPORT_ERRORS_PUBLISH_MAX = 1000
# Au-dela, un import PENDING ou PROCESSING est considere comme interrompu : la
# limite d'execution d'une tache Celery est de 30 minutes (CELERY_TASK_TIME_LIMIT).
IMPORT_STALE_AFTER = timedelta(hours=1)
IMPORT_FILES_RETENTION = timedelta(days=7)
IMPORT_ROW_TEXT_FIELDS = frozenset(
    {"name_fr", "name_ar", "description_fr", "description_ar", "price_raw", "category_raw"}
)

# Raisons d'echec stockees en francais (chaines source du catalogue) et traduites
# a la lecture : le job et la notification s'affichent dans la langue de la requete.
IMPORT_FAILURE_UNREADABLE = gettext_noop("Les fichiers de l'import sont illisibles.")
IMPORT_FAILURE_UNEXPECTED = gettext_noop("Une erreur inattendue a interrompu l'import.")
IMPORT_FAILURE_STALE = gettext_noop("L'import a été interrompu avant la fin. Relancez-le.")


def _remaining_products(shop: Shop) -> int:
    return max(MAX_PRODUCTS - Product.objects.filter(shop=shop).count(), 0)


def _chunks(items: Sequence, size: int) -> Iterator[Sequence]:
    for start in range(0, len(items), size):
        yield items[start : start + size]


def _store_public_image(content: ContentFile) -> str:
    """Ecrit une image traitee dans le stockage public des produits ; renvoie son nom.

    Le chemin suit `UploadTo("products")` (nom aleatoire) : le fichier peut etre
    rattache indifferemment a un produit ou a une ligne d'erreur.
    """
    image_field = Product._meta.get_field("image")
    name = image_field.generate_filename(None, content.name)
    return image_field.storage.save(name, content)


def _delete_public_images(names: list[str]) -> None:
    """Supprime tout de suite des images ecrites pour un lot qui a echoue."""
    storage = Product._meta.get_field("image").storage
    for name in names:
        try:
            storage.delete(name)
        except OSError:
            logger.exception("Fichier orphelin non supprime : %s", name)


def get_active_import(shop: Shop) -> ImportJob | None:
    """Import PENDING ou PROCESSING de la boutique (un seul au plus, garanti par la base)."""
    return (
        ImportJob.objects.filter(shop=shop, status__in=ImportJob.ACTIVE_STATUSES)
        .order_by("created_at", "id")
        .first()
    )


def ensure_no_active_import(shop: Shop) -> None:
    """Leve ImportAlreadyRunning (409, `details = {"job_id": ...}`) si un import est en cours.

    Un import bloque depuis plus d'une heure est d'abord passe en FAILED
    (fail_stale_import_jobs) : une tache perdue ne bloque pas la boutique.
    La vue l'appelle AVANT de lire les fichiers envoyes (le ZIP peut peser 200 Mo).
    """
    fail_stale_import_jobs(shop=shop)
    active = get_active_import(shop)
    if active is not None:
        raise ImportAlreadyRunning(details={"job_id": active.pk})


def _ensure_quota(shop: Shop, row_count: int) -> None:
    remaining = _remaining_products(shop)
    if row_count > remaining:
        raise LimitReached(details={"limit": MAX_PRODUCTS, "remaining": remaining})


def _enqueue_import(job_id: int) -> None:
    from .tasks import process_import_job

    process_import_job.delay(job_id)


def start_import(shop: Shop, excel_file: File, zip_file: File, row_count: int) -> ImportJob:
    """Cree un import PENDING et programme son traitement (RG-33).

    Les fichiers ont deja passe les controles immediats (serializer). Regles :
    un seul import PENDING ou PROCESSING par boutique (contrainte de la base,
    IntegrityError traduite en 409), et `row_count` ne doit pas depasser le
    quota restant de produits (5 000 par boutique, brouillons compris). Les
    deux fichiers sont enregistres dans le stockage prive ; la tache
    `catalog.process_import_job` est envoyee apres la validation de la
    transaction. Si l'operation echoue, les fichiers ecrits sont supprimes.

    Leve ImportAlreadyRunning (409) et LimitReached (409, `details = {"limit":
    5000, "remaining": n}`).
    """
    ensure_no_active_import(shop)
    _ensure_quota(shop, row_count)
    job = ImportJob(shop=shop)
    new_files: list[FieldFile] = []
    try:
        job.excel_file.save(excel_file.name, excel_file, save=False)
        new_files.append(job.excel_file)
        job.zip_file.save(zip_file.name, zip_file, save=False)
        new_files.append(job.zip_file)
        with transaction.atomic():
            _lock_shop(shop)
            active = get_active_import(shop)
            if active is not None:
                raise ImportAlreadyRunning(details={"job_id": active.pk})
            _ensure_quota(shop, row_count)
            try:
                with transaction.atomic():
                    job.save()
            except IntegrityError:
                active = get_active_import(shop)
                details = {"job_id": active.pk if active else None}
                raise ImportAlreadyRunning(details=details) from None
            transaction.on_commit(lambda: _enqueue_import(job.pk))
    except BaseException:
        _discard_files(new_files)
        raise
    logger.info("Import %s cree pour la boutique %s (%s lignes)", job.pk, shop.pk, row_count)
    return job


class _CategoryResolver:
    """Trouve ou cree les categories citees dans l'import (RG-36).

    Correspondance insensible a la casse avec `name_fr` ou `name_ar` de la
    boutique ; une categorie inconnue est creee dans le champ de sa langue
    (lettres arabes -> `name_ar`, sinon `name_fr`), dans la limite de 100.
    A utiliser sous le verrou de la boutique ; les categories deja resolues sont
    gardees pour tout l'import.
    """

    def __init__(self, shop: Shop):
        self.shop = shop
        self._cache: dict[str, Category] = {}

    def resolve(self, raw: str) -> tuple[Category | None, dict | None]:
        """Renvoie (categorie ou None, erreur CATEGORY_LIMIT_REACHED ou None)."""
        name = (raw or "").strip()
        if not name:
            return None, None
        key = name.lower()
        if key in self._cache:
            return self._cache[key], None
        category = self._find(name)
        if category is None:
            if Category.objects.filter(shop=self.shop).count() >= MAX_CATEGORIES:
                code = RowErrorCode.CATEGORY_LIMIT_REACHED
                return None, row_error("category", code, category=name)
            category = self._create(name)
        self._cache[key] = category
        return category, None

    def _find(self, name: str) -> Category | None:
        wanted = Lower(Value(name))
        return (
            Category.objects.filter(shop=self.shop)
            .alias(lower_fr=Lower("name_fr"), lower_ar=Lower("name_ar"))
            .filter(Q(lower_fr=wanted) | Q(lower_ar=wanted))
            .order_by("id")
            .first()
        )

    def _create(self, name: str) -> Category:
        field_name = "name_ar" if import_files.has_arabic_letters(name) else "name_fr"
        category = Category(shop=self.shop, **{field_name: name})
        try:
            with transaction.atomic():
                category.save()
        except IntegrityError:
            # Creee entre-temps sous un autre nom de champ : on reprend l'existante.
            existing = self._find(name)
            if existing is None:
                raise
            return existing
        logger.info("Categorie %s creee par import pour la boutique %s", category.pk, self.shop.pk)
        return category


@dataclass
class _RowOutcome:
    row: RowData
    errors: list[dict[str, Any]]
    image_name: str = ""
    thumbnail_name: str = ""
    stored: list[str] = dataclass_field(default_factory=list)


def _evaluate_row(row: RowData, images: import_files.ZipImages) -> _RowOutcome:
    """Valide une ligne et ecrit sa photo traitee si elle a ete trouvee.

    Toutes les erreurs de la ligne sont relevees. La photo valide est gardee
    meme si la ligne a d'autres erreurs (elle n'aura pas a etre renvoyee).
    """
    errors = import_files.validate_row_fields(row)
    lookup = images.lookup(row.image_filename)
    outcome = _RowOutcome(row=row, errors=errors + lookup.errors)
    if lookup.image is not None:
        outcome.image_name = _store_public_image(lookup.image.image)
        outcome.stored.append(outcome.image_name)
        outcome.thumbnail_name = _store_public_image(lookup.image.thumbnail)
        outcome.stored.append(outcome.thumbnail_name)
    return outcome


def _new_product(shop_id: int, data: RowData, category: Category | None, **fields) -> Product:
    product = Product(
        shop_id=shop_id,
        category=category,
        name_fr=data.name_fr,
        name_ar=data.name_ar,
        description_fr=data.description_fr,
        description_ar=data.description_ar,
        price=data.price,
        source=Product.Source.IMPORT,
        **fields,
    )
    # bulk_create n'appelle pas save() : les textes de recherche sont calcules ici.
    product.refresh_search_fields()
    return product


def _new_error_row(job: ImportJob, outcome: _RowOutcome) -> ImportErrorRow:
    row = outcome.row
    return ImportErrorRow(
        job=job,
        shop_id=job.shop_id,
        row_number=row.row_number,
        name_fr=row.name_fr[: import_files.NAME_MAX_LENGTH],
        name_ar=row.name_ar[: import_files.NAME_MAX_LENGTH],
        description_fr=row.description_fr,
        description_ar=row.description_ar,
        price_raw=row.price_raw[: import_files.PRICE_RAW_MAX_LENGTH],
        category_raw=row.category_raw[: import_files.CATEGORY_MAX_LENGTH],
        image_filename=row.image_filename[: import_files.IMAGE_FILENAME_MAX_LENGTH],
        image=outcome.image_name,
        thumbnail=outcome.thumbnail_name,
        errors=outcome.errors,
    )


def _import_batch(
    job: ImportJob,
    batch: Sequence[RowData],
    images: import_files.ZipImages,
    categories: _CategoryResolver,
) -> None:
    """Traite un lot de lignes (RG-34) : brouillons et lignes d'erreur.

    Les photos sont traitees hors transaction, puis le lot est enregistre en
    une transaction courte sous le verrou de la boutique : quota de produits,
    categories (RG-36), `bulk_create` des brouillons et des lignes d'erreur,
    compteurs du job. Si le lot echoue, ses images sont supprimees.
    """
    stored: list[str] = []
    try:
        outcomes = []
        for row in batch:
            outcome = _evaluate_row(row, images)
            stored.extend(outcome.stored)
            outcomes.append(outcome)
        with transaction.atomic():
            _lock_shop(job.shop)
            remaining = _remaining_products(job.shop)
            products, error_rows = [], []
            for outcome in outcomes:
                category = None
                if not outcome.errors and remaining <= 0:
                    code = RowErrorCode.PRODUCT_LIMIT_REACHED
                    outcome.errors.append(row_error("product", code))
                if not outcome.errors:
                    category, category_error = categories.resolve(outcome.row.category_raw)
                    if category_error:
                        outcome.errors.append(category_error)
                if outcome.errors:
                    error_rows.append(_new_error_row(job, outcome))
                    continue
                products.append(
                    _new_product(
                        job.shop_id,
                        outcome.row,
                        category,
                        image=outcome.image_name,
                        thumbnail=outcome.thumbnail_name,
                        status=Product.Status.DRAFT,
                        import_job=job,
                    )
                )
                remaining -= 1
            Product.objects.bulk_create(products, batch_size=IMPORT_BATCH_SIZE)
            ImportErrorRow.objects.bulk_create(error_rows, batch_size=IMPORT_BATCH_SIZE)
            ImportJob.objects.filter(pk=job.pk).update(
                success_count=F("success_count") + len(products),
                error_count=F("error_count") + len(error_rows),
            )
    except BaseException:
        _delete_public_images(stored)
        raise


def _open_import_file(field_file: FieldFile) -> FieldFile:
    """Ouvre un fichier d'import prive ; absent ou illisible : ImportFileError."""
    try:
        return field_file.open("rb")
    except (OSError, ValueError):
        raise import_files.ImportFileError(IMPORT_FAILURE_UNREADABLE) from None


def _process_import_files(job: ImportJob) -> None:
    categories = _CategoryResolver(job.shop)
    with _open_import_file(job.excel_file) as excel:
        rows = import_files.read_product_rows(excel)
    ImportJob.objects.filter(pk=job.pk).update(total_rows=len(rows))
    with (
        _open_import_file(job.zip_file) as archive,
        import_files.ZipImages(archive) as images,
    ):
        for batch in _chunks(rows, IMPORT_BATCH_SIZE):
            _import_batch(job, batch, images, categories)


def _finish_import(
    job_id: int,
    failure_reason: str = "",
    *,
    from_statuses: Sequence[str] = (ImportJob.Status.PROCESSING,),
) -> bool:
    """Termine un import (COMPLETED, ou FAILED si `failure_reason`) et notifie la boutique.

    Sous verrou du job : un import deja termine n'est pas modifie (renvoie False).
    Notification IMPORT_COMPLETED (`job_id`, `success_count`, `error_count`) ou
    IMPORT_FAILED (`job_id`, `failure_reason`), dans la meme transaction.
    """
    with transaction.atomic():
        job = (
            ImportJob.objects.select_for_update(of=("self",))
            .select_related("shop__owner")
            .get(pk=job_id)
        )
        if job.status not in from_statuses:
            return False
        job.status = ImportJob.Status.FAILED if failure_reason else ImportJob.Status.COMPLETED
        job.failure_reason = failure_reason
        job.finished_at = timezone.now()
        job.save(update_fields=["status", "failure_reason", "finished_at"])
        if failure_reason:
            notify(
                job.shop.owner,
                NotificationType.IMPORT_FAILED,
                {"job_id": job.pk, "failure_reason": failure_reason},
            )
        else:
            notify(
                job.shop.owner,
                NotificationType.IMPORT_COMPLETED,
                {
                    "job_id": job.pk,
                    "success_count": job.success_count,
                    "error_count": job.error_count,
                },
            )
    logger.info(
        "Import %s %s : %s brouillon(s), %s ligne(s) en erreur",
        job.pk,
        job.status,
        job.success_count,
        job.error_count,
    )
    return True


def run_import_job(job_id: int) -> ImportJob | None:
    """Traite un import (tache `catalog.process_import_job`, RG-33 a RG-36).

    Idempotent : seul un job PENDING est pris en charge (passage atomique en
    PROCESSING) ; une seconde execution ne cree aucun doublon. Les lignes sont
    traitees par lots de 100 (_import_batch). Fin : COMPLETED avec la
    notification IMPORT_COMPLETED, ou FAILED avec IMPORT_FAILED si les
    fichiers sont illisibles ou si une erreur inattendue survient (journalisee ;
    les lots deja enregistres sont conserves et comptes).

    Renvoie le job relu, ou None s'il n'existe pas.
    """
    claimed = ImportJob.objects.filter(pk=job_id, status=ImportJob.Status.PENDING).update(
        status=ImportJob.Status.PROCESSING, started_at=timezone.now()
    )
    job = ImportJob.objects.select_related("shop").filter(pk=job_id).first()
    if job is None or not claimed:
        logger.info("Import %s ignore : inexistant ou deja pris en charge", job_id)
        return job
    try:
        _process_import_files(job)
    except import_files.ImportFileError:
        logger.warning("Import %s : fichiers illisibles au traitement", job_id)
        _finish_import(job_id, IMPORT_FAILURE_UNREADABLE)
    except Exception:
        logger.exception("Erreur inattendue pendant l'import %s", job_id)
        _finish_import(job_id, IMPORT_FAILURE_UNEXPECTED)
    else:
        _finish_import(job_id)
    job.refresh_from_db()
    return job


def fail_stale_import_jobs(now: datetime | None = None, shop: Shop | None = None) -> int:
    """Passe en FAILED les imports PENDING ou PROCESSING bloques depuis plus d'une heure.

    Une tache perdue (worker arrete, message jamais livre) ne doit pas bloquer la
    boutique, qui ne peut avoir qu'un import actif. La boutique recoit
    IMPORT_FAILED ; les lots deja enregistres sont conserves. Renvoie le nombre
    de jobs passes en FAILED.
    """
    now = now or timezone.now()
    threshold = now - IMPORT_STALE_AFTER
    jobs = ImportJob.objects.filter(status__in=ImportJob.ACTIVE_STATUSES).filter(
        Q(started_at__lt=threshold) | Q(started_at__isnull=True, created_at__lt=threshold)
    )
    if shop is not None:
        jobs = jobs.filter(shop=shop)
    failed = 0
    for job_id in jobs.values_list("pk", flat=True):
        if _finish_import(job_id, IMPORT_FAILURE_STALE, from_statuses=ImportJob.ACTIVE_STATUSES):
            failed += 1
    if failed:
        logger.warning("Imports interrompus passes en echec : %d", failed)
    return failed


def cleanup_import_files(now: datetime | None = None) -> int:
    """Supprime les fichiers d'import 7 jours apres la fin (tache quotidienne).

    Concerne les imports COMPLETED ou FAILED dont `finished_at` a plus de 7
    jours ; les colonnes `excel_file` et `zip_file` sont videes, ce qui rend la
    tache idempotente. Les imports bloques sont d'abord passes en FAILED.
    Renvoie le nombre d'imports nettoyes.
    """
    now = now or timezone.now()
    fail_stale_import_jobs(now=now)
    jobs = (
        ImportJob.objects.filter(
            status__in=(ImportJob.Status.COMPLETED, ImportJob.Status.FAILED),
            finished_at__lt=now - IMPORT_FILES_RETENTION,
        )
        .exclude(excel_file="", zip_file="")
        .only("pk", "excel_file", "zip_file")
    )
    cleaned = 0
    for job in jobs:
        _discard_files([file for file in (job.excel_file, job.zip_file) if file])
        ImportJob.objects.filter(pk=job.pk).update(excel_file="", zip_file="")
        cleaned += 1
    logger.info("Fichiers d'import supprimes pour %d import(s)", cleaned)
    return cleaned


# --- Liste 2 : lignes en erreur -----------------------------------------------------
def _revalidate_error_row(row: ImportErrorRow) -> tuple[list[dict[str, Any]], RowData]:
    """Recalcule les erreurs d'une ligne a partir de ses valeurs actuelles.

    Image : une image enregistree sur la ligne suffit. Sinon, une erreur
    constatee dans le ZIP (fichier absent, ambigu, invalide, trop gros) est
    conservee, car elle reste vraie tant qu'aucune image n'est envoyee ; a
    defaut, IMAGE_REQUIRED.
    """
    data = RowData(
        row_number=row.row_number,
        name_fr=row.name_fr,
        name_ar=row.name_ar,
        description_fr=row.description_fr,
        description_ar=row.description_ar,
        price_raw=row.price_raw,
        category_raw=row.category_raw,
        image_filename=row.image_filename,
    )
    errors = import_files.validate_row_fields(data)
    if not row.image:
        zip_errors = [
            error
            for error in row.errors or []
            if error.get("field") == "image"
            and error.get("code") in import_files.ZIP_IMAGE_ERROR_CODES
        ]
        errors += zip_errors or [row_error("image", RowErrorCode.IMAGE_REQUIRED)]
    return errors, data


def update_import_error_row(
    row: ImportErrorRow, data: dict[str, Any], image_file: File | None = None
) -> ImportErrorRow:
    """Corrige une ligne de la liste 2 puis la revalide (`errors` recalcule).

    Champs modifiables : noms, descriptions, `price_raw`, `category_raw` (sans
    espaces autour) et l'image. Une nouvelle image est traitee comme celle d'un
    produit (WebP + miniature) ; l'ancienne est supprimee apres la validation de
    la transaction, la nouvelle si l'operation echoue. Les limites (produits,
    categories) sont controlees a la publication, pas ici.

    Leve ValidationError (400, `image`) et FileTooLarge (413).
    """
    new_files: list[FieldFile] = []
    try:
        with transaction.atomic():
            row = ImportErrorRow.objects.select_for_update().get(pk=row.pk)
            for name, value in data.items():
                if name in IMPORT_ROW_TEXT_FIELDS:
                    setattr(row, name, (value or "").strip())
            if image_file is not None:
                image, thumbnail = _process_image(image_file)
                delete_file_on_commit(row.image)
                delete_file_on_commit(row.thumbnail)
                row.image.save(image.name, image, save=False)
                new_files.append(row.image)
                row.thumbnail.save(thumbnail.name, thumbnail, save=False)
                new_files.append(row.thumbnail)
            row.errors, _data = _revalidate_error_row(row)
            row.save()
    except BaseException:
        _discard_files(new_files)
        raise
    return row


def delete_import_error_row(row: ImportErrorRow) -> None:
    """Abandonne une ligne de la liste 2 ; ses images sont supprimees apres validation."""
    row_id = row.pk
    with transaction.atomic():
        delete_file_on_commit(row.image)
        delete_file_on_commit(row.thumbnail)
        row.delete()
    logger.info("Ligne d'import %s abandonnee", row_id)


def publish_import_error_rows(shop: Shop, ids: list[int] | None = None) -> dict[str, Any]:
    """« Publier cette collection » (RG-35, liste 2).

    Revalide les lignes de la boutique (`ids`, ou toutes ses lignes si `ids`
    est None, 1 000 au plus par appel, dans l'ordre import puis numero de
    ligne). Chaque ligne valide devient un produit PUBLIE (`source = IMPORT`,
    import d'origine, image de la ligne reprise sans copie) et quitte la liste ;
    les categories inconnues sont creees (RG-36). Une ligne invalide reste dans
    la liste avec ses erreurs mises a jour, comme une ligne valide qui depasse
    la limite de 5 000 produits ou de 100 categories.

    Un identifiant inexistant ou d'une autre boutique est ignore, sans
    distinction (aucune divulgation). Le tout se fait en une transaction, sous
    le verrou de la boutique. Renvoie `published_count`, `product_ids` et
    `remaining` (`id` + `errors` stockees).
    """
    now = timezone.now()
    with transaction.atomic():
        _lock_shop(shop)
        rows_query = (
            ImportErrorRow.objects.select_for_update()
            .filter(shop=shop)
            .order_by("job_id", "row_number", "id")
        )
        if ids is not None:
            rows_query = rows_query.filter(pk__in=ids)
        rows = list(rows_query[:IMPORT_ERRORS_PUBLISH_MAX])
        remaining_quota = _remaining_products(shop)
        categories = _CategoryResolver(shop)
        products, published_row_ids, still_invalid = [], [], []
        for row in rows:
            errors, data = _revalidate_error_row(row)
            category = None
            if not errors and remaining_quota <= 0:
                errors.append(row_error("product", RowErrorCode.PRODUCT_LIMIT_REACHED))
            if not errors:
                category, category_error = categories.resolve(data.category_raw)
                if category_error:
                    errors.append(category_error)
            if errors:
                row.errors = errors
                row.updated_at = now
                still_invalid.append(row)
                continue
            products.append(
                _new_product(
                    shop.pk,
                    data,
                    category,
                    image=row.image.name,
                    thumbnail=row.thumbnail.name,
                    status=Product.Status.PUBLISHED,
                    published_at=now,
                    import_job_id=row.job_id,
                )
            )
            published_row_ids.append(row.pk)
            remaining_quota -= 1
        Product.objects.bulk_create(products, batch_size=IMPORT_BATCH_SIZE)
        ImportErrorRow.objects.filter(pk__in=published_row_ids).delete()
        ImportErrorRow.objects.bulk_update(still_invalid, ["errors", "updated_at"])
    logger.info(
        "Boutique %s : %s ligne(s) d'import publiee(s), %s restante(s)",
        shop.pk,
        len(products),
        len(still_invalid),
    )
    return {
        "published_count": len(products),
        "product_ids": [product.pk for product in products],
        "remaining": [{"id": row.pk, "errors": row.errors} for row in still_invalid],
    }
