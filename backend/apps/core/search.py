"""Recherche tolerante aux fautes (boutiques et produits du site public).

Voir 05-aspects-transversaux.md section 9. Le texte stocke (`search_name`,
`search_text_*`) et le texte saisi passent par la meme normalisation
(apps.core.text.normalize_search_text). Un mot de la requete correspond a un
texte s'il y est contenu (LIKE, accelere par les index GIN trigrammes), ou s'il
est a une distance de Levenshtein <= k d'un mot du texte ou du debut d'un mot.
Les valeurs saisies sont toujours passees en parametres SQL (07-securite.md
section 5).
"""

import re
from dataclasses import dataclass

from django.db.models import BooleanField, Case, Expression, F, IntegerField, Q, Value, When
from django.db.models.expressions import Combinable

from .text import normalize_search_text

SEARCH_MAX_LENGTH = 100
SEARCH_MAX_WORDS = 5
SEARCH_MIN_LENGTH = 2
# levenshtein() de fuzzystrmatch refuse les chaines de plus de 255 caracteres.
LEVENSHTEIN_MAX_LENGTH = 255

_ARABIC_LETTER = re.compile(r"[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]")

# Points de pertinence (05 section 9.4).
SCORE_NAME_EQUALS = 100
SCORE_NAME_STARTS = 50
SCORE_NAME_CONTAINS = 30
SCORE_NAME_FUZZY = 15
SCORE_TEXT_CONTAINS = 10
SCORE_TEXT_FUZZY = 5


@dataclass(frozen=True)
class SearchQuery:
    """Requete normalisee : texte complet et mots retenus (5 au plus, 2 lettres au moins)."""

    text: str = ""
    tokens: tuple[str, ...] = ()

    def __bool__(self) -> bool:
        return bool(self.tokens)


def parse_search(raw: str | None) -> SearchQuery:
    """Normalise la saisie ; une requete de moins de 2 caracteres est ignoree (vide)."""
    text = normalize_search_text(raw or "")
    if len(text) < SEARCH_MIN_LENGTH:
        return SearchQuery()
    tokens = tuple(word for word in text.split() if len(word) > 1)[:SEARCH_MAX_WORDS]
    return SearchQuery(text=text, tokens=tokens) if tokens else SearchQuery()


def tolerance(token: str) -> int:
    """Nombre de fautes tolerees pour un mot (05 section 9.3).

    Latin : 0 jusqu'a 3 lettres, 1 de 4 a 5, 2 a partir de 6. Arabe : les mots
    sont courts et les pluriels irreguliers inserent une voyelle longue, d'ou
    1 faute des 3 lettres (`عطر` -> `عطور`) et 2 des 5 lettres
    (`ملحفه` -> `ملاحف`).
    """
    length = len(token)
    if _ARABIC_LETTER.search(token):
        if length >= 5:
            return 2
        return 1 if length >= 3 else 0
    if length >= 6:
        return 2
    return 1 if length >= 4 else 0


class FuzzyWordMatch(Expression):
    """Vrai si un mot de `field` est a <= k fautes de `token`, entier ou en prefixe.

    EXISTS (SELECT 1 FROM unnest(string_to_array(<field>, ' ')) AS search_word
            WHERE char_length(search_word) <= 255
              AND (levenshtein_less_equal(%s, search_word, k) <= k
                   OR levenshtein_less_equal(%s, left(search_word, char_length(%s)), k) <= k))

    Le mot recherche et k sont des parametres SQL, jamais concatenes.
    """

    conditional = True
    output_field = BooleanField()

    def __init__(self, field: str | Combinable, token: str, max_distance: int):
        super().__init__(output_field=BooleanField())
        self.source = F(field) if isinstance(field, str) else field
        self.token = token[:LEVENSHTEIN_MAX_LENGTH]
        self.max_distance = int(max_distance)

    def get_source_expressions(self):
        return [self.source]

    def set_source_expressions(self, exprs):
        (self.source,) = exprs

    def resolve_expression(
        self, query=None, allow_joins=True, reuse=None, summarize=False, for_save=False
    ):
        clone = self.copy()
        clone.source = self.source.resolve_expression(
            query, allow_joins, reuse, summarize, for_save
        )
        return clone

    def as_sql(self, compiler, connection):
        field_sql, field_params = compiler.compile(self.source)
        sql = (
            f"EXISTS (SELECT 1 FROM unnest(string_to_array({field_sql}, ' ')) AS search_word "
            f"WHERE char_length(search_word) <= {LEVENSHTEIN_MAX_LENGTH} AND ("
            "levenshtein_less_equal(%s, search_word, %s) <= %s "
            "OR levenshtein_less_equal(%s, left(search_word, char_length(%s)), %s) <= %s))"
        )
        k = self.max_distance
        return sql, (*field_params, self.token, k, k, self.token, self.token, k, k)


def word_matches(field: str, token: str) -> Q:
    """Condition « le mot est trouve dans `field` » : contenu, ou a k fautes pres."""
    contains = Q(**{f"{field}__contains": token})
    k = tolerance(token)
    return contains | Q(FuzzyWordMatch(field, token, k)) if k else contains


def filter_by_words(queryset, field: str, query: SearchQuery):
    """Chaque mot de la requete doit etre trouve dans `field` (ET logique)."""
    for token in query.tokens:
        queryset = queryset.filter(word_matches(field, token))
    return queryset


def _points(field: str, token: str, contains: int, fuzzy: int) -> Case:
    """`contains` points si le mot est contenu, sinon `fuzzy` points s'il est proche."""
    whens = [When(**{f"{field}__contains": token}, then=Value(contains))]
    k = tolerance(token)
    if k:
        whens.append(When(FuzzyWordMatch(field, token, k), then=Value(fuzzy)))
    return Case(*whens, default=Value(0), output_field=IntegerField())


def _prefix_points(field: str, query: SearchQuery, points: int) -> Case:
    return Case(
        When(**{f"{field}__startswith": query.text}, then=Value(points)),
        default=Value(0),
        output_field=IntegerField(),
    )


def shop_relevance(query: SearchQuery, text_field: str) -> Expression:
    """Score d'une boutique (05 section 9.4) : nom (`search_name`) puis texte de la langue."""
    score = Case(
        When(search_name=query.text, then=Value(SCORE_NAME_EQUALS)),
        default=Value(0),
        output_field=IntegerField(),
    ) + _prefix_points("search_name", query, SCORE_NAME_STARTS)
    for token in query.tokens:
        score += _points("search_name", token, SCORE_NAME_CONTAINS, SCORE_NAME_FUZZY)
        score += _points(text_field, token, SCORE_TEXT_CONTAINS, SCORE_TEXT_FUZZY)
    return score


def product_relevance(query: SearchQuery, text_field: str) -> Expression:
    """Score d'un produit : `search_text_*` commence par le nom du produit (05 section 9.4)."""
    score = _prefix_points(text_field, query, SCORE_NAME_STARTS)
    for token in query.tokens:
        score += _points(text_field, token, SCORE_NAME_CONTAINS, SCORE_NAME_FUZZY)
    return score
