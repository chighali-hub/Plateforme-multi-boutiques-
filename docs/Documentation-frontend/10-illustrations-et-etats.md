# 10 — Illustrations et états

> Une interface professionnelle n'affiche jamais une page blanche, un tableau vide sans explication ou une erreur technique brute. Chaque situation a un **état prévu** : chargement, vide, erreur ou succès. Les plus importants sont accompagnés d'une **illustration** (*spot illustration*).

---

## 1. Style des illustrations

| Règle | Détail |
|---|---|
| Format | **SVG en ligne**, composants React dans `src/design-system/illustrations/` (ex. `<EmptyCartIllustration />`) |
| Dimensions | `viewBox="0 0 200 160"` ; affichées à 160 × 128 px (téléphone) et 200 × 160 px (ordinateur) |
| Style | Trait arrondi de 2 px (`stroke-linecap="round"`), formes simples, aplats doux, pas de dégradé complexe ni de personnage détaillé |
| Couleurs | **Uniquement des rôles de couleur** (`var(--primary)`, `var(--secondary)`, `var(--border-strong)`, `var(--surface-sunken)`) : l'illustration s'adapte seule au mode sombre et à l'espace (émeraude, or, bleu marine) |
| Espace administrateur | Thème Registre : mêmes états et mêmes textes, mais **illustrations réduites** (96 × 80 px, traits seuls en `--ink-muted`, sans couleur d'accent), **aucune animation**, squelettes **sans reflet** ([09 §22](09-systeme-de-design.md)) |
| Ton par famille | Vide : neutres + une touche `primary` · Erreur : neutres + `danger` · Succès : `success` + `secondary` · Attente : `warning` |
| Accessibilité | `aria-hidden="true"` : l'illustration décore, le **texte** à côté porte le message |
| RTL | Les illustrations qui montrent une direction (flèche, chariot qui avance) sont inversées en arabe (`rtl:-scale-x-100`) ; seule la partie en mouvement l'est, jamais la coche d'un succès |
| Animation | Discrète et unique à l'apparition (fondu + légère montée, 320 ms) ; les succès ont une coche qui se dessine (480 ms) ; aucune boucle, sauf pour le chargement ; tout est désactivé si « réduire les animations » est actif |
| Poids | Moins de 4 Ko par illustration ; aucune bibliothèque d'animation lourde (pas de Lottie). Jamais dans le paquet initial : chaque page importe celle qu'elle utilise ; un état affiché par une coquille la charge à la demande (`lazyIllustration`), et l'état « hors connexion » la télécharge dès l'ouverture |
| Origine | Dessinées pour le projet, ou adaptées d'une collection à licence libre qui autorise l'usage commercial **sans attribution** et la modification des couleurs (par exemple unDraw ou Open Doodles), puis **simplifiées et recolorées** avec nos rôles. La source et la licence de chaque illustration sont notées dans `illustrations/SOURCES.md` |

---

## 2. Composants d'état

| Composant | Structure | Usage |
|---|---|---|
| `EmptyState` | Illustration · titre · texte · action principale (facultative) · action secondaire (facultative) | Liste ou page sans contenu |
| `ErrorState` | Illustration · titre · texte · bouton « Réessayer » · lien d'aide | Requête échouée, page introuvable |
| `SuccessState` | Coche animée ou illustration · titre · texte · actions suivantes | Fin d'un parcours (commande envoyée, boutique soumise) |
| `LoadingState` | Squelette de la forme exacte du contenu attendu | Premier chargement |
| `InlineError` | Icône · message, sous un champ ou en haut d'un formulaire | Erreurs de validation |

Le texte est toujours **utile** : ce qui s'est passé, pourquoi (si on le sait) et quoi faire maintenant. Il n'est jamais technique : pas de « Error 500 », ni « null », ni « undefined ».

---

## 3. Catalogue des illustrations et de leurs textes

### 3.1 États vides

| Id | Où | Titre (FR) | Texte (FR) | Action | Illustration |
|---|---|---|---|---|---|
| `empty-shops` | Accueil sans boutique | Les premières boutiques arrivent | Revenez bientôt, ou ouvrez la vôtre dès aujourd'hui. | Créer votre boutique | Une rue avec trois devantures aux stores fermés |
| `empty-search` | Recherche sans résultat | Aucun résultat pour « {{q}} » | Vérifiez l'orthographe ou essayez un autre mot. Vous pouvez aussi chercher dans l'autre langue. | Effacer la recherche | Une loupe au-dessus d'une dune vide |
| `empty-filters` | Produits filtrés vides | Aucun produit ne correspond | Élargissez la fourchette de prix ou changez de catégorie. | Réinitialiser les filtres | Un entonnoir avec un seul grain |
| `empty-cart` | Panier vide | Votre panier est vide | Ajoutez des produits de cette boutique pour commencer. | Voir les produits | Un panier tressé vide |
| `empty-tracked-orders` | `/mes-commandes` vide | Aucune commande suivie | Vos commandes apparaîtront ici après votre premier paiement. | Découvrir les boutiques | Un colis avec un point d'interrogation discret |
| `empty-products` | Catalogue de la boutique vide | Ajoutez vos premiers produits | Un par un, ou des centaines d'un coup avec l'import Excel. | Ajouter un produit · Importer | Une étagère vide avec une étiquette « + » |
| `empty-categories` | Aucune catégorie | Organisez votre catalogue | Les catégories aident vos clients à trouver plus vite. | Créer une catégorie | Trois boîtes empilées |
| `empty-orders` | Aucune commande | Pas encore de commande | Partagez le lien de votre boutique pour recevoir vos premières commandes. | Copier le lien de ma boutique | Une boîte aux lettres ouverte |
| `empty-import-errors` | Liste 2 vide | Aucune ligne en erreur | Toutes les lignes de l'import ont été traitées. | Voir les brouillons | Une liste cochée |
| `empty-notifications` | Notifications | Vous êtes à jour | Aucune nouvelle notification. | — | Une cloche au repos |
| `empty-banks` | Profil sans banque | Ajoutez un moyen de paiement | Sans banque, votre boutique n'est pas visible par les clients. | Ajouter une banque | Un portefeuille ouvert (ton `warning`) |
| `empty-admin-pending` | Admin : aucune demande | Aucune demande en attente | Les nouvelles inscriptions apparaîtront ici. | — | Un tampon « validé » posé sur un bureau vide |

### 3.2 Erreurs

| Id | Où | Titre | Texte | Action | Illustration |
|---|---|---|---|---|---|
| `error-404` | Route inconnue | Page introuvable | Le lien est peut-être incorrect ou la page a été déplacée. | Retour à l'accueil | Un panneau indicateur sans inscription dans le désert |
| `error-shop-unavailable` | Boutique non visible | Cette boutique n'est pas disponible | Elle a peut-être fermé temporairement. | Voir les autres boutiques | Une devanture avec le store baissé |
| `error-product-unavailable` | Produit retiré | Ce produit n'est plus disponible | Découvrez les autres produits de la boutique. | Voir la boutique | Un cintre vide |
| `error-generic` | Erreur 500 ou inattendue | Une erreur est survenue | Ce n'est pas de votre faute. Réessayez dans un instant. | Réessayer | Une prise débranchée |
| `error-offline` | Navigateur déconnecté **et** API injoignable (remplace le contenu de la page dans sa coquille ; la page reste chargée). L'API est vérifiée (`GET /health/`) à l'apparition, toutes les 10 s et au clic sur « Réessayer » : le site reste utilisable en local sans Internet | Vous êtes hors connexion | Vérifiez votre connexion internet ; nous réessaierons automatiquement. | Réessayer | Un nuage barré |
| `error-forbidden` | `PERMISSION_DENIED` | Accès refusé | Cette page n'est pas disponible pour votre compte. | Retour | Un cadenas |
| `account-expired` | `/compte-expire` | Votre compte a expiré | Texte de [03 §3.3](03-pages-et-parcours.md) : Ce compte a expiré le {{date}}. Pour le recharger, contactez le {{phone}}. | **WhatsApp** · Aller à la connexion | Un sablier écoulé (ton `danger` doux) |
| `account-blocked` | `/compte-bloque` | Votre compte est bloqué | Texte de [03 §3.3](03-pages-et-parcours.md) : Votre compte a été bloqué. Contactez l'administration. | **WhatsApp** · Aller à la connexion | Un cadenas sur une devanture |
| `upload-failed` | Envoi de fichier échoué | L'envoi a échoué | Vérifiez votre connexion puis relancez l'envoi. | Relancer | Une flèche montante brisée |
| `import-failed` | Import `FAILED` | L'import n'a pas pu être traité | {{failure_reason}} | Nouvel import | Une feuille de calcul pliée |

### 3.3 Succès

| Id | Où | Titre | Texte | Actions | Visuel |
|---|---|---|---|---|---|
| `success-order` | Confirmation de commande | Paiement envoyé ! | La boutique va vérifier votre paiement et vous contacter. Référence : **{{reference}}** | WhatsApp de la boutique · Continuer mes achats | Coche dessinée + colis avec ruban or |
| `success-submitted` | « J'accepte » (onboarding) | Demande envoyée | L'administrateur va vérifier vos informations. Vous serez prévenu par e-mail. | Aller au tableau de bord | Coche + enveloppe qui s'envole |
| `success-import` | Import `COMPLETED` | Import terminé | {{success}} produits prêts en brouillon, {{errors}} lignes à corriger. | Voir les brouillons · Corriger les erreurs | Coche + pile de cartons |
| `success-recharged` | Admin, recharge | Compte rechargé | La boutique {{name}} est active jusqu'au {{date}}. | Fermer | Coche + calendrier |
| `success-password` | Mot de passe réinitialisé | Mot de passe modifié | Vous pouvez vous connecter avec votre nouveau mot de passe. | Se connecter | Coche + clé |

Les succès **courts** (produit enregistré, banque ajoutée, commande confirmée) n'ont pas d'illustration : un **toast** suffit.

### 3.4 Attente et onboarding

| Id | Où | Titre | Texte | Illustration |
|---|---|---|---|---|
| `welcome` | `/espace-boutique/bienvenue` | Bienvenue {{shop_name}} ! | Encore deux étapes : choisissez votre design, puis envoyez votre demande. | Une devanture qu'on décore (ton `secondary`) |
| `pending-validation` | Tableau de bord `PENDING` | Votre demande est en cours de vérification | Dès sa validation, votre boutique sera active gratuitement pendant un mois. | Un sablier calme (ton `warning`) |
| `rejected` | Tableau de bord `REJECTED` | Votre demande a été refusée | Motif : « {{reason}} ». Corrigez votre profil puis renvoyez la demande. | Un document avec un trait rouge (ton `danger` doux) |
| `import-processing` | Import en cours | Traitement de votre import… | {{n}} lignes en cours d'analyse. Vous pouvez quitter cette page : vous serez notifié. | Cartons sur un tapis roulant (seule illustration **animée en boucle**, désactivée si « réduire les animations ») |

Tous ces textes existent en **arabe** dans les fichiers de traduction. Les variables `{{…}}` sont interpolées par i18next.

---

## 4. Chargement

| Situation | Indicateur | Règle |
|---|---|---|
| Premier chargement d'une page ou d'une liste | **Squelette** de la forme exacte : grille de cartes, lignes de tableau, KPI, fiche | Jamais de spinner plein écran ; le squelette apparaît seulement après 150 ms (pas de clignotement si la réponse est rapide) |
| Rechargement en arrière-plan | Fine barre de progression en haut de la zone de contenu | Les anciennes données restent affichées (`placeholderData: keepPreviousData`) |
| Action d'un bouton | Spinner dans le bouton, libellé conservé, bouton désactivé | La largeur du bouton ne change pas |
| Envoi de fichier | `ProgressBar` avec pourcentage et taille (« 48 / 120 Mo ») | Bouton Annuler |
| Import en cours | Illustration `import-processing` + compteur | Interrogation toutes les 3 s |
| Navigation entre pages | Transition de page ([09 §7](09-systeme-de-design.md)) | Pas d'écran blanc intermédiaire (Suspense avec squelette) |

Squelettes : rôle `surface-sunken`, coins identiques au contenu final, reflet animé de 1,4 s (statique si « réduire les animations »), attribut `aria-busy="true"` sur la zone et texte masqué « Chargement… » pour les lecteurs d'écran. Le composant `Skeleton` est seulement décoratif : `aria-busy` et « Chargement… » sont portés par la zone qui charge (`LoadingState`, ou `DataTable` pour ses lignes) ; l'attente de 150 ms revient à `LoadingState` (phase 4).

---

## 5. Retours instantanés (toasts)

| Type | Exemples | Durée |
|---|---|---|
| Succès | « Produit enregistré », « Commande confirmée », « Code de paiement copié » | 4 s |
| Information | « Le panier a été mis à jour » | 4 s |
| Avertissement | « 1 produit n'est plus disponible et a été retiré » | 6 s |
| Erreur | « Une erreur est survenue, réessayez » | Jusqu'à fermeture |

Mêmes durées dans l'espace administrateur. Maximum 3 toasts visibles à la fois. Ils sont annoncés aux lecteurs d'écran (`role="status"`, ou `role="alert"` pour les erreurs), positionnés en bas côté « fin » et inversés en arabe.

---

## 6. Exemple d'illustration (gabarit)

```tsx
export function EmptyCartIllustration(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 200 160" fill="none" aria-hidden="true" {...props}>
      <ellipse cx="100" cy="138" rx="64" ry="8" fill="var(--surface-sunken)" />
      <path d="M52 58h96l-10 58a8 8 0 0 1-8 6H70a8 8 0 0 1-8-6L52 58Z"
            fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M72 58c0-16 12-28 28-28s28 12 28 28"
            stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
      <path d="M74 78l6 30M100 78v30M126 78l-6 30"
            stroke="var(--border-strong)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="150" cy="44" r="6" fill="var(--secondary)" />
    </svg>
  );
}
```

Usage :

```tsx
<EmptyState
  illustration={<EmptyCartIllustration />}
  title={t("cart.empty.title")}
  description={t("cart.empty.description")}
  action={<Button onClick={closeDrawer}>{t("cart.empty.action")}</Button>}
/>
```

---

## 7. Liste de contrôle

- [ ] Chaque requête de chaque page a ses trois états : chargement, erreur, succès (et vide pour les listes).
- [ ] Chaque illustration utilise uniquement des rôles de couleur, s'affiche bien en mode sombre et en arabe.
- [ ] Chaque texte d'état existe en FR et en AR et propose une action quand c'est possible.
- [ ] Aucun message technique visible par l'utilisateur.
- [ ] « Réduire les animations » désactive les boucles et les déplacements.
