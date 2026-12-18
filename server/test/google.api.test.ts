// Integration tests: "Sign in with Google" (federated identity).
// Google itself is replaced by a fake verifier, so the tests run offline and are repeatable.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import type { GoogleProfile } from "../src/google";
import { registerStudent, startTestApp, student, type TestApp } from "./helpers/testApp";

let app: TestApp;
let setGoogleVerifier: (fn?: (t: string) => Promise<GoogleProfile>) => void;

// Fake Google: the "token" is just a key into this table.
const accounts: Record<string, GoogleProfile> = {
  "token-karim": { googleId: "g-111", email: "karim@gmail.com", name: "Karim Hasan", emailVerified: true },
  "token-rahim": { googleId: "g-222", email: "rahim@example.com", name: "Rahim Uddin", emailVerified: true },
  "token-unverified": { googleId: "g-333", email: "x@gmail.com", name: "X", emailVerified: false },
};
const fakeGoogle = async (t: string) => {
  const p = accounts[t];
  if (!p) throw Object.assign(new Error("Google sign-in failed. Please try again"), { status: 401 });
  return p;
};

before(async () => {
  app = await startTestApp();
  ({ setGoogleVerifier } = await import("../src/google"));
  setGoogleVerifier(fakeGoogle);
});
after(async () => { setGoogleVerifier(); await app.stop(); });
beforeEach(async () => { await app.reset(); });

describe("GET /auth/google/config", () => {
  test("TC-GOOG-01 reports Google sign-in as off when GOOGLE_CLIENT_ID is empty", async () => {
    const r = await app.call("GET", "/auth/google/config");
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { enabled: false, clientId: null });
  });
});

describe("POST /auth/google", () => {
  test("TC-GOOG-02 a new Google student is asked for their class first", async () => {
    const r = await app.call("POST", "/auth/google", { credential: "token-karim" });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { needsClass: true, name: "Karim Hasan", email: "karim@gmail.com" });
    const { User } = await import("../src/models/user");
    assert.equal(await User.countDocuments(), 0, "no account is made before the class is chosen");
  });

  test("TC-GOOG-03 with a class, a new account is created (no password)", async () => {
    const r = await app.call("POST", "/auth/google", { credential: "token-karim", classLevel: 8 });
    assert.equal(r.status, 201);
    assert.ok(r.body.token);
    assert.equal(r.body.user.classLevel, 8);
    assert.equal(r.body.user.name, "Karim Hasan");
    const { User } = await import("../src/models/user");
    const u = await User.findOne({ email: "karim@gmail.com" }).lean();
    assert.equal(u?.googleId, "g-111");
    assert.equal(u?.passwordHash, undefined);
  });

  test("TC-GOOG-04 signing in again returns the same account", async () => {
    const first = await app.call("POST", "/auth/google", { credential: "token-karim", classLevel: 8 });
    const again = await app.call("POST", "/auth/google", { credential: "token-karim" });
    assert.equal(again.status, 200);
    assert.equal(again.body.user.id, first.body.user.id);
  });

  test("TC-GOOG-05 links Google to an existing password account with the same email", async () => {
    const reg = await registerStudent(app);
    const r = await app.call("POST", "/auth/google", { credential: "token-rahim" });
    assert.equal(r.status, 200);
    assert.equal(r.body.user.id, reg.user.id);
    // The old password still works too.
    const pw = await app.call("POST", "/auth/login", { email: student.email, password: student.password });
    assert.equal(pw.status, 200);
  });

  test("TC-GOOG-06 the token from Google sign-in opens protected pages", async () => {
    const r = await app.call("POST", "/auth/google", { credential: "token-karim", classLevel: 7 });
    const me = await app.call("GET", "/me", undefined, r.body.token);
    assert.equal(me.status, 200);
    assert.equal(me.body.email, "karim@gmail.com");
  });

  test("TC-GOOG-07 refuses an invalid Google token (401)", async () => {
    const r = await app.call("POST", "/auth/google", { credential: "forged-token-123" });
    assert.equal(r.status, 401);
  });

  test("TC-GOOG-08 refuses a Google account whose email is not verified", async () => {
    const r = await app.call("POST", "/auth/google", { credential: "token-unverified", classLevel: 6 });
    assert.equal(r.status, 401);
    assert.match(r.body.error, /not verified/);
  });

  test("TC-GOOG-09 rejects a missing credential or a wrong class", async () => {
    assert.equal((await app.call("POST", "/auth/google", {})).status, 400);
    assert.equal((await app.call("POST", "/auth/google", { credential: "token-karim", classLevel: 12 })).status, 400);
  });

  test("TC-GOOG-10 a Google-only account cannot log in with a password", async () => {
    await app.call("POST", "/auth/google", { credential: "token-karim", classLevel: 8 });
    const r = await app.call("POST", "/auth/login", { email: "karim@gmail.com", password: "anything" });
    assert.equal(r.status, 401);
    assert.equal(r.body.code, "USE_GOOGLE");
  });
});

describe("real Google verifier", () => {
  test("TC-GOOG-11 says Google is not set up when GOOGLE_CLIENT_ID is empty (503)", async () => {
    setGoogleVerifier(); // use the real one
    try {
      const r = await app.call("POST", "/auth/google", { credential: "some-real-looking-token" });
      assert.equal(r.status, 503);
      assert.match(r.body.error, /GOOGLE_CLIENT_ID/);
    } finally { setGoogleVerifier(fakeGoogle); }
  });
});
