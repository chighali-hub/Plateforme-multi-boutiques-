import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { ColorPicker } from "./ColorPicker";

describe("ColorPicker", () => {
  it("saisie #RRGGBB normalisée, palette synchronisée, aperçu lisible", async () => {
    const onChange = vi.fn();
    const { container } = await renderWithProviders(
      <ColorPicker
        label="Couleur principale"
        name="primary_color"
        defaultValue="#059669"
        onChange={onChange}
      />,
    );
    const text = screen.getByRole("textbox", { name: "Couleur principale" });
    const palette = screen.getByLabelText("Choisir dans la palette");
    expect(text).toHaveValue("#059669");
    expect(text).toHaveAttribute("name", "primary_color");
    expect(text.parentElement).toHaveAttribute("dir", "ltr");
    expect(text).toHaveAccessibleDescription("Contraste 4,53:1");
    await userEvent.clear(text);
    await userEvent.type(text, " #1e4b8f");
    expect(onChange).toHaveBeenLastCalledWith("#1E4B8F");
    expect(palette).toHaveValue("#1e4b8f");
    await userEvent.tab();
    expect(text).toHaveValue("#1E4B8F");
    expect(screen.getByText("Bouton")).toHaveStyle({ color: "#FFFFFF" });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("couleur claire : bouton assombri jusqu'au contraste AA", async () => {
    await renderWithProviders(<ColorPicker label="Couleur" defaultValue="#FACC15" />);
    expect(screen.getByText("Texte")).toHaveStyle({ backgroundColor: "#FACC15" });
    const ratio = screen.getByText(/Contraste/).textContent ?? "";
    const value = /([\d,]+):1/.exec(ratio)?.[1] ?? "0";
    expect(Number(value.replace(",", "."))).toBeGreaterThanOrEqual(4.5);
  });

  it("choix dans la palette", async () => {
    const onChange = vi.fn();
    await renderWithProviders(<ColorPicker label="Couleur" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Choisir dans la palette"), {
      target: { value: "#d4a52a" },
    });
    expect(onChange).toHaveBeenLastCalledWith("#D4A52A");
    expect(screen.getByRole("textbox")).toHaveValue("#D4A52A");
  });

  it("saisie invalide : erreur traduite, valeur gardée pour correction", async () => {
    const onChange = vi.fn();
    const { container } = await renderWithProviders(
      <ColorPicker label="اللون" value="#000000" onChange={onChange} required />,
      { lang: "ar" },
    );
    const text = screen.getByRole("textbox", { name: "اللون" });
    await userEvent.clear(text);
    await userEvent.type(text, "#12G");
    await userEvent.tab();
    expect(text).toHaveValue("#12G");
    expect(text).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("أدخل لونًا بالصيغة #RRGGBB.")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(text).toBeRequired();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("désactivé", async () => {
    await renderWithProviders(<ColorPicker label="Couleur" disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByLabelText("Choisir dans la palette")).toBeDisabled();
  });
});
