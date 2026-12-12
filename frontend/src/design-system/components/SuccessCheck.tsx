import { cn } from "@/shared/lib/cn";

export interface SuccessCheckProps {
  className?: string;
}

/**
 * Coche de succès qui se dessine (10 §1 : 480 ms, `--duration-slower`). Le tracé a une longueur
 * de 1 (`pathLength`) : l'animation fait passer `stroke-dashoffset` de 1 (caché) à 0 (dessiné).
 * Sans animation (« réduire les animations », Registre, 09 §22), la coche est dessinée d'emblée.
 * Décorative : le titre de l'état porte le message.
 */
export function SuccessCheck({ className }: SuccessCheckProps) {
  return (
    <svg
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden="true"
      className={cn("size-20 shrink-0 in-data-[space=admin]:size-14", className)}
    >
      <circle cx="26" cy="26" r="24" fill="var(--success-soft)" />
      <circle cx="26" cy="26" r="24" stroke="var(--success)" strokeWidth="2" />
      <path
        d="M15 27l7 7 15-15"
        pathLength={1}
        strokeDasharray={1}
        stroke="var(--success)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-check-draw in-data-[space=admin]:animate-none motion-reduce:animate-none"
      />
    </svg>
  );
}
