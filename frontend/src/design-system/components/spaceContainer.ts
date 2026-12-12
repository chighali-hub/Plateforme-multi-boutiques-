import { createContext, useContext } from "react";

/** Élément racine de l'espace courant, conteneur des portails (`SpaceRoot`). */
export const SpaceContainerContext = createContext<HTMLElement | null>(null);

/** Conteneur des portails : la racine de l'espace, ou `<body>` hors d'un `SpaceRoot`. */
export function useSpaceContainer(): HTMLElement | null {
  return useContext(SpaceContainerContext);
}
