import type { ReactNode, SVGProps } from "react";

import { cn } from "@/shared/lib/cn";

export type IllustrationProps = Omit<SVGProps<SVGSVGElement>, "children">;

/**
 * Cadre commun des illustrations d'état (10 §1) : `viewBox` 200 × 160, trait arrondi de 2 px,
 * contour par défaut en `--text-muted`, ombre au sol en `--surface-sunken`, décoratif
 * (`aria-hidden`). Uniquement des rôles de couleur : l'illustration suit le mode sombre et
 * l'espace. `directional` : retournée en arabe (flèche, mouvement).
 */
export function IllustrationSvg({
  directional = false,
  className,
  children,
  ...props
}: IllustrationProps & { directional?: boolean; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 200 160"
      fill="none"
      stroke="var(--text-muted)"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn(directional && "rtl:-scale-x-100", className)}
      {...props}
    >
      <ellipse cx="100" cy="138" rx="72" ry="8" fill="var(--surface-sunken)" stroke="none" />
      {children}
    </svg>
  );
}
