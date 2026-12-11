import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { type Amount, formatMoney } from "@/shared/lib/format";

export interface PriceProps {
  /** Montant en ouguiyas : nombre, ou chaîne décimale de l'API (`"2500.00"`). */
  amount: Amount;
  className?: string;
}

/**
 * Montant « 2 500 MRU » (09 §3) : chiffres latins et tabulaires dans les deux langues.
 * Isolé de gauche à droite (`dir="ltr"`, 09 §6) : en arabe, « MRU » reste après le nombre au
 * lieu d'être déplacé par l'algorithme bidirectionnel. La valeur brute est dans `value`.
 */
export function Price({ amount, className }: PriceProps) {
  const language = useLanguage();
  return (
    <data
      value={String(amount)}
      dir="ltr"
      data-money=""
      className={cn("whitespace-nowrap tabular-nums", className)}
    >
      {formatMoney(amount, language)}
    </data>
  );
}
