import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `error-shop-unavailable` (10 §3) : Une devanture avec le store baissé. */
export function ErrorShopUnavailableIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="46" y="50" width="108" height="80" rx="4" fill="var(--surface)" />
      <path d="M40 50h120l-8-16H48z" fill="var(--surface-sunken)" />
      <rect x="62" y="66" width="76" height="64" fill="var(--danger-soft)" stroke="var(--danger)" />
      <path d="M62 78h76M62 90h76M62 102h76M62 114h76" stroke="var(--danger)" />
      <path d="M94 124h12" stroke="var(--danger)" />
    </IllustrationSvg>
  );
}
