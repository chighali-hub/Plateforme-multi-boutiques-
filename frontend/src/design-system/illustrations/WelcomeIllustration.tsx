import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `welcome` (10 §3) : Une devanture qu'on décore (ton secondary). */
export function WelcomeIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <rect x="46" y="60" width="108" height="70" rx="4" fill="var(--surface)" />
      <path d="M40 60h120l-8-16H48z" fill="var(--secondary-soft)" stroke="var(--secondary)" />
      <rect x="64" y="78" width="30" height="52" fill="var(--surface-sunken)" />
      <rect x="106" y="78" width="32" height="24" rx="2" fill="var(--surface-sunken)" />
      <path d="M40 36q60 22 120 0" stroke="var(--border-strong)" />
      <path
        d="M58 41l4 10 5-9M86 47l3 10 6-9M114 47l4 10 5-10M140 41l3 10 6-9"
        fill="var(--secondary)"
        stroke="var(--secondary)"
      />
      <path d="M168 70v8M164 74h8" stroke="var(--secondary)" />
    </IllustrationSvg>
  );
}
