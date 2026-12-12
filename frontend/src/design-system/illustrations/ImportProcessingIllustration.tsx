import { useId } from "react";

import { type IllustrationProps, IllustrationSvg } from "./IllustrationSvg";

/**
 * `import-processing` (10 §3) : Cartons sur un tapis roulant. Seule illustration animée en
 * boucle (10 §3.4) : coupée avec « réduire les animations » et dans le Registre. Les cartons
 * n'apparaissent qu'au-dessus du tapis (découpe propre à chaque instance).
 */
export function ImportProcessingIllustration(props: IllustrationProps) {
  const clipId = `conveyor${useId().replace(/[^\w-]/g, "")}`;
  return (
    <IllustrationSvg directional {...props}>
      <clipPath id={clipId}>
        <rect x="24" y="60" width="152" height="54" />
      </clipPath>
      <rect x="24" y="112" width="152" height="14" rx="7" fill="var(--surface-sunken)" />
      <circle cx="40" cy="119" r="3" />
      <circle cx="100" cy="119" r="3" />
      <circle cx="160" cy="119" r="3" />
      <g clipPath={`url(#${clipId})`}>
        <g className="in-data-[space=admin]:animate-none motion-safe:animate-conveyor">
          <path
            d="M-16 84h28v28h-28zM32 84h28v28H32zM80 84h28v28H80zM128 84h28v28h-28z"
            fill="var(--warning-soft)"
            stroke="var(--warning)"
          />
          <path d="M-2 84v10M46 84v10M94 84v10M142 84v10" stroke="var(--warning)" />
        </g>
      </g>
    </IllustrationSvg>
  );
}
