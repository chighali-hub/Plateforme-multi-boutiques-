import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast as sonner, Toaster } from "sonner";

import { useLanguage } from "@/shared/i18n";

import { registerToastRenderer, TOAST_DURATIONS } from "./toast";
import { ToastCard } from "./ToastCard";

/**
 * Zone des notifications (Sonner), chargée à la demande par `Toasts` : en bas, côté « fin »
 * (à droite en français, à gauche en arabe), 3 notifications visibles au plus, pause au survol.
 */
export function ToastViewport() {
  const { t } = useTranslation();
  const language = useLanguage();
  const rtl = language === "ar";

  useEffect(() => {
    registerToastRenderer(({ tone, title, description, id }) =>
      sonner.custom(
        (toastId) => (
          <ToastCard
            tone={tone}
            title={title}
            description={description}
            onClose={() => sonner.dismiss(toastId)}
          />
        ),
        { id, duration: TOAST_DURATIONS[tone] },
      ),
    );
    return () => registerToastRenderer(null);
  }, []);

  return (
    <Toaster
      position={rtl ? "bottom-left" : "bottom-right"}
      dir={rtl ? "rtl" : "ltr"}
      visibleToasts={3}
      containerAriaLabel={t("toast.region")}
      gap={12}
      offset={16}
      mobileOffset={12}
    />
  );
}
