import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { toast } from "@/design-system/components/toast";

import type { CartBank } from "@/features/cart";

/**
 * Compte d'encaissement d'une boutique (03 §2.6) : nom de la banque et code de paiement, avec un
 * bouton pour copier le code. Le code est isolé de gauche à droite (chiffres latins) même en arabe.
 */
export function BankCard({ bank }: { bank: CartBank }) {
  const { t } = useTranslation("checkout");

  const copy = () => {
    void navigator.clipboard?.writeText(bank.payment_code);
    toast.success(t("pay.copied"));
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3 py-2">
      <div className="min-w-0">
        <p className="text-sm font-medium text-text">{bank.bank_name}</p>
        <p dir="ltr" className="font-mono text-sm break-all text-text-secondary tabular-nums">
          {bank.payment_code}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0"
        aria-label={t("pay.copyCode", { bank: bank.bank_name })}
        onClick={copy}
      >
        <Copy aria-hidden="true" />
        {t("pay.copy")}
      </Button>
    </div>
  );
}
