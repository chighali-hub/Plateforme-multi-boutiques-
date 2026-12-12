import { type ReactNode, useId } from "react";

import { cn } from "@/shared/lib/cn";

import { IllustrationSlot } from "./IllustrationSlot";

export type StateHeadingLevel = 1 | 2 | 3;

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
      {illustration ? <IllustrationSlot>{illustration}</IllustrationSlot> : visual}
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
