import { cva } from "class-variance-authority";
import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

const inlineErrorStyles = cva("flex items-start gap-1.5 text-sm", {
  variants: {
    variant: {
      // Sous un champ : texte en danger, relié au champ par `aria-describedby`.
      field: "text-danger",
      // En haut d'un formulaire : encadré, annoncé dès son apparition.
      form: "gap-2 rounded-lg border border-border bg-danger-soft p-3 text-text in-data-[space=admin]:rounded-md",
    },
  },
  defaultVariants: { variant: "field" },
});

export interface InlineErrorProps {
  /** Identifiant cité par `aria-describedby` du champ (variante `field`). */
  id?: string;
  /** `field` : sous un champ ; `form` : en haut d'un formulaire (annoncée, `role="alert"`). */
  variant?: "field" | "form";
  children: ReactNode;
  className?: string;
}

/**
 * Erreur de validation (10 §2) : icône et message, jamais la couleur seule. Le message dit quoi
 * corriger ; il n'est jamais technique.
 */
export function InlineError({ id, variant = "field", children, className }: InlineErrorProps) {
  const Tag = variant === "form" ? "div" : "p";
  return (
    <Tag
      id={id}
      role={variant === "form" ? "alert" : undefined}
      className={cn(inlineErrorStyles({ variant }), className)}
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" />
      <span>{children}</span>
    </Tag>
  );
}
