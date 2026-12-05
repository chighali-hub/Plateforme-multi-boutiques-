"""Tableau de bord de la boutique : revenu du mois (RG-50), expiration, compteurs.

Voir 03-reference-api.md section 8 et 06-strategie-de-tests.md section 5 (phase 8).
"""

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.catalog.tests.factories import ImportErrorRowFactory, ImportJobFactory, ProductFactory
from apps.core.models import PlatformSettings
from apps.orders.tests.factories import OrderFactory

pytestmark = pytest.mark.django_db

URL = "/api/v1/shop/dashboard/"
NKC = ZoneInfo("Africa/Nouakchott")
NOW = datetime(2026, 12, 5, 10, 0, tzinfo=NKC)


def delivered(shop, at: datetime, total: int = 6000, paid: int = 1800):
    return OrderFactory(
        shop=shop,
        status="DELIVERED",
        total_amount=total,
        amount_paid=paid,
        deposit_required=paid,
        confirmed_at=at,
        delivered_at=at,
    )


@pytest.fixture
def frozen(freeze_now):
    return freeze_now(NOW)


@pytest.fixture
def client_shop(shop_client, frozen):
    shop = shop_client.shop
    shop.expires_at = NOW + timedelta(days=15)
    shop.save()
    return shop_client


def get(client, **params):
    response = client.get(URL, params)
    assert response.status_code == 200, response.json()
    return response.json()


# --- Revenu du mois (RG-50) -------------------------------------------------------
def test_revenue_counts_only_delivered_orders_of_the_month_by_total(client_shop):
    shop = client_shop.shop
    delivered(shop, datetime(2026, 12, 2, 9, 0, tzinfo=NKC), total=6000, paid=1800)
    delivered(shop, datetime(2026, 12, 4, 18, 0, tzinfo=NKC), total=4000, paid=4000)
    OrderFactory(shop=shop, status="SUBMITTED", total_amount=9999)
    OrderFactory(shop=shop, status="CONFIRMED", total_amount=8888)
    OrderFactory(
        shop=shop,
        status="REJECTED",
        total_amount=7777,
        rejection_reason="Capture invalide.",
        rejected_at=NOW,
    )
    delivered(shop, datetime(2026, 11, 30, 12, 0, tzinfo=NKC), total=1500)

    revenue = get(client_shop)["revenue"]

    # Le total de la commande compte, pas l'acompte verse au depart.
    assert revenue["month"] == "2026-12"
    assert (revenue["amount"], revenue["delivered_orders"]) == (10_000, 2)
    assert revenue["previous_month_amount"] == 1500


def test_month_boundaries_follow_nouakchott_time(client_shop):
    shop = client_shop.shop
    delivered(shop, datetime(2026, 11, 30, 23, 30, tzinfo=NKC), total=1000)
    delivered(shop, datetime(2026, 12, 1, 0, 10, tzinfo=NKC), total=2000)

    december = get(client_shop)["revenue"]
    november = get(client_shop, month="2026-11")["revenue"]

    assert december["amount"] == 2000
    assert november["amount"] == 1000
    assert december["previous_month_amount"] == 1000


def test_daily_revenue_has_one_entry_per_day_until_today(client_shop):
    shop = client_shop.shop
    delivered(shop, datetime(2026, 12, 2, 9, 0, tzinfo=NKC), total=6000)
    delivered(shop, datetime(2026, 12, 2, 20, 0, tzinfo=NKC), total=1000)

    daily = get(client_shop)["revenue"]["daily"]

    assert [day["date"] for day in daily] == [f"2026-12-0{day}" for day in range(1, 6)]
    assert [day["amount"] for day in daily] == [0, 7000, 0, 0, 0]


def test_past_month_has_every_day(client_shop):
    daily = get(client_shop, month="2026-02")["revenue"]["daily"]

    assert len(daily) == 28
    assert daily[-1]["date"] == "2026-02-28"


def test_january_previous_month_is_december_of_previous_year(client_shop):
    delivered(client_shop.shop, datetime(2025, 12, 31, 12, 0, tzinfo=NKC), total=3000)

    revenue = get(client_shop, month="2026-01")["revenue"]

    assert revenue["previous_month_amount"] == 3000


def test_revenue_ignores_other_shops(client_shop, other_shop_client):
    delivered(other_shop_client.shop, datetime(2026, 12, 2, 9, 0, tzinfo=NKC))

    assert get(client_shop)["revenue"]["amount"] == 0


@pytest.mark.parametrize("month", ["2026-13", "12-2026", "2026/11", "abcd-ef", "1999-01"])
def test_invalid_month_returns_400(client_shop, month):
    response = client_shop.get(URL, {"month": month})

    assert response.status_code == 400
    assert "month" in response.json()["error"]["details"]


def test_future_month_returns_400(client_shop):
    response = client_shop.get(URL, {"month": "2027-01"})

    assert response.status_code == 400
    assert "month" in response.json()["error"]["details"]


def test_delivering_an_order_adds_its_total_to_the_month(client_shop):
    order = OrderFactory(
        shop=client_shop.shop, status="CONFIRMED", confirmed_at=NOW, total_amount=6000
    )

    client_shop.post(f"/api/v1/shop/orders/{order.id}/deliver/")

    assert get(client_shop)["revenue"]["amount"] == 6000


# --- Carte d'expiration -----------------------------------------------------------
@pytest.mark.parametrize(
    "days, level",
    [(30, "OK"), (8, "OK"), (7, "WARNING"), (4, "WARNING"), (3, "DANGER"), (1, "DANGER")],
)
def test_subscription_level(client_shop, days, level):
    shop = client_shop.shop
    shop.expires_at = NOW + timedelta(days=days)
    shop.save()

    subscription = get(client_shop)["subscription"]

    assert (subscription["days_left"], subscription["level"]) == (days, level)
    assert subscription["expires_at"].startswith(f"{(NOW + timedelta(days=days)):%Y-%m-%d}")


def test_subscription_whatsapp_link_contacts_the_admin(client_shop):
    settings_row = PlatformSettings.load()
    settings_row.admin_whatsapp = "22334455"
    settings_row.save()

    url = get(client_shop)["subscription"]["whatsapp_url"]

    assert url.startswith("https://wa.me/22222334455?text=")


def test_subscription_whatsapp_link_empty_without_admin_number(client_shop):
    settings_row = PlatformSettings.load()
    settings_row.admin_whatsapp = ""
    settings_row.save()

    assert get(client_shop)["subscription"]["whatsapp_url"] == ""


# --- Compteurs --------------------------------------------------------------------
def test_counters_of_orders_to_process_and_catalog(client_shop, other_shop_client):
    shop = client_shop.shop
    OrderFactory.create_batch(3, shop=shop, status="SUBMITTED")
    OrderFactory.create_batch(2, shop=shop, status="CONFIRMED", confirmed_at=NOW)
    OrderFactory(shop=other_shop_client.shop, status="SUBMITTED")
    ProductFactory.create_batch(4, shop=shop)
    ProductFactory(shop=shop, is_available=False)
    ProductFactory.create_batch(2, shop=shop, status="DRAFT")
    job = ImportJobFactory(shop=shop, status="COMPLETED")
    ImportErrorRowFactory.create_batch(5, job=job, shop=shop)

    body = get(client_shop)

    assert body["orders"] == {"submitted": 3, "confirmed": 2}
    assert body["products"] == {"published": 5, "draft": 2, "import_errors": 5}


def test_dashboard_query_count_is_small_and_constant(client_shop):
    def count() -> int:
        with CaptureQueriesContext(connection) as context:
            get(client_shop)
        return len(context)

    count()  # met en cache les parametres de la plateforme
    with_none = count()
    for day in range(1, 5):
        delivered(client_shop.shop, datetime(2026, 12, day, 9, 0, tzinfo=NKC))

    assert count() == with_none <= 8


def test_blank_month_means_current_month(client_shop):
    assert get(client_shop, month="")["revenue"]["month"] == "2026-12"
