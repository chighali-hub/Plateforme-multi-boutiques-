"""Lectures des commandes : espace boutique, suivi public et tableau de bord.

Voir 03-reference-api.md sections 8 et 10, et RG-49, RG-50. Toute lecture de
l'espace boutique part de la boutique connectee.
"""

import calendar
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import Count, Q, QuerySet, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.catalog.models import ImportErrorRow, Product
from apps.shops.models import Shop

from .models import Order

# Niveaux d'alerte de la carte d'expiration (03 section 8).
SUBSCRIPTION_WARNING_DAYS = 7
SUBSCRIPTION_DANGER_DAYS = 3


def local_tz() -> ZoneInfo:
    return ZoneInfo(settings.TIME_ZONE)


def get_shop_orders(shop: Shop) -> QuerySet[Order]:
    """Commandes de la boutique avec `items_count`, les plus recentes d'abord."""
    return (
        Order.objects.filter(shop=shop)
        .annotate(items_count=Count("items"))
        .order_by("-created_at", "-id")
    )


def get_shop_order_detail(shop: Shop) -> QuerySet[Order]:
    """Commandes de la boutique, lignes prechargees (detail, transitions)."""
    return get_shop_orders(shop).prefetch_related("items")


def track_orders(customer_phone: str, references: list[str]) -> list[Order]:
    """Suivi sans compte (RG-49) : commandes dont la reference ET le telephone correspondent.

    Une reference inconnue ou dont le telephone ne correspond pas est absente du
    resultat, sans distinction. Ordre : celui des references demandees.
    """
    orders = {
        order.reference: order
        for order in Order.objects.filter(
            customer_phone=customer_phone, reference__in=references
        ).select_related("shop")
    }
    return [orders[reference] for reference in references if reference in orders]


# --- Tableau de bord (RG-50) --------------------------------------------------------
@dataclass(frozen=True)
class MonthRange:
    first_day: date
    start: datetime
    end: datetime

    @property
    def label(self) -> str:
        return f"{self.first_day:%Y-%m}"


def month_range(year: int, month: int) -> MonthRange:
    """Bornes [debut, fin[ d'un mois civil, dans le fuseau metier (Africa/Nouakchott)."""
    tz = local_tz()
    first_day = date(year, month, 1)
    next_first = date(year + month // 12, month % 12 + 1, 1)
    return MonthRange(
        first_day=first_day,
        start=datetime.combine(first_day, time.min, tzinfo=tz),
        end=datetime.combine(next_first, time.min, tzinfo=tz),
    )


def current_month(now: datetime | None = None) -> tuple[int, int]:
    local = timezone.localtime(now or timezone.now(), local_tz())
    return local.year, local.month


def _delivered_in(shop: Shop, period: MonthRange) -> QuerySet[Order]:
    return Order.objects.filter(
        shop=shop,
        status=Order.Status.DELIVERED,
        delivered_at__gte=period.start,
        delivered_at__lt=period.end,
    )


def revenue(shop: Shop, year: int, month: int, now: datetime | None = None) -> dict:
    """Revenu du mois : total des commandes DELIVERED dont `delivered_at` est dans le mois.

    Le montant compte est le total de la commande, pas l'acompte. `daily` donne
    un element par jour, jusqu'a aujourd'hui pour le mois en cours.
    """
    period = month_range(year, month)
    previous = month_range(*((year, month - 1) if month > 1 else (year - 1, 12)))
    totals = _delivered_in(shop, period).aggregate(amount=Sum("total_amount"), count=Count("pk"))
    previous_amount = _delivered_in(shop, previous).aggregate(amount=Sum("total_amount"))
    by_day = dict(
        _delivered_in(shop, period)
        .annotate(day=TruncDate("delivered_at", tzinfo=local_tz()))
        .values("day")
        .annotate(amount=Sum("total_amount"))
        .values_list("day", "amount")
    )

    today = timezone.localtime(now or timezone.now(), local_tz()).date()
    last_day = period.first_day.replace(day=calendar.monthrange(year, month)[1])
    if (year, month) == (today.year, today.month):
        last_day = today
    days = (last_day - period.first_day).days + 1
    daily = [
        {"date": day.isoformat(), "amount": by_day.get(day, 0)}
        for day in (period.first_day + timedelta(days=offset) for offset in range(days))
    ]
    return {
        "month": period.label,
        "amount": totals["amount"] or 0,
        "delivered_orders": totals["count"],
        "previous_month_amount": previous_amount["amount"] or 0,
        "daily": daily,
    }


def subscription_level(days_left: int) -> str:
    """`OK` au-dela de 7 jours, `WARNING` de 4 a 7, `DANGER` a 3 jours ou moins."""
    if days_left <= SUBSCRIPTION_DANGER_DAYS:
        return "DANGER"
    if days_left <= SUBSCRIPTION_WARNING_DAYS:
        return "WARNING"
    return "OK"


def dashboard_counters(shop: Shop) -> dict:
    """Commandes a traiter et etat du catalogue, en trois requetes."""
    orders = Order.objects.filter(shop=shop).aggregate(
        submitted=Count("pk", filter=Q(status=Order.Status.SUBMITTED)),
        confirmed=Count("pk", filter=Q(status=Order.Status.CONFIRMED)),
    )
    products = Product.objects.filter(shop=shop).aggregate(
        published=Count("pk", filter=Q(status=Product.Status.PUBLISHED)),
        draft=Count("pk", filter=Q(status=Product.Status.DRAFT)),
    )
    products["import_errors"] = ImportErrorRow.objects.filter(shop=shop).count()
    return {"orders": orders, "products": products}
