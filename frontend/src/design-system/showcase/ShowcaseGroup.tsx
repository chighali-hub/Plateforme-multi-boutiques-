import type { ReactNode } from "react";

/** Groupe d'exemples d'une section (« Variantes », « Tailles »…). */
export function ShowcaseGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-medium text-muted">{title}</h4>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
