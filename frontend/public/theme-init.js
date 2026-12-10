// Applique le thème avant le premier affichage (pas de flash blanc en mode sombre).
// Script externe et non en ligne : la CSP (script-src 'self') refuse les scripts en ligne.
// Voir docs/Documentation-frontend/09-systeme-de-design.md §5.
(function () {
  var stored = null;
  try {
    stored = window.localStorage.getItem("pmb:theme");
  } catch (error) {
    stored = null;
  }
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  var dark = stored === "dark" || (stored !== "light" && prefersDark);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
})();
