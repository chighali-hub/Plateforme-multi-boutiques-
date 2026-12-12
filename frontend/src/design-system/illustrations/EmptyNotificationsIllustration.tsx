import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-notifications` (10 §3) : Une cloche au repos. */
export function EmptyNotificationsIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <circle cx="100" cy="36" r="4" fill="var(--surface)" />
      <path
        d="M100 40c-18 0-30 14-30 32v22l-8 12h76l-8-12V72c0-18-12-32-30-32z"
        fill="var(--surface)"
      />
      <path d="M92 112a8 8 0 0 0 16 0" />
      <path d="M136 42h10l-10 10h10M154 28h7l-7 7h7" stroke="var(--primary)" />
    </IllustrationSvg>
  );
}
