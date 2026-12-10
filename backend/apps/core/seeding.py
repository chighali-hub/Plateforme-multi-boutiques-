"""Donnees de demonstration et de charge (commandes seed_demo et seed_load).

Voir 06-strategie-de-tests.md section 6. Vocabulaire realiste en francais et en
arabe, et images generees en memoire (aucun fichier externe). Ce module ne sert
qu'aux commandes de developpement : il n'est jamais appele par l'API.
"""

import io
import random
from dataclasses import dataclass

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import CommandError
from PIL import Image, ImageDraw

DEMO_DOMAIN = "demo.local"
LOAD_DOMAIN = "load.local"
SEED = 2026


@dataclass(frozen=True)
class Domain:
    """Univers d'une boutique : noms, descriptions, categories et produits."""

    names: tuple[str, ...]
    description_fr: str
    description_ar: str
    categories: tuple[tuple[str, str], ...]
    products: tuple[tuple[str, str], ...]
    price_range: tuple[int, int]


DOMAINS: tuple[Domain, ...] = (
    Domain(
        names=("Aïcha Mode", "Melhfa Chic", "Maison Zeina"),
        description_fr="Melhfas, voiles et parfums de qualité, livrés à Nouakchott.",
        description_ar="ملاحف و خمارات و عطور فاخرة مع التوصيل في نواكشوط.",
        categories=(("Melhfas", "ملاحف"), ("Voiles", "خمارات"), ("Parfums", "عطور")),
        products=(
            ("Melhfa", "ملحفة"),
            ("Voile", "خمار"),
            ("Parfum oud", "عطر عود"),
            ("Encens", "بخور"),
        ),
        price_range=(800, 25_000),
    ),
    Domain(
        names=("Tech Nouakchott", "Phone Center", "Digital Ksar"),
        description_fr="Téléphones, accessoires et réparations au meilleur prix.",
        description_ar="هواتف و إكسسوارات و صيانة بأفضل الأسعار.",
        categories=(("Téléphones", "هواتف"), ("Accessoires", "إكسسوارات")),
        products=(
            ("Téléphone", "هاتف"),
            ("Chargeur", "شاحن"),
            ("Écouteurs", "سماعات"),
            ("Coque", "غطاء"),
        ),
        price_range=(500, 90_000),
    ),
    Domain(
        names=("Dar Salam Épices", "Atar Dattes", "Saveurs du Sahel"),
        description_fr="Épices, dattes et produits du terroir mauritanien.",
        description_ar="بهارات و تمور و منتجات محلية موريتانية.",
        categories=(("Épices", "بهارات"), ("Dattes", "تمور"), ("Thé", "شاي")),
        products=(
            ("Dattes", "تمر"),
            ("Thé vert", "شاي أخضر"),
            ("Mélange d'épices", "خلطة بهارات"),
            ("Miel", "عسل"),
        ),
        price_range=(300, 8_000),
    ),
    Domain(
        names=("Bijoux Chinguetti", "Argent du Désert", "Perles de Ouadane"),
        description_fr="Bijoux artisanaux en argent et accessoires traditionnels.",
        description_ar="مجوهرات فضية تقليدية و إكسسوارات مصنوعة يدويا.",
        categories=(("Bagues", "خواتم"), ("Colliers", "قلائد"), ("Bracelets", "أساور")),
        products=(("Bague", "خاتم"), ("Collier", "قلادة"), ("Bracelet", "سوار")),
        price_range=(1_500, 60_000),
    ),
    Domain(
        names=("Sahara Cuir", "Boutique Ksar", "Artisans de Kiffa"),
        description_fr="Sacs, sandales et coussins en cuir fait main.",
        description_ar="حقائب و صنادل و وسائد جلدية مصنوعة يدويا.",
        categories=(("Sacs", "حقائب"), ("Sandales", "صنادل")),
        products=(("Sac en cuir", "حقيبة جلدية"), ("Sandales", "صندل"), ("Coussin", "وسادة")),
        price_range=(2_000, 35_000),
    ),
)

COLORS = (
    ("bleu", "أزرق", (30, 64, 175)),
    ("rouge", "أحمر", (185, 28, 28)),
    ("vert", "أخضر", (21, 128, 61)),
    ("noir", "أسود", (23, 23, 23)),
    ("doré", "ذهبي", (202, 138, 4)),
    ("blanc", "أبيض", (229, 231, 235)),
)
THEME_COLORS = (
    ("#7C2D5B", "#D4A52A"),
    ("#064E3B", "#D4A52A"),
    ("#1E3A8A", "#F59E0B"),
    ("#7F1D1D", "#FCD34D"),
    ("#111827", "#10B981"),
)


def ensure_local_only(force: bool) -> None:
    """Refuse de remplir une base hors developpement (DEBUG faux), sauf --force."""
    if not settings.DEBUG and not force:
        raise CommandError(
            "Commande reservee au developpement local (DEBUG=1). Ajoutez --force pour "
            "l'executer quand meme."
        )


def rng() -> random.Random:
    """Generateur reproductible : deux executions donnent les memes donnees."""
    return random.Random(SEED)


def shop_name(index: int) -> tuple[str, Domain]:
    domain = DOMAINS[index % len(DOMAINS)]
    base = domain.names[(index // len(DOMAINS)) % len(domain.names)]
    round_number = index // (len(DOMAINS) * len(domain.names))
    return (f"{base} {round_number + 1}" if round_number else base), domain


def round_price(value: int) -> int:
    return max(50, int(round(value / 50) * 50))


def _image_bytes(color: tuple[int, int, int], size: int, label: str = "", fmt="JPEG") -> bytes:
    image = Image.new("RGB", (size, size), color)
    draw = ImageDraw.Draw(image)
    light = tuple(min(channel + 60, 255) for channel in color)
    for offset in range(0, size, max(size // 8, 1)):
        draw.line([(offset, 0), (0, offset)], fill=light, width=max(size // 40, 1))
    if label:
        draw.text((size // 10, size // 10), label, fill=(255, 255, 255))
    buffer = io.BytesIO()
    image.save(buffer, format=fmt, quality=85)
    return buffer.getvalue()


def image_file(
    color: tuple[int, int, int], size: int = 600, label: str = "", name: str = "image.jpg"
) -> ContentFile:
    """Image JPEG generee (motif raye + etiquette), prete pour les services d'images."""
    return ContentFile(_image_bytes(color, size, label), name=name)
