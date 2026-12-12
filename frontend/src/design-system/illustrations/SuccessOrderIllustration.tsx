import { CheckBadge } from "./CheckBadge";
import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `success-order` (10 §3) : Coche dessinée et colis avec ruban or. */
export function SuccessOrderIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="54" y="72" width="80" height="58" rx="4" fill="var(--surface)" />
      <rect x="48" y="60" width="92" height="16" rx="3" fill="var(--surface)" />
      <path d="M88 60h12v70H88z" fill="var(--secondary-soft)" stroke="var(--secondary)" />
      <path
        d="M94 60c-8-14-24-10-16 0zM94 60c8-14 24-10 16 0z"
        fill="var(--secondary-soft)"
        stroke="var(--secondary)"
      />
      <CheckBadge />
    </IllustrationSvg>
  );
}
