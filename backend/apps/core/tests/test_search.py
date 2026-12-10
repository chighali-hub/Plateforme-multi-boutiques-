"""Recherche tolerante aux fautes (05-aspects-transversaux.md section 9).

Les tests de correspondance tournent sur PostgreSQL (fuzzystrmatch, pg_trgm).
"""

import pytest

from apps.core.search import (
    FuzzyWordMatch,
    SearchQuery,
    filter_by_words,
    parse_search,
    shop_relevance,
    tolerance,
)
from apps.shops.models import Shop
from apps.shops.tests.factories import ShopFactory


# --- Normalisation de la requete --------------------------------------------------
@pytest.mark.parametrize(
    "raw, text, tokens",
    [
        ("Melhfa", "melhfa", ("melhfa",)),
        ("  MEL7FA  ", "melhfa", ("melhfa",)),
        ("Téléphones & Accessoires", "telefones acesoires", ("telefones", "acesoires")),
        ("مَلْحَفَة", "ملحفه", ("ملحفه",)),
        ("a melhfa b", "a melhfa b", ("melhfa",)),
        (
            "un deux trois quatre cinq six",
            "un deux trois quatre cinq six",
            ("un", "deux", "trois", "quatre", "cinq"),
        ),
    ],
)
def test_parse_search_normalizes_and_keeps_useful_words(raw, text, tokens):
    assert parse_search(raw) == SearchQuery(text=text, tokens=tokens)


@pytest.mark.parametrize("raw", [None, "", "   ", "a", "é", "!!", "a b c"])
def test_parse_search_too_short_or_single_letters_is_empty(raw):
    assert not parse_search(raw)


@pytest.mark.parametrize(
    "token, expected",
    [
        ("ab", 0),
        ("abc", 0),
        ("melf", 1),
        ("melfa", 1),
        ("melhfa", 2),
        ("acesoires", 2),
        ("عط", 0),
        ("عطر", 1),
        ("عطور", 1),
        ("ملحف", 1),
        ("ملحفه", 2),
        ("ملاحفه", 2),
    ],
)
def test_tolerance_depends_on_length_and_alphabet(token, expected):
    assert tolerance(token) == expected


# --- Correspondance sur PostgreSQL ------------------------------------------------
@pytest.fixture
def shops(db):
    return {
        "aicha": ShopFactory(
            name="Aïcha Mode",
            description_fr="Melhfas, voiles et parfums",
            description_ar="ملاحف و خمارات و عطور",
        ),
        "tech": ShopFactory(
            name="Tech Shop",
            description_fr="Téléphones et accessoires",
            description_ar="هواتف و إكسسوارات",
        ),
    }


def matching(query: str, field: str = "search_text_fr") -> set[str]:
    found = filter_by_words(Shop.objects.all(), field, parse_search(query))
    return set(found.values_list("name", flat=True))


@pytest.mark.parametrize(
    "query, field, expected",
    [
        ("melehfa", "search_text_fr", {"Aïcha Mode"}),
        ("telefone", "search_text_fr", {"Tech Shop"}),
        ("acesoire", "search_text_fr", {"Tech Shop"}),
        ("melf", "search_text_fr", {"Aïcha Mode"}),
        ("عطر", "search_text_ar", {"Aïcha Mode"}),
        ("ملحفة", "search_text_ar", {"Aïcha Mode"}),
        ("voiture", "search_text_fr", set()),
        ("سيارة", "search_text_ar", set()),
        ("هاتف", "search_text_ar", {"Tech Shop"}),
        ("كتب", "search_text_ar", set()),
        ("parfums voiles", "search_text_fr", {"Aïcha Mode"}),
        ("parfums telephones", "search_text_fr", set()),
    ],
)
def test_measured_examples_of_the_documentation(shops, query, field, expected):
    """Tableau « Mesures reelles » de 05 section 9.3."""
    assert matching(query, field) == expected


def test_fuzzy_match_finds_word_with_typos_and_prefixes(shops):
    def ids(token, k):
        return set(
            Shop.objects.filter(FuzzyWordMatch("search_text_fr", token, k)).values_list(
                "name", flat=True
            )
        )

    assert ids("parfun", 1) == {"Aïcha Mode"}
    assert ids("parf", 0) == {"Aïcha Mode"}
    assert ids("prfums", 0) == set()


def test_fuzzy_match_skips_words_longer_than_levenshtein_limit(db):
    """levenshtein() refuse plus de 255 caracteres : ces mots sont ignores, sans erreur."""
    ShopFactory(name="Longue", description_fr="x" * 400 + " melhfa")

    assert matching("melhfe") == {"Longue"}


def test_search_values_are_sql_parameters_not_concatenated(shops):
    """07 section 5 : une saisie hostile est cherchee comme du texte, sans effet SQL."""
    assert matching("'); DROP TABLE shops_shop; --") == set()
    assert Shop.objects.count() == 2


def test_shop_relevance_ranks_name_before_description(db):
    in_name = ShopFactory(name="Melhfa Store", description_fr="Tissus")
    in_description = ShopFactory(name="Chez Fatma", description_fr="Belles melhfas")
    exact = ShopFactory(name="Melhfa", description_fr="Voiles")
    query = parse_search("melhfa")

    ranked = list(
        filter_by_words(Shop.objects.all(), "search_text_fr", query)
        .annotate(relevance=shop_relevance(query, "search_text_fr"))
        .order_by("-relevance")
        .values_list("pk", "relevance")
    )

    assert [pk for pk, _score in ranked] == [exact.pk, in_name.pk, in_description.pk]
    scores = dict(ranked)
    # Nom egal (100) + commence (50) + mot contenu dans le nom (30) + dans le texte (10).
    assert scores[exact.pk] == 190
    assert scores[in_name.pk] == 90
    assert scores[in_description.pk] == 10
