import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/shared/lib/cn";

/**
 * Apparence des boutons (09 §9.1, §10) : six variantes, cinq tailles. Exportée à part pour donner
 * l'apparence d'un bouton à un lien de navigation (`<Link className={buttonVariants(…)}>`) sans
 * dupliquer les classes. Les classes sont déjà fusionnées (`cn`) : une taille remplacée par une
 * variante (`link`) ou par `className` ne laisse pas deux hauteurs en conflit.
 *
 * - Rôles du design system uniquement : le thème Registre (`data-space="admin"`) les redéfinit,
 *   le même bouton prend l'apparence de l'espace administrateur (09 §25.1).
 * - Pression : réduction à 98 % en 100 ms (09 §7.3) ; survol en `--duration-fast`.
 * - Téléphone : 44 px de haut au minimum pour `md`, `lg` et `icon` (09 §4).
 * - `dense` : 32 px, dans un tableau (09 §20, §25.1).
 */
const buttonStyles = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap select-none",
    "transition-[color,background-color,border-color,transform] duration-(--duration-fast) ease-standard",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "not-disabled:active:scale-[0.98] not-disabled:active:duration-(--duration-instant)",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-wait",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg not-disabled:hover:bg-primary-hover",
        // Or (Oasis) ; dans l'admin, bouton neutre à contour (09 §20).
        secondary:
          "bg-secondary text-secondary-fg not-disabled:hover:bg-secondary-hover in-data-[space=admin]:border in-data-[space=admin]:border-border-input",
        outline:
          "border border-border-input bg-surface text-text not-disabled:hover:bg-surface-sunken",
        ghost: "text-text not-disabled:hover:bg-surface-sunken",
        danger: "bg-danger-solid text-danger-solid-fg not-disabled:hover:bg-danger-solid-hover",
        link: "text-primary underline-offset-4 not-disabled:hover:underline",
      },
      size: {
        sm: "h-9 px-3 text-sm sm:h-8 [&_svg]:size-4",
        md: "h-11 px-4 text-sm sm:h-10 [&_svg]:size-5",
        lg: "h-12 px-6 text-base [&_svg]:size-5",
        icon: "size-11 sm:size-10 [&_svg]:size-5",
        dense: "h-8 px-3 text-sm [&_svg]:size-4",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0 sm:h-auto" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonStyles>;

export function buttonVariants({
  className,
  ...variants
}: ButtonVariantProps & { className?: string } = {}): string {
  return cn(buttonStyles(variants), className);
}

/** Classe d'une icône directionnelle (flèche, chevron, « retour ») : inversée en arabe (09 §6). */
export const DIRECTIONAL_ICON = "rtl:-scale-x-100";
