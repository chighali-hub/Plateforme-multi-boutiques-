import type { ReactNode } from "react";

import { CARD_SURFACE } from "@/design-system/components/Card";
import { cn } from "@/shared/lib/cn";

/**
 * Cadre des pages d'authentification (03 §3) : titre principal de la page (`h1`), texte
 * d'accompagnement, contenu, puis un pied (lien vers la connexion ou l'inscription).
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full flex-col gap-4", className)}>
      <section className={cn(CARD_SURFACE, "flex flex-col gap-6 p-5 sm:p-7")}>
        <header className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold text-balance text-text">{title}</h1>
          {description && <p className="text-sm text-text-secondary">{description}</p>}
        </header>
        {children}
      </section>
      {footer && <p className="text-center text-sm text-text-secondary">{footer}</p>}
    </div>
  );
}
