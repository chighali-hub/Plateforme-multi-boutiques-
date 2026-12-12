import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { ErrorState } from "./ErrorState";

describe("ErrorState", () => {
  it.each([
    [
      "fr",
      "Une erreur est survenue",
      "Ce n'est pas de votre faute. Réessayez dans un instant.",
      "Réessayer",
    ],
    ["ar", "حدث خطأ", "ليس الخطأ من جهتك. أعد المحاولة بعد قليل.", "إعادة المحاولة"],
  ] as const)(
    "textes par défaut de error-generic et bouton Réessayer (%s)",
    async (lang, title, text, retry) => {
      const onRetry = vi.fn();
      const { container } = await renderWithProviders(<ErrorState onRetry={onRetry} />, { lang });
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
      expect(screen.getByText(text)).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: retry }));
      expect(onRetry).toHaveBeenCalledOnce();
      expect(await axe(container)).toHaveNoViolations();
    },
  );

  it("titre, texte et action personnalisés, lien d'aide, sans pile technique", async () => {
    await renderWithProviders(
      <ErrorState
        title="Page introuvable"
        description="Le lien est peut-être incorrect."
        onRetry={() => undefined}
        action={<a href="/">Accueil</a>}
        helpLink={<a href="/aide">Aide</a>}
      />,
    );
    // L'action remplace « Réessayer ».
    expect(screen.queryByRole("button", { name: "Réessayer" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Accueil" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aide" })).toBeInTheDocument();
  });

  it("annonce l'erreur avec role=alert seulement si demandé", async () => {
    const { unmount } = await renderWithProviders(<ErrorState />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    unmount();
    await renderWithProviders(<ErrorState announce />);
    expect(screen.getByRole("alert")).toHaveTextContent("Une erreur est survenue");
  });
});
