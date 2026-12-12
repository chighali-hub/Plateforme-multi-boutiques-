import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `upload-failed` (10 §3) : Une flèche montante brisée. */
export function UploadFailedIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M58 114v18h84v-18" />
      <path d="M100 124V86l-6-4 8-4" />
      <g transform="rotate(18 110 52)" stroke="var(--danger)">
        <path d="M110 74V28M88 50l22-22 22 22" />
      </g>
      <path d="M118 88l10 2M114 98l10 5" stroke="var(--border-strong)" />
    </IllustrationSvg>
  );
}
