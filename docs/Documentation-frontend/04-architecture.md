# 04 — Architecture technique

> Comment le frontend est construit : outils, configuration de **React Compiler + Vite + Tailwind CSS**, organisation du code, gestion de l'état, Docker et CI.

---

## 1. Stack et politique de versions

| Outil | Version | Rôle |
|---|---|---|
| Node.js | LTS en cours (image `node:24-alpine`) | Exécution des outils |
| TypeScript | 6.0 (6.1+ non supporté par `typescript-eslint`), mode `strict` | Typage |
| React / React DOM | 19 | Interface |
| React Compiler | `babel-plugin-react-compiler` 1.x, appliqué par `@rolldown/plugin-babel` | Mémoïsation automatique à la compilation |
| Vite | 8 (+ `@vitejs/plugin-react` 6) | Serveur de développement, build |
| Tailwind CSS | 4 (`tailwindcss` + `@tailwindcss/vite`) | Styles |
| React Router | 7 (mode bibliothèque : `createBrowserRouter`) | Routage |
| TanStack Query | 5 | Données serveur |
| axios | 1.x | Requêtes HTTP (avec progression des envois) |
| openapi-typescript | 7.x | Types générés depuis le schéma OpenAPI du backend |
| Zustand | 5 | État local (panier, préférences) |
| React Hook Form + Zod | 7.x + 4.x | Formulaires et validation |
| i18next + react-i18next | Majeures stables | Traductions |
| Radix UI, Lucide, Recharts, Sonner | Stables | Composants, icônes, graphiques, toasts (animations en CSS ; Motion chargé à la demande si une phase en a besoin, [09 §7.4](09-systeme-de-design.md)) |
| ESLint | 9 (la 10 n'est pas encore supportée par `eslint-plugin-jsx-a11y`) | Analyse statique |
| Vitest, Testing Library, MSW, Playwright, axe-core | Stables | Tests ([06](06-strategie-de-tests.md)) |

**Règle :** le socle (phase 0) a figé les versions **exactes** dans `package.json` et le fichier `package-lock.json` est versionné. Une version n'est adoptée que si elle a au moins deux semaines. Une mise à jour de dépendance se fait dans sa propre branche `chore/…`.

---

## 2. React Compiler + Vite + Tailwind CSS

### 2.1 Création du projet (déjà fait, phase 0)

Le dossier `frontend/` existe déjà ; cette commande n'est donnée que pour mémoire. Depuis `@vitejs/plugin-react` 6, l'option `babel` du plugin a disparu : le React Compiler passe par `@rolldown/plugin-babel` et le preset `reactCompilerPreset`.

```bash
npm install -D babel-plugin-react-compiler @rolldown/plugin-babel @babel/core tailwindcss @tailwindcss/vite
```

### 2.2 `frontend/vite.config.ts`

```ts
/// <reference types="vitest/config" />
import { fileURLToPath, URL } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiTarget = process.env.VITE_DEV_API_TARGET ?? "http://localhost:8000";

export default defineConfig({
  // React Compiler : appliqué par Babel (preset fourni par plugin-react).
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Même origine que l'API en développement : pas de souci CORS ni de cookies.
    proxy: {
      // Sans changeOrigin : le backend construit les adresses des images avec l'hôte reçu.
      "/api": { target: apiTarget },
      "/media": { target: apiTarget },
    },
  },
  build: {
    target: "es2022",
    sourcemap: "hidden", // cartes de source absentes de l'image de production
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined), // polices : CSP
  },
  test: { environment: "jsdom", globals: true, setupFiles: ["./src/test/setup.ts"] /* + couverture ≥ 80 % */ },
});
```

Le fichier complet est [frontend/vite.config.ts](../../frontend/vite.config.ts).

Pendant la mesure de couverture (`npm run test -- --coverage`), `vite.config.ts` désactive le React Compiler : ses emplacements de cache ajoutent des branches qui n'existent pas dans le code source ([06](06-strategie-de-tests.md)). `npm run test`, `npm run dev` et le build gardent le compilateur.

Dans Docker, `VITE_DEV_API_TARGET=http://backend:8000` (nom du service Compose).

### 2.3 Ce que change le React Compiler

Le compilateur mémorise automatiquement composants, valeurs calculées et fonctions. Conséquences pour l'équipe :

| Règle | Détail |
|---|---|
| **Pas de `useMemo`, `useCallback`, `React.memo` par défaut** | Le compilateur s'en charge. On ne les ajoute que si une mesure (React Profiler) prouve un besoin ; on le justifie en commentaire |
| **Respecter les règles de React** | Composants purs, pas de mutation de props ou d'état, hooks appelés au premier niveau. Un composant qui les enfreint n'est pas optimisé (il reste correct, mais plus lent) |
| **Lint obligatoire** | `eslint-plugin-react-hooks` en configuration recommandée : il inclut les diagnostics du compilateur. Toute alerte bloque la CI |
| **Lire les valeurs qui changent avec un hook** | Le compilateur suppose qu'une valeur lue **hors d'un hook** (fonction d'un module, `localStorage`, `i18n.language`…) ne change jamais : il peut la figer dans un gestionnaire de clic ou dans un texte calculé. On lit la langue avec `useTranslation()`, la session avec `useSession()`, et on traduit avec le `t` renvoyé par le hook, jamais avec une fonction externe. Deux cas rencontrés : un bouton de langue qui proposait toujours la même langue, et un titre de page qui ne suivait plus la langue. Un tel défaut n'apparaît qu'avec le compilateur : lancer `npm run test` (avec compilateur) en plus de la couverture |
| **Sortie de secours** | La directive `"use no memo"` en tête d'une fonction désactive le compilateur pour elle. À n'utiliser que pour contourner un bug, avec un commentaire et un ticket |
| **Vérification** | Dans les outils de développement React, les composants optimisés portent le badge « Memo ✨ » |

### 2.4 Tailwind CSS 4

- Pas de `tailwind.config.js` : la configuration est **en CSS**, dans `src/design-system/tokens.css` (`@import "tailwindcss"`, `@theme`, `@custom-variant dark`). Contenu complet : [09-systeme-de-design.md §10](09-systeme-de-design.md).
- Les classes sont triées automatiquement par `prettier-plugin-tailwindcss`.
- Les variantes conditionnelles de composants sont écrites avec `class-variance-authority` (`cva`) et fusionnées avec `tailwind-merge` (fonction `cn()` dans `src/shared/lib/cn.ts`).

### 2.5 `tsconfig` (extrait)

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "jsx": "react-jsx",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

`baseUrl` est obsolète en TypeScript 6 : on ne le met pas, et les chemins de `paths` commencent par `./`.

---

## 3. Organisation du code

Organisation **par fonctionnalité** : tout ce qui concerne une fonctionnalité (pages, composants, requêtes, schémas, traductions, tests) est au même endroit.

```
frontend/
├── index.html                  charge public/theme-init.js dans le <head> (09 §5)
├── vite.config.ts · tsconfig.json · eslint.config.js · .prettierrc
├── Dockerfile · nginx.conf · .env.example
├── public/                     favicon, images statiques
├── e2e/                        tests Playwright (06)
└── src/
    ├── main.tsx                point d'entrée : tokens.css, polices, providers, router
    ├── app/
    │   ├── providers.tsx       QueryClient, i18n (thème : theme-init.js ; toasts : posés par les coquilles)
    │   ├── router.tsx          toutes les routes (03), chargées à la demande par espace
    │   ├── RootLayout.tsx      racine : titre de l'onglet, défilement, redirection boutique bloquée
    │   ├── i18n.ts             branche les traductions des fonctionnalités (chargées à la demande)
    │   ├── guards/             RequireShop, RequireShopState, RequireAdmin, RedirectIfAuthenticated
    │   └── layouts/            PublicLayout, ShopLayout, AdminLayout, AuthLayout, DashboardShell
    │       └── controls/       menu de l'espace, tiroir de navigation, déconnexion (langue et thème : design-system)
    ├── design-system/
    │   ├── tokens.css          jetons et thèmes (09 §10)
    │   ├── components/         Button, Input, DataTable, Dialog, ShopCard… (09 §9)
    │   └── illustrations/      illustrations d'état en SVG (10)
    ├── features/
    │   ├── public-shops/       accueil, recherche, suggestions
    │   ├── public-shop/        page boutique, produits, fiche produit
    │   ├── cart/               panier par boutique (store Zustand)
    │   ├── checkout/           paiement par capture, confirmation
    │   ├── order-tracking/     suivi des commandes du client
    │   ├── shop-auth/          inscription, OTP, connexion, mot de passe oublié, compte expiré
    │   ├── shop-onboarding/    bienvenue, design, conditions, attente, refus
    │   ├── shop-dashboard/     tableau de bord, recharge
    │   ├── shop-catalog/       catégories, produits, actions groupées
    │   ├── shop-import/        import Excel + ZIP, listes 1 et 2
    │   ├── shop-orders/        commandes
    │   ├── shop-settings/      profil, banques, design, paramètres du compte
    │   ├── notifications/      cloche, liste
    │   └── admin/              connexion, tableau de bord, boutiques, recharges, audit, paramètres
    │       └── (chaque fonctionnalité : pages/, components/, api.ts, schemas.ts, *.test.tsx)
    ├── shared/
    │   ├── api/                client axios, appels typés (http.ts), schema.d.ts généré, erreurs, clés de requêtes (07)
    │   ├── auth/               session, jetons, refresh (07)
    │   ├── i18n/               configuration, fr/, ar/
    │   ├── routing/            page() et indexPage() des routes.tsx, page vide, titre de la page
    │   ├── hooks/              useMediaQuery, useDebounce, useDocumentTitle…
    │   └── lib/                cn, color (contraste), format (MRU, dates), phone, whatsapp, safeUrl, status (libellés des états), storage
    └── test/                   configuration Vitest, serveur MSW, utilitaires de rendu
```

Règles d'import (vérifiées par ESLint, plugin `eslint-plugin-boundaries`, règle `boundaries/dependencies`) :
- `design-system` n'importe rien de `features` ;
- une fonctionnalité n'importe pas les fichiers internes d'une autre : seulement son `index.ts` ;
- `shared` n'importe pas `features`.

---

## 4. Routage

- `createBrowserRouter` avec trois arbres : public, boutique (`/espace-boutique`), admin (préfixe configurable `VITE_ADMIN_BASE_PATH`, défaut `/espace-admin`).
- Chaque espace est **chargé à la demande** (`lazy`) : un client du site public ne télécharge jamais le code des dashboards.
- Les gardes de route redirigent selon la session et l'**état de la boutique** ([03](03-pages-et-parcours.md) §4). Ce n'est qu'un confort : l'API refuse de toute façon les accès interdits.
- Le titre de l'onglet (`document.title`) est mis à jour à chaque page, dans la langue active.
- Le défilement revient en haut à chaque changement de page (`ScrollRestoration`).

---

## 5. Gestion de l'état

| Type d'état | Outil | Exemples |
|---|---|---|
| Données de l'API | **TanStack Query** | Boutiques, produits, commandes, notifications, tableau de bord |
| Session | Module `shared/auth` (mémoire + `localStorage` pour le refresh) | Utilisateur connecté, jeton d'accès |
| État local persistant | **Zustand** + `persist` | Panier de chaque boutique, commandes suivies par le client, thème, langue |
| État d'un formulaire | **React Hook Form** | Inscription, produit, paiement |
| État d'URL | Paramètres de recherche (`useSearchParams`) | Filtres, tri, page, recherche : partageables et conservés au retour arrière |

Clés `localStorage` (toutes préfixées et versionnées) :

| Clé | Contenu |
|---|---|
| `pmb:theme` | `system`, `light` ou `dark` |
| `pmb:lang` | `fr` ou `ar` |
| `pmb:cart:v1` | Paniers de toutes les boutiques : `{ byShop: { <slug>: [{ product_id, quantity }] } }`, sans prix (les prix viennent du devis de l'API) |
| `pmb:orders:v1` | Commandes suivies : `{ orders: [{ reference, phone, status, unseen }] }` |
| `pmb:auth:refresh` | Jeton de rafraîchissement ([07](07-integration-api.md), [08](08-securite.md)) |

Clés `sessionStorage` : `pmb:verify-email` (adresse et échéances du code de vérification en attente, jamais le code) et `pmb:shop-lock`, les `details` d'un `403 SHOP_EXPIRED` / `SHOP_BLOCKED` (date d'expiration, WhatsApp de l'administrateur) pour les pages `/compte-expire` et `/compte-bloque` ([07](07-integration-api.md) §3).

---

## 6. Traductions (i18n)

- Fichiers : textes communs dans `src/shared/i18n/{fr,ar}/common.json` et `errors.json` ; textes d'une fonctionnalité dans `src/features/<f>/locales/{fr,ar}.json`, enregistrés comme espace de noms `<f>`. Une fonctionnalité = ses propres fichiers : deux phases parallèles ne se gênent pas ([05 §5](05-regles-de-travail.md)).
- Langue choisie dans cet ordre : préférence mémorisée → langue du navigateur → `fr`.
- Au changement de langue : `<html lang dir>`, en-tête `Accept-Language` des requêtes, et rechargement des requêtes dont le contenu dépend de la langue (site public, notifications).
- Clés hiérarchiques en anglais (`shop.orders.reject.confirm`), textes complets dans les fichiers. Pluriels avec les règles i18next (l'arabe a 6 formes de pluriel).
- Un test vérifie que les fichiers FR et AR ont exactement les mêmes clés ([06](06-strategie-de-tests.md)).
- Les messages d'erreur de l'API arrivent déjà traduits (`error.message`). Le frontend les affiche tels quels pour les erreurs de champ, et utilise ses propres textes pour les cas qu'il gère lui-même ([07](07-integration-api.md) §5).

---

## 7. Performance

| Mesure | Détail |
|---|---|
| Découpage du code | Un paquet par espace et par page lourde (graphiques, import) |
| Images | Miniatures WebP de l'API dans les listes, image pleine taille sur la fiche ; `loading="lazy"`, `decoding="async"`, dimensions fixées (pas de saut de mise en page) |
| Préchargement | Au survol d'une carte boutique, la page de la boutique est préchargée (`queryClient.prefetchQuery`) |
| Cache | `staleTime` de 30 s sur les listes publiques ; données du dashboard rafraîchies au retour sur l'onglet |
| Budget | Paquet initial du site public ≤ 200 Ko (gzip) ; contrôlé dans la CI (`front-build`) |
| Objectifs | Pages < 2 s sur 4G, Lighthouse ≥ 90 (performance, accessibilité, bonnes pratiques) |

---

## 8. Docker

### 8.1 Développement

Le service `frontend` du `docker-compose.yml` utilise l'étape `dev` de `frontend/Dockerfile` (dépendances installées dans l'image avec `npm ci`, utilisateur non-root `node`) :

```yaml
  frontend:
    build:
      context: ./frontend
      target: dev
    environment:
      VITE_DEV_API_TARGET: http://backend:8000
    volumes:
      - ./frontend:/app
      - /app/node_modules   # volume anonyme : garde le node_modules de l'image
    ports:
      - "5173:5173"
    depends_on:
      - backend
```

Le code est monté : toute modification est rechargée à chaud. Après un changement de `package.json`, reconstruire : `docker compose up -d --build --renew-anon-volumes frontend`. Le site est alors disponible sur http://localhost:5173, ce qui correspond déjà à `FRONTEND_URL` et `CORS_ALLOWED_ORIGINS` du backend.

### 8.2 Production

`frontend/Dockerfile` contient quatre étapes : `deps` (`npm ci`), `dev` (serveur Vite), `build` (`npm run build` puis contrôle du budget → dossier `dist/`) et `prod`. L'image de production (`docker build --target prod`) est :
- `nginx:1.30-alpine` (version figée) : sert `dist/`, renvoie `index.html` pour toute route inconnue (application monopage), transmet `/api/` et `/media/` au backend, ajoute les en-têtes de sécurité ([08](08-securite.md)) et met en cache longue durée les fichiers `assets/` (leur nom contient une empreinte). Configuration : [frontend/nginx/default.conf.template](../../frontend/nginx/default.conf.template) ; l'adresse du backend vient de la variable `BACKEND_URL` (par défaut `http://backend:8000`).

---

## 9. Intégration continue

Fichier `.github/workflows/ci-frontend.yml`, créé avec le socle (phase 0), avec les **mêmes déclencheurs** que la CI backend : push sur `dev`, `main`, `feat/**`, `fix/**`, `refactor/**`, `chore/**`, `sec/**`, `perf/**`, `test/**`. Pas de déclenchement sur les PR (même règle que le backend).

| Job | Contenu |
|---|---|
| `front-lint` | `npm run lint` (ESLint, règles du React Compiler comprises), `npm run format:check` (Prettier), `npm run typecheck`, `npm audit --audit-level=high` ; `npm run i18n:check` y sera ajouté à la phase 3 |
| `front-test` | `npm run test` (Vitest, avec le React Compiler comme en production), puis `npm run test -- --coverage` (sans lui, couverture ≥ 80 %) |
| `front-build` | Après `front-lint` et `front-test` : `npm run build`, `npm run check:bundle` (budget 200 Ko gzip), construction de l'image Docker de production |
| `front-e2e` | (à ajouter à la phase 14) Tests Playwright sur la stack Docker complète ([06 §5](06-strategie-de-tests.md)) ; **uniquement** sur `dev` et `main` (trop long pour chaque push), non obligatoire pour fusionner une PR |

Le workflow s'exécute à chaque push, même si `frontend/` n'a pas changé : il dure environ deux minutes, et une vérification obligatoire ne peut jamais manquer sur une PR. On ne met **pas** de filtre `paths` : le workflow ne se lancerait pas du tout et la PR resterait bloquée.

Après la fusion du socle, le responsable du dépôt ajoute `front-lint`, `front-test` et `front-build` aux vérifications obligatoires de `dev` et `main`.

### Scripts `package.json`

| Script | Commande |
|---|---|
| `dev` | `vite` |
| `build` | `tsc -b && vite build` |
| `preview` | `vite preview` |
| `lint` | `eslint .` |
| `format` / `format:check` | `prettier --write .` / `prettier --check .` |
| `typecheck` | `tsc -b --noEmit` |
| `test` / `test:watch` | `vitest run` / `vitest` |
| `check:bundle` | `node scripts/check-bundle-size.mjs` (budget du bundle initial : 200 Ko gzip) |
| `test:e2e` (phase 14) | `playwright test` |
| `api:types` (phase 1) | `openapi-typescript http://localhost:8000/api/schema/ -o src/shared/api/schema.d.ts` |
| `i18n:check` (phase 3) | Script qui compare les clés FR et AR |
