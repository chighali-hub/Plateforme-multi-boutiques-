import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `account-expired` (10 §3) : Un sablier écoulé (ton danger doux). */
export function AccountExpiredIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path
        d="M76 32c0 30 22 34 22 48s-22 18-22 48h48c0-30-22-34-22-48s22-18 22-48z"
        fill="var(--surface)"
      />
      <path
        d="M80 128c3-12 12-18 20-20 8 2 17 8 20 20z"
        fill="var(--danger-soft)"
        stroke="var(--danger)"
      />
      <path d="M66 32h68M66 128h68" />
    </IllustrationSvg>
  );
}
