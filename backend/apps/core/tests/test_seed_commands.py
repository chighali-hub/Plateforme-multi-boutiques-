"""Commandes seed_demo et seed_load (06-strategie-de-tests.md section 6)."""

from io import StringIO

import pytest
from django.core.files.storage import default_storage
from django.core.management import call_command
from django.core.management.base import CommandError

from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.orders.models import Order
from apps.shops.models import Shop

pytestmark = pytest.mark.django_db


def run(command: str, *args) -> str:
    out = StringIO()
    call_command(command, *args, stdout=out)
    return out.getvalue()


@pytest.mark.parametrize("command", ["seed_demo", "seed_load"])
def test_seed_commands_refuse_to_run_without_debug(settings, command):
    settings.DEBUG = False

    with pytest.raises(CommandError, match="DEBUG=1"):
        run(command)


# --- seed_demo --------------------------------------------------------------------
def test_seed_demo_creates_visible_shops_catalog_and_orders(settings, api_client):
    settings.DEBUG = True

    output = run("seed_demo", "--shops", "2", "--products", "12", "--orders", "4")

    assert "2 boutique(s) creee(s)" in output
    assert User.objects.filter(email="admin@demo.local", role="ADMIN").exists()
    assert Shop.objects.publicly_visible().count() == 2
    shop = Shop.objects.get(owner__email="boutique1@demo.local")
    assert shop.name == "Aïcha Mode"
    assert shop.description_ar and shop.theme is not None
    assert shop.bank_accounts.count() == 2
    assert Category.objects.filter(shop=shop).count() == 3
    products = Product.objects.filter(shop=shop)
    assert products.count() == 12
    assert products.filter(status="DRAFT").count() == 1
    assert all(default_storage.exists(product.image.name) for product in products)
    orders = Order.objects.filter(shop=shop)
    assert sorted(orders.values_list("status", flat=True)) == [
        "CONFIRMED",
        "DELIVERED",
        "REJECTED",
        "SUBMITTED",
    ]
    assert all(order.reference.startswith("CMD-") for order in orders)
    assert all(order.items.exists() for order in orders)
    # Boutiques pour le dashboard admin : deux en attente, une refusee, invisibles.
    assert Shop.objects.filter(status="PENDING").count() == 2
    assert Shop.objects.filter(status="REJECTED").count() == 1
    # Les donnees sont utilisables par l'API publique.
    assert api_client.get("/api/v1/public/shops/", {"search": "melhfa"}).json()["count"] == 1


def test_seed_demo_can_be_run_twice_without_duplicates(settings):
    settings.DEBUG = True
    run("seed_demo", "--shops", "1", "--products", "2", "--orders", "1")

    output = run("seed_demo", "--shops", "2", "--products", "2", "--orders", "1")

    assert "1 boutique(s) creee(s), 1 deja presente(s)" in output
    assert Shop.objects.filter(owner__email__startswith="boutique").count() == 2
    assert User.objects.filter(email="admin@demo.local").count() == 1


# --- seed_load --------------------------------------------------------------------
def test_seed_load_creates_searchable_shops_and_products(settings, api_client):
    settings.DEBUG = True

    output = run("seed_load", "--shops", "6", "--products-per-shop", "7", "--batch-size", "10")

    assert "6 boutiques et 42 produits" in output
    assert Shop.objects.publicly_visible().count() == 6
    product = Product.objects.first()
    assert product.search_text_fr and product.search_text_ar
    assert default_storage.exists(product.image.name)
    response = api_client.get("/api/v1/public/shops/", {"search": "telefone"})
    assert response.json()["count"] == 1


def test_seed_load_appends_after_previous_runs(settings):
    settings.DEBUG = True
    run("seed_load", "--shops", "2", "--products-per-shop", "1")

    run("seed_load", "--shops", "2", "--products-per-shop", "1")

    assert set(Shop.objects.values_list("slug", flat=True)) == {
        "load-0",
        "load-1",
        "load-2",
        "load-3",
    }


def test_seed_load_measure_reports_percentiles(settings):
    settings.DEBUG = True
    run("seed_load", "--shops", "5", "--products-per-shop", "5")

    output = run("seed_load", "--measure", "--runs", "2")

    assert "Boutiques visibles : 5" in output
    assert "« melehfa » (fr)" in output and "« عطر » (ar)" in output
    assert "Recherche de produits" in output
    assert "p95 global" in output
