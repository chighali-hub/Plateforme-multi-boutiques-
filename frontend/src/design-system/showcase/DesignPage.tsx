import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LanguageSwitch } from "@/design-system/components/LanguageSwitch";
import { SpaceRoot } from "@/design-system/components/SpaceRoot";
import { ThemeToggle } from "@/design-system/components/ThemeToggle";
import { Toasts } from "@/design-system/components/Toasts";

import { PartA } from "./PartA";
import { PartB } from "./PartB";
import { PartC } from "./PartC";
import { PartD } from "./PartD";
import { Phase4Part1 } from "./Phase4Part1";
import { Phase4Part2 } from "./Phase4Part2";
import { type ShowcaseSpace, SpaceSwitch } from "./SpaceSwitch";

/**
 * Page /_design (02, phase 2), réservée au développement : chaque composant dans toutes ses
 * variantes, en français et en arabe, en clair et en sombre, dans les thèmes Oasis et Registre.
 * La route n'existe pas dans le build de production (src/app/router.tsx).
 */
export function DesignPage() {
  const { t } = useTranslation("design");
  const [space, setSpace] = useState<ShowcaseSpace>("public");
  return (
    <SpaceRoot space={space} className="min-h-dvh bg-bg text-text">
      <header className="sticky top-0 z-20 border-b border-border bg-surface-raised">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <h1 className="me-auto text-xl font-bold text-text">{t("title")}</h1>
          <div
            role="group"
            aria-label={t("toolbar.label")}
            className="flex flex-wrap items-center gap-2"
          >
            <SpaceSwitch value={space} onChange={setSpace} />
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8">
        <p className="text-text-secondary">{t("intro")}</p>
        <PartA />
        <PartB />
        <PartC />
        <PartD />
        <Phase4Part1 />
        <Phase4Part2 />
      </main>
      <Toasts />
    </SpaceRoot>
  );
}
