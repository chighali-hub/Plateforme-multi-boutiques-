# 03 — Pages et parcours

> Toutes les routes du frontend, ce que contient chaque page, les endpoints appelés ([référence API](../Documentation-API/03-reference-api.md), préfixe `/api/v1`) et les états à prévoir. Les illustrations et états (vide, erreur, chargement, succès) sont décrits dans [10](10-illustrations-et-etats.md).

---

## 1. Plan du site

**Site public** (sans compte)

| Route | Page |
|---|---|
| `/` | Accueil : cartes des boutiques + recherche |
| `/recherche?q=` | Résultats de recherche |
| `/boutiques/:slug` | Page d'une boutique (produits, filtres, panier) |
| `/boutiques/:slug/produits/:id` | Fiche produit |
| `/boutiques/:slug/paiement` | Paiement par capture |
| `/commande/:reference` | Confirmation de commande |
| `/mes-commandes` | Suivi des commandes du client |
| `/creer-ma-boutique` | Inscription d'une boutique (3 étapes) |
| `/creer-ma-boutique/verification` | Code reçu par e-mail |
| `/connexion` | Connexion des boutiques |
| `/mot-de-passe-oublie` | Mot de passe oublié (3 étapes) |
| `/compte-expire` | Compte expiré : message + WhatsApp de l'administrateur |
| `/compte-bloque` | Compte bloqué |
| `*` | Page introuvable (404). Aussi dans l'espace boutique et l'espace administrateur, pour rester dans leur coquille ; « Retour à l'accueil » mène à l'accueil de l'espace |

**Espace boutique** (`/espace-boutique`)

| Route | Page |
|---|---|
| `/espace-boutique/bienvenue` · `/design` · `/conditions` | Onboarding |
| `/espace-boutique` | Tableau de bord |
| `/espace-boutique/commandes` · `/commandes/:id` | Commandes · détail |
| `/espace-boutique/produits` · `/produits/nouveau` · `/produits/:id` | Produits · création · modification |
| `/espace-boutique/categories` | Catégories |
| `/espace-boutique/import` · `/import/:jobId` | Import Excel + ZIP · suivi et listes 1 et 2 |
| `/espace-boutique/recharge` | Charger mon compte |
| `/espace-boutique/profil` | Profil et banques |
| `/espace-boutique/parametres` | Design, mot de passe, e-mail, préférences |
| `/espace-boutique/notifications` | Notifications |

**Espace administrateur** (préfixe privé, par défaut `/espace-admin`)

| Route | Page |
|---|---|
| `/espace-admin/connexion` | Connexion de l'administrateur |
| `/espace-admin` | Tableau de bord |
| `/espace-admin/boutiques` · `/boutiques/:id` | Liste des boutiques · fiche et actions |
| `/espace-admin/recharges` | Historique des recharges |
| `/espace-admin/audit` | Journal d'audit |
| `/espace-admin/parametres` | Paramètres de la plateforme et du compte |
| `/espace-admin/notifications` | Notifications |

Le **panier** n'a pas de route propre : c'est un **tiroir** ouvert depuis la page boutique.

---

## 2. Site public

### En-tête commun
Logo · **« Créer votre boutique »** (bouton or) · **« Se connecter »** · sélecteur FR/عربي · bouton thème · cloche de **suivi des commandes** (visible si le navigateur suit au moins une commande ; pastille = commandes dont le statut a changé depuis la dernière visite de « Mes commandes ») · **panier** de la boutique en cours (pages `/boutiques/:slug/…`). La barre de recherche est dans la page (accueil et résultats).

L'en-tête reste **fixé en haut** pendant le défilement. Sur téléphone, il tient sur une ligne (logo, cloche, panier, bouton menu) : les liens, la langue et le thème passent dans un menu (tiroir).

### 2.1 Accueil `/`
| Élément | Détail | API |
|---|---|---|
| Bandeau d'accueil | Titre, sous-titre, grande barre de recherche avec **suggestions** pendant la frappe (après 2 caractères, attente de 250 ms) | `GET /public/shops/suggest/?q=&lang=` |
| Grille de boutiques | Cartes `ShopCard` ([09](09-systeme-de-design.md) §9.2), 4 à 5 par ligne sur ordinateur, 2 sur tablette, 1 sur téléphone ; pagination « Voir plus » (24 par page) | `GET /public/shops/?lang=&page=` |
| Appel aux commerçants | Encart « Vous êtes commerçant ? Créez votre boutique en 15 minutes » | — |
| États | Squelettes de cartes ; aucune boutique : état vide « Les premières boutiques arrivent » | |

### 2.2 Résultats `/recherche?q=`
Même grille, triée par pertinence. Rappel « Résultats pour « melehfa » ». Aucun résultat : état vide avec suggestions (vérifier l'orthographe, essayer l'autre langue). La recherche se fait dans la **langue active** (`lang`).

### 2.3 Page boutique `/boutiques/:slug`
| Élément | Détail | API |
|---|---|---|
| En-tête de boutique | Titre de l'onglet : nom de la boutique (nom du produit quand une fiche est ouverte). Bannière aux couleurs de la boutique (`primary_color`, `accent_color`), logo, nom, description dans la langue active, adresse, boutons **Appeler** (`tel:`) et **WhatsApp** | `GET /public/shops/{slug}/` |
| Catégories | Puces horizontales défilantes, **seulement si** `has_multiple_categories` | (même réponse) |
| Filtres | Prix min / max (bornes de `price_range` affichées en texte indicatif dans les champs vides : elles ne filtrent rien), tri, recherche dans la boutique ; tous dans l'URL | `GET /public/shops/{slug}/products/?category=&min_price=&max_price=&search=&ordering=&lang=` |
| Produits | Grille de `ProductCard`, bouton « Ajouter » | (même requête) |
| Panier | Icône en haut avec pastille ; ouvre le tiroir | `POST /public/shops/{slug}/cart/quote/` |
| Mise en page | Suit le `theme.layout` de la boutique (`GRID`, `LIST`, `MAGAZINE`, `MINIMAL`) | |
| États | Boutique introuvable ou non visible (404) : page « Cette boutique n'est pas disponible » ; filtres sans résultat : état vide avec « Réinitialiser les filtres » ; filtre invalide (`400`) : message sous le champ | |

### 2.4 Fiche produit `/boutiques/:slug/produits/:id`
Grande image, nom, prix, description, catégorie, sélecteur de quantité (1 à 99), « Ajouter au panier », bouton WhatsApp « Poser une question sur ce produit » (message pré-rempli avec le nom du produit). Peut aussi s'ouvrir dans une fenêtre depuis la grille (la route reste partageable).
API : `GET /public/shops/{slug}/products/{id}/`. Un produit devenu indisponible renvoie `404` : « Ce produit n'est plus disponible ».

### 2.5 Tiroir du panier
- Lignes avec miniature, nom, prix unitaire, quantité modifiable, total de la ligne, suppression.
- À chaque ouverture et à chaque modification, appel du **devis** : le total affiché est toujours celui de l'API.
- `unavailable_product_ids` non vide : les produits sont retirés du panier, avec le message « 1 produit n'est plus disponible et a été retiré ».
- Pied : total, **acompte minimum** (`deposit_amount`, avec la mention « 30 % du total, à payer maintenant »), bouton **« Effectuer le paiement »** (or).
- Panier vide : illustration et « Votre panier est vide ».

### 2.6 Paiement `/boutiques/:slug/paiement`
Page en deux colonnes (une seule sur téléphone) :

| Colonne « Payer » | Colonne « Votre commande » |
|---|---|
| 1. **Montant à payer maintenant** : `deposit_amount` en très grand, puis « Total : 6 000 MRU · reste à la livraison : 4 200 MRU » | Récapitulatif des produits (devis) |
| 2. **Banques de la boutique** : une carte par banque (nom + code de paiement + bouton **Copier**) | |
| 3. Formulaire : **capture** (glisser-déposer, aperçu, obligatoire), **nom** (obligatoire), **téléphone** (obligatoire, préfixe +222), **montant payé** (pré-rempli avec l'acompte, modifiable), banque utilisée (facultatif), adresse de livraison (facultatif) | |
| 4. Bouton **« Soumettre le paiement »** | |

API : `POST /public/shops/{slug}/orders/` (multipart, `items` en chaîne JSON).
- `409 CART_CHANGED` : le devis est rechargé et le message « Le panier a changé, nouveau total : … » s'affiche ; le client confirme à nouveau.
- `429 THROTTLED` : « Trop de tentatives, réessayez dans N minutes ».
- Montant payé inférieur à l'acompte : accepté par l'API, mais le frontend affiche un **avertissement** avant l'envoi (« La boutique pourra vous demander de compléter l'acompte »).

### 2.7 Confirmation `/commande/:reference`
Illustration de succès animée ([10](10-illustrations-et-etats.md)) · « Votre paiement a été envoyé avec succès. La boutique va le vérifier et vous contacter. » · **référence** (copiable) · contact de la boutique (téléphone, WhatsApp) · « Continuer mes achats ».
Effets : le panier de la boutique est vidé ; la référence et le téléphone sont enregistrés dans `pmb:orders:v1` pour le suivi.

### 2.8 Suivi des commandes `/mes-commandes`
Liste des commandes suivies par ce navigateur : référence, boutique, date, total, payé, **statut** (pastille), motif en cas de refus, bouton WhatsApp de la boutique.
API : `POST /public/orders/track/` (à l'ouverture du site, sur toutes les pages publiques, puis toutes les 60 s quand l'onglet est visible ; références groupées par téléphone, 20 au plus par appel). Un changement de statut affiche une **notification à l'écran** et une pastille sur la cloche de l'en-tête, effacée à l'ouverture de « Mes commandes ». Le client peut retirer une commande de son suivi (« Ne plus suivre »).

### 2.9 Pages d'erreur et d'information
`/compte-expire` et `/compte-bloque` (voir §3.3), `404`, erreur inattendue, hors connexion : [10](10-illustrations-et-etats.md).

---

## 3. Authentification des boutiques

### 3.1 Inscription `/creer-ma-boutique`
Formulaire en **3 étapes** avec un indicateur de progression (`Stepper`). Les données sont gardées en mémoire entre les étapes et envoyées en une seule fois.

| Étape | Champs |
|---|---|
| 1. Votre boutique | Nom, logo (aperçu), description française, description arabe (zone en `dir="rtl"`), adresse |
| 2. Vos coordonnées | Nom complet, téléphone, WhatsApp (case « identique au téléphone »), e-mail, mot de passe (indicateur de robustesse), confirmation |
| 3. Vérification d'identité | Carte d'identité recto et verso (glisser-déposer, aperçu), rappel « Vos documents ne sont visibles que par l'administrateur » |

API : `POST /auth/shop/register/` → `201` → redirection vers l'étape « code ». Chaque étape est vérifiée avant la suivante (mêmes règles que l'API) ; les trois étapes restent dans la page, si bien qu'un retour en arrière ne perd ni les saisies ni les photos. Un champ refusé par le serveur ramène à son étape, avec le message du serveur.
Erreurs : `409 EMAIL_ALREADY_USED` → message sur le champ e-mail. Si `details.is_verified` vaut `false`, lien « Recevoir un nouveau code ».

### 3.2 Code de vérification `/creer-ma-boutique/verification`
Six cases (`OtpInput`, collage accepté ; envoi automatique au 6ᵉ chiffre), minuteur d'expiration (10 min), bouton « Renvoyer le code » actif après 60 s (temps restant dans le libellé). L'adresse et les échéances sont gardées dans `sessionStorage` (`pmb:verify-email`) : la page et ses minuteurs survivent à un rechargement. Sans vérification en cours : liens vers l'inscription et la connexion.
API : `POST /auth/shop/verify-email/` → jetons → `/espace-boutique/bienvenue` ; `POST /auth/otp/resend/`.
Erreurs : `OTP_INVALID` (« Code incorrect, il reste N essais »), `OTP_EXPIRED`, `OTP_TOO_MANY_ATTEMPTS`, `OTP_RESEND_TOO_SOON` (minuteur `retry_after`).

### 3.3 Connexion `/connexion`
E-mail, mot de passe, « Mot de passe oublié ? ». API : `POST /auth/shop/login/`.

| Réponse | Comportement |
|---|---|
| `200` | Redirection selon l'état (§4) |
| `401 INVALID_CREDENTIALS` | « E-mail ou mot de passe incorrect » |
| `403 EMAIL_NOT_VERIFIED` | Envoi d'un nouveau code puis page de vérification |
| `403 SHOP_EXPIRED` | Page **`/compte-expire`** : fond neutre, illustration, « Ce compte a expiré le JJ/MM/AAAA. Pour le recharger, contactez le +222 XX XX XX XX », gros bouton **WhatsApp** (`details.whatsapp_url`). Sans date ou sans numéro, la phrase finit par « contactez l'administrateur ». Page ouverte directement ou rechargée sans `details` : `GET /public/platform-info/`, texte sans date, WhatsApp et e-mail de l'administration (e-mail affiché en texte, jamais en lien `mailto:`, [08](08-securite.md) §3) ; sans WhatsApp renseigné, l'e-mail seul. Lien « Aller à la connexion » |
| `403 SHOP_BLOCKED` | Page **`/compte-bloque`** : « Votre compte a été bloqué. Contactez l'administration », bouton WhatsApp ; mêmes contacts de repli et même lien « Aller à la connexion » que `/compte-expire` |
| `429 THROTTLED` | « Trop de tentatives, réessayez dans N s » |

Une connexion réussie mène à l'écran de l'état de la boutique (§4.1) ou au chemin `next`. Bandeaux : « Votre session a expiré » (session terminée) et « Mot de passe modifié » (après §3.4).

### 3.4 Mot de passe oublié `/mot-de-passe-oublie`
Trois étapes sur la même page : e-mail (`POST /auth/password/forgot/`), code (`POST /auth/password/verify-code/`), nouveau mot de passe (`POST /auth/password/reset/`), puis retour à la connexion avec le message « Mot de passe modifié ». Le message de l'étape 1 est le même que l'e-mail existe ou non.

---

## 4. Espace boutique

### 4.1 Redirections selon l'état de la boutique

Garde `RequireShopState`, à partir de `user.shop.state` et `user.shop.onboarding_step` (`GET /auth/me/`) :

| État | Étape | Pages accessibles | Sinon redirection vers |
|---|---|---|---|
| `ONBOARDING` | `CHOOSE_DESIGN` | `/espace-boutique/bienvenue`, `/espace-boutique/design` | `/espace-boutique/bienvenue` |
| `ONBOARDING` | `ACCEPT_TERMS` | `/espace-boutique/design`, `/espace-boutique/conditions` | `/espace-boutique/conditions` |
| `PENDING` | — | Tableau de bord **en lecture seule** (attente), `/notifications`, `/parametres` (compte) | `/espace-boutique` |
| `REJECTED` | — | Tableau de bord (refus), `/profil`, `/parametres`, `/notifications` | `/espace-boutique` |
| `ACTIVE` | — | Tout | — |
| `EXPIRED` / `BLOCKED` | — | Aucune : l'API renvoie `403` à la requête suivante → déconnexion locale → `/compte-expire` ou `/compte-bloque` | |

Les menus interdits sont **grisés** avec une infobulle, à partir de `ShopProfile.permissions` (`can_manage_catalog`, `can_manage_orders`…).

### 4.2 Onboarding
| Page | Contenu | API |
|---|---|---|
| `/bienvenue` | Illustration d'accueil, « Bienvenue Aïcha Mode ! », 3 étapes restantes, bouton « Choisir mon design » | `GET /shop/me/` |
| `/design` | Galerie des modèles (aperçu, nom traduit), sélecteur des couleurs principale et d'accent avec **aperçu en direct** d'une carte et d'un en-tête de boutique | `GET /public/themes/`, `POST /shop/onboarding/design/` |
| `/conditions` | Message du cahier des charges (attente de validation, un mois gratuit après validation, puis paiement), case et bouton **« J'accepte »** | `POST /shop/onboarding/accept-terms/` → état `PENDING` |

### 4.3 Coquille du dashboard
Menu latéral : **Tableau de bord · Commandes (pastille des nouvelles) · Produits · Catégories · Import en masse · Charger mon compte · Profil · Paramètres**. Barre du haut : fil d'Ariane, lien « Voir ma boutique » (`public_url`), cloche (`GET /notifications/unread-count/` toutes les 30 s), FR/AR, thème, menu utilisateur, **Déconnexion avec confirmation** (`POST /auth/logout/`).
**Bandeau d'expiration** sous la barre si `subscription.level` vaut `WARNING` ou `DANGER`.

> **Nouvelle commande : notification dans le dashboard uniquement.** La boutique ne reçoit **aucun e-mail**. Elle découvre une nouvelle commande en se connectant : la cloche affiche le nombre de notifications non lues (`ORDER_NEW`), le menu « Commandes » affiche une pastille avec le nombre de commandes `SUBMITTED`, et le tableau de bord les compte dans « Commandes à traiter ». Tant que la boutique est connectée, la cloche se met à jour toutes les 30 s et un toast « Nouvelle commande CMD-… » apparaît.

### 4.4 Tableau de bord `/espace-boutique`
| État | Affichage |
|---|---|
| `PENDING` | Aperçu du design choisi + carte « Compte en attente de validation par l'administrateur » (illustration), tout le reste grisé |
| `REJECTED` | Carte rouge avec le **motif du refus**, boutons « Modifier mon profil » et « Renvoyer la demande » (`POST /shop/me/resubmit/`, avec confirmation) |
| `ACTIVE` | `StatCard` **Revenu du mois** (+ variation vs mois précédent), `ExpiryCard` **date d'expiration**, `StatCard` commandes à traiter, `StatCard` produits publiés ; **graphique** du revenu par jour ; liste des 5 dernières commandes. Sélecteur de mois. API : `GET /shop/dashboard/?month=` |

### 4.5 Commandes `/commandes` et `/commandes/:id`
- Liste : onglets par statut (Toutes, Nouvelles, Confirmées, Livrées, Refusées), recherche (référence, nom, téléphone), période, tri. Tableau sur ordinateur, cartes sur téléphone. API : `GET /shop/orders/`.
- Détail : produits achetés, total, payé, **reste à payer**, **capture** (agrandissable, chargée via `GET /shop/orders/{id}/payment-proof/` avec le jeton, affichée par URL `blob:`), client (nom, téléphone), bouton **WhatsApp client** (`customer_whatsapp_url`), adresse, banque.
- Actions selon le statut : **Confirmer** (`SUBMITTED`), **Marquer livrée** (`CONFIRMED`), **Refuser** (fenêtre avec motif de 5 à 500 caractères). Chaque action demande confirmation, met la pastille à jour avec une animation et rafraîchit le tableau de bord.

### 4.6 Produits `/produits`, `/produits/nouveau`, `/produits/:id`
- Liste : recherche, filtres (catégorie, sans catégorie, statut, disponibilité, origine, prix), tri ; sélection multiple avec barre d'**actions groupées** (Publier, Changer de catégorie, Disponible / indisponible, Supprimer avec confirmation). API : `GET /shop/products/`, `POST /shop/products/bulk-*`.
- Formulaire : noms FR et AR (au moins un), descriptions, prix (MRU), catégorie, image (glisser-déposer, aperçu, recadrage carré facultatif), statut (Publié ou Brouillon), disponibilité. `POST` / `PATCH /shop/products/…` (multipart).
- Limite atteinte (`409 LIMIT_REACHED`) : message « Vous avez atteint 5 000 produits ».

### 4.7 Catégories `/categories`
Liste réordonnable (glisser-déposer → `sort_order`), création et modification en ligne (FR / AR), suppression avec la confirmation « Les produits de cette catégorie deviendront sans catégorie ». API : `/shop/categories/`.

### 4.8 Import en masse `/import` et `/import/:jobId`
| Étape | Contenu | API |
|---|---|---|
| 1 | Explication illustrée en 3 étapes et bouton **« Télécharger le modèle Excel »** | `GET /shop/products/import/template/` (fichier) |
| 2 | Deux zones de dépôt : Excel (`.xlsx`, 5 Mo) et ZIP (`.zip`, 200 Mo), **barre de progression de l'envoi** | `POST /shop/products/import/` |
| 3 | Suivi : animation de traitement, interrogation toutes les 3 s jusqu'à `COMPLETED` ou `FAILED` | `GET /shop/products/import/jobs/{id}/` |
| 4 | Résultat en deux onglets : **Brouillons réussis** (liste 1 : sélection + « Publier la sélection ») et **Lignes en erreur** (liste 2 : chaque ligne avec ses erreurs en rouge, correction en ligne, envoi d'une photo, « Publier cette collection ») | `GET /shop/products/?status=DRAFT&import_job=`, `/shop/products/import/errors/…` |

Erreurs immédiates (`400`) affichées sous la zone de dépôt concernée ; `409 IMPORT_ALREADY_RUNNING` : lien vers l'import en cours.

### 4.9 Charger mon compte `/recharge`
Carte d'expiration en grand, texte « Pour recharger votre compte, contactez l'administrateur », numéro affiché, **bouton WhatsApp** (message pré-rempli), e-mail de contact, historique des recharges. API : `GET /shop/recharge-info/`, `GET /shop/recharges/`.

### 4.10 Profil `/profil`
Logo (remplacement avec aperçu, « visible sur votre carte publique »), nom, descriptions, adresse, téléphones ; section **Banques** : liste de cartes, « Ajouter une banque » (nom + code de paiement), modification, suppression (si c'est la dernière : avertissement « Votre boutique ne sera plus visible »). En état `REJECTED` : remplacement de la carte d'identité. API : `/shop/me/`, `/shop/me/id-card/`, `/shop/banks/`.

### 4.11 Paramètres `/parametres`
Onglets : **Design** (même galerie qu'à l'onboarding, `PATCH /shop/me/design/`), **Mot de passe** (`POST /account/change-password/` : les autres sessions sont fermées), **E-mail** (`POST /account/change-email/request/` puis code), **Préférences** (langue, thème).

### 4.12 Notifications `/notifications`
Liste paginée, filtre lues / non lues, « Tout marquer comme lu », un clic ouvre la page liée (commande, import, profil). API : `/notifications/…`.

---

## 5. Espace administrateur

Thème **Registre** ([09 Partie B](09-systeme-de-design.md)) : menu latéral clair (élément actif sur fond en retrait, texte bleu marine, sans barre colorée) : Tableau de bord · Boutiques (compteur « en attente ») · Recharges · Journal d'audit · Paramètres. Barre du haut de 56 px : recherche, cloche, langue, thème, menu utilisateur. Aucune animation de page, aucun chiffre animé. Chaque écran suit un des motifs de [09 §19](09-systeme-de-design.md) (liste, fiche, examen d'un document, confirmations, formulaire).

| Page | Contenu | API |
|---|---|---|
| Connexion | Page sobre, sans lien vers le site public | `POST /auth/admin/login/` |
| Tableau de bord | Compteurs par état (cartes cliquables vers la liste filtrée), boutiques qui **expirent dans 7 jours** (avec bouton WhatsApp), recharges du mois, dernières demandes | `GET /admin/dashboard/` |
| Boutiques | Onglets « En attente », « Validées » (`ACTIVE,EXPIRED`), « Bloquées », « Refusées », « Toutes » ; recherche ; tableau (logo, nom, propriétaire, téléphone, état, expiration) | `GET /admin/shops/` |
| Fiche boutique | Informations, design, banques, statistiques, **carte d'identité** (visionneuse agrandissable recto / verso), journal récent ; actions selon l'état : **Valider**, **Refuser** (motif), **Bloquer** (motif), **Débloquer**, **Charger le compte** | `/admin/shops/{id}/…` |
| Fenêtre « Charger le compte » | Choix rapide (1, 3, 6 mois, 1 an, 2 ans, 5 ans) ou date précise, **aperçu de la nouvelle date** recalculé à chaque choix, montant reçu, note, confirmation | `GET …/recharge-preview/`, `POST …/recharge/` |
| Produits d'une boutique | Liste avec bouton « Retirer » (motif) | `GET …/products/`, `POST …/remove/` |
| Recharges | Tableau filtrable (boutique, dates), total du montant reçu | `GET /admin/recharges/` |
| Journal d'audit | Tableau filtrable (action, auteur, cible, dates), détail des `metadata` | `GET /admin/audit-logs/` |
| Paramètres | Plateforme (WhatsApp de l'admin, e-mail de contact, durée d'essai, pourcentage d'acompte) et compte (mot de passe, e-mail) | `/admin/settings/`, `/account/…` |

---

## 6. Parcours de démonstration

À rejouer avant chaque présentation, avec les données de `seed_demo` (backend).

1. **Client** : accueil → recherche « melehfa » (avec la faute) → boutique → filtre de prix → ajout de 2 produits (animation) → panier → paiement → capture → confirmation → `/mes-commandes`.
2. **Boutique** : connexion → tableau de bord (revenu animé, carte d'expiration) → nouvelle commande → confirmer → WhatsApp client → marquer livrée → revenu mis à jour.
3. **Boutique** : import Excel + ZIP → suivi → liste des erreurs → correction → « Publier cette collection ».
4. **Inscription** : nouvelle boutique → code (Mailpit) → design avec aperçu → « J'accepte » → attente.
5. **Admin** : tableau de bord → boutique en attente → carte d'identité → valider → charger 1 an (aperçu de la date) → journal d'audit.
6. **Client** : suivi → la commande refusée affiche le motif.
7. Passage en **arabe** puis en **mode sombre** sur la page boutique et le tableau de bord.
