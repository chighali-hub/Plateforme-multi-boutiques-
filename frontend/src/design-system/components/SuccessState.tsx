import type { ReactNode } from "react";

import { type StateHeadingLevel, StatePanel } from "./StatePanel";
import { SuccessCheck } from "./SuccessCheck";

export interface SuccessStateProps {
  /** Illustration de 10 §3.3 ; sans elle, la coche animée. */
  illustration?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Actions suivantes (« Continuer mes achats », « Aller au tableau de bord »…). */
  actions?: ReactNode;
  headingLevel?: StateHeadingLevel;
  /** Annonce le succès (`role="status"`) quand il apparaît sans changement de page. */
  announce?: boolean;
  className?: string;
}

/**
 * Fin d'un parcours (10 §2 : commande envoyée, boutique soumise). Les succès courts (produit
 * enregistré) n'utilisent pas cet état : un toast suffit (10 §3.3).
 */
export function SuccessState({
  illustration,
  title,
  description,
  actions,
  headingLevel,
  announce = false,
  className,
}: SuccessStateProps) {
  return (
    <StatePanel
      illustration={illustration}
      visual={<SuccessCheck />}
      title={title}
      description={description}
      headingLevel={headingLevel}
      role={announce ? "status" : undefined}
      className={className}
    >
      {actions}
    </StatePanel>
  );
}
