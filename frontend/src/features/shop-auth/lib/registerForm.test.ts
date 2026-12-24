import { describe, expect, it } from "vitest";

import {
  EMPTY_REGISTER_VALUES,
  fieldOfApiField,
  stepOfApiField,
  toRegisterForm,
  validateStep,
} from "./registerForm";

const logo = new File(["x"], "logo.png", { type: "image/png" });

describe("formulaire d'inscription", () => {
  it("contrôle chaque étape avec les règles du serveur", () => {
    expect(Object.keys(validateStep("shop", EMPTY_REGISTER_VALUES)).sort()).toEqual(
      ["address", "descriptionAr", "descriptionFr", "logo", "shopName"].sort(),
    );
    const contact = validateStep("contact", {
      ...EMPTY_REGISTER_VALUES,
      ownerName: "Aïcha",
      phone: "36123456",
      email: "aicha@example.com",
      password: "Melhfa#Bleue2026",
      passwordConfirm: "Melhfa#Bleue2026",
    });
    expect(contact).toEqual({});
    expect(
      validateStep("contact", {
        ...EMPTY_REGISTER_VALUES,
        whatsappSame: false,
        whatsapp: "123",
      }).whatsapp,
    ).toBe("register.errors.phone");
  });

  it("construit le corps multipart (téléphones normalisés, e-mail en minuscules)", () => {
    const form = toRegisterForm({
      ...EMPTY_REGISTER_VALUES,
      shopName: " Aïcha Mode ",
      logo,
      phone: "+222 36 12 34 56",
      email: "Aicha@Example.com",
    });
    expect(form.get("shop_name")).toBe("Aïcha Mode");
    expect(form.get("phone")).toBe("36123456");
    expect(form.get("whatsapp")).toBe("36123456");
    expect(form.get("email")).toBe("aicha@example.com");
    expect(form.get("logo")).toBe(logo);
    expect(form.has("id_card_front")).toBe(false);
  });

  it("retrouve l'étape et le champ d'une erreur du serveur", () => {
    expect(stepOfApiField("description_ar")).toBe("shop");
    expect(stepOfApiField("password_confirm")).toBe("contact");
    expect(stepOfApiField("id_card_back")).toBe("identity");
    expect(stepOfApiField("inconnu")).toBeNull();
    expect(fieldOfApiField("owner_full_name")).toBe("ownerName");
    expect(fieldOfApiField("inconnu")).toBeNull();
  });
});
