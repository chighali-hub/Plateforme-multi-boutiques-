/**
 * Formulaire d'inscription (03 §3.1) : valeurs, contrôles par étape (mêmes règles que le serveur,
 * `POST /auth/shop/register/`) et correspondance entre les champs de l'API et les étapes.
 */
import { normalizePhone } from "@/shared/lib/phone";

import { passwordProblems, type PasswordProblem } from "./password";

export const REGISTER_STEPS = ["shop", "contact", "identity"] as const;
export type RegisterStep = (typeof REGISTER_STEPS)[number];

export interface RegisterValues {
  shopName: string;
  logo: File | null;
  descriptionFr: string;
  descriptionAr: string;
  address: string;
  ownerName: string;
  /** Saisie brute ; normalisée (8 chiffres) à l'envoi. */
  phone: string;
  whatsappSame: boolean;
  whatsapp: string;
  email: string;
  password: string;
  passwordConfirm: string;
  idFront: File | null;
  idBack: File | null;
}

export type RegisterField = Exclude<keyof RegisterValues, "whatsappSame">;

export const EMPTY_REGISTER_VALUES: RegisterValues = {
  shopName: "",
  logo: null,
  descriptionFr: "",
  descriptionAr: "",
  address: "",
  ownerName: "",
  phone: "",
  whatsappSame: true,
  whatsapp: "",
  email: "",
  password: "",
  passwordConfirm: "",
  idFront: null,
  idBack: null,
};

/** Champs de chaque étape (ordre d'affichage). */
export const STEP_FIELDS: Record<RegisterStep, readonly RegisterField[]> = {
  shop: ["shopName", "logo", "descriptionFr", "descriptionAr", "address"],
  contact: ["ownerName", "phone", "whatsapp", "email", "password", "passwordConfirm"],
  identity: ["idFront", "idBack"],
};

/** Nom des champs dans l'API (`multipart/form-data`). */
export const API_FIELDS: Record<RegisterField, string> = {
  shopName: "shop_name",
  logo: "logo",
  descriptionFr: "description_fr",
  descriptionAr: "description_ar",
  address: "address",
  ownerName: "owner_full_name",
  phone: "phone",
  whatsapp: "whatsapp",
  email: "email",
  password: "password",
  passwordConfirm: "password_confirm",
  idFront: "id_card_front",
  idBack: "id_card_back",
};

/** Clé de message d'erreur (espace « shop-auth ») d'un champ invalide. */
export type RegisterErrorKey =
  | "register.errors.shopName"
  | "register.errors.logo"
  | "register.errors.description"
  | "register.errors.address"
  | "register.errors.ownerName"
  | "register.errors.phone"
  | "register.errors.email"
  | "register.errors.passwordConfirm"
  | "register.errors.idFront"
  | "register.errors.idBack"
  | `password.problems.${PasswordProblem}`;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function lengthBetween(value: string, min: number, max: number): boolean {
  const length = value.trim().length;
  return length >= min && length <= max;
}

/** Erreurs d'une étape (objet vide : l'étape est valide). */
export function validateStep(
  step: RegisterStep,
  values: RegisterValues,
): Partial<Record<RegisterField, RegisterErrorKey>> {
  const errors: Partial<Record<RegisterField, RegisterErrorKey>> = {};
  if (step === "shop") {
    if (!lengthBetween(values.shopName, 2, 80)) errors.shopName = "register.errors.shopName";
    if (!values.logo) errors.logo = "register.errors.logo";
    if (!lengthBetween(values.descriptionFr, 10, 500)) {
      errors.descriptionFr = "register.errors.description";
    }
    if (!lengthBetween(values.descriptionAr, 10, 500)) {
      errors.descriptionAr = "register.errors.description";
    }
    if (!lengthBetween(values.address, 5, 255)) errors.address = "register.errors.address";
  }
  if (step === "contact") {
    if (!lengthBetween(values.ownerName, 3, 120)) errors.ownerName = "register.errors.ownerName";
    if (!normalizePhone(values.phone)) errors.phone = "register.errors.phone";
    if (!values.whatsappSame && !normalizePhone(values.whatsapp)) {
      errors.whatsapp = "register.errors.phone";
    }
    if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = "register.errors.email";
    const [problem] = passwordProblems(values.password, values.email.trim());
    if (problem) errors.password = `password.problems.${problem}`;
    if (values.passwordConfirm !== values.password || !values.passwordConfirm) {
      errors.passwordConfirm = "register.errors.passwordConfirm";
    }
  }
  if (step === "identity") {
    if (!values.idFront) errors.idFront = "register.errors.idFront";
    if (!values.idBack) errors.idBack = "register.errors.idBack";
  }
  return errors;
}

/** Corps `multipart/form-data` de l'inscription (à n'appeler qu'une fois les 3 étapes valides). */
export function toRegisterForm(values: RegisterValues): FormData {
  const phone = normalizePhone(values.phone) ?? values.phone;
  const whatsapp = values.whatsappSame
    ? phone
    : (normalizePhone(values.whatsapp) ?? values.whatsapp);
  const form = new FormData();
  form.append(API_FIELDS.shopName, values.shopName.trim());
  if (values.logo) form.append(API_FIELDS.logo, values.logo);
  form.append(API_FIELDS.descriptionFr, values.descriptionFr.trim());
  form.append(API_FIELDS.descriptionAr, values.descriptionAr.trim());
  form.append(API_FIELDS.address, values.address.trim());
  form.append(API_FIELDS.ownerName, values.ownerName.trim());
  form.append(API_FIELDS.phone, phone);
  form.append(API_FIELDS.whatsapp, whatsapp);
  form.append(API_FIELDS.email, values.email.trim().toLowerCase());
  form.append(API_FIELDS.password, values.password);
  form.append(API_FIELDS.passwordConfirm, values.passwordConfirm);
  if (values.idFront) form.append(API_FIELDS.idFront, values.idFront);
  if (values.idBack) form.append(API_FIELDS.idBack, values.idBack);
  return form;
}

/** Étape qui contient un champ de l'API (pour y revenir quand le serveur le refuse). */
export function stepOfApiField(apiField: string): RegisterStep | null {
  for (const step of REGISTER_STEPS) {
    if (STEP_FIELDS[step].some((field) => API_FIELDS[field] === apiField)) return step;
  }
  return null;
}

/** Champ du formulaire correspondant à un champ de l'API. */
export function fieldOfApiField(apiField: string): RegisterField | null {
  const entry = Object.entries(API_FIELDS).find(([, name]) => name === apiField);
  return entry ? (entry[0] as RegisterField) : null;
}
