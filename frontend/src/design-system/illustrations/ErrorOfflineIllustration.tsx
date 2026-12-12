import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/** `error-offline` (10 §3) : Un nuage barré. */
export function ErrorOfflineIllustration(props: IllustrationProps) {
  return (
    <IllustrationSvg {...props}>
      <path
        d="M66 108a20 20 0 0 1 2-40 28 28 0 0 1 54-8 22 22 0 0 1 12 48z"
        fill="var(--surface)"
      />
      <path d="M84 90a18 18 0 0 1 32 0" stroke="var(--border-strong)" />
      <path d="M54 42l92 80" stroke="var(--danger)" />
    </IllustrationSvg>
  );
}
