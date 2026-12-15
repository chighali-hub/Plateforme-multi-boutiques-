# 02 — Phases de réalisation du frontend

> Le frontend est réalisé en **14 phases**. Chaque phase a **sa propre branche** et sa PR. Une branche part de `dev`, ou d'une autre phase encore en revue, en suivant **la règle des PR empilées** de [05-regles-de-travail.md §4](05-regles-de-travail.md). L'équipe compte 4 développeurs.

---

## 1. Vue d'ensemble

| # | Phase | Branche | Dépend de | Vague |
|---|---|---|---|---|
| 1 | Compléments du socle technique | `feat/front-01-socle` | — | 1 |
| 2 | Système de design et composants | `feat/front-02-design-system` | 1 | 2 |
| 3 | Socle applicatif : routes, langues, API, session | `feat/front-03-socle-applicatif` | 1 | 2 |
| 4 | Illustrations et états | `feat/front-04-illustrations-etats` | 1 | 2 |
| 5 | Accueil et recherche | `feat/front-05-accueil-recherche` | 2, 3, 4 | 3 |
| 6 | Page boutique et fiche produit | `feat/front-06-page-boutique` | 2, 3, 4 | 3 |
| 7 | Panier, paiement et suivi des commandes | `feat/front-07-panier-paiement` | 6 | 4 |
| 8 | Authentification des boutiques | `feat/front-08-auth-boutique` | 2, 3, 4 | 3 |
| 9 | Onboarding, profil, paramètres, notifications | `feat/front-09-onboarding-profil` | 8 | 4 |
| 10 | Tableau de bord boutique et recharge | `feat/front-10-dashboard-boutique` | 8 | 4 |
| 11 | Catalogue : catégories et produits | `feat/front-11-catalogue` | 2, 3, 4 | 3 |
| 12 | Import en masse Excel + ZIP | `feat/front-12-import` | 11 | 4 |
| 13 | Commandes de la boutique | `feat/front-13-commandes-boutique` | 10 | 5 |
| 14 | Espace administrateur | `feat/front-14-admin` | 2, 3, 4 | 5 |

### Les vagues

```
Vague 1 :  [1 socle]
Vague 2 :  [2 design system] [3 socle applicatif] [4 illustrations]          (en parallèle)
Vague 3 :  [5 accueil] [6 page boutique] [8 auth boutique] [11 catalogue]     (en parallèle)
Vague 4 :  [7 panier] [9 onboarding] [10 dashboard] [12 import]               (en parallèle)
Vague 5 :  [13 commandes] [14 admin]                                          (en parallèle)
```

Une phase de la vague N+1 peut **commencer avant** la fusion de la phase dont elle dépend, en créant sa branche à partir de celle-ci et en ouvrant une **PR empilée** ([05](05-regles-de-travail.md) §4). Exemple : le développeur de la phase 12 crée `feat/front-12-import` depuis `feat/front-11-catalogue` sans attendre la fusion de la phase 11.

### Répartition proposée

| Développeur | Phases | Logique |
|---|---|---|
| Dev A | 1, 2, 11, 12 | Socle et design system, puis les écrans qui les utilisent le plus (catalogue, import) |
| Dev B | 3, 10, 13 | Socle applicatif (session, API), puis le tableau de bord et les commandes qui en dépendent |
| Dev C | 4, 8, 9 | Illustrations et états, puis tout le parcours d'inscription et d'onboarding |
| Dev D | 5, 6, 7, 14 | Site public de bout en bout, puis l'espace administrateur |

Pendant la vague 1, les développeurs B, C et D préparent leurs maquettes, leurs textes FR et AR et leurs scénarios de test, et relisent la phase 1.

---

## 2. Définition de « terminé » (toutes les phases)

- [ ] Pages conformes à [03-pages-et-parcours.md](03-pages-et-parcours.md) et appels conformes à la [référence de l'API](../Documentation-API/03-reference-api.md).
- [ ] Uniquement des composants et des rôles de couleur du [système de design](09-systeme-de-design.md), aucune valeur de couleur en dur.
- [ ] Chaque écran testé en **FR et AR (RTL)**, **clair et sombre**, **téléphone et ordinateur**.
- [ ] Chaque liste et chaque requête a ses états **chargement, vide, erreur** ([10](10-illustrations-et-etats.md)).
- [ ] Aucun texte en dur ; les fichiers FR et AR ont les mêmes clés (`npm run i18n:check`).
- [ ] Tests écrits selon [06](06-strategie-de-tests.md) ; couverture ≥ 80 % sur les fichiers modifiés.
- [ ] `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test`, `npm run build` sans erreur ; CI verte.
- [ ] Aucune alerte d'accessibilité axe-core de niveau « serious » ou « critical ».
- [ ] Documentation mise à jour si quelque chose a changé.

---

## 3. Détail des phases

### Phase 0 — Socle frontend (déjà fait)
**Branche :** `chore/documentation-frontend` · fusionnée dans `dev`

Déjà livré avec cette documentation, à ne pas refaire :

1. Projet `frontend/` : Vite 8 + React 19 + TypeScript 6 strict, versions exactes figées et `package-lock.json` versionné ([04](04-architecture.md) §1-2).
2. **React Compiler** (via `@rolldown/plugin-babel`) et **Tailwind CSS 4** (`@tailwindcss/vite`).
3. `src/design-system/tokens.css` : rôles Oasis clair et sombre, Registre (`data-space="admin"`) clair et sombre, polices auto-hébergées Inter et IBM Plex Sans Arabic (Fontsource) ([09](09-systeme-de-design.md)).
4. Script externe `public/theme-init.js` qui applique le thème avant le premier affichage (pas de script en ligne, à cause de la CSP) ; `src/shared/lib/theme.ts`.
5. ESLint 9 (hooks avec règles du compilateur, `react-refresh`, `jsx-a11y`, interdiction des classes physiques `ml-`/`mr-`/`left-`/`right-`…, interdiction de `dangerouslySetInnerHTML`), Prettier avec tri des classes Tailwind.
6. Vitest + Testing Library + jsdom, seuil de couverture 80 %.
7. `frontend/Dockerfile` (étapes `dev`, `build`, `prod`), configuration nginx de production (en-têtes de sécurité, repli SPA, proxy `/api` et `/media`), service `frontend` du `docker-compose.yml` ([04](04-architecture.md) §8).
8. Workflow `ci-frontend.yml` (`front-lint`, `front-test`, `front-build`) ([04](04-architecture.md) §9).
9. Page d'accueil provisoire qui vérifie la connexion à l'API et bascule clair/sombre ; budget du bundle contrôlé (`npm run check:bundle`).

**Vérifiable :** `docker compose up` sert la page provisoire sur http://localhost:5173 avec « API connectée » ; la CI frontend est verte.

### Phase 1 — Compléments du socle technique
**Branche :** `feat/front-01-socle` · **Dev A** · **Vague 1**

1. Règle ESLint de **frontières entre dossiers** (`design-system/` et `shared/` n'importent pas `features/` ; une feature n'importe une autre feature que par son `index.ts`) ([04](04-architecture.md) §3).
2. MSW configuré pour les tests (serveur Node, gestionnaires vides) ; Playwright configuré (navigateurs, captures en cas d'échec) sans encore de scénario.
3. Script `api:types` et premier `src/shared/api/schema.d.ts` généré depuis le backend.
4. Fonction `cn()` (`clsx` + `tailwind-merge`) et `class-variance-authority`.

**Vérifiable :** `npm run api:types` régénère le schéma sans différence ; un test d'exemple utilise MSW ; la CI frontend est verte ; le badge « Memo ✨ » apparaît dans les outils de développement React.

### Phase 2 — Système de design et composants
**Branche :** `feat/front-02-design-system` · **Dev A** · **Vague 2**

Tous les composants de [09 §9](09-systeme-de-design.md) : boutons, champs (dont `OtpInput`, `PhoneInput`, `PriceInput`, `FileDropzone`, `ColorPicker`), cartes (`ShopCard`, `ProductCard`, `StatCard`, `ExpiryCard`), `StatusBadge`, `DataTable` (tri, sélection, actions groupées, vue cartes sur téléphone), `Pagination`, `Tabs`, `Stepper`, `Dialog`, `AlertDialog`, `Drawer`, `Toast`, `Tooltip`, `DropdownMenu`, `Banner`, `Skeleton`, `ProgressBar`, `ThemeToggle`, `LanguageSwitch`, `Price`, `DateTime`, `PhoneLink`, `WhatsAppButton` ; fonctions `cn`, `readableOn`, `ensureContrast`, formatage des montants et des dates. Une page de présentation **réservée au développement** (`/_design`) montre chaque composant dans toutes ses variantes, en FR et AR, en clair et en sombre.

`NotificationBell`, `UserMenu`, `Sidebar` / `Topbar` au-delà des coquilles de la phase 3, et `RevenueChart` sont livrés avec les phases de leurs écrans.

**Tests :** chaque composant (rendu, clavier, accessibilité) ; `readableOn` et `ensureContrast`.

### Phase 3 — Socle applicatif
**Branche :** `feat/front-03-socle-applicatif` · **Dev B** · **Vague 2**

1. Routeur complet avec des pages vides pour chaque route de [03 §1](03-pages-et-parcours.md), chargement à la demande par espace.
2. Coquilles `PublicLayout`, `ShopLayout`, `AdminLayout`, `AuthLayout` (en-tête, menu latéral, tiroir mobile, `data-space`).
3. i18n FR/AR : configuration, détection, `dir="rtl"`, espaces de noms, script `i18n:check`.
4. Client API ([07](07-integration-api.md)) : instance axios, `Accept-Language`, jeton, **rafraîchissement unique en cas d'expiration**, conversion des erreurs, clés de requêtes TanStack Query.
5. Session : connexion, déconnexion, `GET /auth/me/`, gardes `RequireShop`, `RequireShopState`, `RequireAdmin`, redirections de [03 §4.1](03-pages-et-parcours.md), gestion globale de `SHOP_EXPIRED` / `SHOP_BLOCKED`.
6. Gestionnaires MSW de base, fabriques de données de test typées.

**Tests :** rafraîchissement du jeton (une seule requête de refresh pour plusieurs `401` simultanés), redirections par état, bascule RTL, conversion des erreurs.

### Phase 4 — Illustrations et états
**Branche :** `feat/front-04-illustrations-etats` · **Dev C** · **Vague 2**

Toutes les illustrations de [10](10-illustrations-et-etats.md) en composants SVG ; composants `EmptyState`, `ErrorState`, `SuccessState`, `LoadingState` ; squelettes types (grille de cartes, tableau, fiche, tableau de bord) ; pages 404, erreur inattendue, hors connexion, `/compte-expire`, `/compte-bloque` ; `ErrorBoundary` par espace ; animations de succès (coche dessinée).

**Tests :** chaque état rendu en FR et AR ; « réduire les animations » respecté ; `ErrorBoundary` affiche l'état d'erreur.

### Phase 5 — Accueil et recherche
**Branche :** `feat/front-05-accueil-recherche` · **Dev D** · **Vague 3**

Accueil (bandeau, grille de `ShopCard` avec couleurs de chaque boutique, « Voir plus »), barre de recherche avec **suggestions** (attente de 250 ms, navigation au clavier, `aria-activedescendant`), page de résultats, état vide, préchargement de la page boutique au survol. [03 §2.1-2.2](03-pages-et-parcours.md).

**Tests :** suggestions (attente, clavier), recherche dans la langue active, couleurs de texte lisibles sur les cartes.

### Phase 6 — Page boutique et fiche produit
**Branche :** `feat/front-06-page-boutique` · **Dev D** · **Vague 3**

En-tête aux couleurs de la boutique, 4 mises en page (`GRID`, `LIST`, `MAGAZINE`, `MINIMAL`), catégories (seulement s'il y en a plusieurs), filtres dans l'URL, grille de produits, fiche produit (page et fenêtre), boutons Appeler et WhatsApp, 404 de boutique. [03 §2.3-2.4](03-pages-et-parcours.md).

**À savoir :** la boutique se lit avec la clé `qk.publicShop(slug, lang)`, langue comprise, déjà utilisée par le préchargement de l'accueil ; les clés des produits contiennent aussi `lang` ([07 §3](07-integration-api.md), « la langue fait partie de la clé »).

**Tests :** filtres combinés et erreurs `400`, affichage des catégories, conservation des filtres au retour arrière, contenu rechargé au changement de langue.

### Phase 7 — Panier, paiement et suivi des commandes
**Branche :** `feat/front-07-panier-paiement` · **Dev D** · **Vague 4**

Store du panier par boutique (Zustand + `localStorage`), animation d'ajout, tiroir du panier avec **devis**, page de paiement (acompte, banques avec bouton Copier, formulaire, capture), gestion de `CART_CHANGED` et `THROTTLED`, confirmation animée, `/mes-commandes` avec interrogation toutes les 60 s et notifications de changement de statut. [03 §2.5-2.8](03-pages-et-parcours.md).

**Tests :** panier séparé par boutique et conservé, produits indisponibles retirés, `CART_CHANGED`, avertissement si l'acompte est insuffisant ; E2E du parcours d'achat complet.

### Phase 8 — Authentification des boutiques
**Branche :** `feat/front-08-auth-boutique` · **Dev C** · **Vague 3**

Inscription en 3 étapes, code OTP (minuteur, renvoi), connexion avec toutes les réponses de [03 §3.3](03-pages-et-parcours.md), mot de passe oublié en 3 étapes.

**Tests :** validation de chaque étape, chaque code d'erreur de l'API affiché correctement ; E2E inscription → code lu dans Mailpit → onboarding.

### Phase 9 — Onboarding, profil, paramètres, notifications
**Branche :** `feat/front-09-onboarding-profil` · **Dev C** · **Vague 4**

Pages bienvenue, design (galerie + aperçu en direct), conditions ; états « en attente » et « refusée » (motif, renvoi de la demande) ; profil (logo, informations, banques, carte d'identité si refusée) ; paramètres (design, mot de passe, e-mail avec code, préférences) ; cloche et page des notifications. [03 §4.2, 4.10-4.12](03-pages-et-parcours.md).

**Tests :** ordre des étapes d'onboarding, `ONBOARDING_STEP_MISMATCH`, menus grisés selon `permissions`, banques (limite, doublon, dernière banque).

### Phase 10 — Tableau de bord boutique et recharge
**Branche :** `feat/front-10-dashboard-boutique` · **Dev B** · **Vague 4**

Tableau de bord actif (KPI animés, graphique du revenu, `ExpiryCard`, dernières commandes, sélecteur de mois), bandeau d'expiration dans la coquille, page « Charger mon compte » (WhatsApp, historique). [03 §4.3-4.4, 4.9](03-pages-et-parcours.md).

**Tests :** niveaux `OK` / `WARNING` / `DANGER`, mois sans revenu, montants formatés en FR et AR.

### Phase 11 — Catalogue : catégories et produits
**Branche :** `feat/front-11-catalogue` · **Dev A** · **Vague 3**

Catégories (création, modification, réordonnancement, suppression), liste des produits (recherche, filtres, tri, sélection, actions groupées), formulaire de produit (image, noms FR/AR, prix, catégorie, statut, disponibilité). [03 §4.6-4.7](03-pages-et-parcours.md).

**Tests :** au moins un nom obligatoire, prix entier, image requise à la création, résultats des actions groupées (`skipped`), `LIMIT_REACHED`.

### Phase 12 — Import en masse Excel + ZIP
**Branche :** `feat/front-12-import` · **Dev A** · **Vague 4**

Explication et téléchargement du modèle, double zone de dépôt avec progression, suivi du traitement, onglets « Brouillons réussis » et « Lignes en erreur » avec correction en ligne, « Publier la sélection », « Publier cette collection ». [03 §4.8](03-pages-et-parcours.md).

**Tests :** progression de l'envoi, interrogation jusqu'à la fin, affichage des erreurs par ligne, publication partielle (`remaining`) ; E2E avec un vrai Excel et un vrai ZIP.

### Phase 13 — Commandes de la boutique
**Branche :** `feat/front-13-commandes-boutique` · **Dev B** · **Vague 5**

Liste (onglets, recherche, période), détail (capture affichée de façon sécurisée, WhatsApp du client, montants), actions Confirmer / Livrer / Refuser avec confirmations et mise à jour du tableau de bord. [03 §4.5](03-pages-et-parcours.md).

**Tests :** actions possibles selon le statut, `INVALID_STATE_TRANSITION`, motif de refus obligatoire ; E2E de la commande jusqu'à la livraison.

### Phase 14 — Espace administrateur
**Branche :** `feat/front-14-admin` · **Dev D** · **Vague 5**

Connexion admin, tableau de bord, liste et fiche des boutiques (visionneuse de carte d'identité), valider / refuser / bloquer / débloquer, fenêtre « Charger le compte » avec aperçu, produits et retrait, recharges, journal d'audit, paramètres. [03 §5](03-pages-et-parcours.md).

**Tests :** actions possibles selon l'état, aperçu de la recharge, motifs obligatoires, filtres ; E2E validation d'une boutique puis recharge.

---

## 4. Après la phase 14 : préparation de la démonstration

1. Recette des 7 parcours de [03 §6](03-pages-et-parcours.md) sur des données `seed_demo`, dans les 8 combinaisons langue × thème × écran.
2. Audit Lighthouse et axe-core de toutes les pages publiques et des tableaux de bord ; corrections dans des branches `fix/…` ou `perf/…`.
3. PR `dev → main` par le responsable du dépôt.
