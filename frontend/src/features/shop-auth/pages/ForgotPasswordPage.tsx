import { type FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";

import { Banner } from "@/design-system/components/Banner";
import { Button } from "@/design-system/components/Button";
import { InlineError } from "@/design-system/components/InlineError";
import { Input } from "@/design-system/components/Input";
import { OTP_LENGTH, OtpInput } from "@/design-system/components/OtpInput";
import { PasswordInput } from "@/design-system/components/PasswordInput";
import { Stepper } from "@/design-system/components/Stepper";
import { toast } from "@/design-system/components/toast";
import { fieldErrors, toApiError } from "@/shared/api/errors";
import { useApiErrorMessage } from "@/shared/api/useApiErrorMessage";

import { useForgotPassword, useResendOtp, useResetPassword, useVerifyResetCode } from "../api";
import { AuthCard } from "../components/AuthCard";
import { PasswordStrengthMeter } from "../components/PasswordStrengthMeter";
import { ResendCodeButton } from "../components/ResendCodeButton";
import { passwordProblems } from "../lib/password";
import type { ShopLoginState } from "./LoginPage";

const STEPS = ["email", "code", "password"] as const;
type Step = (typeof STEPS)[number];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Mot de passe oublié `/mot-de-passe-oublie` (03 §3.4), trois étapes sur la même page : l'adresse
 * (le message est le même que le compte existe ou non), le code reçu par e-mail, puis le nouveau
 * mot de passe. Ensuite : retour à la connexion avec « Mot de passe modifié ».
 */
export function ForgotPasswordPage() {
  const { t } = useTranslation("shop-auth");
  const errorMessage = useApiErrorMessage();
  const navigate = useNavigate();
  const forgot = useForgotPassword();
  const resend = useResendOtp();
  const verifyCode = useVerifyResetCode();
  const reset = useResetPassword();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [errors, setErrors] = useState<{
    email?: string;
    code?: string;
    password?: string;
    confirm?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // Nouvelle étape : la zone de contenu reçoit le focus dès l'affichage (jamais au premier
  // affichage, ni en différé pendant une saisie).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    contentRef.current?.focus();
  }, [step]);

  const goTo = (next: Step) => {
    setStep(next);
    setErrors({});
    setFormError(null);
  };

  const sendCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(address)) {
      setErrors({ email: t("register.errors.email") });
      return;
    }
    try {
      const response = await forgot.mutateAsync({ email: address });
      setEmail(address);
      setResendAt(Date.now() + response.resend_available_in * 1000);
      setNotice(null);
      setCode("");
      goTo("code");
    } catch (caught) {
      setFormError(errorMessage(caught));
    }
  };

  const sendAgain = async () => {
    try {
      const response = await resend.mutateAsync({ email, purpose: "PASSWORD_RESET" });
      setResendAt(Date.now() + response.resend_available_in * 1000);
      setCode("");
      setErrors({});
      toast.success(t("verify.resent", { email }));
    } catch (caught) {
      setFormError(errorMessage(caught));
    }
  };

  const checkCode = async (value: string) => {
    if (value.length !== OTP_LENGTH) {
      setErrors({ code: t("verify.codeRequired") });
      return;
    }
    try {
      const response = await verifyCode.mutateAsync({ email, code: value });
      setResetToken(response.reset_token);
      goTo("password");
    } catch (caught) {
      setCode("");
      setErrors({ code: errorMessage(caught) });
    }
  };

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const [problem] = passwordProblems(password, email);
    const next = {
      password: problem ? t(`password.problems.${problem}`) : undefined,
      confirm: confirm && confirm === password ? undefined : t("register.errors.passwordConfirm"),
    };
    setErrors(next);
    if (next.password || next.confirm) return;
    try {
      await reset.mutateAsync({
        reset_token: resetToken,
        new_password: password,
        new_password_confirm: confirm,
      });
      void navigate("/connexion", {
        replace: true,
        state: { passwordReset: true } satisfies ShopLoginState,
      });
    } catch (caught) {
      const error = toApiError(caught);
      if (error.code === "RESET_TOKEN_INVALID") {
        setPassword("");
        setConfirm("");
        goTo("email");
        setNotice(t("forgot.tokenInvalid"));
        return;
      }
      const fields = fieldErrors(error);
      const passwordMessages = fields.new_password ?? fields.new_password_confirm;
      if (passwordMessages) {
        setErrors({ password: passwordMessages.join(" ") });
        return;
      }
      setFormError(errorMessage(error));
    }
  };

  return (
    <AuthCard
      title={t("forgot.title")}
      footer={
        <Link to="/connexion" className="font-semibold text-primary hover:underline">
          {t("auth.backToLogin")}
        </Link>
      }
    >
      <Stepper
        current={STEPS.indexOf(step)}
        steps={STEPS.map((target) => ({ label: t(`forgot.steps.${target}`) }))}
      />

      <div ref={contentRef} tabIndex={-1} className="flex flex-col gap-4 outline-none">
        {notice && <Banner tone="warning" title={notice} />}
        {formError && <InlineError variant="form">{formError}</InlineError>}

        {step === "email" && (
          <form
            noValidate
            onSubmit={(event) => void sendCode(event)}
            className="flex flex-col gap-4"
          >
            <p className="text-sm text-text-secondary">{t("forgot.emailText")}</p>
            <Input
              label={t("forgot.email")}
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              error={errors.email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button type="submit" size="lg" loading={forgot.isPending}>
              {t("forgot.sendCode")}
            </Button>
          </form>
        )}

        {step === "code" && (
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void checkCode(code);
            }}
          >
            <p className="text-sm text-text-secondary">{t("forgot.codeText", { email })}</p>
            <OtpInput
              label={t("verify.code")}
              hint={t("verify.codeHint")}
              required
              value={code}
              error={errors.code}
              onChange={(value) => {
                setCode(value);
                if (errors.code) setErrors({});
              }}
              onComplete={(value) => void checkCode(value)}
            />
            <Button type="submit" size="lg" loading={verifyCode.isPending}>
              {t("forgot.verifyCode")}
            </Button>
            <div className="flex flex-col items-center gap-1 border-t border-border pt-4 text-center">
              <ResendCodeButton
                resendAt={resendAt}
                loading={resend.isPending}
                onResend={() => void sendAgain()}
              />
              <p className="text-xs text-muted">{t("verify.spamHint")}</p>
            </div>
          </form>
        )}

        {step === "password" && (
          <form
            noValidate
            onSubmit={(event) => void savePassword(event)}
            className="flex flex-col gap-4"
          >
            <p className="text-sm text-text-secondary">{t("forgot.passwordText")}</p>
            <div className="flex flex-col gap-2">
              <PasswordInput
                label={t("forgot.newPassword")}
                hint={t("password.rules")}
                autoComplete="new-password"
                required
                value={password}
                error={errors.password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <PasswordStrengthMeter password={password} email={email} />
            </div>
            <PasswordInput
              label={t("forgot.newPasswordConfirm")}
              autoComplete="new-password"
              required
              value={confirm}
              error={errors.confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
            <Button type="submit" size="lg" loading={reset.isPending}>
              {t("forgot.submit")}
            </Button>
          </form>
        )}
      </div>
    </AuthCard>
  );
}
