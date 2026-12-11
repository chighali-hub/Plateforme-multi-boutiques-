import { Description, Title } from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

/**
 * Titre et description d'une fenêtre ou d'un tiroir : reliés au conteneur par Radix
 * (`aria-labelledby`, `aria-describedby`).
 */
export function OverlayHeader({
  title,
  description,
}: {
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 pe-10">
      <Title className="text-lg font-semibold text-text">{title}</Title>
      {description && (
        <Description className="text-sm text-text-secondary">{description}</Description>
      )}
    </div>
  );
}
