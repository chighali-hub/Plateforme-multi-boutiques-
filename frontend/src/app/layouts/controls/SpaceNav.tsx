import { NavLink } from "react-router";

export interface NavItem {
  to: string;
  label: string;
  /** Lien actif seulement sur ce chemin exact (accueil de l'espace). */
  end?: boolean;
}

/** Liste de liens d'un espace : utilisée par le menu latéral et par le tiroir mobile. */
export function SpaceNav({
  label,
  items,
  onNavigate,
}: {
  label: string;
  items: readonly NavItem[];
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                [
                  "block rounded-md px-3 py-2 text-sm font-medium",
                  isActive
                    ? "bg-secondary-soft text-text"
                    : "text-text-secondary hover:bg-surface-sunken hover:text-text",
                ].join(" ")
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
