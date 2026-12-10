import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { logout } from "@/shared/auth";

/**
 * Déconnexion avec confirmation (03 §4.3). Confirmation native provisoire : la phase 2 fournit
 * `AlertDialog` du design system, qui remplacera ce composant sans toucher aux coquilles.
 */
export function LogoutButton() {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const titleId = useId();
  const textId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!confirming) return;
    confirmRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setConfirming(false);
      openerRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirming]);

  const cancel = () => {
    setConfirming(false);
    openerRef.current?.focus();
  };

  const confirm = async () => {
    setPending(true);
    await logout();
  };

  return (
    <div className="relative">
      <button
        ref={openerRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => setConfirming(true)}
        className="rounded-md px-3 py-1.5 text-sm font-medium text-text-secondary hover:bg-surface-sunken hover:text-text"
      >
        {t("session.logout")}
      </button>
      {confirming && (
        <div
          role="alertdialog"
          aria-labelledby={titleId}
          aria-describedby={textId}
          className="absolute end-0 top-full z-30 mt-2 flex w-72 flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-lg"
        >
          <h2 id={titleId} className="text-base font-semibold text-text">
            {t("session.logoutConfirmTitle")}
          </h2>
          <p id={textId} className="text-sm text-text-secondary">
            {t("session.logoutConfirmText")}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancel}
              className="rounded-md border border-border-input px-3 py-1.5 text-sm font-medium text-text"
            >
              {t("session.cancel")}
            </button>
            <button
              ref={confirmRef}
              type="button"
              disabled={pending}
              onClick={() => void confirm()}
              className="rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-fg hover:bg-primary-hover disabled:opacity-60"
            >
              {t("session.logout")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
