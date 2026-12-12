import { CheckBadge } from "./CheckBadge";
import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `success-import` (10 §3) : Coche et pile de cartons. */
export function SuccessImportIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="50" y="96" width="48" height="36" rx="3" fill="var(--surface)" />
      <rect x="98" y="96" width="48" height="36" rx="3" fill="var(--surface)" />
      <rect x="74" y="60" width="48" height="36" rx="3" fill="var(--surface)" />
      <path
        d="M68 96v12M116 96v12M92 60v12"
        stroke="var(--secondary)"
        strokeWidth={6}
        strokeLinecap="butt"
      />
      <CheckBadge />
    </IllustrationSvg>
  );
}
