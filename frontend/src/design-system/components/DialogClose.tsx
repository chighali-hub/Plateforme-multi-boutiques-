import { Close } from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

/** Ferme la fenêtre ou le tiroir qui le contient (bouton « Annuler », lien de navigation). */
export function DialogClose({ children }: { children: ReactNode }) {
  return <Close asChild>{children}</Close>;
}
