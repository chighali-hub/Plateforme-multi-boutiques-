"""Filtres de la liste des commandes de l'espace boutique (GET /shop/orders/).

Voir 03-reference-api.md section 8 : toute valeur invalide renvoie 400.
"""

from datetime import datetime, time, timedelta

import django_filters
from django import forms
from django.db.models import Q, QuerySet
from django.utils.translation import gettext_lazy as _

from .models import Order
from .selectors import local_tz

ORDER_ORDERINGS = ("-created_at", "created_at", "total_amount", "-total_amount")
SEARCH_MAX_LENGTH = 100

STATUS_UNKNOWN = _("Statut inconnu : %(value)s.")
DATE_RANGE_INVALID = _("La date de début doit être antérieure ou égale à la date de fin.")


class StatusListField(forms.CharField):
    """`SUBMITTED,CONFIRMED` -> ["SUBMITTED", "CONFIRMED"] ; un statut inconnu est refuse."""

    def clean(self, value):
        value = super().clean(value)
        if not value:
            return []
        statuses = list(dict.fromkeys(part.strip().upper() for part in value.split(",")))
        for status in statuses:
            if status not in Order.Status.values:
                raise forms.ValidationError(STATUS_UNKNOWN % {"value": status})
        return statuses


class StatusListFilter(django_filters.Filter):
    field_class = StatusListField

    def filter(self, queryset: QuerySet, value: list[str]) -> QuerySet:
        return queryset.filter(status__in=value) if value else queryset


class OrderFilterForm(forms.Form):
    def clean(self):
        cleaned = super().clean()
        start, end = cleaned.get("created_from"), cleaned.get("created_to")
        if start and end and start > end:
            self.add_error("created_from", DATE_RANGE_INVALID)
        return cleaned


class OrderFilterSet(django_filters.FilterSet):
    """Parametres de GET /shop/orders/ ; ils se combinent (ET logique)."""

    status = StatusListFilter(
        label="Un ou plusieurs statuts séparés par des virgules (ex. `SUBMITTED,CONFIRMED`)."
    )
    search = django_filters.CharFilter(
        method="filter_search",
        max_length=SEARCH_MAX_LENGTH,
        label="Référence, nom ou téléphone du client (insensible à la casse).",
    )
    created_from = django_filters.DateFilter(
        method="filter_created_from", label="Date `AAAA-MM-JJ` (incluse, heure de Nouakchott)."
    )
    created_to = django_filters.DateFilter(
        method="filter_created_to", label="Date `AAAA-MM-JJ` (incluse, heure de Nouakchott)."
    )
    ordering = django_filters.ChoiceFilter(
        choices=[(value, value) for value in ORDER_ORDERINGS],
        method="filter_ordering",
        label="Tri : `-created_at` (défaut), `created_at`, `total_amount`, `-total_amount`.",
    )

    class Meta:
        model = Order
        fields: list = []
        form = OrderFilterForm

    def filter_search(self, queryset: QuerySet, name: str, value: str) -> QuerySet:
        text = value.strip()
        if not text:
            return queryset
        condition = Q(reference__icontains=text) | Q(customer_name__unaccent__icontains=text)
        digits = "".join(char for char in text if char.isdigit())
        if digits:
            condition |= Q(customer_phone__contains=digits)
        return queryset.filter(condition)

    def filter_created_from(self, queryset: QuerySet, name: str, value) -> QuerySet:
        start = datetime.combine(value, time.min, tzinfo=local_tz())
        return queryset.filter(created_at__gte=start)

    def filter_created_to(self, queryset: QuerySet, name: str, value) -> QuerySet:
        end = datetime.combine(value + timedelta(days=1), time.min, tzinfo=local_tz())
        return queryset.filter(created_at__lt=end)

    def filter_ordering(self, queryset: QuerySet, name: str, value: str) -> QuerySet:
        return queryset.order_by(value, "-id" if value.startswith("-") else "id")
