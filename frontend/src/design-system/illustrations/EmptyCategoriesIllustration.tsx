import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-categories` (10 §3) : Trois boîtes empilées. */
export function EmptyCategoriesIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="54" y="94" width="46" height="38" rx="3" fill="var(--surface)" />
      <rect x="100" y="94" width="46" height="38" rx="3" fill="var(--surface)" />
      <rect
        x="77"
        y="56"
        width="46"
        height="38"
        rx="3"
        fill="var(--primary-soft)"
        stroke="var(--primary)"
      />
      <path d="M68 106h18M114 106h18" stroke="var(--border-strong)" />
      <path d="M91 68h18" stroke="var(--primary)" />
    </IllustrationSvg>
  );
}
