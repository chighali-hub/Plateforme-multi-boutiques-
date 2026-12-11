/**
 * Lien construit à partir de données (site d'une boutique, lien WhatsApp de l'API), 08-securite.md
 * §3 : seuls `https:` (dont `https://wa.me/`) et `tel:` sont acceptés ; jamais `javascript:`,
 * `data:`, `http:` ni un chemin relatif. Renvoie l'URL normalisée, ou `null` si elle est refusée.
 */
const ALLOWED_PROTOCOLS = new Set(["https:", "tel:"]);

export function safeUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    // Sans base : une URL relative (« /page », « //site ») lève une erreur et est refusée.
    const url = new URL(value);
    return ALLOWED_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
