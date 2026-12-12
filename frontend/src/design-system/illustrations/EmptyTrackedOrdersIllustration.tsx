import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `empty-tracked-orders` (10 §3) : Un colis avec un point d'interrogation discret. */
export function EmptyTrackedOrdersIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path d="M58 72h76v58H58z" fill="var(--surface)" />
      <path d="M58 72l14-16h76l-14 16zM134 72l14-16v58l-14 16z" fill="var(--surface-sunken)" />
      <path d="M96 72V130M103 56l-7 16" stroke="var(--primary)" />
      <circle cx="152" cy="38" r="13" fill="var(--primary-soft)" stroke="var(--primary)" />
      <path d="M147 34a5 5 0 1 1 7 4.6c-1.6.8-2 1.8-2 3.4" stroke="var(--primary)" />
      <circle cx="152" cy="46" r="1" fill="var(--primary)" stroke="var(--primary)" />
    </IllustrationSvg>
  );
}
