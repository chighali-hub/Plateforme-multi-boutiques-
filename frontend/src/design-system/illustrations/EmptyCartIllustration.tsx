import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-cart` (10 §3) : Un panier tressé vide. */
export function EmptyCartIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M52 58h96l-10 58a8 8 0 0 1-8 6H70a8 8 0 0 1-8-6z" fill="var(--surface)" />
      <path d="M72 58c0-16 12-28 28-28s28 12 28 28" stroke="var(--primary)" />
      <path
        d="M74 78l6 30M100 78v30M126 78l-6 30M56 80h88M59 100h82"
        stroke="var(--border-strong)"
      />
      <circle cx="152" cy="40" r="5" fill="var(--secondary)" stroke="none" />
    </IllustrationSvg>
  );
}
