/**
 * Notifications à l'écran (10 §5, 09 §9.1) : `toast.success("Produit enregistré")`.
 *
 * Sonner est chargé à la demande : ni la bibliothèque ni la zone d'affichage n'entrent dans le
 * paquet initial (04 §5, budget). Une notification demandée avant que la zone soit prête est
 * affichée dès qu'elle l'est.
 *
 * Durées (10 §5, décision Q9) : succès et information 4 s, avertissement 6 s, erreur jusqu'à
 * fermeture. Les erreurs d'un formulaire restent dans la page (09 §19 F), jamais en notification.
 */
import type { ReactNode } from "react";

export type ToastTone = "success" | "info" | "warning" | "error";

export const TOAST_DURATIONS: Record<ToastTone, number> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  error: Number.POSITIVE_INFINITY,
};

export interface ToastOptions {
  description?: ReactNode;
  /** Identifiant : une notification de même identifiant remplace la précédente. */
  id?: string;
}

export interface ToastRequest extends ToastOptions {
  tone: ToastTone;
  title: ReactNode;
}

type Renderer = (request: ToastRequest) => string | number;

let renderer: Renderer | null = null;
const waiting: ToastRequest[] = [];

/** Appelé par la zone d'affichage quand elle est prête (et avec `null` quand elle disparaît). */
export function registerToastRenderer(next: Renderer | null): void {
  renderer = next;
  if (!next) return;
  for (const request of waiting.splice(0)) next(request);
}

function show(tone: ToastTone, title: ReactNode, options: ToastOptions = {}): void {
  const request: ToastRequest = { ...options, tone, title };
  if (renderer) renderer(request);
  else waiting.push(request);
}

export const toast = {
  success: (title: ReactNode, options?: ToastOptions) => show("success", title, options),
  info: (title: ReactNode, options?: ToastOptions) => show("info", title, options),
  warning: (title: ReactNode, options?: ToastOptions) => show("warning", title, options),
  error: (title: ReactNode, options?: ToastOptions) => show("error", title, options),
};
