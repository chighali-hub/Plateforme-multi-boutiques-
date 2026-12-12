import type { ReactNode } from "react";

import { type StateHeadingLevel, StatePanel } from "./StatePanel";

export interface EmptyStateProps {
  /** Illustration de 10 §3.1 (`<EmptyCartIllustration />`…), décorative. */
  illustration?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Action principale (facultative) : un `Button` ou un lien à l'apparence d'un bouton. */
  action?: ReactNode;
  /** Action secondaire (facultative). */
  secondaryAction?: ReactNode;
  headingLevel?: StateHeadingLevel;
  className?: string;
}

/**
 * Liste ou page sans contenu (10 §2) : dit pourquoi c'est vide et propose quoi faire. Jamais un
 * tableau vide sans explication.
 */
export function EmptyState({
  illustration,
  title,
  description,
  action,
  secondaryAction,
  headingLevel,
  className,
}: EmptyStateProps) {
  return (
    <StatePanel
      illustration={illustration}
      title={title}
      description={description}
      headingLevel={headingLevel}
      className={className}
    >
      {action}
      {secondaryAction}
    </StatePanel>
  );
}
