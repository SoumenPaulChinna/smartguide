import { vi } from "vitest";

type Reply = { status?: number; body: unknown } | ((init: RequestInit | undefined) => { status?: number; body: unknown });

/** Replaces fetch with fake server answers, keyed by "METHOD /path". Returns the mock to inspect calls. */
export function fakeApi(routes: Record<string, Reply>) {
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`;
    const r = routes[key];
    if (!r) return new Response(JSON.stringify({ error: `no fake for ${key}` }), { status: 404 });
    const { status = 200, body } = typeof r === "function" ? r(init) : r;
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

export const rahim = { id: "u1", name: "Rahim Uddin", email: "rahim@example.com", classLevel: 6, avatar: "fox" };
