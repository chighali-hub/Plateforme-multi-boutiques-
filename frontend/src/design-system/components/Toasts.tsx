import { lazy, Suspense } from "react";

const ToastViewport = lazy(() =>
  import("./ToastViewport").then((module) => ({ default: module.ToastViewport })),
);

/**
 * Point de montage des notifications, une fois par espace (dans `SpaceRoot`, pour prendre les
 * jetons Oasis ou Registre). Sonner est chargé à la demande, hors du paquet initial.
 */
export function Toasts() {
  return (
    <Suspense fallback={null}>
      <ToastViewport />
    </Suspense>
  );
}
