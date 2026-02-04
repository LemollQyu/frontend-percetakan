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
  // Di browser pakai proxy Next.js (same-origin) supaya tidak kena CORS
  if (typeof window !== "undefined") {
    return "";
  }
  return process.env.NEXT_PUBLIC_API_JASA_URL ?? "http://localhost:8081";
};

/** URL untuk fetch API Jasa (pakai proxy /api/jasa di browser) */
export function getJasaFetchUrl(path: string): string {
  const base = getJasaBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (base === "") {
    return `/api/jasa${normalizedPath}`;
  }
  return `${base}${normalizedPath}`;
}

/** Base URL untuk service User (usermc-percetakan) - port 8080 */
export const API_USER_BASE = getUserBaseUrl();

/** Base URL untuk service Jasa (server-side); di browser pakai proxy /api/jasa */
export const API_JASA_BASE = typeof window === "undefined"
  ? (process.env.NEXT_PUBLIC_API_JASA_URL ?? "http://localhost:8081")
  : "";

export type ApiOptions = RequestInit & {
  token?: string;
};

/**
 * Fetch ke API User (login, register, session, dll)
 * Error yang dilempar punya property .status (kode HTTP) untuk penanganan 401 dll.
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
    const e = new Error((err as { error_message?: string }).error_message ?? "Request failed") as Error & { status?: number };
    e.status = res.status;
    throw e;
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
  const url = getJasaFetchUrl(path);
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
