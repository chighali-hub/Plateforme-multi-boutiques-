import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-import-errors` (10 §3) : Une liste cochée. */
export function EmptyImportErrorsIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="62" y="28" width="76" height="104" rx="6" fill="var(--surface)" />
      <path d="M74 52l5 5 9-9M74 78l5 5 9-9M74 104l5 5 9-9" stroke="var(--primary)" />
      <path d="M98 54h28M98 80h28M98 106h22" stroke="var(--border-strong)" />
    </IllustrationSvg>
  );
}
