"""Limite « 10 commandes par jour par numero de telephone » (07-securite.md section 6).

Voir 05-aspects-transversaux.md section 4.4. La limite par adresse IP (5/heure)
est la portee `order_submit` de ScopedRateThrottle ; celle-ci a pour cle le
numero normalise du client.
"""

from datetime import timedelta

from django.core.exceptions import ValidationError
from django.utils import timezone
from rest_framework.settings import api_settings
from rest_framework.throttling import BaseThrottle, SimpleRateThrottle

from apps.core.validators import normalize_phone

from .models import Order

PHONE_SCOPE = "order_phone"


class PhoneRateThrottle(BaseThrottle):
    """Refuse une nouvelle commande si le numero en a deja passe 10 en 24 heures.

    Ce sont les commandes enregistrees qui comptent (et non les essais) : une
    soumission refusee pour une erreur de saisie ne consomme rien. Le compte est
    lu en base, il survit au redemarrage du cache. Un numero absent ou invalide
    n'est pas limite ici : la validation le refusera ensuite (400).
    """

    def __init__(self):
        rate = api_settings.DEFAULT_THROTTLE_RATES.get(PHONE_SCOPE, "10/day")
        self.num_requests, self.duration = SimpleRateThrottle.parse_rate(None, rate)
        self.wait_seconds: float | None = None

    def allow_request(self, request, view) -> bool:
        try:
            phone = normalize_phone(request.data.get("customer_phone"))
        except (ValidationError, AttributeError):
            return True
        since = timezone.now() - timedelta(seconds=self.duration)
        recent = list(
            Order.objects.filter(customer_phone=phone, created_at__gte=since)
            .order_by("-created_at")
            .values_list("created_at", flat=True)[: self.num_requests]
        )
        if len(recent) < self.num_requests:
            return True
        oldest = recent[-1]
        self.wait_seconds = max(
            (oldest + timedelta(seconds=self.duration) - timezone.now()).total_seconds(), 1
        )
        return False

    def wait(self) -> float | None:
        return self.wait_seconds
