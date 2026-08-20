import { secureStorage, STORAGE_KEYS } from "./secureStorage";

const BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:4000";

export type FieldErrors = Record<string, string>;

export class ApiRequestError extends Error {
  code?: string;
  fields?: FieldErrors;
  status: number;

  constructor(message: string, status: number, code?: string, fields?: FieldErrors) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

let onUnauthorized: (() => void) | null = null;
export function setOnUnauthorized(cb: () => void) {
  onUnauthorized = cb;
}

interface RequestOptions extends RequestInit {
  auth?: boolean; // 기본 true — 토큰 자동 첨부
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (auth) {
    const token = await secureStorage.getItem(STORAGE_KEYS.token);
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...rest, headers: finalHeaders });

  let body: any = null;
  try {
    body = await res.json();
  } catch {
    // 바디 없는 응답 (예: 204)
  }

  if (!res.ok) {
    const isAuthRoute = path.startsWith("/auth");
    if (res.status === 401 && auth && !isAuthRoute && onUnauthorized) {
      onUnauthorized();
    }
    const message = body?.error?.message || "요청 처리 중 문제가 발생했어요.";
    throw new ApiRequestError(message, res.status, body?.error?.code, body?.error?.fields);
  }

  return body as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, data?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "POST", body: data ? JSON.stringify(data) : undefined }),
  patch: <T>(path: string, data?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PATCH", body: data ? JSON.stringify(data) : undefined }),
  put: <T>(path: string, data?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PUT", body: data ? JSON.stringify(data) : undefined }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "DELETE" }),
};
