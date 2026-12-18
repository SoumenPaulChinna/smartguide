import { describe, expect, test, vi } from "vitest";
import { api, ApiError, checkHealth, loadSession, saveSession, setUnauthorizedHandler } from "./api";
import { fakeApi, rahim } from "./test/fakeApi";

describe("session storage", () => {
  test("TC-UI-07 saves, loads and clears the session", () => {
    expect(loadSession()).toBeNull();
    saveSession({ token: "t1", user: rahim });
    expect(loadSession()).toEqual({ token: "t1", user: rahim });
    saveSession(null);
    expect(loadSession()).toBeNull();
  });

  test("TC-UI-08 a broken saved value does not crash the app", () => {
    localStorage.setItem("sg_session", "{not json");
    expect(loadSession()).toBeNull();
  });
});

describe("api()", () => {
  test("TC-UI-09 sends the token and JSON body", async () => {
    saveSession({ token: "tok-123", user: rahim });
    const f = fakeApi({ "POST /api/me/avatar": { body: rahim } });
    await api("/me/avatar", { avatar: "fox" });
    const init = f.mock.calls[0][1]!;
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok-123");
    expect(init.body).toBe(JSON.stringify({ avatar: "fox" }));
  });

  test("TC-UI-10 turns a server error into an ApiError with the server's message and code", async () => {
    fakeApi({ "POST /api/auth/login": { status: 401, body: { error: "Wrong email or password", code: "REQUEST_ERROR" } } });
    const e = await api("/auth/login", {}).catch((x) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect(e).toMatchObject({ message: "Wrong email or password", status: 401, code: "REQUEST_ERROR" });
  });

  test("TC-UI-11 explains clearly when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(api("/me")).rejects.toMatchObject({ code: "OFFLINE" });
  });

  test("TC-UI-12 an expired token logs the student out", async () => {
    saveSession({ token: "old", user: rahim });
    const onExpired = vi.fn();
    setUnauthorizedHandler(onExpired);
    fakeApi({ "GET /api/me": { status: 401, body: { error: "Your session expired" } } });
    await api("/me").catch(() => {});
    expect(onExpired).toHaveBeenCalledOnce();
  });

  test("TC-UI-13 a wrong password on the login form does NOT count as an expired session", async () => {
    saveSession({ token: "old", user: rahim });
    const onExpired = vi.fn();
    setUnauthorizedHandler(onExpired);
    fakeApi({ "POST /api/auth/login": { status: 401, body: { error: "Wrong email or password" } } });
    await api("/auth/login", {}).catch(() => {});
    expect(onExpired).not.toHaveBeenCalled();
  });
});

describe("checkHealth()", () => {
  test("TC-UI-14 reports 'offline' when the proxy cannot reach the server", async () => {
    fakeApi({ "GET /api/health": { status: 502, body: {} } });
    expect(await checkHealth()).toBe("offline");
  });
});
