"""Commandes : soumission par le client et changements de statut par la boutique.

Voir 03-reference-api.md sections 8 et 10, 01-vue-d-ensemble.md (RG-44 a RG-48)
et 04-schema-base-de-donnees.md section 9.2 (reference). Les prix viennent
toujours de la base (07-securite.md section 3).
"""

import logging
import uuid
from collections.abc import Iterable, Mapping
from typing import Any

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files import File
from django.db import transaction
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import ValidationError

from apps.catalog.models import Product
from apps.core.emails import send_templated_email
from apps.core.exceptions import CartChanged, InvalidStateTransition
from apps.core.images import sanitize_private_image
from apps.core.models import PlatformSettings
from apps.notifications.models import NotificationType
from apps.notifications.services import notify
from apps.shops.models import BankAccount, Shop

from .models import Order, OrderItem
from .pricing import compute_cart, compute_deposit

logger = logging.getLogger(__name__)

AMOUNT_PAID_TOO_HIGH = _(
    "Le montant payé ne peut pas dépasser le total de la commande (%(total)s MRU)."
)


def build_reference(order: Order) -> str:
    """`CMD-AAAA-NNNNNN` : annee de creation (fuseau metier) et identifiant sur 6 chiffres."""
    year = timezone.localtime(order.created_at).year
    return f"CMD-{year}-{order.pk:06d}"


def _process_payment_proof(upload: File):
    """Capture : sans metadonnees, format d'origine, sans reduction (05 section 8.4)."""
    try:
        return sanitize_private_image(upload)
    except DjangoValidationError as error:
        raise ValidationError({"payment_proof": error.messages}) from None


def _email_shop_on_commit(order: Order) -> None:
    """E-mail « nouvelle commande » a la boutique, apres la validation de la transaction.

    Le client n'est pas l'utilisateur concerne : le message est en francais et en arabe.
    """
    shop = order.shop
    to = shop.owner.email
    context = {
        "shop_name": shop.name,
        "reference": order.reference,
        "customer_name": order.customer_name,
        "customer_phone": order.customer_phone,
        "total_amount": order.total_amount,
        "amount_paid": order.amount_paid,
    }
    transaction.on_commit(lambda: send_templated_email.delay(to, "emails/order_new", context, None))


def submit_order(
    shop: Shop,
    items: Iterable[Mapping[str, int]],
    payment_proof: File,
    *,
    customer_name: str,
    customer_phone: str,
    amount_paid: int,
    bank_account: BankAccount | None = None,
    delivery_address: str = "",
) -> Order:
    """Enregistre la commande d'un client sans compte (RG-44 a RG-46, RG-48).

    Dans une transaction : verrouille les produits commandes, recalcule le
    panier depuis la base (compute_cart) ; si un produit est devenu
    indisponible, leve CartChanged (409) avec les produits concernes et le
    nouveau total. Cree la commande avec la copie de chaque produit (nom, prix,
    miniature), la reference `CMD-AAAA-NNNNNN`, la capture en stockage prive,
    l'acompte calcule avec le pourcentage en vigueur (copie dans la commande),
    puis la notification ORDER_NEW ; l'e-mail part apres la validation.

    Un montant paye inferieur a l'acompte est accepte (RG-44) ; superieur au
    total, il est refuse. `bank_account` est deja verifie dans la boutique.

    Leve CartChanged (409) et ValidationError (400).
    """
    items = list(items)
    proof = _process_payment_proof(payment_proof)
    order = Order(
        reference=f"TMP-{uuid.uuid4().hex[:16]}",
        shop=shop,
        customer_name=customer_name.strip(),
        customer_phone=customer_phone,
        delivery_address=(delivery_address or "").strip(),
        bank_account=bank_account,
        bank_name_snapshot=bank_account.bank_name if bank_account else "",
        amount_paid=amount_paid,
    )
    stored = None
    try:
        with transaction.atomic():
            product_ids = [int(item["product_id"]) for item in items]
            list(
                Product.objects.select_for_update()
                .filter(shop=shop, pk__in=product_ids)
                .order_by("pk")
                .values_list("pk", flat=True)
            )
            cart = compute_cart(shop, items)
            if cart.unavailable_product_ids:
                raise CartChanged(
                    details={
                        "unavailable_product_ids": cart.unavailable_product_ids,
                        "current_total": cart.total_amount,
                    }
                )
            if amount_paid > cart.total_amount:
                message = AMOUNT_PAID_TOO_HIGH % {"total": cart.total_amount}
                raise ValidationError({"amount_paid": [message]})

            deposit_percent = PlatformSettings.load().deposit_percent
            order.total_amount = cart.total_amount
            order.deposit_percent = deposit_percent
            order.deposit_required = compute_deposit(cart.total_amount, deposit_percent)
            order.payment_proof.save(proof.name, proof, save=False)
            stored = order.payment_proof
            order.save()
            order.reference = build_reference(order)
            order.save(update_fields=["reference"])
            OrderItem.objects.bulk_create(
                OrderItem(
                    order=order,
                    product=line.product,
                    product_name_fr=line.product.name_fr,
                    product_name_ar=line.product.name_ar,
                    product_thumbnail=line.product.thumbnail.name,
                    unit_price=line.unit_price,
                    quantity=line.quantity,
                    line_total=line.line_total,
                )
                for line in cart.lines
            )
            notify(
                shop.owner,
                NotificationType.ORDER_NEW,
                {
                    "order_id": order.pk,
                    "reference": order.reference,
                    "total_amount": order.total_amount,
                    "customer_name": order.customer_name,
                },
            )
            _email_shop_on_commit(order)
    except BaseException:
        if stored:
            stored.storage.delete(stored.name)
        raise
    logger.info("Commande %s creee pour la boutique %s", order.reference, shop.pk)
    return order


# --- Changements de statut (RG-47) --------------------------------------------------
def _lock(order: Order) -> Order:
    return Order.objects.select_for_update().get(pk=order.pk)


def _ensure_status(order: Order, *allowed: str) -> None:
    if order.status not in allowed:
        raise InvalidStateTransition(details={"current_status": order.status})


def confirm_order(order: Order) -> Order:
    """SUBMITTED -> CONFIRMED (capture verifiee). Leve InvalidStateTransition (409)."""
    with transaction.atomic():
        order = _lock(order)
        _ensure_status(order, Order.Status.SUBMITTED)
        order.status = Order.Status.CONFIRMED
        order.confirmed_at = timezone.now()
        order.save(update_fields=["status", "confirmed_at", "updated_at"])
    logger.info("Commande %s confirmee", order.reference)
    return order


def deliver_order(order: Order) -> Order:
    """CONFIRMED -> DELIVERED ; la commande entre dans le revenu du mois (RG-50).

    Leve InvalidStateTransition (409).
    """
    with transaction.atomic():
        order = _lock(order)
        _ensure_status(order, Order.Status.CONFIRMED)
        order.status = Order.Status.DELIVERED
        order.delivered_at = timezone.now()
        order.save(update_fields=["status", "delivered_at", "updated_at"])
    logger.info("Commande %s livree", order.reference)
    return order


def reject_order(order: Order, reason: str) -> Order:
    """SUBMITTED ou CONFIRMED -> REJECTED avec un motif, visible dans le suivi (RG-47, RG-49).

    `DELIVERED` et `REJECTED` sont definitifs. Leve InvalidStateTransition (409).
    """
    with transaction.atomic():
        order = _lock(order)
        _ensure_status(order, Order.Status.SUBMITTED, Order.Status.CONFIRMED)
        order.status = Order.Status.REJECTED
        order.rejection_reason = reason.strip()
        order.rejected_at = timezone.now()
        order.save(update_fields=["status", "rejection_reason", "rejected_at", "updated_at"])
    logger.info("Commande %s refusee", order.reference)
    return order


def order_fields_from(data: Mapping[str, Any]) -> dict[str, Any]:
    """Arguments nommes de submit_order a partir des donnees validees du serializer."""
    return {
        "customer_name": data["customer_name"],
        "customer_phone": data["customer_phone"],
        "amount_paid": data["amount_paid"],
        "bank_account": data.get("bank_account"),
        "delivery_address": data.get("delivery_address", ""),
    }
