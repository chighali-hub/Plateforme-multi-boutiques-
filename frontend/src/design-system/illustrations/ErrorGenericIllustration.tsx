import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `error-generic` (10 §3) : Une prise débranchée. */
export function ErrorGenericIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M24 112c28 0 38-20 62-20" />
      <rect x="86" y="80" width="22" height="24" rx="4" fill="var(--surface)" />
      <path d="M108 86h10M108 98h10" />
      <rect x="142" y="68" width="34" height="48" rx="8" fill="var(--surface)" />
      <path d="M154 84v6M164 84v6M154 100h10" stroke="var(--border-strong)" />
      <path d="M128 74l-5 9h7l-5 9" stroke="var(--danger)" />
    </IllustrationSvg>
  );
}
