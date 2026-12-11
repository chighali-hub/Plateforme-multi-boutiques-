# 06 — Stratégie de tests

> Objectif : chaque page, chaque composant et chaque règle d'affichage sont couverts par des tests automatiques qui tournent dans la CI. **Couverture minimale : 80 %** (fichiers de `src/`, hors fichiers générés). Elle est mesurée sans le React Compiler, dont le code généré ajoute des branches absentes du code source ([04 §2.2](04-architecture.md)) ; `npm run test` garde le compilateur.

---

## 1. Pyramide des tests

| Niveau | Outil | Ce qu'on teste | Part |
|---|---|---|---|
| Unitaire | **Vitest** | Fonctions pures : formatage des montants, contraste, conversion des erreurs, store du panier, calcul des redirections | ~30 % |
| Composant / intégration | **Vitest + Testing Library + MSW** | Une page ou un composant rendu avec ses données simulées : affichage, interactions, états, erreurs de l'API | ~60 % |
| Bout en bout (E2E) | **Playwright** sur la stack Docker réelle | Les parcours complets de [03 §6](03-pages-et-parcours.md) | ~10 % |
| Accessibilité | **axe-core** (`src/test/axe.ts`, `@axe-core/playwright`) | Contrastes, libellés, rôles, ordre de navigation | Dans les tests de composants et E2E |
| Performance | **Lighthouse CI** | Performance, accessibilité, bonnes pratiques ≥ 90 | Accueil, page boutique, tableau de bord |

---

## 2. Organisation

```
frontend/
├── src/test/
│   ├── setup.ts            Testing Library, MSW (requête non simulée = erreur), clés de traduction manquantes
│   ├── server.ts           serveur MSW qui assemble les handlers des fonctionnalités
│   ├── render.tsx          await renderWithProviders(ui, { route, lang, theme, session }), await renderRoute(path, …)
│   ├── axe.ts              axe(container) et le matcher toHaveNoViolations (violations graves et critiques)
│   └── factories.ts        fabriques typées (schema.d.ts) : makeShop(), makeProduct(), makeOrder()…
├── src/features/<f>/
│   ├── handlers.ts         réponses MSW de la fonctionnalité
│   └── *.test.tsx          tests à côté du code
└── e2e/
    ├── fixtures.ts         connexion boutique / admin, lecture des e-mails dans Mailpit
    └── *.spec.ts           parcours
```

Nom d'un test : `<sujet> <condition> <résultat attendu>`, en français, ex. `it("affiche le motif quand la commande est refusée")`.

---

## 3. Règles pour les tests de composants

1. **Tester comme un utilisateur** : chercher par rôle et par libellé (`getByRole("button", { name: "Soumettre le paiement" })`), jamais par classe CSS.
2. **Simuler l'API avec MSW** au niveau réseau, pas les hooks : on teste ainsi le vrai client, les intercepteurs et la conversion des erreurs.
3. **Toujours couvrir trois états** : chargement (squelette visible), succès, erreur (code de l'API → message attendu).
4. **Tester en arabe** au moins une fois par page : `await renderWithProviders(ui, { lang: "ar" })`, puis vérifier `dir="rtl"` et un texte arabe.
5. **Accessibilité** : `expect(await axe(container)).toHaveNoViolations()` sur chaque page.
6. Pas de test d'instantané (*snapshot*) de pages entières : fragiles et peu utiles.

Exemple :

```tsx
it("retire du panier un produit devenu indisponible", async () => {
  server.use(quoteHandler({ unavailable_product_ids: [12], total_amount: 2500 }));
  await renderWithProviders(<CartDrawer slug="aicha-mode" open />, {
    cart: { "aicha-mode": [{ productId: 12, quantity: 1 }, { productId: 15, quantity: 1 }] },
  });
  expect(await screen.findByText(/1 produit n'est plus disponible/)).toBeVisible();
  expect(screen.getByText("2 500 MRU")).toBeVisible();
});
```

---

## 4. Tests obligatoires par sujet

| Sujet | Tests |
|---|---|
| Client API (phase 3) | Un seul rafraîchissement pour plusieurs `401` simultanés ; requête rejouée une fois ; échec du refresh → déconnexion ; `SHOP_EXPIRED` → `/compte-expire` avec le lien WhatsApp ; `Accept-Language` suit la langue |
| Gardes de route | Chaque ligne du tableau [03 §4.1](03-pages-et-parcours.md) |
| i18n | `npm run i18n:check` : mêmes clés en FR et AR ; aucune clé manquante affichée (`missingKeyHandler` fait échouer les tests) |
| Design system | Chaque composant : clavier (Tab, Entrée, Échap, flèches), focus visible, `aria-*`, variantes ; `readableOn` sur des couleurs claires et sombres |
| Panier | Séparé par boutique ; conservé après rechargement ; quantités 1 à 99 ; vidé après la confirmation |
| Paiement | Acompte affiché depuis le devis ; avertissement si le montant payé est inférieur ; `CART_CHANGED` ; `THROTTLED` (minuteur) ; `items` envoyé en JSON |
| Inscription et code | Validation de chaque étape ; chaque code d'erreur d'OTP ; minuteur de renvoi |
| Tableau de bord | Niveaux d'expiration ; mois sans revenu ; montants en FR et AR |
| Commandes | Boutons visibles selon le statut ; motif de refus obligatoire |
| Import | Progression de l'envoi ; arrêt de l'interrogation à `COMPLETED` / `FAILED` ; correction d'une ligne ; `remaining` après publication |
| Admin | Boutons selon l'état ; aperçu de la recharge recalculé ; motifs obligatoires |

---

## 5. Tests de bout en bout (Playwright)

- Lancés sur la **stack Docker complète** (backend, base, Redis, Celery, Mailpit, frontend), avec une base remplie par `python manage.py seed_demo`.
- Navigateurs : Chromium et WebKit (Safari), plus un profil téléphone (Pixel 7).
- Le code OTP est lu dans **Mailpit** (`http://localhost:8025/api/v1/…`) par la fixture `readOtp(email)`.
- Parcours obligatoires : les 7 parcours de démonstration de [03 §6](03-pages-et-parcours.md).
- En cas d'échec : capture d'écran, vidéo et trace Playwright conservées comme artefacts de la CI.
- Les E2E tournent dans un job séparé, `front-e2e`, déclenché sur `dev` et `main` (trop longs pour chaque push de branche). Ils sont aussi lancés en local avant chaque PR qui modifie un parcours.

---

## 6. Commandes

```bash
cd frontend
npm run test                      # tous les tests Vitest
npm run test -- --watch           # mode surveillance
npm run test -- --coverage        # avec couverture
npx vitest src/features/cart      # une fonctionnalité
npm run test:e2e                  # Playwright (stack Docker démarrée)
npx playwright test --ui          # interface de débogage
```

---

## 7. Avant chaque demande de fusion

```bash
npm run lint && npm run format:check && npm run typecheck && npm run i18n:check
npm run test -- --coverage
npm run build
```

Les six commandes doivent réussir. Le résumé de couverture et les captures (FR clair, AR sombre, téléphone) sont ajoutés dans la description de la PR.
