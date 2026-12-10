"""Suivi des commandes par le client sans compte (RG-49, 03-reference-api.md section 10)."""

import pytest
from django.utils import timezone

from apps.orders import views
from apps.orders.tests.factories import OrderFactory
from apps.shops.tests.factories import ShopFactory

pytestmark = pytest.mark.django_db

TRACK_URL = "/api/v1/public/orders/track/"


def track(client, phone, references, **extra):
    return client.post(
        TRACK_URL, {"customer_phone": phone, "references": references}, format="json", **extra
    )


@pytest.fixture
def order():
    shop = ShopFactory(active=True, name="Aïcha Mode", phone="36123456", whatsapp="36123456")
    return OrderFactory(
        shop=shop, reference="CMD-2026-000042", customer_phone="36998877", amount_paid=1800
    )


def test_track_returns_order_with_shop_contact(api_client, order):
    response = track(api_client, "36998877", ["CMD-2026-000042"])

    assert response.status_code == 200
    [result] = response.json()["results"]
    assert set(result) == {
        "reference",
        "status",
        "rejection_reason",
        "total_amount",
        "amount_paid",
        "created_at",
        "updated_at",
        "shop",
    }
    assert (result["reference"], result["status"], result["total_amount"]) == (
        "CMD-2026-000042",
        "SUBMITTED",
        6000,
    )
    assert result["shop"] == {
        "name": "Aïcha Mode",
        "slug": order.shop.slug,
        "phone": "36123456",
        "whatsapp_url": "https://wa.me/22236123456",
    }
    assert "customer_name" not in result and "payment_proof" not in result


def test_rejected_order_shows_its_reason(api_client, order):
    """README scenario P4 : le client voit le refus et son motif."""
    order.status = "REJECTED"
    order.rejection_reason = "Capture invalide : aucun virement reçu."
    order.rejected_at = timezone.now()
    order.save()

    result = track(api_client, "36998877", ["CMD-2026-000042"]).json()["results"][0]

    assert result["status"] == "REJECTED"
    assert result["rejection_reason"] == "Capture invalide : aucun virement reçu."


def test_wrong_phone_or_unknown_reference_is_simply_absent(api_client, order):
    assert track(api_client, "36000000", ["CMD-2026-000042"]).json() == {"results": []}
    assert track(api_client, "36998877", ["CMD-2026-999999"]).json() == {"results": []}


def test_results_follow_requested_order_and_ignore_others(api_client, order):
    second = OrderFactory(reference="CMD-2026-000051", customer_phone="36998877")
    OrderFactory(reference="CMD-2026-000060", customer_phone="36998877")

    response = track(api_client, "36998877", ["CMD-2026-000051", "inconnue", "CMD-2026-000042"])

    assert [item["reference"] for item in response.json()["results"]] == [
        second.reference,
        order.reference,
    ]


def test_references_and_phone_are_normalized(api_client, order):
    response = track(api_client, "+222 36 99 88 77", [" cmd-2026-000042 ", "CMD-2026-000042"])

    assert [item["reference"] for item in response.json()["results"]] == ["CMD-2026-000042"]


def test_orders_of_expired_shop_remain_trackable(api_client, order):
    order.shop.expires_at = timezone.now() - timezone.timedelta(days=1)
    order.shop.save()

    assert len(track(api_client, "36998877", ["CMD-2026-000042"]).json()["results"]) == 1


@pytest.mark.parametrize(
    "phone, references, field",
    [
        ("36998877", [], "references"),
        ("36998877", [f"CMD-2026-{index:06d}" for index in range(21)], "references"),
        ("36998877", ["X" * 21], "references"),
        ("12345678", ["CMD-2026-000042"], "customer_phone"),
        (None, ["CMD-2026-000042"], "customer_phone"),
    ],
)
def test_invalid_tracking_request_returns_400(api_client, phone, references, field):
    payload = {"references": references}
    if phone is not None:
        payload["customer_phone"] = phone

    response = api_client.post(TRACK_URL, payload, format="json")

    assert response.status_code == 400
    assert field in response.json()["error"]["details"]


def test_twenty_references_are_accepted(api_client, order):
    references = ["CMD-2026-000042"] + [f"CMD-2026-{index:06d}" for index in range(100, 119)]

    assert track(api_client, "36998877", references).status_code == 200


def test_track_needs_no_account_and_declares_its_rate_limit(api_client, order):
    api_client.credentials(HTTP_AUTHORIZATION="Bearer jeton-perime")

    assert track(api_client, "36998877", ["CMD-2026-000042"]).status_code == 200
    assert views.OrderTrackView.throttle_scope == "order_track"
