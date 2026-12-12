import { CheckBadge } from "./CheckBadge";
import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `success-recharged` (10 §3) : Coche et calendrier. */
export function SuccessRechargedIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="54" y="50" width="88" height="80" rx="6" fill="var(--surface)" />
      <path
        d="M54 56a6 6 0 0 1 6-6h76a6 6 0 0 1 6 6v14H54z"
        fill="var(--secondary-soft)"
        stroke="var(--secondary)"
      />
      <path d="M76 42v16M120 42v16" />
      <path d="M70 86h8M92 86h8M114 86h8M70 104h8M92 104h8" stroke="var(--border-strong)" />
      <circle cx="118" cy="104" r="8" fill="var(--success-soft)" stroke="var(--success)" />
      <CheckBadge />
    </IllustrationSvg>
  );
}
