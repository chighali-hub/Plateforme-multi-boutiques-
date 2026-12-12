import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-products` (10 §3) : Une étagère vide avec une étiquette « + ». */
export function EmptyProductsIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="44" y="34" width="112" height="98" rx="4" fill="var(--surface)" />
      <path d="M44 66h112M44 98h112M52 132v6M148 132v6" stroke="var(--border-strong)" />
      <rect
        x="86"
        y="102"
        width="28"
        height="16"
        rx="4"
        fill="var(--primary-soft)"
        stroke="var(--primary)"
      />
      <path d="M100 106v8M96 110h8" stroke="var(--primary)" />
    </IllustrationSvg>
  );
}
