# 08 — Sécurité du frontend

> Le frontend ne protège pas les données : c'est le rôle de l'API ([`Documentation-API/07-securite.md`](../Documentation-API/07-securite.md)). Il doit en revanche **ne pas ouvrir de failles** dans le navigateur : vol de jetons, injection de code, fuite de données personnelles, redirections piégées.

---

## 1. Principe : le navigateur n'est pas une frontière de sécurité

| Ce que fait le frontend | Ce que cela **ne** garantit **pas** |
|---|---|
| Masque un menu interdit, redirige selon l'état de la boutique | L'accès : l'API refuse de toute façon (`403`) |
| Vérifie la taille et le type d'un fichier | Que le fichier est sûr : l'API le revérifie |
| Calcule un aperçu du total | Le prix : l'API recalcule tout |
| Cache le lien de connexion admin | La protection du compte admin : mot de passe, limite de débit et audit côté API |

Tout contrôle du frontend est un **confort pour l'utilisateur**. Aucune décision de sécurité ne doit en dépendre.

---

## 2. Jetons d'authentification

| Mesure | Détail |
|---|---|
| Jeton `access` en mémoire seulement | Jamais dans `localStorage`, ni dans les URL, ni dans les journaux |
| Jeton `refresh` dans `localStorage` | Compromis assumé pour garder la session après un rechargement (l'API renvoie les jetons dans le corps des réponses, pas en cookie). Il est **renouvelé à chaque usage** et l'ancien est mis en liste noire par l'API, ce qui limite la durée d'un vol. La protection principale contre le vol est l'**absence de faille XSS** (§3) |
| Déconnexion complète | `POST /auth/logout/`, puis effacement de la mémoire, du `refresh` et du cache des requêtes |
| Évolution recommandée | Si l'API proposait un jour le `refresh` en cookie `HttpOnly; Secure; SameSite=Strict`, le frontend ne stockerait plus aucun jeton accessible au JavaScript |

---

## 3. Injection de code (XSS)

| Règle | Détail |
|---|---|
| React échappe tout par défaut | On affiche les textes saisis par les boutiques (noms, descriptions, motifs) comme du **texte**, jamais comme du HTML |
| `dangerouslySetInnerHTML` interdit | Règle ESLint `no-restricted-syntax` (sélecteur sur l'attribut JSX `dangerouslySetInnerHTML`) en erreur, dans `frontend/eslint.config.js`. Si un jour du texte riche est nécessaire : DOMPurify, avec revue de sécurité |
| URL contrôlées | Un `href` construit à partir de données (site web, lien) n'accepte que `https:`, `tel:` et `https://wa.me/` ; jamais `javascript:` (fonction `safeUrl()`) |
| Pas d'`eval` | Ni `new Function`, ni `setTimeout` avec une chaîne (règles ESLint) |
| Politique de sécurité du contenu (CSP) | Posée par Nginx en production : `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`. Les polices sont auto-hébergées et jamais intégrées au CSS en `data:` (`assetsInlineLimit` dans `vite.config.ts`), aucun script tiers n'est chargé |
| Cartes de source (`.map`) | Produites par `npm run build` pour le débogage (`sourcemap: "hidden"`), supprimées de l'image de production : le code source lisible n'est pas téléchargeable |

---

## 4. En-têtes de sécurité (Nginx, production)

| En-tête | Valeur |
|---|---|
| `Content-Security-Policy` | Voir §3 |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` (doublé par `frame-ancestors 'none'`) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` |

---

## 5. Liens et redirections

- Liens externes (WhatsApp, sites des boutiques) : `target="_blank" rel="noopener noreferrer"`.
- Messages WhatsApp pré-remplis : construits avec `encodeURIComponent` ; on utilise de préférence les `whatsapp_url` déjà fournies par l'API.
- Paramètre de retour après connexion (`?next=/espace-boutique/commandes`) : **seulement des chemins internes** commençant par `/` et ne commençant pas par `//` ; sinon, redirection vers l'accueil de l'espace (pas de redirection ouverte).

---

## 6. Données personnelles dans le navigateur

| Donnée | Où | Règle |
|---|---|---|
| Panier | `localStorage` | Identifiants de produits et quantités seulement, sans prix ni donnée personnelle |
| Commandes suivies | `localStorage` | Références et numéro de téléphone du client, nécessaires au suivi sans compte (RG-49). Bouton « Ne plus suivre » sur chaque commande de `/mes-commandes` |
| Vérification de l'e-mail en attente | `sessionStorage` | Adresse et échéances du code (`pmb:verify-email`), jamais le code ; effacées après la vérification |
| Captures, cartes d'identité | Mémoire (URL `blob:`) | Jamais mises en cache sur disque par le frontend ; URL libérées dès que la page se ferme |
| Formulaires | Mémoire | Les mots de passe et codes OTP ne sont jamais stockés ni journalisés ; `autocomplete="one-time-code"` sur le code, `new-password` à l'inscription |

À la déconnexion, toutes les données de **session** sont effacées. Le panier et les commandes suivies du site public appartiennent au visiteur et restent en place.

---

## 7. Variables d'environnement

- Toute variable `VITE_*` est **incluse dans le code envoyé au navigateur** : elle est publique.
- On n'y met **jamais** de secret (clé d'API privée, mot de passe). Le frontend n'a besoin d'aucun secret.
- Variables autorisées : `VITE_API_BASE_URL`, `VITE_ADMIN_BASE_PATH`, `VITE_DEV_API_TARGET` (développement uniquement).

---

## 8. Dépendances

- Versions figées et `package-lock.json` versionné ; installation en CI avec `npm ci`.
- `npm audit --audit-level=high` dans le job `front-lint` : une vulnérabilité élevée ou critique bloque la CI.
- Une nouvelle dépendance est justifiée dans la PR : popularité, maintenance, taille, licence compatible.
- Aucune ressource chargée depuis un CDN externe : tout est servi par notre domaine.

---

## 9. Espace administrateur

- Préfixe des routes configurable (`VITE_ADMIN_BASE_PATH`) et lien absent du site public. Ce n'est **pas** une protection (l'URL peut fuiter), seulement une réduction du bruit.
- Le code de l'espace admin est dans un paquet séparé, chargé uniquement après une connexion admin réussie.
- Actions sensibles (valider, refuser, bloquer, recharger, retirer un produit) : toujours une **fenêtre de confirmation** qui rappelle la boutique concernée et l'effet de l'action.

---

## 10. Liste de contrôle de revue (sécurité)

- [ ] Aucun `dangerouslySetInnerHTML`, `eval`, ni URL `javascript:`.
- [ ] Aucun jeton, mot de passe ou code OTP journalisé, ni placé dans une URL.
- [ ] Liens externes avec `rel="noopener noreferrer"`.
- [ ] Paramètre `next` validé.
- [ ] Aucune nouvelle variable `VITE_*` contenant un secret.
- [ ] Fichiers privés affichés par URL `blob:` libérée après usage.
- [ ] `npm audit` sans vulnérabilité élevée.
