import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-search` (10 §3) : Une loupe au-dessus d'une dune vide. */
export function EmptySearchIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M28 132c24-20 52-22 76-10s46 8 68 2" stroke="var(--border-strong)" />
      <circle cx="94" cy="62" r="26" fill="var(--surface)" stroke="var(--primary)" />
      <path d="M80 54a16 16 0 0 1 14-10" stroke="var(--border-strong)" />
      <path d="M113 81l20 20" stroke="var(--primary)" />
      <path d="M117 85l14 14" stroke="var(--primary)" strokeWidth={8} />
    </IllustrationSvg>
  );
}
