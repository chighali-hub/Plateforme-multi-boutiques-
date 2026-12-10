/**
 * Appels typés à partir du schéma OpenAPI (src/shared/api/schema.d.ts, généré).
 *
 * Le schéma décrit les chemins complets (`/api/v1/shop/orders/`) ; le client a pour base
 * `/api/v1` : les fonctions ci-dessous prennent donc le chemin SANS ce préfixe
 * (`apiGet("/shop/orders/", { query: { page: 2 } })`), et leurs paramètres comme leur
 * réponse sont déduits du schéma. Un chemin ou un paramètre inconnu ne compile pas.
 */
import type { AxiosRequestConfig } from "axios";

import { api } from "./client";
import type { paths } from "./schema";

type SchemaPath = keyof paths;

/** Chemins de l'API, sans le préfixe `/api/v1`. */
export type ApiPath = SchemaPath extends `/api/v1${infer Path}` ? Path : never;

export type HttpMethod = "get" | "post" | "put" | "patch" | "delete";

type PathItem<P extends ApiPath> = paths[`/api/v1${P}` & SchemaPath];
type Operation<P extends ApiPath, M extends HttpMethod> = NonNullable<PathItem<P>[M]>;

/** Chemins qui acceptent la méthode `M`. */
export type PathsFor<M extends HttpMethod> = {
  [P in ApiPath]: [Operation<P, M>] extends [never] ? never : P;
}[ApiPath];

type SuccessStatus = 200 | 201 | 202 | 204;
type SuccessResponse<O> = O extends { responses: infer R } ? R[keyof R & SuccessStatus] : never;
type ResponseContent<R> = R extends { content: infer C }
  ? C extends { "application/json": infer Json }
    ? Json
    : C[keyof C]
  : undefined;

/** Corps de la réponse en succès (`undefined` pour une réponse 204). */
export type ApiResponse<P extends ApiPath, M extends HttpMethod> = ResponseContent<
  SuccessResponse<Operation<P, M>>
>;

type RequestContent<O> = O extends { requestBody?: { content: infer C } }
  ? C extends { "application/json": infer Json }
    ? Json
    : C[keyof C]
  : undefined;

/** Corps de la requête ; un envoi de fichiers passe un `FormData`. */
export type ApiRequestBody<P extends ApiPath, M extends HttpMethod> = RequestContent<
  Operation<P, M>
>;

type PathParams<O> = O extends { parameters: { path: infer Params } } ? Params : never;
type QueryParams<O> = O extends { parameters: { query?: infer Query } } ? Query : never;

export type ApiPathParams<P extends ApiPath, M extends HttpMethod> = PathParams<Operation<P, M>>;
export type ApiQuery<P extends ApiPath, M extends HttpMethod> = QueryParams<Operation<P, M>>;

type ExtraConfig = Omit<AxiosRequestConfig, "url" | "method" | "params" | "data" | "baseURL">;

type RequestOptions<P extends ApiPath, M extends HttpMethod> = ExtraConfig &
  ([ApiPathParams<P, M>] extends [never] ? { path?: never } : { path: ApiPathParams<P, M> }) &
  ([ApiQuery<P, M>] extends [never] ? { query?: never } : { query?: ApiQuery<P, M> });

/** Les options sont obligatoires seulement si le chemin a des paramètres (`{id}`). */
type OptionsArgs<P extends ApiPath, M extends HttpMethod> = [ApiPathParams<P, M>] extends [never]
  ? [options?: RequestOptions<P, M>]
  : [options: RequestOptions<P, M>];

/** Remplace les paramètres `{nom}` du chemin, encodés. */
export function buildPath(template: string, params: Record<string, unknown> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = params[name];
    if (typeof value !== "string" && typeof value !== "number") {
      throw new Error(`Paramètre de chemin manquant : ${name} (${template})`);
    }
    return encodeURIComponent(String(value));
  });
}

interface UntypedOptions extends ExtraConfig {
  path?: Record<string, unknown>;
  query?: unknown;
}

async function send<T>(
  method: HttpMethod,
  template: string,
  options: UntypedOptions | undefined,
  body?: unknown,
): Promise<T> {
  const { path, query, ...config } = options ?? {};
  const response = await api.request<T>({
    ...config,
    method,
    url: buildPath(template, path),
    params: query,
    data: body,
  });
  return response.data;
}

export function apiGet<P extends PathsFor<"get">>(
  path: P,
  ...[options]: OptionsArgs<P, "get">
): Promise<ApiResponse<P, "get">> {
  return send("get", path, options as UntypedOptions | undefined);
}

export function apiDelete<P extends PathsFor<"delete">>(
  path: P,
  ...[options]: OptionsArgs<P, "delete">
): Promise<ApiResponse<P, "delete">> {
  return send("delete", path, options as UntypedOptions | undefined);
}

export function apiPost<P extends PathsFor<"post">>(
  path: P,
  body: ApiRequestBody<P, "post"> | FormData,
  ...[options]: OptionsArgs<P, "post">
): Promise<ApiResponse<P, "post">> {
  return send("post", path, options as UntypedOptions | undefined, body);
}

export function apiPut<P extends PathsFor<"put">>(
  path: P,
  body: ApiRequestBody<P, "put"> | FormData,
  ...[options]: OptionsArgs<P, "put">
): Promise<ApiResponse<P, "put">> {
  return send("put", path, options as UntypedOptions | undefined, body);
}

export function apiPatch<P extends PathsFor<"patch">>(
  path: P,
  body: ApiRequestBody<P, "patch"> | FormData,
  ...[options]: OptionsArgs<P, "patch">
): Promise<ApiResponse<P, "patch">> {
  return send("patch", path, options as UntypedOptions | undefined, body);
}
