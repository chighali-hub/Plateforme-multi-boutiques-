# 05 — Règles de travail

## Rappels qui priment sur toute autre consigne

- **S'arrêter et demander l'autorisation explicite avant chaque commit, chaque push et chaque fusion.**
- **Ne jamais fusionner une branche simple vers `main` ni pousser en direct sur `main` ou `dev`.**
- **Aucun nom d'outil, d'agent ni de personne dans les commits et les demandes de fusion, aucun emoji, aucune ligne de co-auteur.**

Ces règles s'appliquent à tous les membres de l'équipe et à tout assistant ou outil automatisé. Elles complètent [`Documentation-API/08-regles-du-travail.md`](../Documentation-API/08-regles-du-travail.md), qui reste valable pour tout le dépôt.

---

## 1. Branches

| Branche | Rôle |
|---|---|
| `main` | Version livrée ; reçoit `dev` par une PR du responsable du dépôt (fusion par *merge commit*) |
| `dev` | Intégration ; protégée : PR obligatoire, CI verte, branche à jour |
| `feat/front-NN-<nom>` | Une phase du frontend ([02-phases.md](02-phases.md)) |
| `fix/…`, `refactor/…`, `chore/…`, `sec/…`, `perf/…`, `test/…` | Corrections et travaux ponctuels |

- **Une branche créée n'est jamais supprimée**, ni sur GitHub ni en local, même après sa fusion (ne pas cocher « Delete branch », ne pas utiliser `--delete-branch` ni `git branch -D`).
- Fusion d'une PR vers `dev` : **squash**.
- `git push --force` est interdit ; seul `git push --force-with-lease` est permis, et **uniquement sur sa propre branche** (cas du §4).

---

## 2. Déroulement normal d'une phase (branche créée depuis `dev`)

```bash
git switch dev && git pull origin dev
git switch -c feat/front-05-accueil-recherche
# ... travail, tests ...
npm run lint && npm run typecheck && npm run test      # dans frontend/
# Demander l'autorisation, puis :
git add <fichiers> && git commit -m "feat(public): ajoute la grille des boutiques"
git push -u origin feat/front-05-accueil-recherche
gh pr create --base dev                                # PR vers dev
# Après la fusion de la PR :
git switch dev && git pull --ff-only origin dev        # la branche est conservée
```

Si une autre PR est fusionnée dans `dev` avant la vôtre, GitHub exige que votre branche soit **à jour** : `git fetch origin && git merge origin/dev` (ou bouton « Update branch »), puis push. La CI se relance.

---

## 3. Commits et demandes de fusion

Format : `<type>(<portée>): <description à l'impératif, en français>`.

| Portées du frontend | Exemples |
|---|---|
| `front` (outillage, configuration), `design-system`, `public`, `cart`, `shop`, `admin`, `i18n`, `api` | `feat(design-system): ajoute la carte StatCard` · `fix(cart): conserve le panier après rechargement` · `chore(front): met à jour Vite` |

Description de PR : objet, pages livrées, endpoints utilisés, captures d'écran **FR clair, AR sombre et téléphone**, vérifications cochées ([02 §2](02-phases.md)), écarts avec la documentation.

---

## 4. ⭐ Règle des PR empilées : branche B créée depuis la branche A, deux PR ouvertes en même temps, sans conflit

### 4.1 Le problème à éviter

La phase B dépend de la phase A (exemple : l'import, phase 12, utilise les écrans du catalogue, phase 11). On veut avancer sur B **sans attendre** la fusion de A, et faire relire les deux PR **en parallèle**.

Si l'on ouvre naïvement les deux PR vers `dev`, la PR B montre aussi tout le travail de A, ce qui la rend difficile à relire. Et après la fusion de A par **squash**, `dev` contient A sous la forme d'**un nouveau commit**, alors que B contient toujours les anciens commits de A. Git voit deux versions des mêmes fichiers : **conflit**. C'est exactement ce qui s'est produit entre les phases 7 et 8 du backend.

### 4.2 La solution en une phrase

> **La PR B vise la branche A (et non `dev`). Après la fusion de A, B est transplantée sur `dev` avec `git rebase --onto`, puis sa PR est redirigée vers `dev`.**

```
           ┌── PR A : feat/A ──────────────► dev
dev ───────┤
           └── feat/A ── feat/B
                          └── PR B : feat/B ──► feat/A   (tant que A n'est pas fusionnée)

Après la fusion de A :   dev(+A) ── feat/B'      └── PR B : feat/B ──► dev
```

### 4.3 Procédure pas à pas

**Étape 1 — Créer B à partir de A**
```bash
git fetch origin
git switch feat/front-11-catalogue
git pull origin feat/front-11-catalogue
git switch -c feat/front-12-import
```

**Étape 2 — Pousser et ouvrir les deux PR en même temps**
```bash
# PR A (par l'auteur de A), vers dev :
gh pr create --base dev --head feat/front-11-catalogue
# PR B (par l'auteur de B), vers la branche A :
git push -u origin feat/front-12-import
gh pr create --base feat/front-11-catalogue --head feat/front-12-import \
  --title "feat(shop): phase 12 - import en masse" \
  --body "PR empilée sur la phase 11 : ne pas fusionner avant la PR de la phase 11."
```
Résultat : **aucun conflit**. La PR B ne montre **que** les changements de B, et la CI tourne sur les deux branches à chaque push. Les deux PR se relisent en parallèle.

**Étape 3 — Si A change pendant la revue**, l'auteur de B suit A :
```bash
git fetch origin
git switch feat/front-12-import
git rebase origin/feat/front-11-catalogue
git push --force-with-lease origin feat/front-12-import
```

**Étape 4 — Fusionner A en premier** (squash vers `dev`). Ne jamais fusionner B avant A, ni B dans A.

**Étape 5 — Tout de suite après la fusion de A**, l'auteur de B transplante **uniquement ses propres commits** sur `dev` :
```bash
git fetch origin
git switch feat/front-12-import
git rebase --onto origin/dev origin/feat/front-11-catalogue
# « prends les commits de B qui viennent APRÈS A, et repose-les sur dev »
npm run lint && npm run typecheck && npm run test     # vérifier avant de pousser
git push --force-with-lease origin feat/front-12-import
gh pr edit feat/front-12-import --base dev            # la PR B vise maintenant dev
```
Comme `dev` contient exactement A, il n'y a **rien à résoudre**. La CI se relance, puis la PR B se fusionne normalement (squash).

### 4.4 Conditions pour que cela marche sans conflit

| Condition | Pourquoi |
|---|---|
| La branche A **n'est jamais supprimée** (notre règle) | L'étape 5 a besoin de `origin/feat/A` pour savoir où commence B |
| A ne réécrit pas son historique (pas de `--force-with-lease` sur A) tant que B existe | Sinon les anciens commits de A ne sont plus reconnus. Si c'est inévitable, l'auteur de A communique l'ancien identifiant du dernier commit, et B fait `git rebase --onto origin/dev <ancien-sha-de-A>` |
| B a suivi la dernière version de A (étape 3) avant l'étape 5 | Garantit que B ne contient aucun ancien commit de A |
| L'étape 5 est faite **avant** toute autre fusion dans `dev` | Sinon B devra aussi intégrer ces autres changements (conflits possibles, mais normaux) |
| La description de la PR B indique « PR empilée sur … » | Personne ne la fusionne par erreur dans A |

### 4.5 Chaîne de trois branches (A → B → C)

Même principe, de proche en proche :
- PR A vers `dev`, PR B vers `feat/A`, PR C vers `feat/B` ;
- après la fusion de A : rebase de B sur `dev` (étape 5), PR B → `dev` ; **puis** `git rebase --onto origin/feat/B <ancien-sha-de-B> feat/C`, autrement dit C suit la nouvelle version de B ;
- après la fusion de B : rebase de C sur `dev`, PR C → `dev`.

Astuce : `git rebase --update-refs` met à jour plusieurs branches empilées en une seule commande. À utiliser seulement si l'on maîtrise la procédure de base.

### 4.6 Quand ne pas empiler

Si B n'a **pas besoin** du code de A, on crée B **depuis `dev`** (§2) : c'est toujours plus simple. On n'empile que les vraies dépendances de [02 §1](02-phases.md).

---

## 5. Réduire les conflits entre phases parallèles

| Fichier à risque | Règle |
|---|---|
| Traductions | Chaque fonctionnalité a **ses propres** fichiers `src/features/<f>/locales/fr.json` et `ar.json`. Seuls les textes communs sont dans `src/shared/i18n/` |
| Routes | Chaque fonctionnalité exporte `routes.tsx` ; `app/router.tsx` ne fait que les assembler (une ligne par fonctionnalité) |
| Gestionnaires MSW | Un fichier `handlers.ts` par fonctionnalité, assemblés dans `src/test/server.ts` |
| `package.json` / `package-lock.json` | Une nouvelle dépendance est annoncée à l'équipe. En cas de conflit sur le *lockfile* : prendre la version de `dev`, puis relancer `npm install` (ne jamais résoudre un *lockfile* à la main). Après un ajout de dépendance sous Windows, vérifier `docker build --target deps` avant de pousser |
| `queryKeys.ts` (clés de requêtes) | Une ligne par clé. La langue est dans la clé de tout contenu traduit ([07 §3](07-integration-api.md)). Changer la signature d'une clé existante est annoncé à l'équipe |
| `schema.d.ts` (types de l'API) | Jamais modifié à la main : en cas de conflit, le régénérer avec `npm run api:types` |
| `tokens.css` | Modifié seulement par la phase 2 ou par une branche `chore/design-system-…` annoncée |

---

## 6. Conventions de code

| Sujet | Règle |
|---|---|
| Fichiers | Composants en `PascalCase.tsx`, hooks en `useCamelCase.ts`, utilitaires en `camelCase.ts` ; un composant par fichier |
| Exports | Exports nommés (pas d'`export default`, sauf les pages chargées à la demande) |
| Composants | Fonctions pures ; pas de `useMemo`, `useCallback` ni `memo` manuels (React Compiler, [04 §2.3](04-architecture.md)) |
| Styles | Classes Tailwind avec les **rôles** du design system ; aucune couleur en dur ; **propriétés logiques** uniquement (`ms-`, `pe-`, `start-`…) ; variantes avec `cva` |
| Textes | Toujours `t("…")` ; aucun texte visible en dur ; aucune concaténation de phrases (utiliser l'interpolation i18next) |
| Données | Toujours via les hooks TanStack Query de la fonctionnalité (`useShopProducts`…), jamais d'`axios` dans un composant |
| Types | Types de l'API importés de `schema.d.ts` ; `any` interdit (règle ESLint) |
| Accessibilité | Éléments natifs (`button`, `a`, `label`) ; `aria-*` seulement quand c'est nécessaire ; focus visible ; images avec `alt` |
| Journalisation | Pas de `console.log` dans le code fusionné |

---

## 7. Revue de code (frontend)

Le relecteur vérifie, en plus de [`Documentation-API/08` §5](../Documentation-API/08-regles-du-travail.md) :

1. Conformité aux pages ([03](03-pages-et-parcours.md)) et à l'API ([07](07-integration-api.md)).
2. Design system : rôles de couleur, composants existants réutilisés, animations du catalogue ([09](09-systeme-de-design.md)).
3. Les 8 combinaisons langue × thème × écran (captures dans la PR).
4. États chargement / vide / erreur présents ([10](10-illustrations-et-etats.md)).
5. Sécurité ([08](08-securite.md)) : aucun `dangerouslySetInnerHTML`, aucune donnée sensible journalisée, liens externes protégés.
6. Tests présents et utiles ([06](06-strategie-de-tests.md)).
