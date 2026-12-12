import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-orders` (10 §3) : Une boîte aux lettres ouverte. */
export function EmptyOrdersIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M100 104v32" />
      <path d="M56 104V72a22 22 0 0 1 22-22h44a22 22 0 0 1 22 22v32z" fill="var(--surface)" />
      <path d="M62 98V76a16 16 0 0 1 32 0v22z" fill="var(--surface-sunken)" />
      <path d="M62 98l-12 16h40l4-16" fill="var(--surface)" />
      <path d="M128 84V44" stroke="var(--primary)" />
      <path d="M128 44h18v12h-18" fill="var(--primary-soft)" stroke="var(--primary)" />
    </IllustrationSvg>
  );
}
