import { useEffect, useState } from "react";

/**
 * Secondes restantes avant `deadline` (horodatage en millisecondes), mises à jour chaque seconde ;
 * 0 une fois l'heure passée ou sans échéance. Sert aux minuteurs des codes (expiration, renvoi).
 */
export function useSecondsUntil(deadline: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => setNow(Date.now());
    // Nouvelle échéance : l'heure est relue tout de suite, puis chaque seconde.
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [deadline]);
  if (deadline === null) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** `125` → « 2:05 » (minutes:secondes, chiffres latins). */
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}
