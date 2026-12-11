import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

import { changeLanguage, type Language, useLanguage } from "@/shared/i18n";

import { Button } from "./Button";

/**
 * Bascule FR / العربية (09 §9.1). Le bouton porte le nom de la langue proposée, écrit dans cette
 * langue (attribut `lang`) : un lecteur d'écran le prononce correctement. Le choix est mémorisé
 * (`pmb:lang`) ; la page passe de droite à gauche en arabe (`<html dir="rtl">`).
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const { t } = useTranslation();
  // Langue lue avec un hook (valeur réactive, 04 §2.3) : la cible suit chaque changement.
  const language = useLanguage();
  const target: Language = language === "ar" ? "fr" : "ar";
  return (
    <Button
      variant="outline"
      lang={target}
      icon={<Languages aria-hidden="true" />}
      onClick={() => void changeLanguage(target)}
      className={className}
    >
      {t(`language.${target}`)}
    </Button>
  );
}
