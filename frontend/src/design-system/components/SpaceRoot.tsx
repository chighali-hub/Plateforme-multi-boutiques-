import { type ComponentProps, useState } from "react";

import { SpaceContainerContext } from "./spaceContainer";

export type Space = "public" | "shop" | "admin";

export interface SpaceRootProps extends ComponentProps<"div"> {
  space: Space;
}

/**
 * Racine d'un espace (`data-space`) : porte le thème (Oasis ou Registre) et reçoit les fenêtres,
 * tiroirs et menus rendus dans un portail. Rendus ailleurs (dans `<body>`), ils perdraient les
 * jetons de l'espace ; rendus ici, ils les gardent sans être coupés par un parent qui déborde.
 */
export function SpaceRoot({ space, children, ...props }: SpaceRootProps) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  return (
    <div {...props} ref={setNode} data-space={space}>
      <SpaceContainerContext value={node}>{children}</SpaceContainerContext>
    </div>
  );
}
