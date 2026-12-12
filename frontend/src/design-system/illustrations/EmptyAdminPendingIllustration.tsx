import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-admin-pending` (10 §3) : Un tampon « validé » posé sur un bureau vide. */
export function EmptyAdminPendingIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M28 116h144M40 116v20M160 116v20" stroke="var(--border-strong)" />
      <circle cx="100" cy="44" r="11" fill="var(--primary-soft)" stroke="var(--primary)" />
      <path d="M95 55h10v20H95z" fill="var(--surface)" />
      <rect x="74" y="75" width="52" height="16" rx="4" fill="var(--surface)" />
      <path d="M78 91h44v8H78z" fill="var(--primary-soft)" stroke="var(--primary)" />
      <path d="M126 108l6 5 12-11" stroke="var(--primary)" />
    </IllustrationSvg>
  );
}
