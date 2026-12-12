import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `error-forbidden` (10 §3) : Un cadenas. */
export function ErrorForbiddenIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M78 76V58a22 22 0 0 1 44 0v18" />
      <rect
        x="66"
        y="76"
        width="68"
        height="54"
        rx="8"
        fill="var(--danger-soft)"
        stroke="var(--danger)"
      />
      <circle cx="100" cy="98" r="6" fill="var(--danger)" stroke="none" />
      <path d="M100 102v12" stroke="var(--danger)" />
    </IllustrationSvg>
  );
}
