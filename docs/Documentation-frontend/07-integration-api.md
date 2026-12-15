# 07 — Intégration avec l'API

> Comment le frontend appelle le backend : client HTTP, types, jetons JWT, langues, erreurs, envois de fichiers, rafraîchissements périodiques. La référence contractuelle reste [`Documentation-API/03-reference-api.md`](../Documentation-API/03-reference-api.md).

---

## 1. Adresse de l'API

| Environnement | Base | Comment |
|---|---|---|
| Développement | `/api/v1` | Le serveur Vite transmet `/api` et `/media` au backend ([04 §2.2](04-architecture.md)) |
| Production | `/api/v1` | Nginx transmet `/api` et `/media` au backend (même domaine) |

Variable : `VITE_API_BASE_URL` (défaut `/api/v1`). Comme le site et l'API sont sur la **même origine**, il n'y a ni configuration CORS côté navigateur, ni requêtes préalables (*preflight*).

---

## 2. Types générés depuis le schéma OpenAPI

```bash
docker compose up -d backend
npm run api:types      # openapi-typescript http://localhost:8000/api/schema/ -o src/shared/api/schema.d.ts
```

- Le fichier généré est **versionné** et n'est **jamais modifié à la main**.
- Utilisation : `import type { components } from "@/shared/api/schema";` puis `type Product = components["schemas"]["Product"];`.
- Après un changement du backend : régénérer, puis corriger les erreurs de compilation. C'est le but recherché : l'écart est détecté avant la production.

---

## 3. Client HTTP (`src/shared/api/client.ts`)

Une seule instance axios pour toute l'application :

| Intercepteur | Rôle |
|---|---|
| Requête | Ajoute `Authorization: Bearer <access>` si une session existe, et `Accept-Language: fr` ou `ar` (langue active) |
| Réponse `401 TOKEN_INVALID` | Rafraîchit le jeton (§4) puis rejoue la requête **une seule fois** |
| Réponse `403 SHOP_EXPIRED` / `SHOP_BLOCKED` | Vide la session et redirige vers `/compte-expire` ou `/compte-bloque` en transmettant `details` (numéro et lien WhatsApp), gardés dans `sessionStorage` (`pmb:shop-lock`) |
| Toute erreur | Convertit la réponse en `ApiError` (§5) |

Les fonctionnalités n'utilisent jamais axios directement : elles exposent des hooks TanStack Query (`useShopOrders`, `useSubmitOrder`…) définis dans `features/<f>/api.ts`. Ces hooks appellent les fonctions typées de `src/shared/api/http.ts` (`apiGet`, `apiPost`, `apiPatch`, `apiPut`, `apiDelete`) : chemin sans `/api/v1`, paramètres et réponse déduits de `schema.d.ts`.

### Clés de requêtes

Fabriques centralisées dans `src/shared/api/queryKeys.ts` pour invalider précisément après une modification :

```ts
export const qk = {
  publicShops: (params: object) => ["public", "shops", params] as const,
  publicShop: (slug: string, lang: string) => ["public", "shop", slug, { lang }] as const,
  shopMe: () => ["shop", "me"] as const,
  shopProducts: (params: object) => ["shop", "products", params] as const,
  shopOrders: (params: object) => ["shop", "orders", params] as const,
  shopDashboard: (month?: string) => ["shop", "dashboard", month ?? "current"] as const,
  notificationsCount: () => ["notifications", "unread-count"] as const,
  adminShops: (params: object) => ["admin", "shops", params] as const,
};
```

#### Règle : la langue fait partie de la clé des contenus traduits

Les réponses publiques (boutique, produits, recherche, suggestions) sont traduites par l'API selon `lang`. La langue doit donc être dans les paramètres de la requête **et dans sa clé**. Sinon, le cache ressort la réponse de l'ancienne langue après un changement de langue.

| Requête | Clé |
|---|---|
| Une boutique | `qk.publicShop(slug, lang)` |
| Liste de boutiques, recherche | `qk.publicShops({ search, lang })` |
| Toute nouvelle clé d'un contenu traduit (produits, fiche produit…) | `lang` dans les paramètres de la clé, sur le même modèle |

Page boutique (phase 6), dans `src/features/public-shop/api.ts` :

```ts
export function usePublicShop(slug: string) {
  const lang = useLanguage(); // valeur réactive : jamais i18n.language (04 §2.3)
  return useQuery({
    queryKey: qk.publicShop(slug, lang),
    queryFn: () => apiGet("/public/shops/{slug}/", { path: { slug }, query: { lang } }),
    staleTime: 60_000,
  });
}
```

- **Même clé que l'accueil** : les cartes de l'accueil préchargent la boutique au survol avec `qk.publicShop(slug, lang)`. Avec la même clé et le même `staleTime`, la page s'affiche sans nouvelle requête.
- **Ne pas écrire la clé à la main** (`["public", "shop", slug]`) : elle ne correspondrait pas au préchargement et mélangerait les langues. TypeScript refuse `qk.publicShop(slug)` sans la langue.
- **Invalider toutes les langues** d'une boutique : `queryClient.invalidateQueries({ queryKey: ["public", "shop", slug] })` (TanStack Query compare le début de la clé). C'est le seul cas où l'on écrit ce préfixe.
- **Test attendu** : changer de langue déclenche une requête avec le nouveau `lang` (exemple : « préchargement au survol : une réponse par langue » dans `src/features/public-shops/pages/HomePage.test.tsx`).

---

## 4. Session et jetons JWT

| Élément | Durée (backend) | Stockage dans le navigateur |
|---|---|---|
| `access` | 15 min | **En mémoire uniquement** (variable du module `shared/auth`) |
| `refresh` | 7 jours, **renouvelé à chaque rafraîchissement** (rotation, l'ancien est invalidé) | `localStorage` (`pmb:auth:refresh`), pour garder la session après un rechargement ([08](08-securite.md) §2) |

### Démarrage de l'application
1. Si un `refresh` est stocké : `POST /auth/token/refresh/` → nouveau couple de jetons ;
2. `GET /auth/me/` → utilisateur, rôle, état de la boutique ;
3. sinon : visiteur non connecté.

### Rafraîchissement unique
Plusieurs requêtes peuvent recevoir `401` en même temps. Le client lance **un seul** rafraîchissement, garde en mémoire la promesse en cours, et toutes les requêtes l'attendent puis sont rejouées. Ceci est obligatoire : le backend invalide l'ancien `refresh` dès sa première utilisation, donc deux rafraîchissements simultanés feraient échouer le second et déconnecteraient l'utilisateur.

Si le rafraîchissement échoue (`401`) : session vidée, redirection vers la page de connexion de l'espace, avec le message « Votre session a expiré ». S'il renvoie `403 SHOP_EXPIRED` / `SHOP_BLOCKED` (au démarrage ou plus tard) : session vidée et redirection vers `/compte-expire` ou `/compte-bloque`.

### Déconnexion
`POST /auth/logout/` avec le `refresh`, puis effacement de la mémoire, du `localStorage` de session et du cache TanStack Query (`queryClient.clear()`). Le panier et les préférences du site public sont conservés. Si le jeton `access` a expiré, il est d'abord rafraîchi, puis l'appel est refait avec le **nouveau** `refresh` (l'ancien est invalidé par la rotation). La session locale est vidée quel que soit le résultat de l'appel.

### Synchronisation entre onglets
L'événement `storage` sur `pmb:auth:refresh` propage la déconnexion et les nouveaux jetons aux autres onglets ouverts.

---

## 5. Erreurs

Format de l'API : `{"error": {"code", "message", "details"}}` ([référence §0.4](../Documentation-API/03-reference-api.md)). Le client produit un `ApiError { status, code, message, details }`.

| Code | Comportement de l'interface |
|---|---|
| `VALIDATION_ERROR` | Erreurs de champ affichées sous chaque champ (`setError` de React Hook Form) ; `non_field_errors` en haut du formulaire |
| `AUTHENTICATION_REQUIRED`, `TOKEN_INVALID` | Rafraîchissement automatique (§4), sinon retour à la connexion |
| `INVALID_CREDENTIALS` | Message sous le formulaire de connexion |
| `EMAIL_NOT_VERIFIED` | Redirection vers la saisie du code |
| `SHOP_EXPIRED`, `SHOP_BLOCKED` | Pages dédiées (global) |
| `SHOP_STATE_FORBIDDEN` | Rechargement de `/auth/me/` puis redirection selon l'état ([03 §4.1](03-pages-et-parcours.md)) |
| `PERMISSION_DENIED` | Page « Accès refusé » |
| `NOT_FOUND` | État « introuvable » de la page ([10](10-illustrations-et-etats.md)) |
| `OTP_INVALID` | « Code incorrect, il reste N essais » (`details.attempts_left`) |
| `OTP_EXPIRED`, `OTP_TOO_MANY_ATTEMPTS` | Message + bouton « Recevoir un nouveau code » |
| `OTP_RESEND_TOO_SOON`, `THROTTLED` | Minuteur basé sur `details.retry_after` (secondes) ; boutons désactivés pendant l'attente |
| `EMAIL_ALREADY_USED` | Erreur sur le champ e-mail (+ renvoi du code si `details.is_verified` est `false`) |
| `INVALID_STATE_TRANSITION`, `ONBOARDING_STEP_MISMATCH` | Toast « L'état a changé », puis rechargement des données |
| `LIMIT_REACHED` | Message avec `details.limit` |
| `IMPORT_ALREADY_RUNNING` | Lien vers l'import en cours (`details.job_id`) |
| `CART_CHANGED` | Rechargement du devis, message avec `details.current_total` |
| `FILE_TOO_LARGE` | Message sur le champ `details.field`, avec `details.max_bytes` converti en Mo |
| `SERVER_ERROR` ou réseau | Toast « Une erreur est survenue, réessayez » ; état d'erreur de la page avec « Réessayer » |

`message` est **déjà traduit** par l'API selon `Accept-Language`. Pour les erreurs de champ, on l'affiche tel quel. Pour les codes du tableau, on affiche les textes du frontend (`errors.json`), plus précis et cohérents.

TanStack Query : `retry` désactivé pour les erreurs `4xx`, 2 nouvelles tentatives pour les erreurs réseau et `5xx` sur les lectures, aucune sur les écritures.

---

## 6. Pagination, filtres, tri

- Paramètres `page` et `page_size` ; réponse `{count, next, previous, results}`.
- Site public : « Voir plus » avec `useInfiniteQuery`. `isError` y devient vrai même quand des pages sont déjà chargées : on n'affiche l'état d'erreur que si `data` est absent, sinon la liste reste et « Réessayer » s'affiche dessous. Dashboards : pagination numérotée (`DataTable`).
- Les filtres et le tri vivent **dans l'URL** et sont passés tels quels à l'API ; une valeur invalide (`400`) est affichée sous le filtre concerné.

---

## 7. Envois de fichiers

| Envoi | Endpoint | Particularités |
|---|---|---|
| Logo, carte d'identité (inscription) | `POST /auth/shop/register/` | `multipart/form-data`, champs texte + 3 images |
| Image de produit | `POST` / `PATCH /shop/products/…` | Aperçu local (`URL.createObjectURL`), libéré après usage |
| Capture de paiement | `POST /public/shops/{slug}/orders/` | `items` envoyé en **chaîne JSON** (`JSON.stringify`) dans le multipart |
| Excel + ZIP | `POST /shop/products/import/` | Jusqu'à 200 Mo : **barre de progression** grâce à `onUploadProgress` d'axios, bouton Annuler (`AbortController`) |

Avant l'envoi, le frontend vérifie le type et la taille (5 Mo par image, 5 Mo pour l'Excel, 200 Mo pour le ZIP) pour prévenir l'utilisateur tout de suite. **Le backend refait toujours ces contrôles** : ceux du navigateur sont un confort.

On ne fixe jamais l'en-tête `Content-Type` à la main pour un `FormData` : le navigateur ajoute la bonne frontière (*boundary*).

---

## 8. Fichiers privés (capture de paiement, carte d'identité)

Ces fichiers exigent le jeton : une balise `<img src="…/payment-proof/">` ne fonctionnerait pas.

```ts
const blob = await api.get(url, { responseType: "blob" }).then((r) => r.data);
const objectUrl = URL.createObjectURL(blob);   // affiché dans <img src={objectUrl}>
// ... URL.revokeObjectURL(objectUrl) quand le composant disparaît
```

Les fichiers publics (logos, images produits, aperçus des designs) arrivent en URL absolues et s'affichent directement.

---

## 9. Rafraîchissements périodiques

| Donnée | Fréquence | Condition |
|---|---|---|
| Compteur de notifications non lues (seul moyen pour une boutique d'apprendre qu'elle a une nouvelle commande : aucun e-mail n'est envoyé) | 30 s | Utilisateur connecté, onglet visible |
| Suivi des commandes du client | 60 s | Au moins une commande suivie, onglet visible |
| Statut d'un import | 3 s | Jusqu'à `COMPLETED` ou `FAILED` |
| Tableau de bord, commandes | Au retour sur l'onglet | `refetchOnWindowFocus` |

Tous utilisent `refetchInterval` de TanStack Query, avec `refetchIntervalInBackground: false` : rien ne tourne quand l'onglet est caché.

---

## 10. Invalidations après une modification

| Action | Requêtes invalidées |
|---|---|
| Confirmer, livrer ou refuser une commande | `shopOrders`, détail de la commande, `shopDashboard` |
| Créer, modifier ou supprimer un produit, action groupée | `shopProducts`, `shopDashboard` |
| Fin d'un import, publication | `shopProducts`, liste des erreurs, `shopDashboard` |
| Modifier le profil, le design, les banques | `shopMe`, `/auth/me/` |
| Lire une notification | `notificationsCount`, liste des notifications |
| Action admin sur une boutique | `adminShops`, fiche, tableau de bord admin |

Les mises à jour **optimistes** (affichées avant la réponse) sont réservées aux actions sans risque : marquer une notification comme lue, cocher la disponibilité d'un produit. Elles sont annulées si l'API refuse.
