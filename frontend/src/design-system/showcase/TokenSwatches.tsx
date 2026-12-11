import { cn } from "@/shared/lib/cn";

/** Rôles de couleur (09 §2.2, §13 à §15) et leur classe Tailwind, écrite en entier pour Tailwind. */
const SWATCHES: readonly { role: string; className: string }[] = [
  { role: "bg", className: "bg-bg" },
  { role: "surface", className: "bg-surface" },
  { role: "surface-raised", className: "bg-surface-raised" },
  { role: "surface-sunken", className: "bg-surface-sunken" },
  { role: "border", className: "bg-border" },
  { role: "border-strong", className: "bg-border-strong" },
  { role: "border-input", className: "bg-border-input" },
  { role: "text", className: "bg-text" },
  { role: "text-secondary", className: "bg-text-secondary" },
  { role: "text-muted", className: "bg-muted" },
  { role: "primary", className: "bg-primary" },
  { role: "primary-hover", className: "bg-primary-hover" },
  { role: "primary-soft", className: "bg-primary-soft" },
  { role: "secondary", className: "bg-secondary" },
  { role: "secondary-hover", className: "bg-secondary-hover" },
  { role: "secondary-soft", className: "bg-secondary-soft" },
  { role: "ring", className: "bg-ring" },
  { role: "success", className: "bg-success" },
  { role: "success-soft", className: "bg-success-soft" },
  { role: "warning", className: "bg-warning" },
  { role: "warning-soft", className: "bg-warning-soft" },
  { role: "danger", className: "bg-danger" },
  { role: "danger-soft", className: "bg-danger-soft" },
  { role: "neutral", className: "bg-neutral" },
  { role: "neutral-soft", className: "bg-neutral-soft" },
  { role: "danger-solid", className: "bg-danger-solid" },
];

/** Nuancier des rôles : chaque pastille suit le thème et l'espace affichés. */
export function TokenSwatches() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {SWATCHES.map(({ role, className }) => (
        <li key={role} className="flex flex-col gap-1.5">
          <span
            aria-hidden="true"
            className={cn("block h-12 rounded-md border border-border", className)}
          />
          <code dir="ltr" className="text-xs text-text-secondary">
            {role}
          </code>
        </li>
      ))}
    </ul>
  );
}
