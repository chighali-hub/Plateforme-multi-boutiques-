import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/design-system/components/Button";
import { formatCountdown, useSecondsUntil } from "@/shared/hooks/useSecondsUntil";

/**
 * « Renvoyer le code » (03 §3.2) : inactif tant que le délai de renvoi court, avec le temps restant
 * dans le libellé (« Renvoyer le code (0:42) »).
 */
export function ResendCodeButton({
  resendAt,
  loading,
  onResend,
}: {
  resendAt: number | null;
  loading?: boolean;
  onResend: () => void;
}) {
  const { t } = useTranslation("shop-auth");
  const wait = useSecondsUntil(resendAt);
  return (
    <Button
      variant="ghost"
      disabled={wait > 0}
      loading={loading}
      icon={<RotateCcw aria-hidden="true" />}
      onClick={onResend}
    >
      {wait > 0 ? t("verify.resendIn", { time: formatCountdown(wait) }) : t("verify.resend")}
    </Button>
  );
}
