/**
 * Coche des illustrations de succès (10 §3.3) : pastille `success` dont la coche se dessine en
 * 480 ms, coupée avec « réduire les animations » et dans le Registre.
 */
export function CheckBadge({ x = 150, y = 44 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="16" fill="var(--success-soft)" stroke="var(--success)" />
      <path
        d="M-8 0l6 6 10-11"
        stroke="var(--success)"
        pathLength={1}
        strokeDasharray={1}
        className="animate-check-draw in-data-[space=admin]:animate-none motion-reduce:animate-none"
      />
    </g>
  );
}
