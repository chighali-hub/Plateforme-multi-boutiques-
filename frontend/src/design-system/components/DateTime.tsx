import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { type DateFormat, formatDate, toDate } from "@/shared/lib/format";

export interface DateTimeProps {
  /** Date de l'API (ISO 8601), horodatage ou `Date`. */
  value: Date | string | number;
  /** `date` (11/12/2026, par défaut), `long` (11 décembre 2026), `dateTime`, `time`. */
  format?: DateFormat;
  /** Fuseau horaire ; par défaut celui du navigateur. */
  timeZone?: string;
  className?: string;
}

/**
 * Date dans la langue de l'interface, en chiffres latins (09 §3), dans un élément `<time>` dont
 * l'attribut `dateTime` garde la valeur exacte (lisible par les machines et les tests).
 */
export function DateTime({ value, format = "date", timeZone, className }: DateTimeProps) {
  const language = useLanguage();
  return (
    <time dateTime={toDate(value).toISOString()} className={cn("tabular-nums", className)}>
      {formatDate(value, language, format, timeZone)}
    </time>
  );
}
