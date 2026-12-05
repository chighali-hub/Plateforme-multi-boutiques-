"""Donnees de demonstration pour le front et la recette manuelle.

    python manage.py seed_demo --shops 50 --products 30

Cree un administrateur `admin@demo.local`, des boutiques actives realistes
(noms et descriptions FR/AR, design, banques, categories, produits avec images
generees), quelques commandes, ainsi que deux boutiques en attente et une
refusee pour le dashboard admin. Voir 06-strategie-de-tests.md section 6.

Reproductible et relancable : une boutique dont l'e-mail existe deja est
ignoree. Reservee au developpement (DEBUG=1), sauf --force.
"""

import time
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.catalog.services import create_product_from_data
from apps.core.images import process_logo, sanitize_private_image
from apps.core.models import PlatformSettings
from apps.core.seeding import (
    COLORS,
    DEMO_DOMAIN,
    THEME_COLORS,
    ensure_local_only,
    image_file,
    rng,
    round_price,
    shop_name,
)
from apps.orders.models import Order, OrderItem
from apps.orders.pricing import compute_deposit
from apps.shops.models import BankAccount, Shop, ThemeTemplate

ADMIN_EMAIL = f"admin@{DEMO_DOMAIN}"
DEMO_ADMIN_PASSWORD = "DemoAdmin-2026"
DEMO_SHOP_PASSWORD = "DemoBoutique-2026"
ORDER_STATUSES = (
    Order.Status.SUBMITTED,
    Order.Status.CONFIRMED,
    Order.Status.DELIVERED,
    Order.Status.REJECTED,
)
CUSTOMERS = ("Mohamed Salem", "Mariem Ahmed", "Sidi Cheikh", "Khadijetou Ba", "Ahmed Vall")


def demo_email(prefix: str, index: int) -> str:
    return f"{prefix}{index + 1}@{DEMO_DOMAIN}"


def demo_phone(seed: int) -> str:
    """Numero mauritanien valide (8 chiffres, commence par 2, 3 ou 4)."""
    return f"{2 + seed % 3}{seed % 10_000_000:07d}"


class Command(BaseCommand):
    help = "Cree des donnees de demonstration (boutiques, produits, commandes)."

    def add_arguments(self, parser):
        parser.add_argument("--shops", type=int, default=50, help="Boutiques actives (50).")
        parser.add_argument("--products", type=int, default=30, help="Produits par boutique.")
        parser.add_argument("--orders", type=int, default=4, help="Commandes par boutique.")
        parser.add_argument(
            "--force", action="store_true", help="Autoriser l'execution avec DEBUG=0."
        )

    def handle(self, *args, shops: int, products: int, orders: int, force: bool, **options):
        ensure_local_only(force)
        started = time.monotonic()
        self.random = rng()
        self.themes = list(ThemeTemplate.objects.filter(is_active=True).order_by("sort_order"))
        self.deposit_percent = PlatformSettings.load().deposit_percent
        self._ensure_admin()

        created = skipped = 0
        for index in range(shops):
            email = demo_email("boutique", index)
            if User.objects.filter(email=email).exists():
                skipped += 1
                continue
            with transaction.atomic():
                shop, domain = self._create_shop(index, email, state="ACTIVE")
                self._create_catalog(shop, domain, products)
                self._create_orders(shop, orders)
            created += 1
            self.stdout.write(f"  {shop.name} ({shop.slug})")
        for index, state in enumerate(("PENDING", "PENDING", "REJECTED")):
            email = demo_email("attente" if state == "PENDING" else "refusee", index)
            if not User.objects.filter(email=email).exists():
                with transaction.atomic():
                    self._create_shop(shops + index, email, state=state)

        elapsed = time.monotonic() - started
        self.stdout.write(
            self.style.SUCCESS(
                f"{created} boutique(s) creee(s), {skipped} deja presente(s), en {elapsed:.1f} s."
            )
        )
        self.stdout.write(f"Administrateur : {ADMIN_EMAIL} / {DEMO_ADMIN_PASSWORD}")
        self.stdout.write(f"Boutiques : {demo_email('boutique', 0)} ... / {DEMO_SHOP_PASSWORD}")

    # --- Comptes ----------------------------------------------------------------
    def _ensure_admin(self) -> None:
        if not User.objects.filter(email=ADMIN_EMAIL).exists():
            User.objects.create_user(
                email=ADMIN_EMAIL,
                password=DEMO_ADMIN_PASSWORD,
                role=User.Role.ADMIN,
                is_email_verified=True,
            )

    def _create_shop(self, index: int, email: str, state: str):
        name, domain = shop_name(index)
        now = timezone.now()
        primary, accent = THEME_COLORS[index % len(THEME_COLORS)]
        color = COLORS[index % len(COLORS)][2]
        owner = User.objects.create_user(
            email=email, password=DEMO_SHOP_PASSWORD, role=User.Role.SHOP, is_email_verified=True
        )
        shop = Shop(
            owner=owner,
            name=name,
            description_fr=domain.description_fr,
            description_ar=domain.description_ar,
            address="Tevragh Zeina, Nouakchott",
            phone=demo_phone(36_000_000 + index),
            whatsapp=demo_phone(36_000_000 + index),
            owner_full_name=f"Proprietaire {index + 1}",
            theme=self.themes[index % len(self.themes)] if self.themes else None,
            primary_color=primary,
            accent_color=accent,
            onboarding_step=Shop.OnboardingStep.COMPLETED,
            terms_accepted_at=now,
            submitted_at=now,
        )
        if state == "ACTIVE":
            approved_at = now - timedelta(days=self.random.randint(0, 25))
            shop.status = Shop.Status.APPROVED
            shop.approved_at = approved_at
            shop.expires_at = approved_at + timedelta(days=30)
        elif state == "REJECTED":
            shop.status = Shop.Status.REJECTED
            shop.rejected_at = now
            shop.rejection_reason = "Votre carte d'identité n'est pas lisible."
        shop.logo.save("logo.webp", process_logo(image_file(color, 300, name[:12])), save=False)
        for side in ("id_card_front", "id_card_back"):
            card = sanitize_private_image(image_file((210, 210, 200), 400, "CNI"))
            getattr(shop, side).save(card.name, card, save=False)
        shop.save()
        if state == "ACTIVE":
            BankAccount.objects.create(shop=shop, bank_name="Bankily", payment_code=shop.phone)
            BankAccount.objects.create(
                shop=shop, bank_name="Sedad", payment_code=demo_phone(44_000_000 + index)
            )
        return shop, domain

    # --- Catalogue --------------------------------------------------------------
    def _create_catalog(self, shop: Shop, domain, count: int) -> None:
        categories = [
            Category.objects.create(shop=shop, name_fr=fr, name_ar=ar, sort_order=position)
            for position, (fr, ar) in enumerate(domain.categories)
        ]
        low, high = domain.price_range
        for index in range(count):
            kind = index % len(domain.products)
            base_fr, base_ar = domain.products[kind]
            color_fr, color_ar, rgb = COLORS[(index // len(domain.products)) % len(COLORS)]
            serial = index // (len(domain.products) * len(COLORS))
            suffix = f" {serial + 1}" if serial else ""
            name_fr = f"{base_fr} {color_fr}{suffix}"
            data = {
                "name_fr": name_fr,
                "name_ar": f"{base_ar} {color_ar}{suffix}",
                "description_fr": f"{base_fr} {color_fr} de qualité, idéal pour toutes les "
                "occasions.",
                "description_ar": f"{base_ar} {color_ar} بجودة عالية لكل المناسبات.",
                "price": round_price(self.random.randint(low, high)),
                "category": categories[kind % len(categories)],
                # Quelques brouillons et produits indisponibles, pour des listes realistes.
                "status": Product.Status.DRAFT if index % 10 == 9 else Product.Status.PUBLISHED,
                "is_available": index % 15 != 14,
            }
            create_product_from_data(shop, data, image_file(rgb, 600, name_fr[:18]))

    # --- Commandes --------------------------------------------------------------
    def _create_orders(self, shop: Shop, count: int) -> None:
        visible = list(
            Product.objects.filter(shop=shop, status=Product.Status.PUBLISHED, is_available=True)[
                :10
            ]
        )
        if not visible:
            return
        now = timezone.now()
        bank = shop.bank_accounts.order_by("id").first()
        for index in range(count):
            status = ORDER_STATUSES[index % len(ORDER_STATUSES)]
            chosen = self.random.sample(visible, k=min(len(visible), 1 + index % 2))
            lines = [(product, 1 + self.random.randint(0, 2)) for product in chosen]
            total = sum(product.price * quantity for product, quantity in lines)
            deposit = compute_deposit(total, self.deposit_percent)
            proof = sanitize_private_image(image_file((240, 240, 240), 400, "RECU"))
            order = Order(
                reference=f"TMP-{shop.pk}-{index}",
                shop=shop,
                customer_name=CUSTOMERS[index % len(CUSTOMERS)],
                customer_phone=demo_phone(46_000_000 + shop.pk * 10 + index),
                bank_account=bank,
                bank_name_snapshot=bank.bank_name if bank else "",
                total_amount=total,
                deposit_percent=self.deposit_percent,
                deposit_required=deposit,
                amount_paid=deposit,
                status=status,
            )
            if status in (Order.Status.CONFIRMED, Order.Status.DELIVERED):
                order.confirmed_at = now - timedelta(days=2)
            if status == Order.Status.DELIVERED:
                order.delivered_at = now - timedelta(days=self.random.randint(0, 20))
            if status == Order.Status.REJECTED:
                order.rejected_at = now
                order.rejection_reason = "Capture invalide : aucun virement reçu."
            order.payment_proof.save(proof.name, proof, save=False)
            order.save()
            order.reference = f"CMD-{order.created_at:%Y}-{order.pk:06d}"
            order.save(update_fields=["reference"])
            OrderItem.objects.bulk_create(
                OrderItem(
                    order=order,
                    product=product,
                    product_name_fr=product.name_fr,
                    product_name_ar=product.name_ar,
                    product_thumbnail=product.thumbnail.name,
                    unit_price=product.price,
                    quantity=quantity,
                    line_total=product.price * quantity,
                )
                for product, quantity in lines
            )
