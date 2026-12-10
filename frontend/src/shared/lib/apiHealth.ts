/** Vérifie que l'API répond (GET /api/v1/health/). */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export type ApiStatus = "checking" | "ok" | "unreachable";

export async function fetchApiStatus(
  signal?: AbortSignal,
): Promise<Exclude<ApiStatus, "checking">> {
  try {
    const response = await fetch(`${API_BASE_URL}/health/`, { signal });
    if (!response.ok) return "unreachable";
    const body: unknown = await response.json();
    return typeof body === "object" &&
      body !== null &&
      (body as { status?: unknown }).status === "ok"
      ? "ok"
      : "unreachable";
  } catch {
    return "unreachable";
  }
}
