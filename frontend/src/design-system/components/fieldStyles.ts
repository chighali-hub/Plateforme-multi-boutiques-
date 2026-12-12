/**
 * Apparence commune des champs (09 §4, §20) : contour `border-input` (3:1, WCAG 1.4.11), rayon
 * `rounded-md`, focus visible sur le cadre, contour `danger` en erreur, fond en retrait quand
 * le champ est désactivé. Texte de 16 px sur téléphone : le navigateur ne zoome pas au focus.
 */

/** Cadre d'un champ : le contrôle natif est dedans, avec d'éventuels éléments avant ou après. */
export const FIELD_FRAME = [
  "flex w-full min-w-0 items-center gap-2 rounded-md border border-border-input bg-surface text-text",
  "transition-[border-color] duration-(--duration-fast) ease-standard",
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
  "has-aria-invalid:border-danger",
  "has-disabled:cursor-not-allowed has-disabled:bg-surface-sunken has-disabled:opacity-60",
].join(" ");

/** Contrôle natif placé dans `FIELD_FRAME` : sans bordure ni contour propres. */
export const FIELD_CONTROL =
  "min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-muted focus-visible:outline-none disabled:cursor-not-allowed sm:text-sm";

/** Hauteur d'une ligne : 44 px sur téléphone (09 §4), 40 px ensuite. */
export const FIELD_HEIGHT = "h-11 px-3 sm:h-10";

/** Petite case (case à cocher, bouton radio) : contour, focus, erreur, désactivé. */
export const TICK_CONTROL = [
  "peer shrink-0 cursor-pointer appearance-none border border-border-input bg-surface",
  "transition-colors duration-(--duration-fast) ease-standard",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  "aria-invalid:border-danger disabled:cursor-not-allowed",
].join(" ");
