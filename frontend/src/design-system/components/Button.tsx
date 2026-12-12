import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { buttonVariants, type ButtonVariantProps } from "./buttonVariants";
import { Spinner } from "./Spinner";

export interface ButtonProps extends ComponentPropsWithRef<"button">, ButtonVariantProps {
  /**
   * Action en cours (10 §4) : indicateur dans le bouton, libellé conservé, largeur inchangée.
   * Le bouton reste focalisable (le focus n'est pas perdu) mais n'agit plus : `aria-disabled`,
   * `aria-busy`, clic et envoi du formulaire ignorés. Passer `loading={false}` à un bouton qui
   * chargera plus tard : sa place est réservée dès le départ.
   */
  loading?: boolean;
  /** Icône de début (Lucide, `aria-hidden`). Icône directionnelle : `DIRECTIONAL_ICON`. */
  icon?: ReactNode;
  /** Icône de fin. */
  iconEnd?: ReactNode;
}

const LAYER = "col-start-1 row-start-1 inline-flex items-center justify-center gap-2";

/**
 * Bouton du design system (09 §9.1). Bouton natif : clavier (Entrée, Espace) et focus visible
 * fournis par le navigateur. Un bouton fait d'une icône seule (`size="icon"`) porte toujours un
 * `aria-label` (09 §8).
 */
export function Button({
  variant,
  size,
  loading,
  icon,
  iconEnd,
  className,
  children,
  type = "button",
  onClick,
  ...props
}: ButtonProps) {
  const busy = loading === true;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (busy) {
      // Empêche aussi l'envoi du formulaire d'un bouton `type="submit"`.
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  let content: ReactNode;
  if (loading === undefined || icon) {
    // L'indicateur prend la place de l'icône de début : même taille, largeur inchangée.
    content = (
      <>
        {busy ? <Spinner decorative /> : icon}
        {children}
        {iconEnd}
      </>
    );
  } else {
    // Sans icône : deux calques superposés dans la même cellule de grille, l'un avec
    // l'indicateur ; le bouton prend la largeur du plus large et ne bouge plus.
    content = (
      <span className="grid">
        <span className={cn(LAYER, busy && "invisible")} aria-hidden={busy || undefined}>
          {children}
          {iconEnd}
        </span>
        <span className={cn(LAYER, !busy && "invisible")} aria-hidden={!busy || undefined}>
          <Spinner decorative />
          {children}
          {iconEnd}
        </span>
      </span>
    );
  }

  return (
    <button
      type={type}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={handleClick}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {content}
    </button>
  );
}
