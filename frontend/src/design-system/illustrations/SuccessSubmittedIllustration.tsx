import { CheckBadge } from "./CheckBadge";
import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `success-submitted` (10 §3) : Coche et enveloppe qui s'envole. */
export function SuccessSubmittedIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      {/* Seul le mouvement est retourné en arabe, pas la coche. */}
      <g className="origin-center rtl:-scale-x-100">
        <g transform="rotate(-12 96 92)">
          <rect x="60" y="70" width="74" height="46" rx="4" fill="var(--surface)" />
          <path d="M60 72l37 26 37-26" />
        </g>
        <path d="M26 104h18M20 118h20M32 90h12" stroke="var(--secondary)" />
      </g>
      <CheckBadge />
    </IllustrationSvg>
  );
}
