import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `rejected` (10 §3) : Un document avec un trait rouge (ton danger doux). */
export function RejectedIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <circle cx="100" cy="80" r="52" fill="var(--danger-soft)" stroke="none" />
      <path d="M68 30h48l18 18v82H68z" fill="var(--surface)" />
      <path d="M116 30v18h18" fill="var(--surface-sunken)" />
      <path d="M78 64h44M78 78h44M78 92h30" stroke="var(--border-strong)" />
      <path d="M74 118l52-30" stroke="var(--danger)" />
    </IllustrationSvg>
  );
}
