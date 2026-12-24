import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";

import { Banner } from "@/design-system/components/Banner";
import { Button } from "@/design-system/components/Button";
import { buttonVariants } from "@/design-system/components/buttonVariants";
import { EmptyState } from "@/design-system/components/EmptyState";
import { OTP_LENGTH, OtpInput } from "@/design-system/components/OtpInput";
import { toast } from "@/design-system/components/toast";
import { toApiError } from "@/shared/api/errors";
import { useApiErrorMessage } from "@/shared/api/useApiErrorMessage";
import { startSession } from "@/shared/auth";
import { formatCountdown, useSecondsUntil } from "@/shared/hooks/useSecondsUntil";
import { shopPath } from "@/shared/lib/paths";

import { useResendOtp, useVerifyEmail } from "../api";
import { AuthCard } from "../components/AuthCard";
import { ResendCodeButton } from "../components/ResendCodeButton";
import {
  clearPendingVerification,
  type PendingVerification,
  pendingFrom,
  readPendingVerification,
  savePendingVerification,
} from "../lib/pendingVerification";

/** Durée de validité d'un code renvoyé (backend : 10 minutes). */
const OTP_LIFETIME_SECONDS = 600;

interface VerifyNavigationState {
  email?: string;
  /** La connexion a renvoyé un code à un compte non vérifié. */
  notice?: "notVerified";
}

/**
 * Code de vérification `/creer-ma-boutique/verification` (03 §3.2) : six cases (collage accepté),
 * minuteur d'expiration de 10 minutes, « Renvoyer le code » après 60 secondes. Code juste : la
 * boutique est connectée et passe à la suite de son inscription (choix du design, phase 9).
 */
export function VerifyEmailPage() {
  const { t } = useTranslation("shop-auth");
  const errorMessage = useApiErrorMessage();
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = (location.state ?? {}) as VerifyNavigationState;
  const verify = useVerifyEmail();
  const resend = useResendOtp();

  const [pending, setPending] = useState<PendingVerification | null>(() => {
    const stored = readPendingVerification();
    if (navigation.email && stored?.email !== navigation.email) {
      return pendingFrom(navigation.email, { expiresIn: OTP_LIFETIME_SECONDS, resendIn: 60 });
    }
    return stored;
  });
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const remaining = useSecondsUntil(pending?.expiresAt ?? null);

  if (!pending) {
    return (
      <EmptyState
        headingLevel={1}
        title={t("verify.missingTitle")}
        description={t("verify.missingText")}
        action={
          <Link to="/creer-ma-boutique" className={buttonVariants()}>
            {t("auth.registerLink")}
          </Link>
        }
        secondaryAction={
          <Link to="/connexion" className={buttonVariants({ variant: "outline" })}>
            {t("auth.loginLink")}
          </Link>
        }
      />
    );
  }
  const { email } = pending;

  const submit = async (value: string) => {
    if (value.length !== OTP_LENGTH) {
      setError(t("verify.codeRequired"));
      return;
    }
    setError(null);
    try {
      const tokens = await verify.mutateAsync({ email, code: value });
      clearPendingVerification();
      startSession(tokens);
      void navigate(shopPath(), { replace: true });
    } catch (caught) {
      const apiError = toApiError(caught);
      if (apiError.code === "ALREADY_VERIFIED") {
        clearPendingVerification();
        setAlreadyVerified(true);
        return;
      }
      setCode("");
      setError(errorMessage(apiError));
    }
  };

  const sendAgain = async () => {
    try {
      const response = await resend.mutateAsync({ email, purpose: "REGISTRATION" });
      const next = pendingFrom(email, {
        expiresIn: OTP_LIFETIME_SECONDS,
        resendIn: response.resend_available_in,
      });
      savePendingVerification(next);
      setPending(next);
      setCode("");
      setError(null);
      toast.success(t("verify.resent", { email }));
    } catch (caught) {
      const apiError = toApiError(caught);
      const retryAfter = Number(apiError.details.retry_after);
      if (apiError.code === "OTP_RESEND_TOO_SOON" && Number.isFinite(retryAfter)) {
        const next = { ...pending, resendAt: Date.now() + retryAfter * 1000 };
        savePendingVerification(next);
        setPending(next);
      }
      setError(errorMessage(apiError));
    }
  };

  if (alreadyVerified) {
    return (
      <AuthCard title={t("verify.title")}>
        <Banner tone="success" title={t("verify.alreadyVerified")} />
        <Link to="/connexion" className={buttonVariants({ size: "lg" })}>
          {t("auth.loginLink")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("verify.title")}
      description={t("verify.subtitle", { email })}
      footer={
        <Link to="/connexion" className="font-semibold text-primary hover:underline">
          {t("auth.backToLogin")}
        </Link>
      }
    >
      {navigation.notice === "notVerified" && (
        <Banner tone="info" title={t("login.notVerifiedSent")} />
      )}
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          void submit(code);
        }}
      >
        <OtpInput
          label={t("verify.code")}
          hint={t("verify.codeHint")}
          required
          value={code}
          error={error ?? undefined}
          onChange={(value) => {
            setCode(value);
            if (error) setError(null);
          }}
          onComplete={(value) => void submit(value)}
        />
        <p aria-live="polite" className="text-sm text-text-secondary">
          {remaining > 0
            ? t("verify.expiresIn", { time: formatCountdown(remaining) })
            : t("verify.expired")}
        </p>
        <Button type="submit" size="lg" loading={verify.isPending}>
          {t("verify.submit")}
        </Button>
      </form>
      <div className="flex flex-col items-center gap-1 border-t border-border pt-4 text-center">
        <ResendCodeButton
          resendAt={pending.resendAt}
          loading={resend.isPending}
          onResend={() => void sendAgain()}
        />
        <p className="text-xs text-muted">{t("verify.spamHint")}</p>
      </div>
    </AuthCard>
  );
}
