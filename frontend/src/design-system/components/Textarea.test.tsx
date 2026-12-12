import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { Textarea } from "./Textarea";

describe("Textarea", () => {
  it("saisie sur plusieurs lignes, compteur relié, ref transmise", async () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { container } = await renderWithProviders(
      <Textarea
        ref={ref}
        label="Description"
        name="description"
        maxLength={500}
        hint="Matière, taille"
      />,
    );
    const area = screen.getByRole("textbox", { name: "Description" });
    expect(ref.current).toBe(area);
    expect(screen.getByText("0 / 500")).toBeInTheDocument();
    await userEvent.type(area, "Voile{Enter}coton");
    expect(area).toHaveValue("Voile\ncoton");
    expect(screen.getByText("11 / 500")).toBeInTheDocument();
    expect(area).toHaveAccessibleDescription("Matière, taille 11 / 500");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sans maxLength ou avec showCount à false : pas de compteur", async () => {
    await renderWithProviders(
      <>
        <Textarea label="Libre" />
        <Textarea label="Limité" maxLength={10} showCount={false} />
      </>,
    );
    expect(screen.queryByText(/\/ 10/)).not.toBeInTheDocument();
  });

  it("erreur, obligatoire et désactivé", async () => {
    const { container } = await renderWithProviders(
      <>
        <Textarea label="Adresse" required error="L'adresse est obligatoire." />
        <Textarea label="Note" disabled />
      </>,
      { lang: "ar" },
    );
    const area = screen.getByRole("textbox", { name: "Adresse" });
    expect(area).toBeRequired();
    expect(area).toHaveAttribute("aria-invalid", "true");
    expect(area).toHaveAccessibleDescription("L'adresse est obligatoire.");
    expect(screen.getByRole("textbox", { name: "Note" })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });
});
