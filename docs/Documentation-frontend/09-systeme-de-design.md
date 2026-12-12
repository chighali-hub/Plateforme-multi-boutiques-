# 09 — Système de design

Le frontend utilise **deux thèmes** construits sur les mêmes composants, les mêmes jetons nommés et les mêmes règles d'accessibilité :

| Thème | Espaces | Caractère | Sections |
|---|---|---|---|
| **Oasis** | Site public, espace boutique | Accueillant, chaleureux, animé avec sobriété : il doit **donner envie** | Partie A (§1 à §11) |
| **Registre** | Espace administrateur | Sobre, dense, sans décoration ni animation superflue : il doit rendre les **décisions** rapides et difficiles à rater | Partie B (§12 à §25) |

Le thème est choisi par l'attribut `data-space` posé sur la coquille de chaque espace (`public`, `shop`, `admin`). Le thème Registre **redéfinit les mêmes rôles** (`--surface`, `--primary`…) sous `[data-space="admin"]` : un composant (`Button`, `DataTable`, `Dialog`…) s'écrit une seule fois et prend l'apparence de l'espace où il est affiché.

---

# Partie A — Thème « Oasis » (site public et espace boutique)

> Le système de design est ce que le jury verra en premier. Il doit donner une impression de **produit fini** : cohérent, calme, rapide, lisible en français comme en arabe, aussi beau en mode sombre qu'en mode clair.
>
> Il prolonge la charte du cahier des charges (vert profond, émeraude, or) et la rend **exploitable** : échelles de couleurs complètes, rôles sémantiques, contrastes vérifiés, animations normalisées, composants décrits.

---

## 1. Direction artistique

**Nom : Oasis.** Le vert de l'oasis (confiance, commerce, croissance), l'or des dunes (valeur, action, mise en avant), le sable (neutres chauds et doux). Une identité locale, sans folklore : l'interface reste sobre et moderne.

| Principe | Traduction concrète |
|---|---|
| **Clarté avant décoration** | Beaucoup d'espace blanc, une seule action principale par écran, hiérarchie typographique nette |
| **Confiance** | Couleurs stables, statuts toujours de la même couleur, chiffres alignés, aucun texte illisible |
| **Chaleur** | Coins arrondis généreux, neutres légèrement teintés, illustrations douces |
| **Calme en mouvement** | Animations courtes et utiles : elles expliquent un changement, elles ne décorent pas |
| **Égalité des langues** | L'arabe a sa propre police et ses propres interlignes ; la mise en page s'inverse proprement |

### Références étudiées

| Référence | Ce que nous en retenons |
|---|---|
| **Shopify Polaris** (administration e-commerce) | Densité d'information des tableaux, statuts en pastilles, formulaires longs bien découpés |
| **Stripe Dashboard** | Cartes de chiffres clés, graphiques sobres, lisibilité des montants |
| **Linear** | Mode sombre soigné (surfaces étagées, pas de noir pur), animations discrètes et rapides |
| **Vercel Geist** | Typographie précise, neutres maîtrisés, focus visibles |
| **Radix Colors** | Échelles de couleurs à rôles fixes (fond, bordure, texte), contrastes prévisibles |
| **Material 3 Motion** | Durées et courbes d'accélération normalisées |
| **Apple Human Interface Guidelines** | Respect de « réduire les animations », retours tactiles et visuels immédiats |
| **WCAG 2.1** | Contrastes AA minimum (4,5:1 pour le texte, 3:1 pour les éléments d'interface) |

---

## 2. Couleurs

### 2.1 Palettes de base

**Émeraude (couleur primaire).** Elle reprend les valeurs du cahier des charges : `#ECFDF5` (50), `#34D399` (400), `#059669` (600), `#064E3B` (900).

| 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|
| `#ECFDF5` | `#D1FAE5` | `#A7F3D0` | `#6EE7B7` | `#34D399` | `#10B981` | `#059669` | `#047857` | `#065F46` | `#064E3B` | `#022C22` |

**Or (couleur secondaire).** Le 500 est l'or du cahier des charges, `#D4A52A`.

| 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|
| `#FDF8EB` | `#FAEFCD` | `#F4DFA0` | `#EDD27E` | `#E2BC4F` | `#D4A52A` | `#B3871D` | `#8A6412` | `#6E4F12` | `#5A4012` | `#33230A` |

**Rouge (danger)** : `#FEF2F2` (50), `#FECACA` (200), `#F87171` (400), `#DC2626` (600), `#B91C1C` (700), `#7F1D1D` (900).

**Neutres « sable »** (légèrement teintés de vert, pour s'accorder à l'émeraude) : voir les rôles ci-dessous.

### 2.2 Rôles sémantiques

Les composants n'utilisent **jamais** une couleur de palette directement (`emerald-700`). Ils utilisent un **rôle** (`primary`, `surface`, `text-muted`…) dont la valeur change selon le mode clair ou sombre.

| Rôle | Mode clair | Mode sombre | Usage |
|---|---|---|---|
| `bg` | `#F7F8F6` | `#0B1310` | Fond de page |
| `surface` | `#FFFFFF` | `#121C18` | Cartes, tableaux, panneaux |
| `surface-raised` | `#FFFFFF` + ombre | `#18241F` | Menus, fenêtres, tiroirs |
| `surface-sunken` | `#F1F3F0` | `#08100D` | Champs de recherche, zones encastrées |
| `border` | `#E3E7E4` | `#24332C` | Bordures discrètes |
| `border-strong` | `#CBD2CD` | `#33463D` | Séparateurs marqués (décoratifs) |
| `border-input` | `#829089` | `#64756C` | Contour de **chaque** champ, liste, case à cocher : 3,33:1 sur blanc, 3,57:1 sur `surface` sombre (WCAG 1.4.11, minimum 3:1) |
| `text` | `#1F2933` | `#E8EEEA` | Texte principal (couleur du cahier des charges) |
| `text-secondary` | `#4B5563` | `#A3B1AA` | Texte secondaire |
| `text-muted` | `#6B7280` | `#808E87` | Aides, dates, légendes |
| `primary` | `#047857` | `#34D399` | Boutons principaux, liens, éléments actifs |
| `primary-hover` | `#065F46` | `#6EE7B7` | Survol |
| `primary-fg` | `#FFFFFF` | `#0B1310` | Texte sur `primary` |
| `primary-soft` | `#ECFDF5` | `#0F2A21` | Fond de sélection, badges discrets |
| `secondary` | `#D4A52A` | `#E2BC4F` | Appels à l'action forts (« Payer », « Créer votre boutique ») |
| `secondary-hover` | `#B58A1F` | `#EDD27E` | Survol (`#B3871D` ne donnait que 4,497 avec `#1F2933`) |
| `secondary-fg` | `#1F2933` | `#0B1310` | Texte sur `secondary` (**jamais de blanc sur l'or**) |
| `secondary-soft` | `#FDF8EB` | `#2A2210` | Fond d'alerte douce, mise en avant |
| `ring` | `#059669` | `#34D399` | Contour de focus (2 px + 2 px d'écart) |
| `success` / `success-soft` | `#047857` / `#ECFDF5` | `#34D399` / `#0F2A21` | Livré, payé, validé |
| `warning` / `warning-soft` | `#8A6412` / `#FDF8EB` | `#EDD27E` / `#2A2210` | En attente, expiration proche |
| `danger` / `danger-soft` | `#B91C1C` / `#FEF2F2` | `#F87171` / `#2A1414` | Erreur, refus, expiré, suppression |
| `neutral` / `neutral-soft` | `#4B5563` / `#F1F3F0` | `#A3B1AA` / `#18241F` | États neutres (inscription en cours, brouillon, bloquée) |
| `danger-solid` / `danger-solid-hover` / `danger-solid-fg` | `#DC2626` / `#B91C1C` / `#FFFFFF` | identiques | Bouton destructif (texte blanc) |

### 2.3 Contrastes mesurés (WCAG 2.1)

| Combinaison | Rapport | Verdict |
|---|---|---|
| `text` sur blanc | 14,76 | AA ✅ |
| `text-secondary` sur blanc | 7,56 | AA ✅ |
| `text-muted` sur blanc | 4,83 | AA ✅ |
| Blanc sur `primary` `#047857` | 5,48 | AA ✅ |
| Blanc sur émeraude `#059669` | 3,77 | ⚠️ Grand texte et icônes seulement |
| `#1F2933` sur or `#D4A52A` | 6,47 | AA ✅ |
| Blanc sur or `#D4A52A` | 2,28 | ❌ Interdit |
| Lien or `#8A6412` sur blanc | 5,37 | AA ✅ |
| Blanc sur danger `#DC2626` | 4,83 | AA ✅ |
| Blanc sur vert profond `#064E3B` (pied de page du site public) | 9,72 | AA ✅ |
| Sombre : `text` sur `surface` | 14,81 | AA ✅ |
| Sombre : `text-muted` sur `surface` | 5,09 (4,68 sur `surface-raised`) | AA ✅ |
| Sombre : `#0B1310` sur `primary` `#34D399` | 9,80 | AA ✅ |
| Sombre : `#0B1310` sur `secondary` `#E2BC4F` | 10,35 | AA ✅ |
| Sombre : danger `#F87171` sur `surface` | 6,30 | AA ✅ |

Toutes les paires de jetons utilisées par les composants (texte sur fond, éléments d'interface à 3:1), dans les deux thèmes et les deux modes, sont mesurées en CI par `npm run check:contrast` (`scripts/check-contrast.mjs`).

> **Écart assumé avec le cahier des charges :** l'émeraude `#059669` reste la couleur d'identité (icônes, focus, graphiques, grands titres), mais les **boutons et liens** utilisent `#047857`. Avec `#059669`, le texte blanc n'atteint pas le contraste minimal (3,77 au lieu de 4,5).

### 2.4 Couleur d'accent par espace

Chaque espace a son accent (cahier des charges §3.5), appliqué par l'attribut `data-space` sur la coquille :

| Espace | `data-space` | Accent | Où il apparaît |
|---|---|---|---|
| Site public | `public` | Émeraude | Liens, filtres actifs, pastille du panier |
| Espace boutique | `shop` | Or | Élément actif du menu, carte d'expiration, boutons d'action |
| Espace admin | `admin` | Thème **Registre** (Partie B) : accent bleu marine `#1E4B8F` | Voir §14 |

### 2.5 Couleurs propres à chaque boutique

Sur la **page publique d'une boutique** et sur sa **carte**, les couleurs `primary_color` et `accent_color` choisies par la boutique remplacent `primary` et `secondary`. Comme la boutique choisit librement ses couleurs, le texte posé dessus est **calculé** :

1. calculer la luminance relative de la couleur (formule WCAG) ;
2. choisir le texte blanc ou `#1F2933`, selon celui qui donne le meilleur contraste ;
3. si aucun des deux n'atteint 4,5, assombrir la couleur par pas de 5 % jusqu'à l'atteindre (pour le bouton seulement, pas pour la couleur affichée en décoration).

Fonction : `src/shared/lib/color.ts` → `readableOn(hex): "#FFFFFF" | "#1F2933"` et `ensureContrast(hex, min = 4.5)`. Testée unitairement.

Sur la **carte** (`ShopCard`), le nom est posé sur un dégradé : `shopCardPalette(hex)` exige 4,5 aux **deux** extrémités du dégradé, et assombrit la couleur par pas de 5 % si besoin (une couleur moyenne comme `#808080` n'atteint 4,5 ni en blanc ni en `#1F2933`).

### 2.6 Couleurs des statuts

Le cahier des charges impose des couleurs sémantiques fixes : vert, or, rouge. Un statut s'affiche toujours avec une **pastille**, qui combine une couleur, une icône et un texte. La couleur n'est jamais le seul indice.

Libellés, tons Oasis et tons Registre (§16) sont réunis dans un seul dictionnaire partagé par les deux thèmes : `src/shared/lib/status.ts`, clés de traduction `status.*` de l'espace de noms `common`.

| Statut | Libellé FR | Ton | Icône |
|---|---|---|---|
| Commande `SUBMITTED` | Nouvelle | `warning` (or) | `Clock` |
| Commande `CONFIRMED` | Confirmée | `primary` (émeraude) | `BadgeCheck` |
| Commande `DELIVERED` | Livrée | `success` (plein) | `PackageCheck` |
| Commande `REJECTED` | Refusée | `danger` | `CircleX` |
| Boutique `ONBOARDING` | Inscription en cours | neutre | `PenLine` |
| Boutique `PENDING` | En attente | `warning` | `Hourglass` |
| Boutique `ACTIVE` | Active | `success` | `CircleCheck` |
| Boutique `ACTIVE`, `days_left` ≤ 7 | Expire dans 3 j | `warning` | `CalendarClock` |
| Boutique `REJECTED` | Refusée | `danger` | `CircleX` |
| Boutique `EXPIRED` | Expirée | `danger` (contour) | `CalendarX` |
| Boutique `BLOCKED` | Bloquée | neutre foncé | `Ban` |
| Produit `DRAFT` / `PUBLISHED` | Brouillon / Publié | neutre / `success` | `FilePen` / `Globe` |
| Produit `is_available = false` | Indisponible | neutre | `CircleOff` |

---

## 3. Typographie

| Écriture | Police | Pourquoi |
|---|---|---|
| Latine | **Inter Variable** | Excellente lisibilité à petite taille, chiffres tabulaires, standard des tableaux de bord |
| Arabe | **IBM Plex Sans Arabic** | Dessinée pour les interfaces, graisses assorties à Inter, très lisible |

- Les polices sont **auto-hébergées** avec Fontsource (`@fontsource-variable/inter`, `@fontsource/ibm-plex-sans-arabic`). Aucune requête vers un service externe.
- Pile CSS : `"Inter Variable", "IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif`. Le navigateur choisit la bonne police pour chaque caractère.
- Graisses utilisées : 400 (texte), 500 (libellés, menus), 600 (titres de carte, boutons), 700 (titres de page, montants clés).

### Échelle

| Jeton | Taille / interligne | Usage |
|---|---|---|
| `text-xs` | 12 / 16 px | Légendes, pastilles |
| `text-sm` | 14 / 20 px | Texte des tableaux, formulaires, menus |
| `text-base` | 16 / 24 px | Texte courant |
| `text-lg` | 18 / 28 px | Titres de carte |
| `text-xl` | 20 / 28 px | Sous-titres de page |
| `text-2xl` | 24 / 32 px | Titres de page des dashboards |
| `text-3xl` | 30 / 36 px | Chiffres clés (KPI) |
| `text-4xl` / `text-5xl` | 36 / 40 px · 48 / 1 | Accueil du site public |

- **En arabe**, l'interligne augmente d'environ 10 % (`:lang(ar) { line-height: calc(var(--lh) * 1.1) }`) : les lettres arabes ont des hampes et des points plus hauts.
- **Montants et dates** : `font-variant-numeric: tabular-nums` (classe `tabular-nums`). Les chiffres restent alignés dans les tableaux et ne « sautent » pas pendant l'animation des KPI.
- **Chiffres** : chiffres latins (0-9) dans les deux langues, l'usage courant en Mauritanie (`numberingSystem: "latn"`).
- **Montants** : `Intl.NumberFormat(locale, { numberingSystem: "latn" })` suivi de « MRU », ex. `2 500 MRU`, avec une espace insécable. Les milliers sont séparés par une espace fine insécable **dans les deux langues** : `Intl` écrirait `2.500` en arabe, que `PriceInput` refuse car le point peut être pris pour une décimale.

---

## 4. Espacements, grille, formes

| Sujet | Règle |
|---|---|
| Grille de base | 4 px (`gap-1` = 4 px) ; espacements courants : 8, 12, 16, 24, 32, 48 |
| Points de rupture | Ceux de Tailwind : `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536 px |
| Largeur du contenu | Site public : 1280 px max ; dashboards : fluide, 1440 px max |
| Menu latéral des dashboards | 264 px ouvert, 72 px réduit ; tiroir plein écran sous `lg` |
| Rayons | `rounded-md` 8 px (champs, boutons), `rounded-xl` 12 px (cartes), `rounded-2xl` 16 px (cartes boutiques, fenêtres), `rounded-full` (pastilles, avatars) |
| Bordures | 1 px `border` ; 1 px `border-input` pour les champs (jamais `border-strong`, qui n'atteint pas 3:1) |
| Ombres (clair) | `shadow-xs` champs ; `shadow-sm` cartes ; `shadow-md` survol des cartes ; `shadow-lg` menus et fenêtres. Ombres douces à deux couches, teintées de vert très sombre (`rgb(6 78 59 / 0.06)`) |
| Élévation (sombre) | Pas d'ombre visible : on éclaircit la surface (`surface` → `surface-raised`) et on ajoute une bordure `border` |
| Zones tactiles | 44 × 44 px minimum sur téléphone |

---

## 5. Mode sombre

| Règle | Détail |
|---|---|
| Pas de noir pur | Fond `#0B1310` (noir teinté de vert) : moins de fatigue, plus élégant |
| Surfaces étagées | Plus une surface est « haute » (menu, fenêtre), plus elle est claire |
| Couleurs désaturées | La primaire passe de `#047857` à `#34D399`, le texte posé dessus devient sombre |
| Images | Les photos ne sont pas modifiées. Les illustrations utilisent les rôles de couleur, donc elles s'adaptent seules |
| Choix | Trois options : **Système** (par défaut), **Clair**, **Sombre**, mémorisées dans `localStorage` (`pmb:theme`, [04](04-architecture.md)) |
| Sans flash | Un petit script **externe** `public/theme-init.js`, chargé de façon bloquante dans le `<head>` de `index.html`, pose `data-theme` sur `<html>` avant le premier affichage : la page ne clignote jamais en blanc. Il est externe et non en ligne, car la politique de sécurité du contenu (`script-src 'self'`, [08 §3](08-securite.md)) refuse tout script en ligne |
| Transition | Quand le navigateur le permet (View Transitions API), une révélation circulaire de 200 ms part du bouton ; sinon, le thème change sans transition |

---

## 6. Arabe et affichage de droite à gauche (RTL)

| Règle | Application |
|---|---|
| Direction | `<html lang="ar" dir="rtl">` posé par le module i18n à chaque changement de langue |
| Propriétés logiques uniquement | `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`… **Jamais** `ml-`, `mr-`, `left-`, `right-`, `text-left` (règle de lint, [05](05-regles-de-travail.md)) |
| Icônes directionnelles | Flèches, chevrons, « retour », « envoyer » : classe `rtl:-scale-x-100`. Les icônes non directionnelles (panier, cloche, recherche) ne sont pas inversées |
| Animations directionnelles | Un tiroir s'ouvre depuis le côté « fin » (`end`) : à droite en français, à gauche en arabe |
| Contenu mixte | Les numéros (téléphone, référence `CMD-…`, codes de paiement) sont isolés avec `dir="ltr"` et `unicode-bidi: isolate` |
| Graphiques | L'axe du temps reste de gauche à droite dans les deux langues (convention des graphiques financiers) |

---

## 7. Animations

### 7.1 Principes

1. **Utiles** : une animation montre d'où vient un élément, où il va, ou ce qui vient de changer.
2. **Rapides** : 100 à 320 ms pour l'interface. Seules les illustrations de succès vont jusqu'à 480 ms.
3. **Interruptibles** : un clic pendant une animation n'est jamais bloqué.
4. **Respectueuses** : si l'utilisateur a activé « réduire les animations », les déplacements sont remplacés par de simples fondus et les boucles (squelettes, chiffres qui défilent) sont désactivées.

### 7.2 Jetons

| Jeton | Valeur | Usage |
|---|---|---|
| `--duration-instant` | 100 ms | Pression d'un bouton |
| `--duration-fast` | 150 ms | Survol, interrupteurs, changement de couleur |
| `--duration-normal` | 220 ms | Menus déroulants, infobulles, onglets, transition de page |
| `--duration-slow` | 320 ms | Fenêtres, tiroirs, cartes |
| `--duration-slower` | 480 ms | Illustrations de succès, coche animée |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Changements sur place |
| `--ease-enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | Éléments qui apparaissent (décélération) |
| `--ease-exit` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | Éléments qui disparaissent (accélération) |
| `--ease-spring-snappy` | Courbe CSS `linear()` qui approche un ressort raideur 420, amortissement 32 (dépassement d'environ 2 %) | Tiroirs, panneaux |
| Ressort `spring-bouncy` | Ressort raideur 520, amortissement 22, à approcher de la même façon quand un composant en aura besoin | Pastille du panier, compteur de notifications |

### 7.3 Catalogue des animations

| Élément | Animation | Durée / courbe |
|---|---|---|
| Changement de page | Fondu + montée de 8 px du contenu | 220 ms, `ease-enter` |
| Carte boutique (survol) | Montée de 4 px, ombre `sm` → `md`, image agrandie à 103 % | 320 ms, `ease-standard` |
| Bouton (pression) | Réduction à 98 % | 100 ms |
| Ajout au panier | La miniature du produit « vole » vers l'icône du panier, puis la pastille rebondit et le chiffre change | 480 ms + ressort `bouncy` |
| Tiroir du panier | Glisse depuis le côté « fin », fond assombri en fondu | Ressort `snappy` |
| Fenêtre de confirmation | Fond en fondu (150 ms) ; fenêtre de 96 % à 100 % avec fondu | 220 ms, `ease-enter` |
| Notification à l'écran (toast) | Glisse depuis le bas ; se ferme seule selon [10 §5](10-illustrations-et-etats.md) (4 s, 6 s pour un avertissement ; une erreur reste jusqu'à sa fermeture) | 220 ms |
| Squelette de chargement | Reflet qui traverse la forme | 1,4 s en boucle, linéaire |
| Chiffres clés du tableau de bord | Le nombre monte de 0 à sa valeur au premier affichage | 600 ms, `ease-enter` |
| Graphique du revenu | La courbe se dessine de gauche à droite | 700 ms |
| Liste (produits, commandes) | Apparition décalée des 10 premières lignes | 30 ms entre deux lignes |
| Succès (commande envoyée, boutique soumise) | La coche se dessine (`stroke-dashoffset`), puis l'illustration apparaît | 480 ms |
| Changement de statut | La pastille change de couleur en fondu, puis une courte pulsation | 200 ms |
| Barre d'envoi de fichier | La progression avance en continu (pas de saut) | interpolée |
| Menu latéral réduit / ouvert | Largeur et libellés en fondu | 220 ms |
| Bandeau d'expiration | Glisse depuis le haut à l'apparition | 320 ms |

### 7.4 Implémentation

- **CSS** : classes Tailwind `transition-*`, `duration-*`, `ease-*` branchées sur les jetons pour les survols et les changements de couleur ; `@keyframes` déclarées dans `tokens.css` (`animate-*`) pour les entrées et sorties (fenêtres, tiroirs, menus), déclenchées par les attributs `data-state` de Radix ; les toasts gardent la transition de Sonner ; ressorts approchés par `linear()` (§7.2).
- **Motion** (`motion/react`) n'est pas installé : il n'est ajouté, chargé à la demande, que dans la phase qui en a vraiment besoin (vol vers le panier, rebond de la pastille, glisser-déposer).
- « Réduire les animations » : la règle `prefers-reduced-motion` de `tokens.css` (§10) ramène toutes les durées à 1 ms ; les animations en JavaScript (chiffres des KPI) lisent la même préférence.
- Les propriétés animées sont **uniquement** `transform` et `opacity` : fluides, même sur un téléphone d'entrée de gamme.

---

## 8. Iconographie

- **Lucide** (`lucide-react`), trait de **1,75 px**, tailles 16 (dans le texte), 20 (boutons, menus) et 24 px (en-têtes).
- Une icône seule dans un bouton a toujours une étiquette accessible (`aria-label`) et une infobulle.
- Icônes directionnelles inversées en arabe (§6).

---

## 9. Composants

Les composants vivent dans `src/design-system/components/` ([04](04-architecture.md)). Ceux qui ont un comportement complexe (fenêtres, menus, onglets, listes déroulantes) reposent sur **Radix UI** : clavier, focus et lecteurs d'écran sont gérés correctement. Exceptions : `Checkbox`, `Radio` et `Switch` sont des éléments **natifs** (Radix n'y ajoute rien) ; `Combobox` est écrit selon le motif ARIA 1.2 (Radix n'en a pas).

### 9.1 Inventaire

| Composant | Variantes et états |
|---|---|
| `Button` | `primary`, `secondary` (or), `outline`, `ghost`, `danger`, `link` ; tailles `sm`, `md`, `lg`, `icon` ; états survol, pression, focus, désactivé, **chargement** (indicateur + libellé conservé, largeur fixe) |
| `Input`, `Textarea`, `PasswordInput`, `PhoneInput` (+222), `PriceInput` (MRU), `OtpInput` (6 cases affichées, un seul champ : remplissage automatique et collage fiables) | Libellé, aide, erreur, compteur de caractères. Chiffres arabes (٠-٩) convertis en chiffres latins dans les champs de téléphone, de prix et de code |
| `Select`, `Combobox`, `Checkbox`, `Radio`, `Switch` | Accessibles au clavier. La liste du `Select` n'utilise pas de portail : elle reste dans `data-space` pour prendre les jetons Registre |
| `ColorPicker` | Couleurs du design de la boutique, avec aperçu du contraste |
| `FileDropzone` | Glisser-déposer, aperçu de l'image, taille et format vérifiés avant l'envoi, barre de progression |
| `Card`, `StatCard` (KPI), `ShopCard`, `ProductCard` | Voir §9.2 |
| `StatusBadge` | Couleurs du §2.6 |
| `DataTable` | Tri, sélection multiple avec actions groupées, pagination, ligne cliquable, version « cartes » sur téléphone ; variante « registre » (§18.1) choisie d'office dans `data-space="admin"` |
| `Pagination`, `Tabs`, `Breadcrumb`, `Stepper` (inscription) | — |
| `Dialog`, `AlertDialog` (confirmations, dont la déconnexion), `Drawer` (panier, menu mobile), `Popover`, `Tooltip`, `DropdownMenu` | — |
| `Toast` (Sonner) | Succès, erreur, information ; position bas-fin |
| `Banner` | Expiration proche, compte en attente, compte refusé ; non refermable |
| `Skeleton`, `Spinner`, `ProgressBar` | Voir [10](10-illustrations-et-etats.md) |
| `EmptyState`, `ErrorState`, `SuccessState` | Illustration + titre + texte + action ([10](10-illustrations-et-etats.md)) |
| `Sidebar`, `Topbar`, `NotificationBell`, `LanguageSwitch`, `ThemeToggle`, `UserMenu` | Coquilles des dashboards. `ThemeToggle` : 3 boutons radio (Système, Clair, Sombre), icône et infobulle `title` |
| `Price`, `DateTime`, `PhoneLink`, `WhatsAppButton` | Formatage commun (montants, dates locales, `wa.me`) |
| `RevenueChart` | Recharts, couleurs des jetons, infobulle avec montants tabulaires |

### 9.2 Composants signature (vus en démonstration)

**`ShopCard` : la carte d'une boutique sur la page d'accueil.** Grande carte verticale, dans l'esprit des cartes promotionnelles des grandes plateformes de commerce :
- format 3:4, `rounded-2xl` ;
- fond en dégradé de `primary_color` (de la couleur choisie à cette couleur assombrie de 12 %), assombri encore si le texte n'atteint pas 4,5 (§2.5) ;
- en haut : le **nom** en `text-2xl font-bold`, en blanc ou en `#1F2933` selon le contraste calculé (§2.5), puis la **description** sur 2 lignes maximum ;
- en bas : le **logo** dans un carré blanc arrondi de 64 px, et une puce « 280 produits » ;
- au survol : montée de 4 px, ombre plus forte, logo légèrement agrandi ;
- toute la carte est cliquable (un seul lien) et se navigue au clavier.

**`StatCard` : chiffre clé du tableau de bord.** Libellé (`text-sm text-secondary`), valeur (`text-3xl font-bold tabular-nums`, montée animée), variation par rapport au mois précédent (flèche + pourcentage en `success` ou `danger`), petite courbe de tendance.

**`ExpiryCard` : carte d'expiration de l'espace boutique.** Date d'expiration en grand, jours restants, barre de progression (pleine à 30 jours ou plus). Le ton change avec `subscription.level` de l'API : `OK` vert, `WARNING` or, `DANGER` rouge. Bouton « Recharger » qui ouvre WhatsApp.

**`ProductCard`.** Image carrée (miniature WebP de l'API, chargement différé), nom sur 2 lignes, prix en gras, bouton « Ajouter » qui se transforme en sélecteur de quantité une fois le produit dans le panier.

### 9.3 Mise en page des dashboards

```
┌────────────┬───────────────────────────────────────────────────────┐
│            │  Topbar : fil d'Ariane · recherche · 🔔 · FR/AR · ☾ · 👤 │
│  Sidebar   ├───────────────────────────────────────────────────────┤
│  logo      │  [Bandeau d'expiration si level ≠ OK]                 │
│  menu      │  Titre de page            [Action principale]          │
│  (accent   │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐   StatCards       │
│  de        │  └──────┘ └──────┘ └──────┘ └──────┘                   │
│  l'espace) │  ┌──────────────────────────────────┐ ┌─────────────┐  │
│            │  │  Graphique / tableau principal   │ │ Carte latér.│  │
│  ─────     │  └──────────────────────────────────┘ └─────────────┘  │
│  Déconnex. │                                                        │
└────────────┴───────────────────────────────────────────────────────┘
```

En arabe, la barre latérale passe à droite. Sur téléphone, elle devient un tiroir ouvert par un bouton menu.

---

## 10. Implémentation avec Tailwind CSS 4

Fichier `src/design-system/tokens.css`, importé une seule fois dans `src/main.tsx` :

```css
@import "tailwindcss";

/* Mode sombre piloté par l'attribut data-theme (et non par la seule préférence système). */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* Palettes de base : génèrent bg-emerald-700, text-or-500, etc. */
@theme {
  --color-or-50: #fdf8eb;   --color-or-100: #faefcd; --color-or-200: #f4dfa0;
  --color-or-300: #edd27e;  --color-or-400: #e2bc4f; --color-or-500: #d4a52a;
  --color-or-600: #b3871d;  --color-or-700: #8a6412; --color-or-800: #6e4f12;
  --color-or-900: #5a4012;  --color-or-950: #33230a;

  --font-sans: "Inter Variable", "IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif;

  --radius-md: 0.5rem; --radius-xl: 0.75rem; --radius-2xl: 1rem;

  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1);
  --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);
}

/* Rôles sémantiques : mode clair par défaut. */
:root {
  --bg: #f7f8f6; --surface: #ffffff; --surface-sunken: #f1f3f0;
  --border: #e3e7e4; --border-strong: #cbd2cd; --border-input: #829089;
  --text: #1f2933; --text-secondary: #4b5563; --text-muted: #6b7280;
  --primary: #047857; --primary-hover: #065f46; --primary-fg: #ffffff; --primary-soft: #ecfdf5;
  --secondary: #d4a52a; --secondary-hover: #b58a1f; --secondary-fg: #1f2933; --secondary-soft: #fdf8eb;
  --ring: #059669;
  --success: #047857; --warning: #8a6412; --danger: #b91c1c;
}

[data-theme="dark"] {
  --bg: #0b1310; --surface: #121c18; --surface-sunken: #08100d;
  --border: #24332c; --border-strong: #33463d; --border-input: #64756c;
  --text: #e8eeea; --text-secondary: #a3b1aa; --text-muted: #808e87;
  --primary: #34d399; --primary-hover: #6ee7b7; --primary-fg: #0b1310; --primary-soft: #0f2a21;
  --secondary: #e2bc4f; --secondary-hover: #edd27e; --secondary-fg: #0b1310; --secondary-soft: #2a2210;
  --ring: #34d399;
  --success: #34d399; --warning: #edd27e; --danger: #f87171;
  color-scheme: dark;
}

/* Les rôles deviennent des classes Tailwind : bg-surface, text-muted, bg-primary… */
@theme inline {
  --color-bg: var(--bg);           --color-surface: var(--surface);
  --color-surface-sunken: var(--surface-sunken);
  --color-border: var(--border);   --color-border-strong: var(--border-strong);
  --color-border-input: var(--border-input);
  --color-text: var(--text);       --color-text-secondary: var(--text-secondary);
  --color-muted: var(--text-muted);
  --color-primary: var(--primary); --color-primary-hover: var(--primary-hover);
  --color-primary-fg: var(--primary-fg); --color-primary-soft: var(--primary-soft);
  --color-secondary: var(--secondary); --color-secondary-hover: var(--secondary-hover);
  --color-secondary-fg: var(--secondary-fg); --color-secondary-soft: var(--secondary-soft);
  --color-ring: var(--ring);
  --color-success: var(--success); --color-warning: var(--warning); --color-danger: var(--danger);
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
}
```

Exemple d'usage dans un composant (aucune couleur de palette, uniquement des rôles) :

```tsx
<button className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold
                   text-primary-fg transition-colors duration-150 ease-standard hover:bg-primary-hover
                   focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring
                   active:scale-[0.98] disabled:opacity-50">
  {t("common.save")}
</button>
```

---

## 11. Liste de contrôle avant la démonstration

- [ ] Chaque page testée en **clair et sombre**, en **français et arabe**, sur **téléphone et ordinateur** (8 combinaisons).
- [ ] Aucun texte en dur, aucune marge `ml-`/`mr-`, aucune couleur de palette directement dans un composant.
- [ ] Contrastes vérifiés automatiquement (axe-core, [06](06-strategie-de-tests.md)).
- [ ] Aucun écran vide : chaque liste a son état vide illustré ([10](10-illustrations-et-etats.md)).
- [ ] Chaque action importante a un retour visible en moins de 100 ms (bouton en chargement, toast, animation).
- [ ] Données de démonstration réalistes chargées avec `python manage.py seed_demo` (backend).
- [ ] Score Lighthouse ≥ 90 en performance et en accessibilité sur l'accueil et la page boutique.

---

# Partie B — Thème « Registre » (espace administrateur)

> Repris d'un document de design fourni par le responsable du projet (écrit pour un autre projet), **vérifié et adapté** à la plateforme multi-boutiques. Toutes les valeurs de contraste ont été **recalculées** avec la formule de luminance relative du WCAG 2.x et correspondent à celles du document d'origine ; les valeurs OKLCH ont été recalculées depuis l'hexadécimal. Les adaptations sont listées au §25.4.

## 12. Position

L'espace administrateur est une **salle de contrôle** pour une ou deux personnes. Son travail : examiner une carte d'identité, valider ou refuser une boutique, la bloquer, enregistrer une recharge payée hors du site, retirer un produit interdit, modifier les paramètres de la plateforme. Chacune de ces actions touche un commerçant réel ou de l'argent.

D'où la position : **un registre, pas une vitrine**. L'interface ne gagne rien à impressionner ; elle gagne en rendant un petit nombre de décisions importantes **rapides et difficiles à rater**.

- **La couleur porte un sens.** Les couleurs d'état signalent ce qui demande une action ou ce qui est bloqué. Tout le reste est neutre, sinon les badges cessent d'être des signaux.
- **L'administrateur revient tous les jours.** Une décoration agréable la première fois devient une gêne à la deux-centième.
- **Le réseau est lent.** Le poids est une contrainte de design, pas un détail (§24).

## 13. Couleur : cinq rôles, et seulement cinq

| Rôle | Signifie | Apparaît sur |
|---|---|---|
| **Accent** | « On peut agir ici » | Boutons principaux, liens, anneau de focus, texte de l'élément actif du menu, série unique des graphiques |
| **Succès** | État terminé ou valide | Badges : boutique active, produit publié |
| **Avertissement** | Demande une action de l'administrateur | Badges : boutique en attente, expiration dans 7 jours ou moins ; compteur « en attente » du menu |
| **Danger** | Bloqué, refusé, ou action destructrice | Badges : boutique bloquée, refusée ; boutons Refuser, Bloquer, Retirer le produit |
| **Neutre** | Tout le reste | Surfaces, bordures, textes, états ordinaires (inscription en cours, expirée, brouillon), désactivé |

Rien d'autre n'est coloré : pas de teinte décorative sur les cartes, pas de dégradé, pas de palette de graphique au-delà de l'accent. Les montants restent en couleur d'encre. Les **logos des boutiques** sont affichés tels quels : ce sont des contenus, pas de la décoration.

Chaque jeton est donné en **hexadécimal** et en **OKLCH** (Tailwind CSS 4 accepte les deux ; l'OKLCH est la forme écrite dans `tokens.css`).

### 13.1 Neutres

| Jeton | Clair | Sombre | Rôle |
|---|---|---|---|
| `--surface` | `#FBFBFC` · `oklch(98.8% 0 0)` | `#131416` · `oklch(19.1% 0.004 264)` | Fond de page |
| `--surface-raised` | `#FFFFFF` · `oklch(100% 0 0)` | `#1B1D20` · `oklch(23.0% 0.007 258)` | Tableaux, cartes, fenêtres |
| `--surface-sunken` | `#F3F4F6` · `oklch(96.7% 0.003 265)` | `#0E0F11` · `oklch(16.8% 0.004 264)` | En-tête de tableau, zones en retrait, élément actif du menu, survol de ligne |
| `--border` | `#E3E5E8` · `oklch(92.1% 0.005 258)` | `#2A2D31` · `oklch(29.6% 0.008 256)` | Séparateurs (décoratifs) |
| `--border-strong` | `#CBCFD4` · `oklch(85.3% 0.008 254)` | `#3A3E44` · `oklch(36.2% 0.012 258)` | Trait sous l'en-tête de tableau, séparateurs qui regroupent |
| `--border-input` | `#858B94` · `oklch(63.5% 0.015 258)` | `#70767F` · `oklch(56.4% 0.016 258)` | Contour de **chaque** champ, liste, case à cocher |
| `--ink` | `#18191B` · `oklch(21.3% 0.004 264)` | `#E8EAED` · `oklch(93.6% 0.005 258)` | Texte courant et chiffres |
| `--ink-muted` | `#5C6066` · `oklch(48.8% 0.011 258)` | `#9AA0A6` · `oklch(70.3% 0.011 248)` | Libellés, métadonnées, désactivé |

Neutres **froids**, volontairement : une surface crème rapprocherait l'ambre de l'avertissement du fond. `--ink` est un gris très foncé plutôt qu'un noir pur, car le noir pur sur blanc « bave » sur les tableaux de chiffres denses.

**Trois jetons de bordure.** Un séparateur entre deux lignes est décoratif. Le contour qui montre **où se trouve un champ** doit atteindre 3:1 (WCAG 2.2, critère 1.4.11) : `--border` n'atteint que 1,22, d'où `--border-input` (3,43 en clair, 3,69 en sombre).

## 14. Accent

| Jeton | Clair | Sombre |
|---|---|---|
| `--accent` (= rôle `--primary` dans l'admin) | `#1E4B8F` · `oklch(42.1% 0.123 259)` | `#6E9BE8` · `oklch(69.0% 0.124 261)` |
| `--accent-hover` | `#173C73` · `oklch(36.2% 0.104 258)` | `#8AB0EE` · `oklch(75.3% 0.099 260)` |
| `--accent-fg` | `#FFFFFF` | `#0E1A2E` · `oklch(21.8% 0.043 260)` |

Un **bleu marine administratif** : celui d'un cachet sur un document officiel. Sa teinte est assez loin du vert, de l'ambre et du rouge pour qu'aucun badge d'état ne soit pris pour un bouton. Il distingue aussi immédiatement l'espace administrateur des espaces Oasis (émeraude et or). Il marque ce qui peut être actionné, et rien d'autre : jamais en fond de section, jamais en dégradé, jamais en couleur de titre.

## 15. États

| Tonalité | Texte clair | Fond clair | Texte sombre | Fond sombre |
|---|---|---|---|---|
| Succès | `#0F6B48` | `#E8F4EE` | `#46B98A` | `#13271F` |
| Avertissement | `#8A5A00` | `#FBF1DE` | `#D99B2E` | `#2A2013` |
| Danger | `#A32118` | `#FBECEA` | `#E8756A` | `#2C1714` |
| Neutre | `#5C6066` | `#F1F2F4` | `#9AA0A6` | `#232528` |

Jetons : les rôles communs `--success` / `--success-soft`, `--warning` / `--warning-soft`, `--danger` / `--danger-soft`, `--neutral` / `--neutral-soft` (texte / fond), redéfinis sous `[data-space="admin"]` (§25.1). Chaque badge passe le niveau AA **en tant que texte** ; la couleur ne porte jamais le sens seule : le libellé est toujours visible.

**Boutons destructifs.** `--danger-solid` porte un texte blanc (`--danger-solid-fg`) ; il n'est **pas** le texte de danger sombre (blanc sur `#E8756A` ne mesure que 2,92) :

| Jeton | Clair | Sombre | Blanc dessus |
|---|---|---|---|
| `--danger-solid` | `#A32118` | `#C43F33` | 7,53 et 5,11 |
| `--danger-solid-hover` | `#8A1B14` | `#B0281C` | 9,34 et 6,63 |

## 16. Dictionnaire des états (espace administrateur)

Un seul dictionnaire, utilisé par le badge et par toute phrase qui nomme un état, partagé avec le thème Oasis (`src/shared/lib/status.ts`, §2.6). La colonne arabe est un premier jet **à faire relire par un locuteur natif**.

| Objet | Valeur de l'API | Français | Arabe | Tonalité |
|---|---|---|---|---|
| Boutique | `ONBOARDING` | Inscription en cours | التسجيل جارٍ | Neutre |
| | `PENDING` | En attente | قيد المراجعة | Avertissement |
| | `ACTIVE` | Active | نشط | Succès |
| | `ACTIVE` et `days_left` ≤ 7 | Expire dans 3 j | ينتهي بعد 3 أيام (formes plurielles : ينتهي اليوم، ينتهي بعد يوم واحد، ينتهي بعد يومين، ينتهي بعد 3 أيام، ينتهي بعد 11 يومًا ; relu par un arabophone) | Avertissement |
| | `REJECTED` | Refusée | مرفوض | Danger |
| | `EXPIRED` | Expirée | منتهي | Neutre |
| | `BLOCKED` | Bloquée | محظور | Danger |
| Produit | `PUBLISHED` | Publié | منشور | Succès |
| | `DRAFT` | Brouillon | مسودة | Neutre |
| | `is_available = false` | Indisponible | غير متوفر | Neutre |
| Recharge | ligne d'historique | « 12 mois », « Jusqu'au 20/11/2031 » | « 12 شهرًا »، « حتى 20/11/2031 » | Neutre |
| Journal d'audit | toute action | Libellé de l'action (« Boutique validée »…) | — | Neutre |

**Règle de choix :** l'avertissement est réservé à ce qui **attend une action de l'administrateur** (valider une demande, relancer une boutique qui expire) ; le danger à ce qui est **bloqué ou refusé**. Une boutique expirée est un état normal de la vie d'une boutique : elle reste neutre.

## 17. Typographie

**IBM Plex Sans Arabic** seule, pour le latin et l'arabe, auto-hébergée (Fontsource), en **deux graisses statiques : 400 et 600**.

- Une seule famille donne des proportions communes : un libellé français posé au-dessus d'une valeur arabe garde la même hauteur de ligne.
- Le sous-ensemble **latin est toujours chargé, même en arabe** : le sous-ensemble arabe ne contient pas les chiffres occidentaux.
- Le document d'origine a mesuré 128,2 Ko pour les quatre fichiers woff2 (400 et 600, latin et arabe). Poids remesuré sur les fichiers Fontsource 5.3.0 installés (phase 0) : arabe 400 = 42,8 Ko, arabe 600 = 45,7 Ko, latin 400 = 19,2 Ko, latin 600 = 20,5 Ko, soit **128,2 Ko**, identique au document d'origine et dans le budget du §24.

```css
[data-space="admin"] .tabular, [data-space="admin"] table, [data-money] { font-variant-numeric: tabular-nums; }
```

| Jeton | Taille / interligne | En arabe | Usage |
|---|---|---|---|
| `--text-xs` | 12 / 16 | 12 / 18 | Métadonnées, horodatages |
| `--text-sm` | 12,5 / 18 | 12,5 / 20 | Libellés, aides, en-têtes de tableau |
| `--text-base` | 14 / 21 | 14 / 24 | Texte courant, cellules, champs |
| `--text-md` | 17 / 24 | 17 / 28 | Titres de carte et de fenêtre, **nouvelle date d'expiration** |
| `--text-lg` | 20 / 28 | 20 / 32 | Titres de page |
| `--text-xl` | 29 / 36 | 29 / 40 | Chiffres du tableau de bord uniquement |

Base **14 px** (et non 16) : un outil qui affiche beaucoup de lignes ne consacre pas un tiers de chacune à de l'air. La graisse porte la hiérarchie avant la taille (600 pour les titres, chiffres importants et en-têtes de tableau ; 400 ailleurs).

**Interdits typographiques :** capitales espacées (casse de phrase partout), espacement des lettres en arabe (il casse les liaisons), seconde police, flèches ajoutées au texte des boutons, un mot coloré dans un titre.

## 18. Densité et mise en page

| Élément | Valeur |
|---|---|
| Espacements | Base 4 px, échelle `4 · 8 · 12 · 16 · 24 · 32`, rien de plus grand |
| Cellule de tableau | 10 px vertical, 12 px horizontal |
| Carte | 16 px de marge intérieure |
| Rayon | **Un seul : 6 px**, sur toutes les surfaces |
| Élévation | Ombre uniquement sur les fenêtres et les menus déroulants (ils flottent). Tableaux et cartes à plat, séparés par `--border` ; en sombre, l'élévation se lit par `--surface-raised` contre `--surface` |
| Largeur minimale | 1 024 px ; en dessous, un message invite à agrandir la fenêtre (l'administrateur travaille sur ordinateur) |
| Menu de gauche | 248 px ; replié en icônes (64 px) sous 1 280 px ou à la demande |
| Barre du haut | 56 px, fixée |
| Contenu | 1 440 px max pour les listes, 960 px pour les fiches et formulaires |
| Barre d'actions fixée (fiche boutique) | 64 px en bas de la zone de contenu, fond `--surface-raised`, filet `--border` au-dessus |
| Superposition (`z-index`) | contenu 0 · barre d'actions 10 · barre du haut 20 · menu déroulant 30 · fenêtre 40 · notification 50 |

### 18.1 Les tableaux, surface principale

Règles appliquées une seule fois, dans la variante « registre » du composant `DataTable`, choisie d'office dans l'espace administrateur :
- en-tête sur `--surface-sunken`, texte `--ink-muted`, graisse 600, `--text-sm`, trait `--border-strong` dessous, **fixé** quand le corps défile (zone de défilement donnée par `scrollAreaClassName`) ;
- lignes séparées par un filet `--border`, **sans lignes alternées** (elles concurrencent les badges) ;
- survol et ligne sélectionnée : fond `--surface-sunken` seulement, sans ombre ni soulèvement ;
- montants alignés en fin (`text-end`), chiffres tabulaires ;
- hauteur de ligne 40 px (56 px si les cellules ont une seconde ligne, ex. nom de la boutique au-dessus du nom du propriétaire), squelettes à la même hauteur ;
- ligne entière cliquable vers la fiche, **plus** une action textuelle pour le clavier (« Ouvrir la fiche de TechShop ») ;
- **pagination numérotée** (« 1 à 20 sur 69 ») : l'API renvoie `count` ([référence §0.6](../Documentation-API/03-reference-api.md)).

## 19. Motifs d'interface

Chaque écran de l'admin suit l'un de ces motifs. Un écran qui n'entre dans aucun doit voir son comportement remis en question avant d'être dessiné.

| Motif | Utilisé par | Règles |
|---|---|---|
| **A · Liste** | Boutiques, recharges, journal d'audit, produits d'une boutique, notifications | Titre + action ; barre d'outils fixée (recherche avec courte attente, filtres de largeur fixe, tout dans l'URL) ; `DataTable` ; pagination. États : squelette à la hauteur des lignes, vide (« aucune donnée » distinct de « aucun résultat pour ces filtres »), erreur avec **Réessayer** |
| **B · Fiche** | Fiche boutique | Identité (logo, nom), **état** et **action principale sur une seule ligne** : l'administrateur ne défile jamais pour savoir si une boutique est bloquée. L'action reflète l'état : **Valider** / **Refuser** (en attente), **Charger le compte** (validée), **Débloquer** (bloquée) ; jamais deux actions contradictoires. Paires libellé/valeur en `DefinitionList`, pas en tableau. Lien de retour réel, chevron retourné en RTL |
| **C · Examen d'un document** | Carte d'identité d'une boutique en attente | Voir §21 |
| **D · Confirmation destructive** | Refuser une boutique, la bloquer, retirer un produit | Composant `DestructiveDialog`. Titre = question qui nomme l'action **et son sujet** (« Bloquer la boutique TechShop ? »), jamais « Êtes-vous sûr ? ». Le corps dit ce qui arrive (« Elle disparaît du site et ne peut plus se connecter. Ses données sont conservées. »). Champ **motif** obligatoire, focus initial, compteur (10 à 500 caractères pour un refus, 5 à 500 pour un blocage ou un retrait). Le bouton de confirmation reprend le verbe ; la notification le reprend au passé (« Boutique bloquée »). Le bouton destructif n'est **jamais** le focus initial et est séparé de **Annuler** |
| **E · Confirmation neutre** | Valider une boutique, débloquer, se déconnecter | Même structure, bouton en accent. **Annuler** reçoit le focus initial pour la déconnexion |
| **F · Formulaire** | Connexion admin, recharge, paramètres de la plateforme, mot de passe, e-mail | Une colonne, libellés au-dessus (jamais de texte indicatif servant de libellé). Erreurs de champ sous le champ (`details` de `VALIDATION_ERROR`) ; erreurs du formulaire au-dessus du bouton d'envoi, **jamais en notification éphémère**. Bouton désactivé seulement pendant l'envoi, ou pendant un `THROTTLED` avec le compte à rebours visible (`details.retry_after`). La connexion affiche `INVALID_CREDENTIALS` sans dire ce qui était faux. La **recharge** a une **étape de récapitulatif** (§21) |

## 20. Composants propres à l'admin

| Composant | Règles |
|---|---|
| Bouton | Principal (accent), secondaire (contour `--border-input`, texte `--ink`), discret (texte seul), destructif (`--danger-solid`). Hauteur 36 px (32 px dans un tableau). Libellé = verbe + objet (« Charger le compte », « Valider la boutique »), jamais « OK ». La phase 2 livre 40 px partout ; la densité de l'admin est réglée en phase 14 |
| Champ | Contour `--border-input` ; aide en `--ink-muted` ; erreur en `--danger-fg` avec icône et texte |
| Champ de montant | Suffixe « MRU » dans le champ, chiffres tabulaires, alignement en fin, clavier numérique |
| Badge | Fond et texte de la tonalité, rayon 6 px, `--text-xs`, 600, libellé toujours visible |
| `StatCard` | Libellé `--text-sm`, chiffre `--text-xl` tabulaire, carte entière cliquable vers la liste filtrée. **Avertissement** : le chiffre « En attente » prend `--warning-fg` quand il est supérieur à 0. Aucune animation de chiffre |
| `DefinitionList` | Libellé en `--ink-muted` en début de ligne, valeur en `--ink` |
| Menu de gauche | Élément actif : fond `--surface-sunken`, texte `--accent`, graisse 600. **Jamais de barre ni de trait coloré** pour signaler l'élément actif. Compteur « en attente » en badge d'avertissement |
| Barre du haut | Fond `--surface-raised`, trait `--border` dessous |
| Notification éphémère | En bas, côté fin, durées de [10 §5](10-illustrations-et-etats.md) comme dans Oasis, pause au survol. Les erreurs de formulaire restent dans la page (motif F) |
| Squelette | Blocs `--surface-sunken` aux dimensions finales, **sans animation** |
| Info-bulle | Seulement en complément d'un libellé déjà accessible |
| Graphique (recharges du mois) | Une seule série en `--accent`, grille `--border`, libellés `--ink-muted` ; le tableau des valeurs reste à côté (c'est lui qui est lisible par un lecteur d'écran) |

## 21. Les deux seuls moments qui méritent de l'audace

La retenue partout permet deux endroits délibérés.

**1. La visionneuse de la carte d'identité** (validation d'une boutique en attente). C'est le seul écran dont la tâche est de regarder une image de près, et la décision qui engage l'identité d'un commerçant.
- Recto et verso s'ouvrent **côte à côte** dans une fenêtre plein écran dont le fond est `--surface-sunken` presque opaque (au lieu du voile translucide habituel) : les documents sont la seule chose éclairée.
- Chaque image est posée sur un fond uni, avec **zoom**, **rotation** par quart de tour et **réinitialisation**. Ni cadre, ni ombre, ni coin arrondi.
- Le panneau de décision est **à côté** des images : nom de la boutique, nom complet déclaré du propriétaire (à comparer à la carte), téléphone, date de soumission, motif du refus précédent s'il existe ; puis **Valider la boutique** (accent) et **Refuser la boutique** (destructif, motif D), séparés et jamais côte à côte.
- Les images sont chargées avec le jeton en URL `blob:` ([07 §8](07-integration-api.md)), jamais mises en cache ni téléchargeables depuis l'interface ; l'URL est libérée à la fermeture. Une image de pièce d'identité restée en mémoire est un incident de confidentialité.

**2. La fenêtre « Charger le compte »** (enregistrer un paiement reçu sur WhatsApp).
- Choix rapide de la durée (1, 3, 6 mois, 1 an, 2 ans, 5 ans) ou d'une date précise, montant reçu (champ de montant), note.
- **Étape de récapitulatif** avant l'envoi : boutique, **expiration actuelle → nouvelle date d'expiration** en `--text-md` et chiffres tabulaires (valeur renvoyée par `recharge-preview`), montant reçu. L'administrateur compare d'un coup d'œil la capture reçue sur WhatsApp et ce qu'il s'apprête à enregistrer.

Toutes les autres surfaces restent calmes pour que celles-ci puissent parler.

## 22. Focus et mouvement

```css
[data-space="admin"] :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

Déclaré une seule fois, jamais retiré : l'administrateur travaille vite, en partie au clavier.

| Autorisé | Durée |
|---|---|
| Ouverture et fermeture d'une fenêtre ou d'un menu | 120 ms, décélération |
| Notification éphémère | 150 ms |
| Couleur au survol et au focus | 80 ms |
| Changement de thème | Aucun, instantané |

**Interdits dans l'admin** (ils restent autorisés dans le thème Oasis, Partie A §7) : transitions de page, apparitions décalées des lignes, reflet des squelettes, chiffres qui défilent, tout ce qui se déclenche au défilement. Le mouvement répond à une action, ou il n'existe pas. `prefers-reduced-motion: reduce` supprime aussi les lignes autorisées.

**Raccourcis :** `/` place le focus dans la recherche de la liste, `Échap` ferme la fenêtre ou le menu, `Entrée` envoie le formulaire. Aucun raccourci d'une seule lettre qui déclencherait une écriture.

## 23. Accessibilité et contrastes mesurés

- Texte au niveau AA minimum **dans les deux thèmes** ; 3:1 pour les contours de champs, l'anneau de focus et le remplissage des boutons destructifs (WCAG 2.2, 1.4.11).
- Cibles d'au moins 24 × 24 px (WCAG 2.2, 2.5.8) ; actions de ligne textuelles, de la hauteur de la ligne.
- `<th scope>` sur les en-têtes ; une action de ligne nomme son sujet (« Ouvrir la fiche de TechShop »).
- Fenêtres qui piègent le focus et le rendent à leur déclencheur.

| Paire (recalculée) | Clair | Sombre |
|---|---|---|
| `--ink` sur `--surface` / `--surface-raised` | 17,01 / 17,59 | 15,29 / 14,01 |
| `--ink-muted` sur `--surface` / `--surface-raised` / `--surface-sunken` | 6,12 / 6,33 / 5,75 | 6,98 / 6,40 / 7,26 |
| `--accent` sur `--surface` (liens, focus) | 8,26 | 6,60 |
| `--accent` sur `--surface-sunken` (élément actif du menu) | 7,76 | 6,86 |
| `--accent-fg` sur `--accent` (bouton principal) | 8,54 | 6,23 |
| Badges succès / avertissement / danger / neutre | 5,78 / 5,29 / 6,56 / 5,65 | 6,40 / 6,60 / 5,79 / 5,82 |
| Blanc sur `--danger-solid` | 7,53 | 5,11 |
| `--border-input` sur `--surface-raised` | 3,43 | 3,69 |
| `--border` sur `--surface` (séparateurs, exemptés) | 1,22 | 1,33 |

Un script de la CI recalcule ce tableau à partir de `tokens.css` et échoue sous les seuils : une valeur changée dans la feuille de style sans mise à jour ici est détectée par la CI.

## 24. Performance, iconographie, rédaction, interdits

**Budgets du paquet admin** (bloquants en CI) : JavaScript initial de l'espace admin ≤ 180 Ko gzip ; CSS ≤ 20 Ko ; polices ≤ 65 Ko au premier affichage (400 latin + arabe) et ≤ 130 Ko au total ; LCP < 2,5 s, INP < 200 ms, CLS < 0,1. Recharts est chargé seulement sur le tableau de bord ; icônes importées une par une.

**Icônes :** Lucide, trait **1,5 px**, 16 px dans le texte et les boutons, 20 px dans le menu. Icônes directionnelles retournées en RTL.

**Rédaction :** phrases courtes, à la voix active, qui disent ce qui va se passer (« La boutique disparaîtra du site et ne pourra plus se connecter »). Boutons : verbe + objet. Erreurs : ce qui s'est passé et quoi faire, sans code technique visible. Montants toujours suivis de « MRU », dates en jour/mois/année.

| Interdit dans l'admin | Pourquoi |
|---|---|
| Toute couleur hors des §13 à §15, dégradés, fonds teintés, cartes colorées | La couleur d'état cesse de signifier dès qu'elle devient décorative |
| Barre ou trait coloré pour l'élément actif ou sélectionné | Fond et graisse suffisent |
| Second rayon, ombres sur les cartes | Bruit sans information |
| Lignes alternées dans les tableaux | Concurrencent les badges |
| Animations d'entrée, de défilement ou de chiffres | Gêne sur un outil quotidien |
| Bouton fait d'une icône seule sans nom accessible | Échoue au §23 |
| Texte indicatif utilisé comme libellé | Disparaît au focus |
| Couleur en dur dans un composant, thème testé en JavaScript, propriétés CSS physiques, script ou style en ligne | Jetons, `data-theme`, propriétés logiques, CSP |

## 25. Mise en œuvre

### 25.1 Jetons (`src/design-system/tokens.css`, à la suite des jetons Oasis)

```css
/* Thème Registre : mêmes rôles, valeurs propres à l'espace administrateur. */
[data-space="admin"] {
  --bg: oklch(98.8% 0 0);            /* surface */
  --surface: oklch(100% 0 0);        /* surface-raised */
  --surface-sunken: oklch(96.7% 0.003 265);
  --border: oklch(92.1% 0.005 258);
  --border-strong: oklch(85.3% 0.008 254);
  --border-input: oklch(63.5% 0.015 258);
  --text: oklch(21.3% 0.004 264);
  --text-secondary: oklch(48.8% 0.011 258);
  --text-muted: oklch(48.8% 0.011 258);
  --primary: oklch(42.1% 0.123 259);
  --primary-hover: oklch(36.2% 0.104 258);
  --primary-fg: oklch(100% 0 0);
  --ring: oklch(42.1% 0.123 259);
  --danger-solid: #a32118; --danger-solid-hover: #8a1b14;
  --radius: 6px;
  --font-sans: "IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif;
  font-size: 14px;
}
[data-theme="dark"] [data-space="admin"] {
  --bg: oklch(19.1% 0.004 264);
  --surface: oklch(23.0% 0.007 258);
  --surface-sunken: oklch(16.8% 0.004 264);
  --border: oklch(29.6% 0.008 256);
  --border-strong: oklch(36.2% 0.012 258);
  --border-input: oklch(56.4% 0.016 258);
  --text: oklch(93.6% 0.005 258);
  --text-secondary: oklch(70.3% 0.011 248);
  --text-muted: oklch(70.3% 0.011 248);
  --primary: oklch(69.0% 0.124 261);
  --primary-hover: oklch(75.3% 0.099 260);
  --primary-fg: oklch(21.8% 0.043 260);
  --ring: oklch(69.0% 0.124 261);
  --danger-solid: #c43f33; --danger-solid-hover: #b0281c;
}
```

Les jetons d'état (§15) suivent le même schéma. `tokens.css` redéfinit aussi, sous `[data-space="admin"]` : les rôles `secondary*` (bouton secondaire neutre à contour), un rayon unique de 6 px pour tous les jetons `--radius-*`, et les durées de 80 à 120 ms (§22). Comme les composants n'utilisent que des **rôles**, aucun composant n'a besoin d'une version « admin » : seuls la densité (variantes `size="dense"` de `Button`, `DataTable`) et les composants du §20 sont propres à l'admin.

### 25.2 Ce qui est commun aux deux thèmes

Composants, accessibilité, RTL, langues, illustrations d'état (en version réduite dans l'admin, [10 §1](10-illustrations-et-etats.md)), mécanisme de thème clair/sombre, client API.

### 25.3 Critères de sortie (phases 2 et 14)

- [ ] Jetons Registre déclarés sous `[data-space="admin"]` pour les deux thèmes ; aucun composant ne contient de couleur.
- [ ] IBM Plex Sans Arabic 400 et 600, latin et arabe, poids mesuré et comparé au budget.
- [ ] `DataTable` registre conforme au §18.1, utilisé par toutes les listes de l'admin.
- [ ] Dictionnaire des états (§16) dans `src/shared/lib/status.ts`, badges vérifiés AA dans les deux thèmes ; colonne arabe relue.
- [ ] Motifs A à F appliqués ; visionneuse de carte d'identité et récapitulatif de recharge conformes au §21.
- [ ] Aucun mouvement interdit (§22) ; `prefers-reduced-motion` respecté.
- [ ] Script de contraste (§23) et budgets (§24) bloquants en CI.

### 25.4 Adaptations par rapport au document fourni

| N° | Dans le document fourni | Adaptation pour la plateforme multi-boutiques |
|---|---|---|
| 1 | Nom et logo d'un autre produit | « Plateforme » ; logo à venir, affiché seulement dans le menu et sur la page de connexion |
| 2 | Écrans du support (dossiers, missions, réclamations, plans) | Écrans de l'admin de [03 §5](03-pages-et-parcours.md) : tableau de bord, boutiques, fiche, recharges, audit, paramètres |
| 3 | Dictionnaire d'états de l'autre projet | États réels de l'API : boutique, produit, recharge (§16) |
| 4 | Pagination par curseur (Précédent / Suivant) | Pagination **numérotée** : notre API renvoie `count` |
| 5 | Codes d'erreur et format `errors[]` de l'autre projet | Format `{"error": {code, message, details}}`, codes `INVALID_CREDENTIALS`, `THROTTLED` (avec `retry_after`), `VALIDATION_ERROR` |
| 6 | Motifs de 3 à 500 caractères | 10 à 500 pour un refus, 5 à 500 pour un blocage ou un retrait de produit (règles de l'API) |
| 7 | Motif G « action protégée » (mot de passe de confirmation), minuteur de session | Retirés : l'API ne prévoit ni double confirmation par mot de passe ni durée de session affichée (le jeton est rafraîchi automatiquement) |
| 8 | Barre d'actions fixée de la fiche professionnel (« Recharger », « Plan Pro ») | Fiche boutique : action principale selon l'état (Valider / Refuser, Charger le compte, Débloquer) |
| 9 | Moment fort : documents d'identité et montant attendu d'un plan | Carte d'identité recto/verso de la boutique ; récapitulatif « expiration actuelle → nouvelle date » de la recharge |
| 10 | Une seule police pour tout le tableau de bord | Conservé pour l'admin ; les espaces Oasis gardent Inter + IBM Plex Sans Arabic |
| 11 | Routeur TanStack Router, hébergement Caddy | React Router 7 et Nginx ([04](04-architecture.md)) |
| 12 | Script de thème externe imposé par la CSP | Conservé et **étendu à tout le frontend** (correction du §5 de la Partie A) |
