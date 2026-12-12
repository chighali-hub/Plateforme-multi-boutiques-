import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `error-product-unavailable` (10 §3) : Un cintre vide. */
export function ErrorProductUnavailableIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M36 36h128" stroke="var(--border-strong)" />
      <path d="M100 36v8a7 7 0 1 1-7 7" />
      <path d="M100 58L52 92h96z" fill="var(--surface)" />
      <path d="M62 100h76v32H62z" stroke="var(--danger)" strokeDasharray="4 6" />
    </IllustrationSvg>
  );
}
