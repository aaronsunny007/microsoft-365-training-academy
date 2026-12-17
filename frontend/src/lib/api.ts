const BASE = import.meta.env.VITE_API_URL ?? "";

export interface FieldIssue { field: string; message: string }

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details: FieldIssue[] | null = null) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown, isForm = false): Promise<T> {
  const headers: Record<string, string> = { "X-Requested-With": "XMLHttpRequest" };
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, credentials: "include", headers, body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "network", "We could not reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const err = (data as { error?: { code: string; message: string; details: FieldIssue[] | null } } | null)?.error;
    if (res.status === 401 && !path.startsWith("/auth/login")) window.dispatchEvent(new Event("auth:expired"));
    throw new ApiError(res.status, err?.code ?? "error", err?.message ?? "Something went wrong. Please try again.", err?.details ?? null);
  }
  return data as T;
}

function safeJson(t: string): unknown {
  try { return JSON.parse(t); } catch { return null; }
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: <T = void>(path: string) => request<T>("DELETE", path),
  upload: <T>(path: string, form: FormData) => request<T>("POST", path, form, true),
};

/** Download a file through the authenticated API (used for CSV and resources). */
export async function download(path: string, fallbackName: string): Promise<void> {
  const res = await fetch(`${BASE}/api${path}`, { credentials: "include", headers: { "X-Requested-With": "XMLHttpRequest" } });
  if (!res.ok) throw new ApiError(res.status, "download", res.status === 403 ? "You do not have access to this file." : "The file could not be downloaded.");
  const name = /filename="?([^";]+)"?/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong.");
