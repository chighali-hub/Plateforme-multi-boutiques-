"""Jeu de donnees de charge et mesure des temps de recherche (local uniquement).

    python manage.py seed_load --shops 10000 --products-per-shop 5000
    python manage.py seed_load --measure

Voir 06-strategie-de-tests.md section 6 et 05-aspects-transversaux.md section 6
(objectif : 95 % des recherches en moins de 300 ms). Les lignes sont inserees
par lots (`bulk_create`) ; tous les produits partagent la meme image et toutes
les boutiques le meme logo, pour ne pas ecrire des millions de fichiers. Les
comptes utilisent le domaine `load.local`. Les executions successives ajoutent
des boutiques a la suite des precedentes. Pour repartir de zero :
`docker compose down -v`. Reservee au developpement (DEBUG=1), sauf --force.
"""

import statistics
import time
from datetime import timedelta

from django.contrib.auth.hashers import make_password
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.catalog.models import Product, product_search_texts
from apps.catalog.selectors import get_public_products, visible_products_count
from apps.core.images import process_logo, process_product_image
from apps.core.search import filter_by_words, parse_search, product_relevance
from apps.core.seeding import (
    COLORS,
    DOMAINS,
    LOAD_DOMAIN,
    ensure_local_only,
    image_file,
    rng,
    round_price,
    shop_name,
)
from apps.core.storage import private_storage
from apps.shops.models import BankAccount, Shop
from apps.shops.selectors import get_public_shops

LOAD_PASSWORD = "LoadBoutique-2026"
LOGO_PATH = "seed/load-logo.webp"
PRODUCT_IMAGE_PATH = "seed/load-product.webp"
PRODUCT_THUMBNAIL_PATH = "seed/load-product-thumb.webp"
ID_CARD_PATH = "seed/load-id-card.jpg"
TARGET_MS = 300

SHOP_QUERIES = (
    ("melehfa", "fr"),
    ("telefone", "fr"),
    ("acesoire", "fr"),
    ("aicha mode", "fr"),
    ("mel", "fr"),
    ("dattes miel", "fr"),
    ("voiture", "fr"),
    ("ملحفة", "ar"),
    ("عطر", "ar"),
    ("تمور", "ar"),
    ("", "fr"),
)
PRODUCT_QUERIES = (("melhfa", "fr"), ("voile bleu", "fr"), ("عطر", "ar"), ("", "fr"))


class Command(BaseCommand):
    help = "Cree un jeu de donnees de charge et/ou mesure les temps de recherche."

    def add_arguments(self, parser):
        parser.add_argument("--shops", type=int, default=10_000)
        parser.add_argument("--products-per-shop", type=int, default=5000)
        parser.add_argument("--batch-size", type=int, default=5000)
        parser.add_argument(
            "--measure", action="store_true", help="Mesurer les recherches, sans rien creer."
        )
        parser.add_argument("--runs", type=int, default=20, help="Repetitions par requete.")
        parser.add_argument("--force", action="store_true")

    def handle(self, *args, **options):
        ensure_local_only(options["force"])
        if options["measure"]:
            self._measure(options["runs"])
            return
        self._create(options["shops"], options["products_per_shop"], options["batch_size"])

    # --- Creation ---------------------------------------------------------------
    def _shared_files(self) -> None:
        """Logo, image produit et carte d'identite partages, ecrits une seule fois."""
        if not default_storage.exists(LOGO_PATH):
            default_storage.save(LOGO_PATH, process_logo(image_file((124, 45, 91), 300)))
        if not default_storage.exists(PRODUCT_IMAGE_PATH):
            processed = process_product_image(image_file((30, 64, 175), 600))
            default_storage.save(PRODUCT_IMAGE_PATH, processed.image)
            default_storage.save(PRODUCT_THUMBNAIL_PATH, processed.thumbnail)
        storage = private_storage()
        if not storage.exists(ID_CARD_PATH):
            storage.save(ID_CARD_PATH, ContentFile(image_file((210, 210, 200), 200).read()))

    def _create(self, shop_count: int, per_shop: int, batch_size: int) -> None:
        started = time.monotonic()
        self._shared_files()
        random = rng()
        password = make_password(LOAD_PASSWORD)
        first = User.objects.filter(email__endswith=f"@{LOAD_DOMAIN}").count()
        now = timezone.now()
        products_created = 0
        shops_per_batch = max(1, min(1000, batch_size // max(per_shop, 1) or 1))

        for start in range(first, first + shop_count, shops_per_batch):
            indexes = range(start, min(start + shops_per_batch, first + shop_count))
            with transaction.atomic():
                users = User.objects.bulk_create(
                    User(
                        email=f"load-{index}@{LOAD_DOMAIN}",
                        password=password,
                        role=User.Role.SHOP,
                        is_email_verified=True,
                    )
                    for index in indexes
                )
                shops = []
                for user, index in zip(users, indexes, strict=True):
                    name, domain = shop_name(index)
                    shop = Shop(
                        owner=user,
                        name=f"{name} {index}",
                        slug=f"load-{index}",
                        logo=LOGO_PATH,
                        description_fr=domain.description_fr,
                        description_ar=domain.description_ar,
                        address="Nouakchott",
                        phone=f"3{index % 10_000_000:07d}",
                        whatsapp=f"3{index % 10_000_000:07d}",
                        owner_full_name=f"Proprietaire {index}",
                        id_card_front=ID_CARD_PATH,
                        id_card_back=ID_CARD_PATH,
                        onboarding_step=Shop.OnboardingStep.COMPLETED,
                        status=Shop.Status.APPROVED,
                        approved_at=now - timedelta(minutes=index),
                        expires_at=now + timedelta(days=365),
                    )
                    shop.refresh_search_fields()
                    shops.append(shop)
                Shop.objects.bulk_create(shops)
                BankAccount.objects.bulk_create(
                    BankAccount(shop=shop, bank_name="Bankily", payment_code=shop.phone)
                    for shop in shops
                )
            for shop in shops:
                products_created += self._create_products(shop, per_shop, batch_size, random)
            done = indexes.stop - first
            self.stdout.write(
                f"  {done}/{shop_count} boutiques, {products_created} produits "
                f"({time.monotonic() - started:.0f} s)"
            )
        self.stdout.write(
            self.style.SUCCESS(
                f"{shop_count} boutiques et {products_created} produits crees en "
                f"{time.monotonic() - started:.0f} s."
            )
        )

    def _create_products(self, shop: Shop, count: int, batch_size: int, random) -> int:
        domain = DOMAINS[[d.description_fr for d in DOMAINS].index(shop.description_fr)]
        low, high = domain.price_range
        now = timezone.now()
        batch: list[Product] = []
        for index in range(count):
            base_fr, base_ar = domain.products[index % len(domain.products)]
            color_fr, color_ar, _rgb = COLORS[random.randrange(len(COLORS))]
            name_fr, name_ar = f"{base_fr} {color_fr} {index}", f"{base_ar} {color_ar} {index}"
            description_fr = f"{base_fr} {color_fr} de qualité."
            description_ar = f"{base_ar} {color_ar} بجودة عالية."
            text_fr, text_ar = product_search_texts(
                name_fr, name_ar, description_fr, description_ar
            )
            batch.append(
                Product(
                    shop=shop,
                    name_fr=name_fr,
                    name_ar=name_ar,
                    description_fr=description_fr,
                    description_ar=description_ar,
                    price=round_price(random.randint(low, high)),
                    image=PRODUCT_IMAGE_PATH,
                    thumbnail=PRODUCT_THUMBNAIL_PATH,
                    search_text_fr=text_fr,
                    search_text_ar=text_ar,
                    published_at=now,
                )
            )
            if len(batch) >= batch_size:
                Product.objects.bulk_create(batch)
                batch = []
        if batch:
            Product.objects.bulk_create(batch)
        return count

    # --- Mesure -----------------------------------------------------------------
    def _time(self, runs: int, evaluate) -> tuple[list[float], int]:
        timings, results = [], 0
        for _ in range(runs):
            started = time.perf_counter()
            results = evaluate()
            timings.append((time.perf_counter() - started) * 1000)
        return timings, results

    def _report(self, label: str, timings: list[float], results: int) -> None:
        ordered = sorted(timings)
        p95 = ordered[max(0, int(len(ordered) * 0.95) - 1)]
        self.stdout.write(
            f"  {label:<32} {results:>7} res.  p50 {statistics.median(ordered):7.1f} ms  "
            f"p95 {p95:7.1f} ms  max {ordered[-1]:7.1f} ms"
        )

    def _measure(self, runs: int) -> None:
        """Requete de la premiere page (24) + comptage, comme la vue paginee."""
        visible = Shop.objects.publicly_visible().count()
        self.stdout.write(f"Boutiques visibles : {visible}")
        all_timings: list[float] = []

        self.stdout.write("Recherche de boutiques (GET /public/shops/) :")
        for text, lang in SHOP_QUERIES:

            def shops(text=text, lang=lang):
                queryset = get_public_shops(lang, parse_search(text))
                list(queryset[:24])
                return queryset.count()

            timings, results = self._time(runs, shops)
            all_timings += timings
            self._report(f"« {text} » ({lang})" if text else "(sans recherche)", timings, results)

        # Cas le plus lourd : la boutique qui a le plus de produits visibles.
        shop = (
            Shop.objects.publicly_visible()
            .annotate(visible=visible_products_count())
            .order_by("-visible", "id")
            .first()
        )
        if shop is not None:
            total = get_public_products(shop).count()
            self.stdout.write(f"Recherche de produits dans « {shop.name} » ({total} produits) :")
            for text, lang in PRODUCT_QUERIES:

                def products(text=text, lang=lang):
                    queryset = get_public_products(shop)
                    query = parse_search(text)
                    if query:
                        field = f"search_text_{lang}"
                        queryset = (
                            filter_by_words(queryset, field, query)
                            .annotate(relevance=product_relevance(query, field))
                            .order_by("-relevance", "-published_at", "-id")
                        )
                    list(queryset[:24])
                    return queryset.count()

                timings, results = self._time(runs, products)
                all_timings += timings
                label = f"« {text} » ({lang})" if text else "(sans recherche)"
                self._report(label, timings, results)

        ordered = sorted(all_timings)
        p95 = ordered[max(0, int(len(ordered) * 0.95) - 1)] if ordered else 0.0
        verdict = self.style.SUCCESS if p95 < TARGET_MS else self.style.WARNING
        self.stdout.write(verdict(f"p95 global : {p95:.1f} ms (objectif < {TARGET_MS} ms)"))
