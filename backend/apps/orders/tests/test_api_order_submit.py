"""Soumission d'une commande par un client sans compte (RG-44 a RG-48).

Voir 03-reference-api.md section 10 et 06-strategie-de-tests.md section 5 (phase 8).
"""

import io
import json
import os
import re
from datetime import timedelta
from urllib.parse import unquote

import pytest
from django.conf import settings
from django.core import mail
from django.utils import timezone
from PIL import Image
from rest_framework.throttling import ScopedRateThrottle

from apps.catalog.tests.factories import ProductFactory
from apps.core.models import PlatformSettings
from apps.notifications.models import Notification, NotificationType
from apps.orders import views
from apps.orders.models import Order, OrderItem
from apps.orders.tests.factories import OrderFactory
from apps.orders.throttling import PhoneRateThrottle
from apps.shops.tests.factories import BankAccountFactory, ShopFactory

pytestmark = pytest.mark.django_db

CREATED_FIELDS = {
    "reference",
    "status",
    "total_amount",
    "deposit_required",
    "amount_paid",
    "remaining_amount",
    "created_at",
    "shop",
}


def public_shop(**kwargs):
    shop = ShopFactory(active=True, **kwargs)
    BankAccountFactory(shop=shop, bank_name="Bankily", payment_code="22334455")
    return shop


def submit_url(shop) -> str:
    return f"/api/v1/public/shops/{shop.slug}/orders/"


@pytest.fixture
def shop():
    return public_shop(name="Aïcha Mode", phone="36123456", whatsapp="36123456")


@pytest.fixture
def products(shop):
    return (
        ProductFactory(shop=shop, name_fr="Melhfa bleue royale", name_ar="ملحفة زرقاء", price=2500),
        ProductFactory(shop=shop, name_fr="Voile noir", price=1000),
    )


DEFAULT_ITEMS = object()


@pytest.fixture
def submit(api_client, image_file, products):
    """submit(shop, items=None, **fields) : POST multipart d'une commande."""

    def _submit(shop, items=DEFAULT_ITEMS, **fields):
        if items is DEFAULT_ITEMS:
            melhfa, voile = products
            items = [
                {"product_id": melhfa.id, "quantity": 2},
                {"product_id": voile.id, "quantity": 1},
            ]
        payload = {
            "items": items if items is None or isinstance(items, str) else json.dumps(items),
            "customer_name": "Mohamed Salem",
            "customer_phone": "36998877",
            "amount_paid": "1800",
            "payment_proof": image_file(),
            **fields,
        }
        payload = {key: value for key, value in payload.items() if value is not None}
        extra = {}
        if "HTTP_ACCEPT_LANGUAGE" in payload:
            extra["HTTP_ACCEPT_LANGUAGE"] = payload.pop("HTTP_ACCEPT_LANGUAGE")
        return api_client.post(submit_url(shop), payload, format="multipart", **extra)

    return _submit


def error(response) -> dict:
    return response.json()["error"]


def private_files() -> list[str]:
    return [name for _dir, _dirs, names in os.walk(settings.PRIVATE_MEDIA_ROOT) for name in names]


# --- Cas nominal (README scenario P3) -----------------------------------------------
def test_submit_creates_order_and_returns_reference_and_amounts(shop, submit):
    response = submit(shop)

    assert response.status_code == 201
    body = response.json()
    assert set(body) == CREATED_FIELDS
    assert body["status"] == "SUBMITTED"
    assert (body["total_amount"], body["deposit_required"], body["amount_paid"]) == (
        6000,
        1800,
        1800,
    )
    assert body["remaining_amount"] == 4200
    order = Order.objects.get()
    assert body["reference"] == f"CMD-{timezone.localtime(order.created_at):%Y}-{order.pk:06d}"
    assert re.fullmatch(r"CMD-\d{4}-\d{6}", body["reference"])
    assert body["shop"]["name"] == "Aïcha Mode"
    assert body["shop"]["phone"] == body["shop"]["whatsapp"] == "36123456"
    whatsapp_url = body["shop"]["whatsapp_url"]
    assert whatsapp_url.startswith("https://wa.me/22236123456?text=")
    assert unquote(whatsapp_url.split("text=")[1]) == (
        f"Bonjour, j'ai passé la commande {body['reference']}."
    )


def test_submit_stores_order_with_product_copies(shop, submit, products):
    melhfa, voile = products

    submit(shop, customer_name="  Mohamed Salem  ", delivery_address=" Ksar ")

    order = Order.objects.get()
    assert (order.shop, order.customer_name, order.customer_phone) == (
        shop,
        "Mohamed Salem",
        "36998877",
    )
    assert order.delivery_address == "Ksar"
    assert (order.deposit_percent, order.deposit_required) == (30, 1800)
    items = list(order.items.order_by("id"))
    assert [
        (i.product_id, i.product_name_fr, i.unit_price, i.quantity, i.line_total) for i in items
    ] == [
        (melhfa.id, "Melhfa bleue royale", 2500, 2, 5000),
        (voile.id, "Voile noir", 1000, 1, 1000),
    ]
    assert items[0].product_name_ar == "ملحفة زرقاء"
    assert items[0].product_thumbnail == melhfa.thumbnail.name


def test_order_keeps_copies_after_product_change_or_deletion(shop, submit, products):
    """RG-46 : modifier ou supprimer un produit ne change pas la commande."""
    melhfa, voile = products
    submit(shop)

    melhfa.price, melhfa.name_fr = 9999, "Nouveau nom"
    melhfa.save()
    voile.delete()

    items = list(Order.objects.get().items.order_by("id"))
    assert (items[0].product_name_fr, items[0].unit_price) == ("Melhfa bleue royale", 2500)
    assert items[1].product_id is None and items[1].product_name_fr == "Voile noir"


def test_payment_proof_is_private_and_stripped_of_metadata(shop, api_client, products):
    buffer = io.BytesIO()
    image = Image.new("RGB", (300, 200), (10, 20, 30))
    exif = Image.Exif()
    exif[0x8825] = {1: "N"}  # bloc GPS
    image.save(buffer, format="JPEG", exif=exif)
    from django.core.files.uploadedfile import SimpleUploadedFile

    proof = SimpleUploadedFile("capture.jpg", buffer.getvalue(), content_type="image/jpeg")
    payload = {
        "items": json.dumps([{"product_id": products[0].id, "quantity": 1}]),
        "customer_name": "Mohamed",
        "customer_phone": "36998877",
        "amount_paid": "750",
        "payment_proof": proof,
    }

    assert api_client.post(submit_url(shop), payload, format="multipart").status_code == 201

    order = Order.objects.get()
    assert order.payment_proof.name.startswith("payment_proofs/")
    assert "capture" not in order.payment_proof.name
    path = os.path.join(settings.PRIVATE_MEDIA_ROOT, order.payment_proof.name)
    assert os.path.exists(path)
    assert not os.path.exists(os.path.join(settings.MEDIA_ROOT, order.payment_proof.name))
    with Image.open(path) as stored:
        assert not stored.getexif()


def test_submit_notifies_shop_and_emails_it_after_commit(
    shop, submit, django_capture_on_commit_callbacks
):
    with django_capture_on_commit_callbacks(execute=True):
        response = submit(shop)

    reference = response.json()["reference"]
    order = Order.objects.get()
    notification = Notification.objects.get(recipient=shop.owner)
    assert notification.type == NotificationType.ORDER_NEW
    assert notification.data == {
        "order_id": order.id,
        "reference": reference,
        "total_amount": 6000,
        "customer_name": "Mohamed Salem",
    }
    [message] = mail.outbox
    assert message.to == [shop.owner.email]
    assert reference in message.subject
    assert "Mohamed Salem" in message.body and "36998877" in message.body
    # Declenche par le client : la boutique recoit le message en francais et en arabe.
    assert "Bonjour," in message.body and "طلب" in message.body


# --- Montants (RG-44) ---------------------------------------------------------------
def test_prices_sent_by_client_are_ignored(shop, submit):
    response = submit(shop, total_amount="1", deposit_required="1", unit_price="1")

    assert response.json()["total_amount"] == 6000


def test_amount_below_deposit_is_accepted(shop, submit):
    response = submit(shop, amount_paid="500")

    assert response.status_code == 201
    assert (response.json()["amount_paid"], response.json()["remaining_amount"]) == (500, 5500)


def test_amount_equal_to_total_is_accepted(shop, submit):
    response = submit(shop, amount_paid="6000")

    assert response.status_code == 201
    assert response.json()["remaining_amount"] == 0


def test_amount_above_total_is_refused(shop, submit):
    response = submit(shop, amount_paid="6001")

    assert response.status_code == 400
    assert "amount_paid" in error(response)["details"]
    assert not Order.objects.exists()
    assert private_files() == []


def test_deposit_percent_is_copied_at_order_time(shop, submit):
    settings_row = PlatformSettings.load()
    settings_row.deposit_percent = 50
    settings_row.save()

    submit(shop)
    settings_row.deposit_percent = 10
    settings_row.save()

    order = Order.objects.get()
    assert (order.deposit_percent, order.deposit_required) == (50, 3000)


# --- Panier modifie (409 CART_CHANGED) ----------------------------------------------
@pytest.mark.parametrize(
    "change", [{"status": "DRAFT"}, {"is_available": False}], ids=["depublie", "indisponible"]
)
def test_product_changed_since_quote_returns_cart_changed(shop, submit, products, change):
    melhfa, voile = products
    for name, value in change.items():
        setattr(voile, name, value)
    voile.save()

    response = submit(shop)

    assert response.status_code == 409
    assert error(response)["code"] == "CART_CHANGED"
    assert error(response)["details"] == {
        "unavailable_product_ids": [voile.id],
        "current_total": 5000,
    }
    assert not Order.objects.exists()
    assert not OrderItem.objects.exists()
    assert private_files() == []
    assert not Notification.objects.exists()


def test_product_of_other_shop_returns_cart_changed(shop, submit):
    foreign = ProductFactory(shop=public_shop())

    response = submit(shop, items=[{"product_id": foreign.id, "quantity": 1}])

    assert response.status_code == 409
    assert error(response)["details"]["unavailable_product_ids"] == [foreign.id]


def test_price_change_since_quote_uses_current_price(shop, submit, products):
    melhfa, _voile = products
    melhfa.price = 3000
    melhfa.save()

    response = submit(shop)

    assert response.status_code == 201
    assert response.json()["total_amount"] == 7000


# --- Validation (RG-45) -------------------------------------------------------------
@pytest.mark.parametrize(
    "fields, field",
    [
        ({"items": None}, "items"),
        ({"items": "pas du json"}, "items"),
        ({"items": "{}"}, "items"),
        ({"items": "[]"}, "items"),
        ({"items": '[{"product_id": 1, "quantity": 100}]'}, "items"),
        (
            {"items": '[{"product_id": 1, "quantity": 1}, {"product_id": 1, "quantity": 2}]'},
            "items",
        ),
        ({"customer_name": None}, "customer_name"),
        ({"customer_name": "M"}, "customer_name"),
        ({"customer_name": "M" * 101}, "customer_name"),
        ({"customer_phone": None}, "customer_phone"),
        ({"customer_phone": "12345678"}, "customer_phone"),
        ({"amount_paid": None}, "amount_paid"),
        ({"amount_paid": "0"}, "amount_paid"),
        ({"amount_paid": "abc"}, "amount_paid"),
        ({"payment_proof": None}, "payment_proof"),
        ({"delivery_address": "x" * 256}, "delivery_address"),
        ({"bank_account_id": "999999"}, "bank_account_id"),
    ],
)
def test_invalid_submission_returns_400_without_order(shop, submit, fields, field):
    response = submit(shop, **fields)

    assert response.status_code == 400
    assert error(response)["code"] == "VALIDATION_ERROR"
    assert field in error(response)["details"]
    assert not Order.objects.exists()


def test_fake_image_proof_is_refused(shop, submit, fake_image_file):
    response = submit(shop, payment_proof=fake_image_file)

    assert response.status_code == 400
    assert "payment_proof" in error(response)["details"]


def test_proof_over_5_mb_returns_413(shop, submit, image_file, settings):
    settings.UPLOAD_IMAGE_MAX_BYTES = 100

    response = submit(shop, payment_proof=image_file())

    assert response.status_code == 413
    assert error(response)["details"]["field"] == "payment_proof"


def test_phone_is_normalized(shop, submit):
    submit(shop, customer_phone="+222 36 99 88 77")

    assert Order.objects.get().customer_phone == "36998877"


def test_bank_of_the_shop_is_recorded_with_its_name(shop, submit):
    bank = shop.bank_accounts.get()

    submit(shop, bank_account_id=str(bank.id))

    order = Order.objects.get()
    assert (order.bank_account, order.bank_name_snapshot) == (bank, "Bankily")


def test_bank_of_other_shop_is_refused(shop, submit):
    foreign_bank = BankAccountFactory(shop=public_shop())

    response = submit(shop, bank_account_id=str(foreign_bank.id))

    assert response.status_code == 400
    assert "bank_account_id" in error(response)["details"]


def test_validation_messages_follow_accept_language(shop, submit):
    response = submit(
        shop,
        items='[{"product_id": 1, "quantity": 1}, {"product_id": 1, "quantity": 1}]',
        HTTP_ACCEPT_LANGUAGE="ar",
    )

    assert error(response)["details"]["items"] == [
        "لا يمكن أن يظهر المنتج نفسه إلا مرة واحدة في السلة."
    ]


@pytest.mark.parametrize("state", ["PENDING", "EXPIRED", "BLOCKED"])
def test_hidden_shop_returns_404(make_shop, submit, state):
    hidden = make_shop(state)
    BankAccountFactory(shop=hidden)

    response = submit(hidden, items=[{"product_id": 1, "quantity": 1}])

    assert response.status_code == 404


# --- Limites de debit (07 section 6) -------------------------------------------------
def test_submit_view_declares_ip_scope_and_phone_throttle():
    assert views.OrderSubmitView.throttle_scope == "order_submit"
    assert PhoneRateThrottle in views.OrderSubmitView.throttle_classes
    from config.settings import base

    rates = base.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]
    assert (rates["order_submit"], rates["order_phone"]) == ("5/hour", "10/day")


def test_eleventh_order_of_the_day_for_a_phone_is_throttled(shop, submit):
    OrderFactory.create_batch(10, shop=shop, customer_phone="36998877")

    response = submit(shop)

    assert response.status_code == 429
    assert error(response)["code"] == "THROTTLED"
    assert error(response)["details"]["retry_after"] > 0
    assert Order.objects.count() == 10


def test_phone_limit_counts_only_the_last_24_hours(shop, submit):
    OrderFactory.create_batch(10, shop=shop, customer_phone="36998877")
    Order.objects.update(created_at=timezone.now() - timedelta(hours=25))

    assert submit(shop).status_code == 201


def test_phone_limit_is_per_normalized_number(shop, submit):
    OrderFactory.create_batch(10, shop=shop, customer_phone="36998877")

    assert submit(shop, customer_phone="+222 36 99 88 77").status_code == 429
    assert submit(shop, customer_phone="36998878").status_code == 201


def test_failed_submissions_do_not_consume_the_phone_limit(shop, submit):
    for _ in range(12):
        assert submit(shop, amount_paid="999999").status_code == 400

    assert submit(shop).status_code == 201


def test_ip_limit_blocks_sixth_submission_in_an_hour(shop, submit, monkeypatch):
    monkeypatch.setattr(
        views.OrderSubmitView, "throttle_classes", [ScopedRateThrottle, PhoneRateThrottle]
    )
    statuses = [submit(shop, customer_phone=f"3699880{index}").status_code for index in range(6)]

    assert statuses == [201] * 5 + [429]


def test_failure_after_storing_proof_removes_it_and_saves_nothing(shop, submit, monkeypatch):
    """Une erreur apres l'ecriture de la capture : ni commande, ni fichier prive orphelin."""
    from apps.orders import services

    def broken_notify(*args, **kwargs):
        raise RuntimeError("panne")

    monkeypatch.setattr(services, "notify", broken_notify)

    response = submit(shop)

    assert response.status_code == 500
    assert error(response)["code"] == "SERVER_ERROR"
    assert not Order.objects.exists()
    assert private_files() == []
