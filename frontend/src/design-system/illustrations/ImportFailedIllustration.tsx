import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `import-failed` (10 §3) : Une feuille de calcul pliée. */
export function ImportFailedIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M62 28h54l22 22v82H62z" fill="var(--surface)" />
      <path d="M116 28v22h22" fill="var(--surface-sunken)" />
      <path d="M72 64h56M72 80h56M72 96h56M72 112h40M92 56v64" stroke="var(--border-strong)" />
      <circle cx="138" cy="114" r="13" fill="var(--danger-soft)" stroke="var(--danger)" />
      <path d="M133 109l10 10M143 109l-10 10" stroke="var(--danger)" />
    </IllustrationSvg>
  );
}
