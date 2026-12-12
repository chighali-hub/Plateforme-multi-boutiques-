import { CheckBadge } from "./CheckBadge";
import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `success-password` (10 §3) : Coche et clé. */
export function SuccessPasswordIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <circle cx="74" cy="96" r="18" fill="var(--secondary-soft)" stroke="var(--secondary)" />
      <circle cx="74" cy="96" r="6" fill="var(--surface)" stroke="var(--secondary)" />
      <path d="M92 96h56M134 96v12M146 96v8" />
      <CheckBadge />
    </IllustrationSvg>
  );
}
