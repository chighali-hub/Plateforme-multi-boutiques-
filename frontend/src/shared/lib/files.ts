/**
 * Contrôle d'un fichier avant l'envoi (07 §7) : un confort pour l'utilisateur, prévenu tout de
 * suite. Le serveur refait toujours le contrôle (contenu réel de l'image, dimensions) et reste
 * la référence.
 */

/** Images acceptées par l'API (backend : JPEG, PNG, WebP ; `UPLOAD_IMAGE_MAX_BYTES` = 5 Mo). */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type FileProblem = "type" | "size";

export function checkFile(
  file: File,
  { types, maxBytes }: { types: readonly string[]; maxBytes: number },
): FileProblem | null {
  if (!types.includes(file.type)) return "type";
  if (file.size > maxBytes) return "size";
  return null;
}

/** Taille en mégaoctets (1 Mo = 1 024 × 1 024 octets, comme le backend). */
export function bytesToMegabytes(bytes: number): number {
  return bytes / (1024 * 1024);
}
