import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, test } from "vitest";
import { loadSession } from "../../api";
import { SessionProvider } from "../../session";
import { fakeApi, rahim } from "../../test/fakeApi";
import LoginPage from "./LoginPage";

function show() {
  return render(
    <SessionProvider>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<h1>Dashboard</h1>} />
        </Routes>
      </MemoryRouter>
    </SessionProvider>
  );
}
const googleOff = { "GET /api/auth/google/config": { body: { enabled: false, clientId: null } } };

describe("Login page", () => {
  test("TC-UI-15 shows the email and password fields and a link to sign up", () => {
    fakeApi(googleOff);
    show();
    expect(screen.getByLabelText("Email")).toBeRequired();
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/register");
  });

  test("TC-UI-16 a wrong password shows the server's message and stays on the page", async () => {
    fakeApi({ ...googleOff, "POST /api/auth/login": { status: 401, body: { error: "Wrong email or password" } } });
    show();
    await userEvent.type(screen.getByLabelText("Email"), "rahim@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "wrong-pass");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password");
    expect(loadSession()).toBeNull();
  });

  test("TC-UI-17 the right password saves the session and opens the dashboard", async () => {
    const f = fakeApi({ ...googleOff, "POST /api/auth/login": { body: { token: "tok", user: rahim } } });
    show();
    await userEvent.type(screen.getByLabelText("Email"), "rahim@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(loadSession()?.user.email).toBe("rahim@example.com");
    const login = f.mock.calls.find((c) => c[0] === "/api/auth/login")!;
    expect(JSON.parse(login[1]!.body as string)).toEqual({ email: "rahim@example.com", password: "secret123" });
  });

  test("TC-UI-18 a logged-in student is sent straight to the dashboard", () => {
    fakeApi(googleOff);
    localStorage.setItem("sg_session", JSON.stringify({ token: "t", user: rahim }));
    show();
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });
});
