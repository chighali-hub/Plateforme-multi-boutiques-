/**
 * Illustration provisoire de la page /_design : montre la taille de l'emplacement (10 §1) et
 * son rendu dans le Registre, en attendant les 31 illustrations de la partie 2.
 */
export function IllustrationSlotDemo() {
  return (
    <svg viewBox="0 0 200 160" fill="none" strokeWidth="2" strokeLinecap="round">
      <rect
        x="4"
        y="4"
        width="192"
        height="152"
        rx="16"
        stroke="var(--border-strong)"
        strokeDasharray="6 6"
      />
      <path d="M60 64h80l-8 48H68z" fill="var(--primary-soft)" stroke="var(--primary)" />
      <path d="M80 64a20 20 0 0 1 40 0" stroke="var(--primary)" />
      <circle cx="146" cy="50" r="10" fill="var(--secondary-soft)" stroke="var(--secondary)" />
    </svg>
  );
}
