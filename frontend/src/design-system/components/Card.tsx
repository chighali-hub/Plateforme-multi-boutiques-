import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "@/shared/lib/cn";

/**
 * Surface commune des cartes (09 §9.1) : fond `surface`, filet `border`, coins `2xl`, ombre
 * légère dans Oasis. Registre (09 §18, §24) : carte à plat (aucune ombre), 16 px de marge
 * intérieure, rayon unique de 6 px (porté par les jetons).
 */
export const CARD_SURFACE =
  "rounded-2xl border border-border bg-surface text-text shadow-sm in-data-[space=admin]:shadow-none";

export interface CardProps extends Omit<ComponentProps<"div">, "title"> {
  /** Titre de la carte : la carte devient une région nommée par ce titre. */
  title?: ReactNode;
  /** Niveau du titre dans la page (3 par défaut, sous le titre de section). */
  headingLevel?: 2 | 3 | 4;
  description?: ReactNode;
  /** Action à la fin de l'en-tête (« Voir tout », menu). */
  actions?: ReactNode;
  footer?: ReactNode;
}

/** Carte générique : en-tête facultatif (titre, description, action), contenu, pied. */
export function Card({
  title,
  headingLevel = 3,
  description,
  actions,
  footer,
  className,
  children,
  ...props
}: CardProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  const hasHeader = Boolean(title ?? description ?? actions);
  const Root = title ? "section" : "div";
  return (
    <Root
      {...props}
      aria-labelledby={title ? titleId : undefined}
      className={cn(CARD_SURFACE, "flex flex-col gap-4 p-5 in-data-[space=admin]:p-4", className)}
    >
      {hasHeader && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            {title && (
              <Heading id={titleId} className="text-lg font-semibold text-text">
                {title}
              </Heading>
            )}
            {description && <p className="text-sm text-text-secondary">{description}</p>}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      )}
      {children}
      {footer && <div className="flex flex-wrap items-center gap-3 pt-1">{footer}</div>}
    </Root>
  );
}
