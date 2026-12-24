import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";

import type { LoginNavigationState } from "@/app/guards/loginRedirect";
import { Banner } from "@/design-system/components/Banner";
import { Button } from "@/design-system/components/Button";
import { InlineError } from "@/design-system/components/InlineError";
import { Input } from "@/design-system/components/Input";
import { PasswordInput } from "@/design-system/components/PasswordInput";
import { toApiError } from "@/shared/api/errors";
import { useApiErrorMessage } from "@/shared/api/useApiErrorMessage";
import { loginShop } from "@/shared/auth";

import { useResendOtp } from "../api";
import { AuthCard } from "../components/AuthCard";
import { pendingFrom, savePendingVerification } from "../lib/pendingVerification";

/** État de navigation reçu par la page de connexion (session expirée, mot de passe changé). */
export interface ShopLoginState extends LoginNavigationState {
  passwordReset?: boolean;
}

/** Codes gérés ailleurs : la session redirige vers « compte expiré » ou « compte bloqué ». */
const HANDLED_GLOBALLY = new Set(["SHOP_EXPIRED", "SHOP_BLOCKED"]);

/**
 * Connexion d'une boutique `/connexion` (03 §3.3). Une fois connectée, la boutique est menée par la
 * garde de la page vers l'écran de son état (bienvenue, attente, tableau de bord…) ou vers `next`.
 * E-mail non vérifié : un nouveau code part et la page du code s'ouvre. Boutique expirée ou
 * bloquée : la session ouvre la page dédiée.
 */
export function LoginPage() {
  const { t } = useTranslation("shop-auth");
  const errorMessage = useApiErrorMessage();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as ShopLoginState;
  const resend = useResendOtp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const sendToVerification = async (address: string) => {
    try {
      const response = await resend.mutateAsync({ email: address, purpose: "REGISTRATION" });
      savePendingVerification(
        pendingFrom(address, { expiresIn: 600, resendIn: response.resend_available_in }),
      );
    } catch (caught) {
      // Code déjà envoyé il y a moins d'une minute : la page du code affiche le délai restant.
      const retryAfter = Number(toApiError(caught).details.retry_after);
      savePendingVerification(
        pendingFrom(address, {
          expiresIn: 600,
          resendIn: Number.isFinite(retryAfter) ? retryAfter : 60,
        }),
      );
    }
    void navigate("/creer-ma-boutique/verification", {
      state: { email: address, notice: "notVerified" },
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    const next = {
      email: address ? undefined : t("login.errors.emailRequired"),
      password: password ? undefined : t("login.errors.passwordRequired"),
    };
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) return;

    setPending(true);
    try {
      await loginShop({ email: address, password });
      // La garde de la page (RedirectIfAuthenticated) prend le relais selon l'état de la boutique.
    } catch (caught) {
      const error = toApiError(caught);
      if (error.code === "EMAIL_NOT_VERIFIED") {
        await sendToVerification(address);
        return;
      }
      if (!HANDLED_GLOBALLY.has(error.code)) setFormError(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthCard
      title={t("login.title")}
      description={t("login.subtitle")}
      footer={
        <>
          {t("auth.noAccount")}{" "}
          <Link to="/creer-ma-boutique" className="font-semibold text-primary hover:underline">
            {t("auth.registerLink")}
          </Link>
        </>
      }
    >
      {state.passwordReset && (
        <Banner tone="success" title={t("login.passwordResetTitle")}>
          {t("login.passwordResetText")}
        </Banner>
      )}
      {state.sessionExpired && !state.passwordReset && (
        <Banner tone="info" title={t("login.sessionExpired")} />
      )}

      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
        {formError && <InlineError variant="form">{formError}</InlineError>}
        <Input
          label={t("login.email")}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          error={errors.email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label={t("login.password")}
            required
            value={password}
            error={errors.password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Link
            to="/mot-de-passe-oublie"
            className="self-end text-sm font-medium text-primary hover:underline"
          >
            {t("login.forgot")}
          </Link>
        </div>
        <Button type="submit" size="lg" loading={pending}>
          {t("login.submit")}
        </Button>
      </form>
    </AuthCard>
  );
}
