/**
 * Paramètre de retour après connexion (`?next=`), 08-securite.md §5 : seulement des chemins
 * internes commençant par `/` et pas par `//` ; sinon, l'accueil de l'espace (pas de
 * redirection ouverte).
 */
const INTERNAL_ORIGIN = "https://interne.invalid";

function isControlCharacter(character: string): boolean {
  const code = character.charCodeAt(0);
  return code <= 0x1f || code === 0x7f;
}

export function safeNextPath(raw: string | null | undefined, fallback: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }
  // Caractères de contrôle (tabulation, retour à la ligne) : ignorés par les navigateurs dans
  // une URL, ils permettent de déguiser « //site.externe ».
  if ([...raw].some(isControlCharacter)) return fallback;
  try {
    const url = new URL(raw, INTERNAL_ORIGIN);
    if (url.origin !== INTERNAL_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** `/connexion?next=<chemin courant>` */
export function loginWithNext(loginPath: string, next: string): string {
  return `${loginPath}?${new URLSearchParams({ next }).toString()}`;
}
