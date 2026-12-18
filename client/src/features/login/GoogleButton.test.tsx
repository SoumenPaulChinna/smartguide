import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, test, vi } from "vitest";
import { loadSession } from "../../api";
import { SessionProvider } from "../../session";
import { fakeApi, rahim } from "../../test/fakeApi";
import GoogleButton from "./GoogleButton";

const CLIENT_ID = "123-test.apps.googleusercontent.com";
const googleOn = { "GET /api/auth/google/config": { body: { enabled: true, clientId: CLIENT_ID } } };

/** A fake Google Identity Services library. Call press(token) to act like the student chose an account. */
function fakeGoogleLibrary() {
  let callback: (r: { credential: string }) => void = () => {};
  const initialize = vi.fn((o: { callback: typeof callback }) => { callback = o.callback; });
  const renderButton = vi.fn((el: HTMLElement) => { el.innerHTML = "<button>Sign in with Google</button>"; });
  window.google = { accounts: { id: { initialize, renderButton } } };
  return { initialize, renderButton, press: (credential: string) => callback({ credential }) };
}

function show() {
  return render(
    <SessionProvider>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<GoogleButton />} />
          <Route path="/" element={<h1>Dashboard</h1>} />
        </Routes>
      </MemoryRouter>
    </SessionProvider>
  );
}

describe("Sign in with Google button", () => {
  test("TC-UI-19 is hidden when Google sign-in is not set up on the server", async () => {
    const f = fakeApi({ "GET /api/auth/google/config": { body: { enabled: false, clientId: null } } });
    const { container } = show();
    await waitFor(() => expect(f).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  test("TC-UI-20 is shown with OUR client id when it is set up", async () => {
    fakeApi(googleOn);
    const g = fakeGoogleLibrary();
    show();
    expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
    expect(g.initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: CLIENT_ID }));
  });

  test("TC-UI-21 a returning Google student is logged in and sent to the dashboard", async () => {
    const f = fakeApi({ ...googleOn, "POST /api/auth/google": { body: { token: "tok", user: rahim } } });
    const g = fakeGoogleLibrary();
    show();
    await screen.findByRole("button", { name: "Sign in with Google" });
    g.press("google-id-token");
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(loadSession()?.token).toBe("tok");
    const sent = f.mock.calls.find((c) => c[0] === "/api/auth/google")!;
    expect(JSON.parse(sent[1]!.body as string)).toEqual({ credential: "google-id-token" });
  });

  test("TC-UI-22 a new Google student chooses a class before the account is made", async () => {
    const f = fakeApi({
      ...googleOn,
      "POST /api/auth/google": (init) => JSON.parse(init!.body as string).classLevel
        ? { status: 201, body: { token: "new", user: { ...rahim, classLevel: 8 } } }
        : { body: { needsClass: true, name: "Karim Hasan", email: "karim@gmail.com" } },
    });
    const g = fakeGoogleLibrary();
    show();
    await screen.findByRole("button", { name: "Sign in with Google" });
    g.press("google-id-token");
    expect(await screen.findByText(/Welcome, Karim!/)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("8"));
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    const last = f.mock.calls.filter((c) => c[0] === "/api/auth/google").slice(-1)[0];
    expect(JSON.parse(last[1]!.body as string)).toEqual({ credential: "google-id-token", classLevel: "8" });
  });

  test("TC-UI-23 shows the error when Google sign-in is refused", async () => {
    fakeApi({ ...googleOn, "POST /api/auth/google": { status: 401, body: { error: "Your Google email is not verified" } } });
    const g = fakeGoogleLibrary();
    show();
    await screen.findByRole("button", { name: "Sign in with Google" });
    g.press("bad");
    expect(await screen.findByRole("alert")).toHaveTextContent("not verified");
    expect(loadSession()).toBeNull();
  });
});
