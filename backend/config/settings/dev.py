"""Parametres de developpement (Docker local)."""

from .base import *  # noqa: F401,F403

DEBUG = True

# Le serveur Vite transmet l'hote du navigateur : localhost, ou l'adresse IP de la machine
# quand le site est teste depuis un telephone. Developpement seulement.
ALLOWED_HOSTS = ["*"]
