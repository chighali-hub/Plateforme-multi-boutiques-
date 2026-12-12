# 01 — Vue d'ensemble du frontend

> Ce document est le point d'entrée de la documentation du **frontend** de la plateforme multi-boutiques. Le backend est terminé et documenté dans [`docs/Documentation-API`](../Documentation-API/01-vue-d-ensemble.md) : le frontend le consomme sans le modifier.
>
> | Fichier | Contenu |
> |---|---|
> | [02-phases.md](02-phases.md) | Découpage du travail en 14 phases (une branche par phase), vagues, répartition |
> | [03-pages-et-parcours.md](03-pages-et-parcours.md) | Toutes les routes, le contenu de chaque page, les parcours utilisateur |
> | [04-architecture.md](04-architecture.md) | Stack (React + React Compiler + Vite + Tailwind), structure du code, état, Docker |
> | [05-regles-de-travail.md](05-regles-de-travail.md) | Règles Git, **PR empilées sans conflit**, conventions de code, revues |
> | [06-strategie-de-tests.md](06-strategie-de-tests.md) | Tests unitaires, composants, bout en bout, accessibilité, performance |
> | [07-integration-api.md](07-integration-api.md) | Client HTTP, jetons JWT, erreurs, langues, envois de fichiers, rafraîchissements périodiques |
> | [08-securite.md](08-securite.md) | Protection du navigateur, des jetons et des données |
> | [09-systeme-de-design.md](09-systeme-de-design.md) | Couleurs, typographie, mode sombre, arabe (RTL), animations, composants |
> | [10-illustrations-et-etats.md](10-illustrations-et-etats.md) | Illustrations et états : vide, erreur, succès, chargement |

---

## 1. Ce que le frontend doit livrer

Une **application web responsive** (aucune application mobile) qui réunit **trois interfaces** dans un seul projet React :

| Interface | Utilisateur | Accès | Couleur d'accent |
|---|---|---|---|
| **Site public** | Client (sans compte) | Libre | Émeraude |
| **Espace boutique** (dashboard boutique) | Commerçant (`role = SHOP`) | Bouton « Se connecter » du site public | Or |
| **Espace administrateur** (dashboard admin) | Administrateur (`role = ADMIN`) | Lien privé, non affiché sur le site | Bleu marine, thème **Registre** propre à l'admin |

Les trois interfaces partagent les mêmes composants et le même client API ([07](07-integration-api.md)). Le site public et l'espace boutique utilisent le thème **Oasis** ; l'espace administrateur a son propre thème, **Registre**, plus sobre et plus dense ([09](09-systeme-de-design.md)). Elles proposent toutes :

- le **français** et l'**arabe**, avec un affichage **de droite à gauche** (RTL) en arabe ;
- un **mode clair** et un **mode sombre** ;
- un affichage adapté au **téléphone**, à la **tablette** et à l'**ordinateur**.

---

## 2. Rappel du fonctionnement (côté écran)

Les règles métier sont définies dans [`Documentation-API/01-vue-d-ensemble.md`](../Documentation-API/01-vue-d-ensemble.md) (RG-01 à RG-50). Le frontend les **affiche** ; c'est toujours le backend qui les **applique**.

| Sujet | Ce que voit l'utilisateur |
|---|---|
| Client sans compte | Il parcourt les boutiques, remplit **le panier d'une boutique** (conservé dans le navigateur), paie **hors du site**, envoie la **capture**, reçoit un **numéro de commande** et suit ses commandes |
| Panier | Un panier **par boutique**, visible seulement dans cette boutique ; les prix sont toujours recalculés par l'API |
| Acompte | Le montant minimum (30 % par défaut) est **calculé et affiché** : le client n'a rien à calculer |
| Inscription d'une boutique | Formulaire → code reçu par e-mail → page de bienvenue → choix du design → « J'accepte » → attente de validation |
| États d'une boutique | `ONBOARDING`, `PENDING`, `REJECTED`, `ACTIVE`, `EXPIRED`, `BLOCKED` : chaque état a son écran ([03](03-pages-et-parcours.md) §4) |
| Nouvelle commande | La boutique n'en est **pas** prévenue par e-mail : elle la voit dans son dashboard, à sa connexion, par la cloche 🔔 (+1) et la pastille du menu « Commandes » |
| Revenu du mois | Total des commandes **livrées** dans le mois |
| Recharge | La boutique contacte l'administrateur par **WhatsApp** ; l'administrateur prolonge la date d'expiration |

---

## 3. Stack technique

Détails, versions et configuration : [04-architecture.md](04-architecture.md).

| Besoin | Choix |
|---|---|
| Langage | **TypeScript** 6 (mode strict) |
| Bibliothèque d'interface | **React 19** avec le **React Compiler** (mémoïsation automatique) |
| Outil de build et serveur de développement | **Vite** 8 |
| Styles | **Tailwind CSS 4** (plugin `@tailwindcss/vite`, thème en variables CSS) |
| Composants accessibles | **Radix UI** (primitives) habillés avec Tailwind, à la manière de shadcn/ui |
| Routage | **React Router 7** |
| Données serveur | **TanStack Query 5** (cache, rafraîchissement, pagination) |
| État local du navigateur | **Zustand** (panier par boutique, commandes suivies, préférences), persisté dans `localStorage` |
| Client HTTP | **axios** avec des types **générés depuis le schéma OpenAPI** du backend |
| Formulaires | **React Hook Form** + **Zod** |
| Traductions | **i18next** + **react-i18next** (français, arabe) |
| Animations | **CSS** : transitions et animations Tailwind branchées sur les jetons ([09 §7.4](09-systeme-de-design.md)) ; **Motion** seulement si une phase en a besoin, chargé à la demande |
| Icônes | **Lucide** |
| Graphiques | **Recharts** |
| Notifications à l'écran | **Sonner** |
| Tests | **Vitest**, **Testing Library**, **MSW**, **Playwright**, **axe-core** |
| Qualité | **ESLint** (règles du React Compiler incluses), **Prettier** |
| Conteneurs | **Docker** (Node LTS en développement, Nginx en production) |

---

## 4. Principes du frontend

| Principe | Application |
|---|---|
| **L'API fait foi** | Le frontend n'invente aucune règle : prix, acompte, états, droits viennent de l'API. Les contrôles côté navigateur servent au confort, jamais à la sécurité |
| **Types générés** | Les types TypeScript des requêtes et réponses sont générés depuis `/api/schema/` : un changement d'API casse la compilation au lieu de casser la production |
| **Bilingue dès la première ligne** | Aucun texte en dur : tout passe par les fichiers de traduction FR et AR ; toutes les marges utilisent les propriétés logiques (`ms-`, `pe-`…) pour le RTL |
| **Accessible** | WCAG 2.1 AA : contrastes vérifiés, navigation au clavier, lecteurs d'écran |
| **Rapide sur 4G** | Pages en moins de 2 s, images WebP servies par l'API, découpage du code par espace |
| **Professionnel en démonstration** | Système de design soigné, animations sobres, états vides et erreurs illustrés, aucune page « blanche » |

---

## 5. Correspondance avec le backend

| Interface | Endpoints utilisés ([référence API](../Documentation-API/03-reference-api.md)) |
|---|---|
| Site public | `/public/*`, `/public/orders/track/`, `/auth/shop/register/`, `/auth/shop/verify-email/`, `/auth/shop/login/`, `/auth/password/*` |
| Espace boutique | `/shop/*`, `/notifications/*`, `/account/*`, `/auth/me/`, `/auth/token/refresh/`, `/auth/logout/` |
| Espace administrateur | `/auth/admin/login/`, `/admin/*`, `/notifications/*`, `/account/*` |

L'URL publique d'une boutique est construite par le backend : `FRONTEND_URL + /boutiques/<slug>` (champ `public_url`). La route du frontend doit donc rester **`/boutiques/:slug`**.

---

## 6. Glossaire

| Terme | Signification |
|---|---|
| **Espace** | Une des trois interfaces : public, boutique, admin |
| **Coquille** (*shell*) | Mise en page commune d'un espace : en-tête, menu, pied de page |
| **Jeton de conception** (*design token*) | Valeur nommée du design (couleur, espacement, durée d'animation) définie une seule fois |
| **RTL** | *Right-to-left* : affichage de droite à gauche, utilisé en arabe |
| **Illustration d'état** (*spot illustration*) | Petite illustration qui accompagne un état vide, une erreur ou un succès |
| **Squelette** (*skeleton*) | Forme grise animée affichée pendant un chargement à la place du contenu |
| **PR empilée** (*stacked PR*) | PR d'une branche B créée à partir d'une branche A non encore fusionnée ([05](05-regles-de-travail.md) §4) |
