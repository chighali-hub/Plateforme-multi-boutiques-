import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { axe } from "@/test/axe";
import { renderWithProviders } from "@/test/render";

import { FileDropzone } from "./FileDropzone";

function image(name: string, type: string, bytes: number) {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: bytes });
  return file;
}

const MB = 1024 * 1024;

describe("FileDropzone", () => {
  it("champ fichier nommé, règles annoncées, accessible au clavier", async () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = await renderWithProviders(
      <FileDropzone ref={ref} label="Photo du produit" name="image" required />,
    );
    const input = screen.getByLabelText(/Photo du produit/);
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    expect(input).toHaveAccessibleName("Photo du produit");
    expect(input).toHaveAccessibleDescription("JPEG, PNG ou WebP, 5 Mo maximum");
    expect(input).toBeRequired();
    await userEvent.tab();
    expect(input).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("image valide : aperçu, nom et taille, retrait au clavier", async () => {
    const onChange = vi.fn();
    const { container } = await renderWithProviders(
      <FileDropzone label="Photo" onChange={onChange} />,
    );
    const input = screen.getByLabelText("Photo");
    const file = image("robe.png", "image/png", 1.5 * MB);
    await userEvent.upload(input, file);
    expect(onChange).toHaveBeenLastCalledWith(file);
    expect(container.querySelector("img")).toHaveAttribute("src", "blob:apercu");
    expect(screen.getByText("Fichier choisi : robe.png (1,5 Mo)")).toBeInTheDocument();
    expect(input).not.toBeRequired();
    const remove = screen.getByRole("button", { name: "Retirer le fichier" });
    remove.focus();
    await userEvent.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(container.querySelector("img")).toBeNull();
    expect(input).toHaveFocus();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:apercu");
  });

  it("mauvais type refusé avec un message traduit", async () => {
    const onChange = vi.fn();
    await renderWithProviders(<FileDropzone label="Photo" onChange={onChange} />);
    const input = screen.getByLabelText("Photo");
    await userEvent.upload(input, image("facture.pdf", "application/pdf", MB), {
      applyAccept: false,
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.getByText("Ce fichier n'est pas une image JPEG, PNG ou WebP."),
    ).toBeInTheDocument();
  });

  it("image de 6 Mo refusée", async () => {
    const onChange = vi.fn();
    await renderWithProviders(<FileDropzone label="Photo" onChange={onChange} />);
    await userEvent.upload(
      screen.getByLabelText("Photo"),
      image("grande.jpg", "image/jpeg", 6 * MB),
    );
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText("Ce fichier pèse 6 Mo : la limite est de 5 Mo.")).toBeInTheDocument();
  });

  it("glisser-déposer : zone mise en évidence, fichier accepté", async () => {
    const onChange = vi.fn();
    const { container } = await renderWithProviders(
      <FileDropzone label="Photo" onChange={onChange} progress={40} />,
    );
    const zone = container.querySelector("label[data-dragging], label[for]:not([id])");
    expect(zone).not.toBeNull();
    const file = image("logo.webp", "image/webp", MB);
    fireEvent.dragOver(zone as Element);
    expect(zone).toHaveAttribute("data-dragging");
    fireEvent.dragLeave(zone as Element);
    expect(zone).not.toHaveAttribute("data-dragging");
    fireEvent.drop(zone as Element, { dataTransfer: { files: [file] } });
    expect(onChange).toHaveBeenLastCalledWith(file);
    expect(screen.getByRole("progressbar", { name: "Envoi du fichier" })).toHaveAttribute(
      "value",
      "40",
    );
  });

  it("erreur du serveur, désactivé, en arabe", async () => {
    const { container } = await renderWithProviders(
      <FileDropzone label="الصورة" error="Image illisible." disabled />,
      { lang: "ar" },
    );
    const input = screen.getByLabelText("الصورة");
    expect(input).toBeDisabled();
    expect(input).toHaveAccessibleDescription(
      "JPEG أو PNG أو WebP، 5 م.ب كحد أقصى Image illisible.",
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
