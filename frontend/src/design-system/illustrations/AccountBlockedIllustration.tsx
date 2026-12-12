import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `account-blocked` (10 §3) : Un cadenas sur une devanture. */
export function AccountBlockedIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="42" y="52" width="116" height="78" rx="4" fill="var(--surface)" />
      <path d="M36 52h128l-8-16H44z" fill="var(--surface-sunken)" />
      <rect x="76" y="74" width="48" height="56" fill="var(--surface-sunken)" />
      <path d="M92 98v-8a8 8 0 0 1 16 0v8" stroke="var(--danger)" />
      <rect
        x="86"
        y="98"
        width="28"
        height="22"
        rx="4"
        fill="var(--danger-soft)"
        stroke="var(--danger)"
      />
    </IllustrationSvg>
  );
}
