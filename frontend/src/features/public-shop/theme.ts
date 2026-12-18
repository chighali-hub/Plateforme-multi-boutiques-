/**
 * Couleurs d'une boutique posées en variables CSS (09 §2.5), comme la `ShopCard` de l'accueil.
 * La boutique choisit librement `primary_color` et `accent_color` : le texte posé dessus est
 * calculé pour rester lisible (≥ 4,5:1) et la couleur d'un bouton est assombrie jusqu'au contraste
 * minimal. Repli sur les rôles du système de design quand la couleur n'est pas valide.
 */
import type { CSSProperties } from "react";

import {
  DARK_TEXT,
  ensureContrast,
  LIGHT_TEXT,
  normalizeHexColor,
  readableOn,
  shopCardPalette,
} from "@/shared/lib/color";

export interface ShopColors {
  /** Variables CSS à poser sur un conteneur ; absentes si aucune couleur valide. */
  style?: CSSProperties;
  /** Vrai quand les couleurs de la boutique s'appliquent (sinon rôles du système de design). */
  custom: boolean;
}

/**
 * Variables de la bannière et des boutons de contact :
 * - `--shop-from` / `--shop-to` : dégradé du primaire, `--shop-ink` : texte lisible dessus ;
 * - `--shop-accent` : couleur d'accent lisible pour un bouton, `--shop-accent-ink` : son texte ;
 * - `--shop-panel` / `--shop-panel-ink` : pastille claire (logo, bouton secondaire).
 */
export function shopColors(primaryColor: string, accentColor: string): ShopColors {
  const primary = normalizeHexColor(primaryColor);
  if (!primary) return { custom: false };
  const { from, to, text } = shopCardPalette(primary);
  const accent = normalizeHexColor(accentColor);
  const accentBg = accent ? ensureContrast(accent) : ensureContrast(from);
  return {
    custom: true,
    style: {
      "--shop-from": from,
      "--shop-to": to,
      "--shop-ink": text,
      "--shop-accent": accentBg,
      "--shop-accent-ink": readableOn(accentBg),
      "--shop-panel": LIGHT_TEXT,
      "--shop-panel-ink": DARK_TEXT,
    } as CSSProperties,
  };
}
