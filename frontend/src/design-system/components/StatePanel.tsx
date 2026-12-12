import { type ReactNode, useId } from "react";

import { cn } from "@/shared/lib/cn";

export type StateHeadingLevel = 1 | 2 | 3;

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
  "in-data-[space=admin]:[--primary:var(--text-muted)] in-data-[space=admin]:[--secondary:var(--text-muted)]",
  "in-data-[space=admin]:[--success:var(--text-muted)] in-data-[space=admin]:[--warning:var(--text-muted)]",
  "in-data-[space=admin]:[--danger:var(--text-muted)]",
  // Traits seuls : les remplissages doux disparaissent.
  "in-data-[space=admin]:[--primary-soft:transparent] in-data-[space=admin]:[--secondary-soft:transparent]",
  "in-data-[space=admin]:[--success-soft:transparent] in-data-[space=admin]:[--warning-soft:transparent]",
  "in-data-[space=admin]:[--danger-soft:transparent]",
);

export interface StatePanelProps {
  /** Illustration décorative (`aria-hidden`) ; sans elle, l'état reste complet et lisible. */
  illustration?: ReactNode;
  /** Visuel propre à l'état quand il n'y a pas d'illustration (coche de succès). */
  visual?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Niveau du titre : 1 quand l'état remplace toute la page, 2 ou 3 dans une section. */
  headingLevel?: StateHeadingLevel;
  /** Actions (bouton principal, lien d'aide…), centrées sous le texte. */
  children?: ReactNode;
  /** Annonce l'état quand il apparaît pendant la visite : `status`, ou `alert` pour une erreur. */
  role?: "status" | "alert";
  className?: string;
}

/**
 * Structure commune des états (10 §2) : illustration, titre, texte utile, actions. Utilisée par
 * `EmptyState`, `ErrorState` et `SuccessState`.
 */
export function StatePanel({
  illustration,
  visual,
  title,
  description,
  headingLevel = 2,
  children,
  role,
  className,
}: StatePanelProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      aria-labelledby={titleId}
      role={role}
      className={cn(
        "mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-10 text-center",
        "in-data-[space=admin]:gap-3 in-data-[space=admin]:py-8",
        className,
      )}
    >
      {illustration ? (
        <div aria-hidden="true" className={ILLUSTRATION_SLOT}>
          {illustration}
        </div>
      ) : (
        visual
      )}
      <div className="flex flex-col gap-2">
        <Heading
          id={titleId}
          className={cn(
            "font-bold text-balance text-text",
            headingLevel === 1 ? "text-2xl" : "text-xl",
            "in-data-[space=admin]:text-lg in-data-[space=admin]:font-semibold",
          )}
        >
          {title}
        </Heading>
        {description ? <p className="text-pretty text-text-secondary">{description}</p> : null}
      </div>
      {children ? (
        <div className="flex flex-wrap items-center justify-center gap-3">{children}</div>
      ) : null}
    </section>
  );
}
