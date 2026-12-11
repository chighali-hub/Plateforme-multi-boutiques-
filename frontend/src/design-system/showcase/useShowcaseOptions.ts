import { useTranslation } from "react-i18next";

/** Choix d'exemple des listes de la page /_design, traduits. */
export function useShowcaseOptions() {
  const { t } = useTranslation("design");
  const cities = [
    { value: "nkc", label: t("partB.options.nouakchott") },
    { value: "ndb", label: t("partB.options.nouadhibou") },
    { value: "rosso", label: t("partB.options.rosso"), disabled: true },
    { value: "kiffa", label: t("partB.options.kiffa") },
    { value: "atar", label: t("partB.options.atar") },
  ];
  const categories = [
    { value: "dresses", label: t("partB.options.dresses") },
    { value: "veils", label: t("partB.options.veils") },
    { value: "spices", label: t("partB.options.spices") },
    { value: "appliances", label: t("partB.options.appliances") },
    { value: "phones", label: t("partB.options.phones") },
  ];
  const deliveries = [
    { value: "pickup", label: t("partB.options.pickup") },
    {
      value: "delivery",
      label: t("partB.options.delivery"),
      hint: t("partB.options.deliveryHint"),
    },
    { value: "post", label: t("partB.options.post"), disabled: true },
  ];
  return { cities, categories, deliveries };
}
