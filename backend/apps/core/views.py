from django.db import connection
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthView(APIView):
    """Verifie que l'API et la base de donnees repondent."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(
        tags=["Systeme"],
        summary="Etat de sante de l'API",
        responses=inline_serializer("Health", fields={"status": serializers.CharField()}),
    )
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"status": "ok"})


class PublicEndpointMixin:
    """Endpoints du site public (🌐) : sans compte, ni authentification.

    `authentication_classes` est vide : un jeton perime envoye par le navigateur
    ne transforme pas une page publique en 401. La limite de debit `anon` (par
    adresse IP) s'applique.
    """

    permission_classes = [AllowAny]
    authentication_classes: list = []


def absolute_url(request, url: str | None) -> str | None:
    """URL absolue d'un fichier public (03 section 0.7), ou None."""
    if not url:
        return None
    return request.build_absolute_uri(url) if request is not None else url
