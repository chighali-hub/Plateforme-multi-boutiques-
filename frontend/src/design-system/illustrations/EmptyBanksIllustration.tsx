import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-banks` (10 §3) : Un portefeuille ouvert (ton warning). */
export function EmptyBanksIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M60 64l66-26 10 26" fill="var(--warning-soft)" stroke="var(--warning)" />
      <rect x="52" y="62" width="96" height="64" rx="8" fill="var(--surface)" />
      <path d="M52 76h96" stroke="var(--border-strong)" />
      <rect
        x="120"
        y="84"
        width="28"
        height="22"
        rx="6"
        fill="var(--warning-soft)"
        stroke="var(--warning)"
      />
      <circle cx="132" cy="95" r="3" fill="var(--warning)" stroke="none" />
    </IllustrationSvg>
  );
}
