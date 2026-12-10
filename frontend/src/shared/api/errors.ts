/**
 * Erreurs de l'API (docs/Documentation-API/03-reference-api.md §0.4-0.5,
 * docs/Documentation-frontend/07-integration-api.md §5).
 *
 * Toute réponse en erreur devient une `ApiError { status, code, message, details }`.
 * Le format d'erreur n'est pas décrit dans le schéma OpenAPI : ces types sont écrits à la main.
 */
import { isAxiosError, isCancel } from "axios";

/** Codes de 03-reference-api.md §0.5. */
export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "OTP_INVALID",
  "OTP_EXPIRED",
  "OTP_TOO_MANY_ATTEMPTS",
  "RESET_TOKEN_INVALID",
  "AUTHENTICATION_REQUIRED",
  "TOKEN_INVALID",
  "INVALID_CREDENTIALS",
  "PERMISSION_DENIED",
  "EMAIL_NOT_VERIFIED",
  "SHOP_BLOCKED",
  "SHOP_EXPIRED",
  "SHOP_STATE_FORBIDDEN",
  "NOT_FOUND",
  "METHOD_NOT_ALLOWED",
  "EMAIL_ALREADY_USED",
  "ALREADY_VERIFIED",
  "INVALID_STATE_TRANSITION",
  "ONBOARDING_STEP_MISMATCH",
  "LIMIT_REACHED",
  "IMPORT_ALREADY_RUNNING",
  "CART_CHANGED",
  "FILE_TOO_LARGE",
  "THROTTLED",
  "OTP_RESEND_TOO_SOON",
  "SERVER_ERROR",
] as const;

/** Codes de l'API, plus ceux produits par le navigateur (réseau, annulation). */
export type ApiErrorCode = (typeof API_ERROR_CODES)[number] | "NETWORK_ERROR" | "REQUEST_CANCELED";

export type ApiErrorDetails = Record<string, unknown>;

/** Corps d'une réponse d'erreur : `{"error": {"code", "message", "details"}}`. */
export interface ApiErrorBody {
  error: { code: string; message: string; details?: ApiErrorDetails };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: ApiErrorDetails;

  constructor(init: {
    status: number;
    code: ApiErrorCode;
    message?: string;
    details?: ApiErrorDetails;
  }) {
    super(init.message || init.code);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? {};
  }
}

export function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return (
    value === "NETWORK_ERROR" ||
    value === "REQUEST_CANCELED" ||
    (API_ERROR_CODES as readonly unknown[]).includes(value)
  );
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const error = (value as { error: unknown }).error;
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { code?: unknown }).code === "string"
  );
}

/** Code déduit du seul statut HTTP, quand la réponse n'a pas le format de l'API (proxy, Nginx). */
function codeFromStatus(status: number): ApiErrorCode {
  if (status === 404) return "NOT_FOUND";
  if (status === 413) return "FILE_TOO_LARGE";
  if (status === 429) return "THROTTLED";
  return "SERVER_ERROR";
}

/** Convertit n'importe quelle erreur (axios, réseau, code) en `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isCancel(error)) return new ApiError({ status: 0, code: "REQUEST_CANCELED" });
  if (isAxiosError(error)) {
    const response = error.response;
    if (!response)
      return new ApiError({ status: 0, code: "NETWORK_ERROR", message: error.message });
    if (isApiErrorBody(response.data)) {
      const { code, message, details } = response.data.error;
      return new ApiError({
        status: response.status,
        code: isApiErrorCode(code) ? code : codeFromStatus(response.status),
        message,
        details: details ?? {},
      });
    }
    return new ApiError({ status: response.status, code: codeFromStatus(response.status) });
  }
  const message = error instanceof Error ? error.message : String(error);
  return new ApiError({ status: 0, code: "SERVER_ERROR", message });
}

/** Erreurs par champ d'une `VALIDATION_ERROR` (format DRF) : `{ champ: ["message", …] }`. */
export function fieldErrors(error: ApiError): Record<string, string[]> {
  if (error.code !== "VALIDATION_ERROR") return {};
  const fields: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(error.details)) {
    if (Array.isArray(messages) && messages.every((message) => typeof message === "string")) {
      fields[field] = messages;
    }
  }
  return fields;
}
