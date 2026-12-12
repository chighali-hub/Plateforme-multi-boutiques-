import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

/**
 * Emplacement de l'illustration (10 §1) : 160 × 128 px sur téléphone, 200 × 160 px sur
 * ordinateur, apparition en fondu avec légère montée (320 ms, coupée si « réduire les
 * animations »). Registre (10 §1, 09 §22) : 96 × 80 px, aucune animation, et les couleurs
 * d'accent ramenées au gris discret, remplissages doux retirés : des traits neutres seulement.
 */
const ILLUSTRATION_SLOT = cn(
  "flex h-32 w-40 shrink-0 items-center justify-center md:h-40 md:w-50 [&>svg]:size-full",
  "motion-safe:animate-illustration-in",
  "in-data-[space=admin]:h-20 in-data-[space=admin]:w-24 in-data-[space=admin]:animate-none",
  // Même sur ordinateur : sans ces variantes, `md:` l'emporterait sur la taille du Registre.
  "in-data-[space=admin]:md:h-20 in-data-[space=admin]:md:w-24",
  "in-data-[space=admin]:[--primary:var(--text-muted)] in-data-[space=admin]:[--secondary:var(--text-muted)]",
  "in-data-[space=admin]:[--success:var(--text-muted)] in-data-[space=admin]:[--warning:var(--text-muted)]",
  "in-data-[space=admin]:[--danger:var(--text-muted)]",
  // Traits seuls : les remplissages doux disparaissent.
  "in-data-[space=admin]:[--primary-soft:transparent] in-data-[space=admin]:[--secondary-soft:transparent]",
  "in-data-[space=admin]:[--success-soft:transparent] in-data-[space=admin]:[--warning-soft:transparent]",
  "in-data-[space=admin]:[--danger-soft:transparent] in-data-[space=admin]:[--surface-sunken:transparent]",
  // Aucune animation dans le Registre, boucle du tapis roulant comprise (09 §22).
  "in-data-[space=admin]:[&_*]:animate-none",
);

/** Emplacement décoratif d'une illustration d'état (`aria-hidden`), commun aux états et à /_design. */
export function IllustrationSlot({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cn(ILLUSTRATION_SLOT, className)}>
      {children}
    </div>
  );
}
