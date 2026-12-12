import { type ReactNode, useId } from "react";

/** Section de la page /_design : titre, explication, exemples. */
export function ShowcaseSection({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="text-lg font-semibold text-text">
          {title}
        </h3>
        <p className="text-sm text-text-secondary">{text}</p>
      </div>
      {children}
    </section>
  );
}
