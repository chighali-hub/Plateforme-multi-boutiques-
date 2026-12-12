import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-shops` (10 §3) : Une rue avec trois devantures aux stores fermés. */
export function EmptyShopsIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="28" y="64" width="144" height="66" rx="4" fill="var(--surface)" />
      <path d="M76 64v66M124 64v66" stroke="var(--border-strong)" />
      <path d="M28 64h48l-4-14H32zM124 64h48l-4-14h-40z" fill="var(--surface-sunken)" />
      <path d="M76 64h48l-4-14H80z" fill="var(--primary-soft)" stroke="var(--primary)" />
      <path d="M36 80h32v50H36zM84 80h32v50H84zM132 80h32v50h-32z" fill="var(--surface-sunken)" />
      <path
        d="M36 92h32M36 104h32M36 116h32M84 92h32M84 104h32M84 116h32M132 92h32M132 104h32M132 116h32"
        stroke="var(--border-strong)"
      />
    </IllustrationSvg>
  );
}
