/**
 * Données de la fonctionnalité « shop-auth » (07 §2) : hooks TanStack Query sur le client typé
 * (contacts de l'administration, inscription, code de vérification, mot de passe oublié).
 */
import { useMutation, useQuery } from "@tanstack/react-query";

import { apiGet, apiPost } from "@/shared/api/http";
import { qk } from "@/shared/api/queryKeys";

/**
 * Contacts publics de l'administration (`GET /public/platform-info/`) : numéro et lien
 * WhatsApp, e-mail. Chaînes vides quand l'administrateur ne les a pas renseignés.
 */
export function usePlatformInfo({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.platformInfo(),
    queryFn: () => apiGet("/public/platform-info/"),
    enabled,
  });
}

// --- Inscription, code et mot de passe oublié (03 §3) -------------------------------------
// Fonctions publiques : ni jeton envoyé, ni rafraîchissement sur une erreur 401.
const PUBLIC = { skipAuthHeader: true, skipAuthRefresh: true } as const;

/** Inscription (multipart : logo et carte d'identité). L'e-mail de code part côté serveur. */
export function useRegisterShop() {
  return useMutation({
    mutationFn: (form: FormData) => apiPost("/auth/shop/register/", form, PUBLIC),
  });
}

/** Vérifie le code d'inscription ; en cas de succès, la boutique est connectée (jetons). */
export function useVerifyEmail() {
  return useMutation({
    mutationFn: (body: { email: string; code: string }) =>
      apiPost("/auth/shop/verify-email/", body, PUBLIC),
  });
}

/** Renvoie un code (inscription ou mot de passe oublié). */
export function useResendOtp() {
  return useMutation({
    mutationFn: (body: { email: string; purpose: "REGISTRATION" | "PASSWORD_RESET" }) =>
      apiPost("/auth/otp/resend/", body, PUBLIC),
  });
}

/** Mot de passe oublié, étape 1 : envoi du code (réponse identique que l'e-mail existe ou non). */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (body: { email: string }) => apiPost("/auth/password/forgot/", body, PUBLIC),
  });
}

/** Mot de passe oublié, étape 2 : le code donne un jeton de réinitialisation (15 min). */
export function useVerifyResetCode() {
  return useMutation({
    mutationFn: (body: { email: string; code: string }) =>
      apiPost("/auth/password/verify-code/", body, PUBLIC),
  });
}

/** Mot de passe oublié, étape 3 : nouveau mot de passe (toutes les sessions sont fermées). */
export function useResetPassword() {
  return useMutation({
    mutationFn: (body: {
      reset_token: string;
      new_password: string;
      new_password_confirm: string;
    }) => apiPost("/auth/password/reset/", body, PUBLIC),
  });
}
