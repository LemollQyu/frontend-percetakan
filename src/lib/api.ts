/**
 * API setup - base URL dan client untuk panggil backend
 */

const getUserBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    return process.env.NEXT_PUBLIC_API_USER_URL ?? "http://localhost:8080";
  }
  return process.env.NEXT_PUBLIC_API_USER_URL ?? "http://localhost:8080";
};

const getJasaBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    return process.env.NEXT_PUBLIC_API_JASA_URL ?? "http://localhost:8081";
  }
  return process.env.NEXT_PUBLIC_API_JASA_URL ?? "http://localhost:8081";
};

/** Base URL untuk service User (usermc-percetakan) - port 8080 */
export const API_USER_BASE = getUserBaseUrl();

/** Base URL untuk service Jasa (jasamc-percetakan) - port 8081 */
export const API_JASA_BASE = getJasaBaseUrl();

export type ApiOptions = RequestInit & {
  token?: string;
};

/**
 * Fetch ke API User (login, register, session, dll)
 */
export async function apiUser<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const { token, ...init } = options;
  const url = `${API_USER_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error_message: res.statusText }));
    throw new Error((err as { error_message?: string }).error_message ?? "Request failed");
  }
  return res.json() as Promise<T>;
}

/**
 * Fetch ke API Jasa (kategori, layanan, dll)
 */
export async function apiJasa<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const { token, ...init } = options;
  const url = `${API_JASA_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error_message: res.statusText }));
    throw new Error((err as { error_message?: string }).error_message ?? "Request failed");
  }
  return res.json() as Promise<T>;
}
