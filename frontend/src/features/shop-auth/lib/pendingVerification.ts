/**
 * Code de vérification en attente (inscription ou connexion d'un compte non vérifié, 03 §3.2) :
 * l'adresse et les échéances du code sont gardées dans `sessionStorage`, pour que la page du code
 * et ses minuteurs survivent à un rechargement de l'onglet. Aucune donnée sensible : ni code, ni
 * mot de passe.
 */
export const PENDING_VERIFICATION_KEY = "pmb:verify-email";

export interface PendingVerification {
  email: string;
  /** Fin de validité du code (horodatage en ms). */
  expiresAt: number;
  /** Moment où « Renvoyer le code » redevient possible (horodatage en ms). */
  resendAt: number;
}

/** Échéances calculées depuis maintenant, à partir des durées en secondes données par l'API. */
export function pendingFrom(
  email: string,
  { expiresIn, resendIn }: { expiresIn: number; resendIn: number },
): PendingVerification {
  const now = Date.now();
  return { email, expiresAt: now + expiresIn * 1000, resendAt: now + resendIn * 1000 };
}

export function savePendingVerification(pending: PendingVerification): void {
  try {
    window.sessionStorage.setItem(PENDING_VERIFICATION_KEY, JSON.stringify(pending));
  } catch {
    // Stockage indisponible : la page du code reçoit l'adresse par la navigation.
  }
}

export function readPendingVerification(): PendingVerification | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_VERIFICATION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingVerification>;
    if (
      typeof value.email !== "string" ||
      typeof value.expiresAt !== "number" ||
      typeof value.resendAt !== "number"
    ) {
      return null;
    }
    return { email: value.email, expiresAt: value.expiresAt, resendAt: value.resendAt };
  } catch {
    return null;
  }
}

export function clearPendingVerification(): void {
  try {
    window.sessionStorage.removeItem(PENDING_VERIFICATION_KEY);
  } catch {
    // Rien à effacer.
  }
}
