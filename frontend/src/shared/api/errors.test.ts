import { AxiosError, AxiosHeaders, CanceledError } from "axios";
import { describe, expect, it } from "vitest";

import { ApiError, fieldErrors, isApiErrorCode, toApiError } from "./errors";

function axiosErrorWith(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, undefined, {
    status,
    statusText: "",
    headers: {},
    config,
    data,
  });
}

describe("conversion des erreurs en ApiError", () => {
  it("reprend le format de l'API (code, message, details, status)", () => {
    const error = toApiError(
      axiosErrorWith(429, {
        error: { code: "THROTTLED", message: "Trop de requêtes.", details: { retry_after: 30 } },
      }),
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 429,
      code: "THROTTLED",
      message: "Trop de requêtes.",
      details: { retry_after: 30 },
    });
  });

  it("met des details vides quand l'API n'en donne pas", () => {
    const error = toApiError(
      axiosErrorWith(404, { error: { code: "NOT_FOUND", message: "Introuvable." } }),
    );
    expect(error.details).toEqual({});
  });

  it("déduit le code du statut si la réponse n'a pas le format de l'API", () => {
    expect(toApiError(axiosErrorWith(502, "<html>Bad gateway</html>")).code).toBe("SERVER_ERROR");
    expect(toApiError(axiosErrorWith(404, "")).code).toBe("NOT_FOUND");
    expect(toApiError(axiosErrorWith(413, null)).code).toBe("FILE_TOO_LARGE");
    expect(toApiError(axiosErrorWith(429, {})).code).toBe("THROTTLED");
  });

  it("remplace un code inconnu par celui du statut", () => {
    const error = toApiError(axiosErrorWith(500, { error: { code: "NOUVEAU", message: "x" } }));
    expect(error.code).toBe("SERVER_ERROR");
    expect(error.message).toBe("x");
  });

  it("produit NETWORK_ERROR sans réponse et REQUEST_CANCELED sur une annulation", () => {
    expect(toApiError(new AxiosError("Network Error", "ERR_NETWORK"))).toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
    expect(toApiError(new CanceledError()).code).toBe("REQUEST_CANCELED");
  });

  it("garde une ApiError telle quelle et convertit les autres erreurs", () => {
    const original = new ApiError({ status: 409, code: "CART_CHANGED" });
    expect(toApiError(original)).toBe(original);
    expect(original.message).toBe("CART_CHANGED");
    expect(toApiError(new Error("boum"))).toMatchObject({ code: "SERVER_ERROR", message: "boum" });
    expect(toApiError("texte").message).toBe("texte");
  });

  it("reconnaît les codes de l'API", () => {
    expect(isApiErrorCode("SHOP_EXPIRED")).toBe(true);
    expect(isApiErrorCode("NETWORK_ERROR")).toBe(true);
    expect(isApiErrorCode("INCONNU")).toBe(false);
  });

  it("extrait les erreurs par champ d'une VALIDATION_ERROR", () => {
    const error = new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      details: { email: ["E-mail invalide."], non_field_errors: ["Erreur."], autre: 3 },
    });
    expect(fieldErrors(error)).toEqual({
      email: ["E-mail invalide."],
      non_field_errors: ["Erreur."],
    });
    expect(fieldErrors(new ApiError({ status: 404, code: "NOT_FOUND" }))).toEqual({});
  });
});
