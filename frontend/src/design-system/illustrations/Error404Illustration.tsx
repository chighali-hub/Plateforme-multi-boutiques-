import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `error-404` (10 §3) : Un panneau indicateur sans inscription dans le désert. */
export function Error404Illustration(props: IllustrationProps) {
  return (
    <IllustrationSvg directional {...props}>
      <path d="M24 134c26-14 52-16 78-6s48 8 74 0" stroke="var(--border-strong)" />
      <path d="M100 46v86" />
      <path d="M62 50h66l14 13-14 13H62z" fill="var(--danger-soft)" stroke="var(--danger)" />
      <path d="M134 84H82l-12 10 12 10h52z" fill="var(--surface)" />
      <circle cx="154" cy="34" r="8" stroke="var(--border-strong)" />
    </IllustrationSvg>
  );
}
