import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";

import { IllustrationSlot } from "@/design-system/components/IllustrationSlot";
import { type IllustrationFamily, ILLUSTRATIONS } from "@/design-system/illustrations/catalog";
import type { IllustrationProps } from "@/design-system/illustrations/IllustrationSvg";
import { useLanguage } from "@/shared/i18n";
import { formatNumber } from "@/shared/lib/format";

import { ShowcaseGroup } from "./ShowcaseGroup";

type IllustrationModule = Record<string, ComponentType<IllustrationProps>>;

/** Page de développement seulement : toutes les illustrations et leur source, chargées d'un coup. */
const modules = import.meta.glob<IllustrationModule>("../illustrations/*Illustration.tsx", {
  eager: true,
});
const sources = import.meta.glob<string>("../illustrations/*Illustration.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});

const FAMILIES: IllustrationFamily[] = ["empty", "error", "success", "waiting"];

function fileOf(name: string) {
  return `../illustrations/${name}.tsx`;
}

/** Les 31 illustrations de 10 §3 : nom, identifiant, sujet, taille du fichier. */
export function IllustrationGallery() {
  const { t } = useTranslation("design");
  const language = useLanguage();
  return (
    <div className="flex flex-col gap-6">
      {FAMILIES.map((family) => (
        <ShowcaseGroup key={family} title={t(`phase4part2.gallery.families.${family}`)}>
          <ul className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ILLUSTRATIONS.filter((entry) => entry.family === family).map((entry) => {
              const Illustration = modules[fileOf(entry.name)]?.[entry.name];
              const size = new TextEncoder().encode(sources[fileOf(entry.name)] ?? "").length;
              return (
                <li
                  key={entry.id}
                  className="flex flex-col items-center gap-2 rounded-lg border border-border bg-bg p-3 text-center"
                >
                  <IllustrationSlot>{Illustration ? <Illustration /> : null}</IllustrationSlot>
                  <p className="font-mono text-sm font-semibold text-text" dir="ltr">
                    {entry.name}
                  </p>
                  <p className="text-sm text-text-secondary">
                    {t(
                      `phase4part2.gallery.items.${entry.id}` as "phase4part2.gallery.items.welcome",
                    )}
                  </p>
                  <p className="text-text-muted text-xs">
                    <span dir="ltr">{entry.id}</span>
                    {" · "}
                    {t("phase4part2.gallery.size", { size: formatNumber(size, language) })}
                    {entry.directional ? ` · ${t("phase4part2.gallery.directional")}` : null}
                  </p>
                </li>
              );
            })}
          </ul>
        </ShowcaseGroup>
      ))}
    </div>
  );
}
