"""Commandes de l'espace boutique : liste, detail, capture et statuts (RG-47).

Voir 03-reference-api.md section 8 et 06-strategie-de-tests.md section 5 (phase 8).
"""

from datetime import datetime, timedelta
from urllib.parse import unquote
from zoneinfo import ZoneInfo

import pytest
from django.core.files.base import ContentFile
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from apps.core.storage import private_storage
from apps.orders.models import Order
from apps.orders.tests.factories import OrderFactory, OrderItemFactory

pytestmark = pytest.mark.django_db

LIST_URL = "/api/v1/shop/orders/"
NOUAKCHOTT = ZoneInfo("Africa/Nouakchott")
SUMMARY_FIELDS = {
    "id",
    "reference",
    "customer_name",
    "customer_phone",
    "total_amount",
    "deposit_required",
    "amount_paid",
    "remaining_amount",
    "status",
    "items_count",
    "created_at",
}
STATE_MATRIX = [
    ("ONBOARDING", "SHOP_STATE_FORBIDDEN"),
    ("PENDING", "SHOP_STATE_FORBIDDEN"),
    ("REJECTED", "SHOP_STATE_FORBIDDEN"),
    ("EXPIRED", "SHOP_EXPIRED"),
    ("BLOCKED", "SHOP_BLOCKED"),
]


def url(order, action: str = "") -> str:
    return f"{LIST_URL}{order.id}/{action + '/' if action else ''}"


def error(response) -> dict:
    return response.json()["error"]


def ids(response) -> list[int]:
    assert response.status_code == 200, response.json()
    return [item["id"] for item in response.json()["results"]]


def make_order(shop, **fields) -> Order:
    order = OrderFactory(shop=shop, **fields)
    if "created_at" in fields:
        Order.objects.filter(pk=order.pk).update(created_at=fields["created_at"])
    return order


# --- Liste ------------------------------------------------------------------------
def test_list_returns_summaries_newest_first(shop_client):
    old = make_order(shop_client.shop, created_at=timezone.now() - timedelta(days=2))
    recent = make_order(shop_client.shop)
    OrderItemFactory.create_batch(2, order=recent)

    response = shop_client.get(LIST_URL)

    assert ids(response) == [recent.id, old.id]
    item = response.json()["results"][0]
    assert set(item) == SUMMARY_FIELDS
    assert (item["items_count"], item["remaining_amount"]) == (2, 4200)


def test_list_excludes_other_shop_orders(shop_client, other_shop_client):
    own = make_order(shop_client.shop)
    make_order(other_shop_client.shop)

    assert ids(shop_client.get(LIST_URL)) == [own.id]


def test_filter_by_one_or_several_statuses(shop_client):
    submitted = make_order(shop_client.shop, status="SUBMITTED")
    confirmed = make_order(shop_client.shop, status="CONFIRMED", confirmed_at=timezone.now())
    make_order(shop_client.shop, status="DELIVERED", delivered_at=timezone.now())

    assert ids(shop_client.get(LIST_URL, {"status": "SUBMITTED"})) == [submitted.id]
    assert set(ids(shop_client.get(LIST_URL, {"status": "submitted, CONFIRMED"}))) == {
        submitted.id,
        confirmed.id,
    }


@pytest.mark.parametrize(
    "params, field",
    [
        ({"status": "SUBMITTED,PAID"}, "status"),
        ({"created_from": "2026-13-01"}, "created_from"),
        ({"created_from": "2026-11-10", "created_to": "2026-11-01"}, "created_from"),
        ({"ordering": "customer_name"}, "ordering"),
        ({"search": "x" * 101}, "search"),
    ],
)
def test_invalid_filters_return_400(shop_client, params, field):
    response = shop_client.get(LIST_URL, params)

    assert response.status_code == 400
    assert field in error(response)["details"]


@pytest.mark.parametrize(
    "text", ["CMD-2026-000042", "cmd-2026-000042", "aicha", "AÏCHA", "99 88", "36998877"]
)
def test_search_by_reference_name_or_phone(shop_client, text):
    wanted = make_order(
        shop_client.shop,
        reference="CMD-2026-000042",
        customer_name="Aïcha Mint Ahmed",
        customer_phone="36998877",
    )
    make_order(shop_client.shop, customer_name="Mohamed", customer_phone="46111111")

    assert ids(shop_client.get(LIST_URL, {"search": text})) == [wanted.id]


def test_date_filters_are_inclusive_days_in_nouakchott_time(shop_client):
    first = make_order(shop_client.shop, created_at=datetime(2026, 11, 1, 0, 5, tzinfo=NOUAKCHOTT))
    last = make_order(
        shop_client.shop, created_at=datetime(2026, 11, 10, 23, 55, tzinfo=NOUAKCHOTT)
    )
    make_order(shop_client.shop, created_at=datetime(2026, 10, 31, 23, 59, tzinfo=NOUAKCHOTT))
    make_order(shop_client.shop, created_at=datetime(2026, 11, 11, 0, 0, tzinfo=NOUAKCHOTT))

    found = ids(
        shop_client.get(LIST_URL, {"created_from": "2026-11-01", "created_to": "2026-11-10"})
    )

    assert set(found) == {first.id, last.id}


@pytest.mark.parametrize(
    "ordering, expected", [("total_amount", [1, 2, 3]), ("-total_amount", [3, 2, 1])]
)
def test_ordering_by_total(shop_client, ordering, expected):
    orders = {
        amount: make_order(shop_client.shop, total_amount=amount * 1000, deposit_required=300)
        for amount in (2, 3, 1)
    }

    found = ids(shop_client.get(LIST_URL, {"ordering": ordering}))

    assert found == [orders[amount].id for amount in expected]


def test_ordering_oldest_first(shop_client):
    old = make_order(shop_client.shop, created_at=timezone.now() - timedelta(days=1))
    new = make_order(shop_client.shop)

    assert ids(shop_client.get(LIST_URL, {"ordering": "created_at"})) == [old.id, new.id]


def test_list_query_count_is_constant(shop_client):
    def count() -> int:
        with CaptureQueriesContext(connection) as context:
            assert shop_client.get(LIST_URL).status_code == 200
        return len(context)

    OrderItemFactory(order=make_order(shop_client.shop))
    with_one = count()
    for _ in range(29):
        OrderItemFactory.create_batch(2, order=make_order(shop_client.shop))

    assert count() == with_one


# --- Detail -----------------------------------------------------------------------
def test_detail_returns_order_with_items_and_links(shop_client):
    order = make_order(
        shop_client.shop,
        reference="CMD-2026-000042",
        customer_name="Mohamed Salem",
        customer_phone="36998877",
        delivery_address="Ksar, près de la mosquée",
        bank_name_snapshot="Bankily",
    )
    item = OrderItemFactory(
        order=order, unit_price=2500, quantity=2, product_thumbnail="products/t.webp"
    )
    OrderItemFactory(order=order, product_thumbnail="")

    response = shop_client.get(url(order))

    assert response.status_code == 200
    body = response.json()
    assert set(body) == SUMMARY_FIELDS | {
        "delivery_address",
        "bank_name",
        "deposit_percent",
        "payment_proof_url",
        "customer_whatsapp_url",
        "rejection_reason",
        "confirmed_at",
        "delivered_at",
        "rejected_at",
        "updated_at",
        "items",
    }
    assert body["bank_name"] == "Bankily"
    assert body["payment_proof_url"] == f"http://testserver{url(order, 'payment-proof')}"
    assert unquote(body["customer_whatsapp_url"]) == (
        "https://wa.me/22236998877?text=Bonjour Mohamed Salem, concernant votre commande "
        "CMD-2026-000042."
    )
    assert body["items"][0] == {
        "product_id": item.product_id,
        "product_name_fr": item.product_name_fr,
        "product_name_ar": item.product_name_ar,
        "product_thumbnail_url": "http://testserver/media/products/t.webp",
        "unit_price": 2500,
        "quantity": 2,
        "line_total": 5000,
    }
    assert body["items"][1]["product_thumbnail_url"] is None
    assert body["items_count"] == 2


def test_detail_whatsapp_message_follows_accept_language(shop_client):
    order = make_order(shop_client.shop, customer_name="Mohamed")

    body = shop_client.get(url(order), HTTP_ACCEPT_LANGUAGE="ar").json()

    assert "مرحبا" in unquote(body["customer_whatsapp_url"])


def test_detail_of_other_shop_order_returns_404(shop_client, other_shop_client):
    foreign = make_order(other_shop_client.shop)

    response = shop_client.get(url(foreign))

    assert response.status_code == 404
    assert error(response)["code"] == "NOT_FOUND"


# --- Capture du paiement ----------------------------------------------------------
@pytest.fixture
def order_with_proof(shop_client):
    order = make_order(shop_client.shop)
    order.payment_proof.save("capture.jpg", ContentFile(b"\xff\xd8\xff donnees"), save=True)
    return order


def test_payment_proof_is_served_privately(shop_client, order_with_proof):
    response = shop_client.get(url(order_with_proof, "payment-proof"))

    assert response.status_code == 200
    assert b"".join(response.streaming_content) == b"\xff\xd8\xff donnees"
    assert response["Cache-Control"] == "private, no-store"
    assert response["X-Content-Type-Options"] == "nosniff"
    assert response["Content-Type"] == "image/jpeg"


def test_payment_proof_of_other_shop_returns_404(other_shop_client, order_with_proof):
    response = other_shop_client.get(url(order_with_proof, "payment-proof"))

    assert response.status_code == 404


def test_payment_proof_has_no_public_url(order_with_proof):
    assert private_storage().exists(order_with_proof.payment_proof.name)
    with pytest.raises(ValueError):
        order_with_proof.payment_proof.url  # noqa: B018


# --- Statuts (RG-47) --------------------------------------------------------------
ALL_STATUSES = ["SUBMITTED", "CONFIRMED", "DELIVERED", "REJECTED"]
TRANSITIONS = {
    "confirm": {"SUBMITTED": "CONFIRMED"},
    "deliver": {"CONFIRMED": "DELIVERED"},
    "reject": {"SUBMITTED": "REJECTED", "CONFIRMED": "REJECTED"},
}
TIMESTAMPS = {"CONFIRMED": "confirmed_at", "DELIVERED": "delivered_at", "REJECTED": "rejected_at"}


def order_in(shop, status: str) -> Order:
    fields = {"status": status}
    if status in ("CONFIRMED", "DELIVERED"):
        fields["confirmed_at"] = timezone.now()
    if status == "DELIVERED":
        fields["delivered_at"] = timezone.now()
    if status == "REJECTED":
        fields.update(rejected_at=timezone.now(), rejection_reason="Ancien motif.")
    return make_order(shop, **fields)


@pytest.mark.parametrize("action", list(TRANSITIONS))
@pytest.mark.parametrize("current", ALL_STATUSES)
def test_every_transition_allowed_or_refused(shop_client, action, current):
    order = order_in(shop_client.shop, current)
    body = {"reason": "Capture invalide : aucun virement reçu."} if action == "reject" else {}

    response = shop_client.post(url(order, action), body, format="json")

    order.refresh_from_db()
    target = TRANSITIONS[action].get(current)
    if target is None:
        assert response.status_code == 409
        assert error(response)["code"] == "INVALID_STATE_TRANSITION"
        assert error(response)["details"] == {"current_status": current}
        assert order.status == current
    else:
        assert response.status_code == 200
        assert response.json()["status"] == target == order.status
        assert getattr(order, TIMESTAMPS[target]) is not None
        assert response.json()[TIMESTAMPS[target]] is not None


def test_reject_records_reason_shown_in_tracking(shop_client, api_client):
    order = make_order(shop_client.shop, customer_phone="36998877")

    response = shop_client.post(
        url(order, "reject"),
        {"reason": "  Capture invalide : aucun virement reçu.  "},
        format="json",
    )

    assert response.json()["rejection_reason"] == "Capture invalide : aucun virement reçu."
    tracked = api_client.post(
        "/api/v1/public/orders/track/",
        {"customer_phone": "36998877", "references": [order.reference]},
        format="json",
    ).json()["results"][0]
    assert tracked["rejection_reason"] == "Capture invalide : aucun virement reçu."


@pytest.mark.parametrize("reason", [None, "", "abcd", "x" * 501])
def test_reject_requires_reason_of_5_to_500_characters(shop_client, reason):
    order = make_order(shop_client.shop)
    body = {} if reason is None else {"reason": reason}

    response = shop_client.post(url(order, "reject"), body, format="json")

    assert response.status_code == 400
    assert "reason" in error(response)["details"]
    order.refresh_from_db()
    assert order.status == "SUBMITTED"


@pytest.mark.parametrize("action", list(TRANSITIONS))
def test_transition_on_other_shop_order_returns_404(shop_client, other_shop_client, action):
    foreign = make_order(other_shop_client.shop)

    response = shop_client.post(url(foreign, action), {"reason": "Motif valable."}, format="json")

    assert response.status_code == 404
    foreign.refresh_from_db()
    assert foreign.status == "SUBMITTED"


def test_full_lifecycle_submitted_confirmed_delivered(shop_client):
    order = make_order(shop_client.shop)

    shop_client.post(url(order, "confirm"))
    response = shop_client.post(url(order, "deliver"))

    assert response.json()["status"] == "DELIVERED"
    assert response.json()["confirmed_at"] and response.json()["delivered_at"]


# --- Matrice des etats ------------------------------------------------------------
@pytest.mark.parametrize("state, expected_code", STATE_MATRIX)
def test_shop_order_endpoints_by_state(make_shop_client, state, expected_code):
    client = make_shop_client(state)
    order = make_order(client.shop)

    responses = [
        client.get(LIST_URL),
        client.get(url(order)),
        client.get(url(order, "payment-proof")),
        client.post(url(order, "confirm")),
        client.post(url(order, "deliver")),
        client.post(url(order, "reject"), {"reason": "Motif valable."}, format="json"),
        client.get("/api/v1/shop/dashboard/"),
    ]

    for response in responses:
        assert response.status_code == 403
        assert error(response)["code"] == expected_code
    order.refresh_from_db()
    assert order.status == "SUBMITTED"


@pytest.mark.parametrize(
    "method, path",
    [
        ("get", LIST_URL),
        ("get", f"{LIST_URL}1/"),
        ("get", f"{LIST_URL}1/payment-proof/"),
        ("post", f"{LIST_URL}1/confirm/"),
        ("post", f"{LIST_URL}1/deliver/"),
        ("post", f"{LIST_URL}1/reject/"),
        ("get", "/api/v1/shop/dashboard/"),
    ],
)
def test_shop_order_endpoints_require_shop_role(api_client, admin_client, method, path):
    assert getattr(api_client, method)(path).status_code == 401
    response = getattr(admin_client, method)(path)
    assert response.status_code == 403
    assert error(response)["code"] == "PERMISSION_DENIED"


def test_blank_search_is_ignored(shop_client):
    make_order(shop_client.shop)
    make_order(shop_client.shop)

    assert len(ids(shop_client.get(LIST_URL, {"search": "   "}))) == 2
