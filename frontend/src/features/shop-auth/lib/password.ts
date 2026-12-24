/**
 * Règles du mot de passe côté navigateur (RG-06), pour prévenir tout de suite. Le serveur refait le
 * contrôle complet (mots de passe courants, ressemblance avec l'e-mail) et reste la référence.
 */
export const PASSWORD_MIN_LENGTH = 8;

export type PasswordProblem = "tooShort" | "onlyDigits" | "likeEmail";
export type PasswordStrength = "weak" | "medium" | "strong";

/** Problèmes bloquants connus avant l'envoi (liste vide : rien à signaler). */
export function passwordProblems(password: string, email = ""): PasswordProblem[] {
  const problems: PasswordProblem[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) problems.push("tooShort");
  if (password.length > 0 && /^\d+$/.test(password)) problems.push("onlyDigits");
  const name = email.split("@")[0]?.toLowerCase() ?? "";
  if (name.length >= 3 && password.toLowerCase().includes(name)) problems.push("likeEmail");
  return problems;
}

/**
 * Robustesse indicative : longueur, minuscules et majuscules, chiffres, symboles. Un mot de passe
 * qui enfreint une règle reste « faible », quelle que soit sa variété.
 */
export function passwordStrength(password: string, email = ""): PasswordStrength {
  if (passwordProblems(password, email).length > 0) return "weak";
  let score = 0;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score >= 3) return "strong";
  return score >= 1 ? "medium" : "weak";
}
