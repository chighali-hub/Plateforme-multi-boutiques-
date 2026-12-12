import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-filters` (10 §3) : Un entonnoir avec un seul grain. */
export function EmptyFiltersIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <ellipse cx="100" cy="38" rx="44" ry="8" fill="var(--surface)" />
      <path d="M56 38l32 44v34h24V82l32-44" fill="var(--surface)" />
      <ellipse cx="100" cy="38" rx="44" ry="8" fill="var(--surface-sunken)" />
      <path d="M100 120v3" stroke="var(--border-strong)" />
      <circle cx="100" cy="132" r="4" fill="var(--primary)" stroke="none" />
    </IllustrationSvg>
  );
}
