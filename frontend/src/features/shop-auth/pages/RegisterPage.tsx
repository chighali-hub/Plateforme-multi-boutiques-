import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";

import { Button } from "@/design-system/components/Button";
import { DIRECTIONAL_ICON } from "@/design-system/components/buttonVariants";
import { Checkbox } from "@/design-system/components/Checkbox";
import { FileDropzone } from "@/design-system/components/FileDropzone";
import { InlineError } from "@/design-system/components/InlineError";
import { Input } from "@/design-system/components/Input";
import { PasswordInput } from "@/design-system/components/PasswordInput";
import { PhoneInput } from "@/design-system/components/PhoneInput";
import { Stepper } from "@/design-system/components/Stepper";
import { Textarea } from "@/design-system/components/Textarea";
import { fieldErrors, toApiError } from "@/shared/api/errors";
import { useApiErrorMessage } from "@/shared/api/useApiErrorMessage";

import { useRegisterShop, useResendOtp } from "../api";
import { AuthCard } from "../components/AuthCard";
import { PasswordStrengthMeter } from "../components/PasswordStrengthMeter";
import { pendingFrom, savePendingVerification } from "../lib/pendingVerification";
import {
  EMPTY_REGISTER_VALUES,
  fieldOfApiField,
  REGISTER_STEPS,
  type RegisterField,
  type RegisterStep,
  type RegisterValues,
  stepOfApiField,
  toRegisterForm,
  validateStep,
} from "../lib/registerForm";

type FieldErrors = Partial<Record<RegisterField, string>>;

/**
 * Inscription d'une boutique `/creer-ma-boutique` (03 §3.1), en trois étapes : la boutique, les
 * coordonnées, la carte d'identité. Chaque étape est vérifiée avant de passer à la suivante ; les
 * trois restent dans la page (seule l'étape en cours est visible), si bien qu'un retour en arrière
 * ne perd ni les saisies ni les photos. Tout part en une seule fois à la fin ; un champ refusé par
 * le serveur ramène à son étape. Ensuite : la page du code envoyé par e-mail.
 */
export function RegisterPage() {
  const { t } = useTranslation("shop-auth");
  const errorMessage = useApiErrorMessage();
  const navigate = useNavigate();
  const register = useRegisterShop();
  const resend = useResendOtp();

  const [values, setValues] = useState<RegisterValues>(EMPTY_REGISTER_VALUES);
  const [step, setStep] = useState<RegisterStep>("shop");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [existingUnverified, setExistingUnverified] = useState(false);
  const headingRefs = useRef<Partial<Record<RegisterStep, HTMLHeadingElement | null>>>({});
  const firstRender = useRef(true);

  // Nouvelle étape : son titre reçoit le focus, dès l'affichage (un lecteur d'écran l'annonce).
  // Pas au premier affichage de la page, et pas en différé : une saisie déjà commencée ne doit
  // jamais perdre le focus.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRefs.current[step]?.focus();
  }, [step]);

  const stepIndex = REGISTER_STEPS.indexOf(step);
  const isLast = stepIndex === REGISTER_STEPS.length - 1;

  const set = <K extends keyof RegisterValues>(key: K, value: RegisterValues[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    // Le message général disparaît dès que la personne corrige ; les erreurs des champs restent.
    setFormError(null);
    if (key in errors) setErrors((previous) => ({ ...previous, [key]: undefined }));
    if (key === "email") setExistingUnverified(false);
  };

  const goTo = (next: RegisterStep) => {
    setStep(next);
    setFormError(null);
  };

  const checkStep = (target: RegisterStep): boolean => {
    const found = validateStep(target, values);
    const translated: FieldErrors = {};
    for (const [field, key] of Object.entries(found)) {
      translated[field as RegisterField] = t(key);
    }
    setErrors((previous) => ({ ...previous, ...translated }));
    if (Object.keys(found).length > 0) {
      setFormError(t("register.errors.stepHasErrors"));
      return false;
    }
    setFormError(null);
    return true;
  };

  const toVerification = (email: string, expiresIn: number, resendIn: number) => {
    savePendingVerification(pendingFrom(email, { expiresIn, resendIn }));
    void navigate("/creer-ma-boutique/verification", { state: { email } });
  };

  const submit = async () => {
    for (const target of REGISTER_STEPS) {
      if (!checkStep(target)) {
        goTo(target);
        return;
      }
    }
    try {
      const response = await register.mutateAsync(toRegisterForm(values));
      toVerification(response.email, response.otp_expires_in, response.resend_available_in);
    } catch (caught) {
      const error = toApiError(caught);
      if (error.code === "EMAIL_ALREADY_USED") {
        setErrors((previous) => ({ ...previous, email: t("register.errors.emailUsed") }));
        setExistingUnverified(error.details.is_verified === false);
        goTo("contact");
        return;
      }
      const fields = fieldErrors(error);
      const serverErrors: FieldErrors = {};
      let firstStep: RegisterStep | null = null;
      for (const [apiField, messages] of Object.entries(fields)) {
        const field = fieldOfApiField(apiField);
        const fieldStep = stepOfApiField(apiField);
        if (!field || !fieldStep) continue;
        serverErrors[field] = messages.join(" ");
        if (
          firstStep === null ||
          REGISTER_STEPS.indexOf(fieldStep) < REGISTER_STEPS.indexOf(firstStep)
        ) {
          firstStep = fieldStep;
        }
      }
      if (firstStep) {
        setErrors((previous) => ({ ...previous, ...serverErrors }));
        goTo(firstStep);
        setFormError(t("register.errors.stepHasErrors"));
        return;
      }
      setFormError(errorMessage(error));
    }
  };

  const resendExisting = async () => {
    const email = values.email.trim().toLowerCase();
    try {
      const response = await resend.mutateAsync({ email, purpose: "REGISTRATION" });
      toVerification(email, 600, response.resend_available_in);
    } catch (caught) {
      const retryAfter = Number(toApiError(caught).details.retry_after);
      toVerification(email, 600, Number.isFinite(retryAfter) ? retryAfter : 60);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isLast) {
      if (checkStep(step)) goTo(REGISTER_STEPS[stepIndex + 1] ?? step);
      return;
    }
    void submit();
  };

  const stepTitle = (target: RegisterStep) => (
    <h2
      ref={(node) => {
        headingRefs.current[target] = node;
      }}
      tabIndex={-1}
      className="text-lg font-semibold text-text outline-none"
    >
      {t(`register.steps.${target}`)}
    </h2>
  );

  return (
    <AuthCard
      title={t("register.title")}
      description={t("register.subtitle")}
      footer={
        <>
          {t("auth.orLogin")}{" "}
          <Link to="/connexion" className="font-semibold text-primary hover:underline">
            {t("auth.loginLink")}
          </Link>
        </>
      }
    >
      <Stepper
        current={stepIndex}
        steps={REGISTER_STEPS.map((target) => ({ label: t(`register.steps.${target}`) }))}
      />

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <InlineError variant="form">{formError}</InlineError>}

        <fieldset hidden={step !== "shop"} className="flex flex-col gap-4">
          {stepTitle("shop")}
          <Input
            label={t("register.shopName")}
            hint={t("register.shopNameHint")}
            required
            maxLength={80}
            showCount
            autoComplete="organization"
            value={values.shopName}
            error={errors.shopName}
            onChange={(event) => set("shopName", event.target.value)}
          />
          <FileDropzone
            label={t("register.logo")}
            hint={t("register.logoHint")}
            required
            error={errors.logo}
            onChange={(file) => set("logo", file)}
          />
          <Textarea
            label={t("register.descriptionFr")}
            hint={t("register.descriptionHint")}
            required
            lang="fr"
            dir="ltr"
            maxLength={500}
            value={values.descriptionFr}
            error={errors.descriptionFr}
            onChange={(event) => set("descriptionFr", event.target.value)}
          />
          <Textarea
            label={t("register.descriptionAr")}
            hint={t("register.descriptionHint")}
            required
            lang="ar"
            dir="rtl"
            maxLength={500}
            value={values.descriptionAr}
            error={errors.descriptionAr}
            onChange={(event) => set("descriptionAr", event.target.value)}
          />
          <Input
            label={t("register.address")}
            hint={t("register.addressHint")}
            required
            maxLength={255}
            autoComplete="street-address"
            value={values.address}
            error={errors.address}
            onChange={(event) => set("address", event.target.value)}
          />
        </fieldset>

        <fieldset hidden={step !== "contact"} className="flex flex-col gap-4">
          {stepTitle("contact")}
          <Input
            label={t("register.ownerName")}
            required
            maxLength={120}
            autoComplete="name"
            value={values.ownerName}
            error={errors.ownerName}
            onChange={(event) => set("ownerName", event.target.value)}
          />
          <PhoneInput
            label={t("register.phone")}
            required
            error={errors.phone}
            onChange={(event) => set("phone", event.target.value)}
          />
          <Checkbox
            label={t("register.whatsappSame")}
            checked={values.whatsappSame}
            onChange={(event) => set("whatsappSame", event.target.checked)}
          />
          {!values.whatsappSame && (
            <PhoneInput
              label={t("register.whatsapp")}
              required
              error={errors.whatsapp}
              onChange={(event) => set("whatsapp", event.target.value)}
            />
          )}
          <Input
            label={t("register.email")}
            hint={t("register.emailHint")}
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={values.email}
            error={errors.email}
            onChange={(event) => set("email", event.target.value)}
          />
          {existingUnverified && (
            <Button
              variant="outline"
              className="self-start"
              loading={resend.isPending}
              onClick={() => void resendExisting()}
            >
              {t("register.resendExisting")}
            </Button>
          )}
          <div className="flex flex-col gap-2">
            <PasswordInput
              label={t("register.password")}
              hint={t("password.rules")}
              autoComplete="new-password"
              required
              value={values.password}
              error={errors.password}
              onChange={(event) => set("password", event.target.value)}
            />
            <PasswordStrengthMeter password={values.password} email={values.email} />
          </div>
          <PasswordInput
            label={t("register.passwordConfirm")}
            autoComplete="new-password"
            required
            value={values.passwordConfirm}
            error={errors.passwordConfirm}
            onChange={(event) => set("passwordConfirm", event.target.value)}
          />
        </fieldset>

        <fieldset hidden={step !== "identity"} className="flex flex-col gap-4">
          {stepTitle("identity")}
          <FileDropzone
            label={t("register.idFront")}
            required
            error={errors.idFront}
            onChange={(file) => set("idFront", file)}
          />
          <FileDropzone
            label={t("register.idBack")}
            required
            error={errors.idBack}
            onChange={(file) => set("idBack", file)}
          />
          <p className="flex items-start gap-2 rounded-lg bg-surface-sunken p-3 text-sm text-text-secondary">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            {t("register.idPrivacy")}
          </p>
        </fieldset>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {stepIndex > 0 ? (
            <Button
              variant="outline"
              icon={<ArrowLeft aria-hidden="true" className={DIRECTIONAL_ICON} />}
              onClick={() => goTo(REGISTER_STEPS[stepIndex - 1] ?? step)}
            >
              {t("register.previous")}
            </Button>
          ) : (
            <span aria-hidden="true" />
          )}
          <Button
            type="submit"
            variant={isLast ? "secondary" : "primary"}
            size="lg"
            loading={register.isPending}
            iconEnd={
              isLast ? undefined : <ArrowRight aria-hidden="true" className={DIRECTIONAL_ICON} />
            }
          >
            {isLast ? t("register.submit") : t("register.next")}
          </Button>
        </div>
      </form>
    </AuthCard>
  );
}
