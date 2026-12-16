export type User = { id: string; name: string; email: string; classLevel: number; avatar?: string };
export type Session = { token: string; user: User };

const KEY = "sg_session";
export const loadSession = (): Session | null => {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
};
export const saveSession = (s: Session | null) =>
  s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY);

/** An error from the API, with the server's error code (for example DB_UNAVAILABLE). */
export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}

// Called when the session has expired, so the app can send the student back to the login page.
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const token = loadSession()?.token;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let res: Response;
  try {
    res = await fetch("/api" + path, { ...init, headers });
  } catch {
    throw new ApiError("Cannot reach the server. Check that the server is running (npm run dev in the server folder).", 0, "OFFLINE");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && !path.startsWith("/auth/")) onUnauthorized();
  if (!res.ok) {
    const fallback = res.status === 502 || res.status === 504 ? "The server is not running or not reachable." : "Something went wrong. Please try again.";
    throw new ApiError(data.error || fallback, res.status, data.code);
  }
  return data as T;
}

export const api = <T>(path: string, body?: unknown) =>
  request<T>(path, body === undefined ? { method: "GET" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// Upload a file (multipart form). Do not set Content-Type: the browser adds it.
export const apiUpload = <T>(path: string, form: FormData) => request<T>(path, { method: "POST", body: form });

export type Health = { ok: boolean; database: { state: string; error: { cause: string; fix: string } | null } };
export async function checkHealth(): Promise<Health | "offline"> {
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    if (r.status === 502 || r.status === 504) return "offline"; // the Vite proxy could not reach the server
    return await r.json();
  } catch { return "offline"; }
}
