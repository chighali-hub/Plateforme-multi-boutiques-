import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `pending-validation` (10 §3) : Un sablier calme (ton warning). */
export function PendingValidationIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path
        d="M76 32c0 30 22 34 22 48s-22 18-22 48h48c0-30-22-34-22-48s22-18 22-48z"
        fill="var(--surface)"
      />
      <path
        d="M84 50c4 10 10 14 16 18 6-4 12-8 16-18z"
        fill="var(--warning-soft)"
        stroke="var(--warning)"
      />
      <path d="M100 84v22" stroke="var(--warning)" strokeDasharray="2 5" />
      <path
        d="M84 128c3-8 10-12 16-13 6 1 13 5 16 13z"
        fill="var(--warning-soft)"
        stroke="var(--warning)"
      />
      <path d="M66 32h68M66 128h68" />
    </IllustrationSvg>
  );
}
