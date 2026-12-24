import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { Button } from "@/design-system/components/Button";
import { FileDropzone } from "@/design-system/components/FileDropzone";
import { Input } from "@/design-system/components/Input";
import { PhoneInput } from "@/design-system/components/PhoneInput";
import { PriceInput } from "@/design-system/components/PriceInput";
import { Select } from "@/design-system/components/Select";
import { Textarea } from "@/design-system/components/Textarea";
import { Price } from "@/design-system/components/Price";
import { toast } from "@/design-system/components/toast";
import { cart, type CartQuote } from "@/features/cart";
import { ApiError, fieldErrors } from "@/shared/api/errors";
import { useLanguage } from "@/shared/i18n";
import { formatMoney } from "@/shared/lib/format";

import { useCreateOrder } from "../api";
import type { OrderConfirmationState } from "../types";
import { BankCard } from "./BankCard";

/** Longueur maximale de l'adresse acceptée par l'API (`delivery_address`). */
const ADDRESS_MAX_LENGTH = 255;

interface FieldErrorState {
  proof?: string;
  name?: string;
  phone?: string;
  amount?: string;
  address?: string;
}

interface PaymentFormProps {
  slug: string;
  quote: CartQuote;
  /** Redemande le devis quand le serveur signale que le panier a changé (409 CART_CHANGED). */
  refetchQuote: () => void;
}

/**
 * Formulaire de paiement (03 §2.6, colonne « Payer ») : acompte en évidence, comptes bancaires à
 * copier, puis capture du paiement (obligatoire), nom, téléphone, montant (pré-rempli avec
 * l'acompte, modifiable), banque (facultative) et adresse (facultative). À l'envoi, la commande est
 * soumise en multipart ; les erreurs métier sont traitées une à une (panier changé, trop de
 * tentatives, fichier trop lourd, champs invalides).
 */
export function PaymentForm({ slug, quote, refetchQuote }: PaymentFormProps) {
  const { t } = useTranslation("checkout");
  const { t: tCommon } = useTranslation();
  const language = useLanguage();
  const navigate = useNavigate();
  const mutation = useCreateOrder(slug);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | null>(quote.deposit_amount);
  // Texte du champ « Montant payé », contrôlé pour suivre un nouveau devis (voir plus bas).
  const [amountText, setAmountText] = useState(String(quote.deposit_amount));
  const [knownDeposit, setKnownDeposit] = useState(quote.deposit_amount);
  const [proof, setProof] = useState<File | null>(null);
  const [bankId, setBankId] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<FieldErrorState>({});

  // Nouveau devis (panier modifié, 409 CART_CHANGED) : le montant suit le nouvel acompte s'il était
  // resté sur l'ancien, ou s'il dépasse le nouveau total. Un montant choisi par le client est gardé.
  if (quote.deposit_amount !== knownDeposit) {
    setKnownDeposit(quote.deposit_amount);
    if (amount === knownDeposit || (amount !== null && amount > quote.total_amount)) {
      setAmount(quote.deposit_amount);
      setAmountText(String(quote.deposit_amount));
    }
  }

  const remaining = quote.total_amount - quote.deposit_amount;
  const belowDeposit = amount !== null && amount > 0 && amount < quote.deposit_amount;
  const bankOptions = quote.banks.map((bank) => ({
    value: String(bank.id),
    label: bank.bank_name,
  }));

  const handleError = (error: unknown) => {
    if (error instanceof ApiError) {
      if (error.status === 409) {
        const ids = Array.isArray(error.details.unavailable_product_ids)
          ? error.details.unavailable_product_ids.filter(
              (id): id is number => typeof id === "number",
            )
          : [];
        if (ids.length > 0) cart.removeMany(slug, ids);
        refetchQuote();
        toast.warning(t("toast.cartChanged"));
        return;
      }
      if (error.status === 413 || error.code === "FILE_TOO_LARGE") {
        setErrors((previous) => ({ ...previous, proof: t("form.errors.fileTooLarge") }));
        return;
      }
      if (error.code === "VALIDATION_ERROR") {
        const fields = fieldErrors(error);
        const mapping: Record<string, keyof FieldErrorState> = {
          customer_name: "name",
          customer_phone: "phone",
          amount_paid: "amount",
          payment_proof: "proof",
          delivery_address: "address",
        };
        const next: FieldErrorState = {};
        let handled = false;
        for (const [field, target] of Object.entries(mapping)) {
          const messages = fields[field];
          if (messages?.length) {
            next[target] = messages.join(" ");
            handled = true;
          }
        }
        setErrors((previous) => ({ ...previous, ...next }));
        if (!handled) toast.error(t("toast.error"));
        return;
      }
      if (error.status === 429 || error.code === "THROTTLED") {
        const seconds = Number(error.details.retry_after);
        toast.error(
          Number.isFinite(seconds) && seconds > 0
            ? t("toast.throttled", { minutes: Math.ceil(seconds / 60) })
            : t("toast.throttledNow"),
        );
        return;
      }
    }
    toast.error(t("toast.error"));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrorState = {};
    if (!proof) nextErrors.proof = t("form.errors.proofRequired");
    if (!name.trim()) nextErrors.name = t("form.errors.nameRequired");
    if (!phone) nextErrors.phone = t("form.errors.phoneRequired");
    if (address.trim().length > ADDRESS_MAX_LENGTH) {
      nextErrors.address = t("form.errors.addressTooLong", { max: ADDRESS_MAX_LENGTH });
    }
    if (amount === null || amount <= 0) nextErrors.amount = t("form.errors.amountRequired");
    else if (amount > quote.total_amount) {
      nextErrors.amount = t("form.errors.amountTooHigh", {
        total: formatMoney(quote.total_amount, language),
      });
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    mutation.mutate(
      {
        items: quote.items.map((line) => ({
          product_id: line.product_id,
          quantity: line.quantity,
        })),
        customerName: name.trim(),
        customerPhone: phone as string,
        amountPaid: amount as number,
        paymentProof: proof as File,
        bankAccountId: bankId ? Number(bankId) : null,
        deliveryAddress: address.trim() || undefined,
      },
      {
        onSuccess: (order) => {
          void navigate(`/commande/${order.reference}`, {
            state: { order, slug, phone: phone as string } satisfies OrderConfirmationState,
          });
        },
        onError: handleError,
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-text-secondary">{t("pay.depositLabel")}</p>
        <Price amount={quote.deposit_amount} className="text-3xl font-bold text-text" />
        <p className="text-sm text-text-secondary">
          {t("pay.totals", {
            total: formatMoney(quote.total_amount, language),
            remaining: formatMoney(remaining, language),
          })}
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-text">{t("pay.banksTitle")}</legend>
        {quote.banks.length > 0 ? (
          <>
            <p className="text-xs text-text-secondary">{t("pay.banksHint")}</p>
            <div className="flex flex-col gap-2">
              {quote.banks.map((bank) => (
                <BankCard key={bank.id} bank={bank} />
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-text-secondary">{t("pay.noBanks")}</p>
        )}
      </fieldset>

      <FileDropzone
        label={t("form.proof")}
        hint={t("form.proofHint")}
        required
        error={errors.proof}
        onChange={(file) => {
          setProof(file);
          setErrors((previous) => ({ ...previous, proof: undefined }));
        }}
      />

      <Input
        label={t("form.name")}
        required
        autoComplete="name"
        value={name}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value);
          setErrors((previous) => ({ ...previous, name: undefined }));
        }}
      />

      <PhoneInput
        label={t("form.phone")}
        required
        error={errors.phone}
        onValueChange={(value) => {
          setPhone(value);
          setErrors((previous) => ({ ...previous, phone: undefined }));
        }}
      />

      <div className="flex flex-col gap-1">
        <PriceInput
          label={t("form.amount")}
          hint={t("form.amountHint")}
          required
          value={amountText}
          error={errors.amount}
          onChange={(event) => setAmountText(event.target.value)}
          onValueChange={(value) => {
            setAmount(value);
            setErrors((previous) => ({ ...previous, amount: undefined }));
          }}
        />
        {belowDeposit && <p className="text-xs text-warning">{t("form.belowDeposit")}</p>}
      </div>

      <Select
        label={t("form.bank")}
        options={bankOptions}
        value={bankId}
        onValueChange={setBankId}
        placeholder={t("form.bankNone")}
      />

      <Textarea
        label={t("form.address")}
        hint={t("form.addressHint")}
        maxLength={ADDRESS_MAX_LENGTH}
        value={address}
        error={errors.address}
        onChange={(event) => {
          setAddress(event.target.value);
          setErrors((previous) => ({ ...previous, address: undefined }));
        }}
      />

      <Button type="submit" variant="secondary" size="lg" loading={mutation.isPending}>
        {t("form.submit")}
      </Button>

      <p className="sr-only" aria-live="polite">
        {mutation.isPending ? tCommon("feedback.loading") : ""}
      </p>
    </form>
  );
}
