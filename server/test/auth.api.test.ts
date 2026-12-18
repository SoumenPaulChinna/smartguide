// Integration tests: accounts (register, log in, profile) through the real HTTP API and a real database.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { registerStudent, startTestApp, student, type TestApp } from "./helpers/testApp";

let app: TestApp;
before(async () => { app = await startTestApp(); });
after(async () => { await app.stop(); });
beforeEach(async () => { await app.reset(); });

describe("POST /auth/register", () => {
  test("TC-AUTH-01 creates an account and returns a token and the user", async () => {
    const r = await app.call("POST", "/auth/register", student);
    assert.equal(r.status, 201);
    assert.ok(r.body.token);
    assert.deepEqual(Object.keys(r.body.user).sort(), ["avatar", "classLevel", "email", "id", "name"]);
    assert.equal(r.body.user.email, "rahim@example.com");
  });

  test("TC-AUTH-02 stores the password as a bcrypt hash, never in plain text", async () => {
    await registerStudent(app);
    const { User } = await import("../src/models/user");
    const u = await User.findOne({ email: student.email }).lean();
    assert.ok(u?.passwordHash?.startsWith("$2"));
    assert.notEqual(u?.passwordHash, student.password);
  });

  test("TC-AUTH-03 email is trimmed and made lowercase", async () => {
    const r = await app.call("POST", "/auth/register", { ...student, email: "  Rahim@Example.COM " });
    assert.equal(r.body.user.email, "rahim@example.com");
  });

  test("TC-AUTH-04 refuses an email that is already registered (409)", async () => {
    await registerStudent(app);
    const r = await app.call("POST", "/auth/register", student);
    assert.equal(r.status, 409);
    assert.match(r.body.error, /already registered/);
  });

  const invalid: [string, Record<string, unknown>, RegExp][] = [
    ["a bad email", { email: "not-an-email" }, /valid email/],
    ["a short password", { password: "12345" }, /6 characters/],
    ["a class below 6", { classLevel: 5 }, /6/],
    ["a class above 10", { classLevel: 11 }, /10/],
    ["a one-letter name", { name: "R" }, /name/],
    ["an unknown avatar", { avatar: "dragon" }, /avatar|Invalid/i],
  ];
  for (const [what, change, msg] of invalid) {
    test(`TC-AUTH-05 rejects ${what} with 400 VALIDATION`, async () => {
      const r = await app.call("POST", "/auth/register", { ...student, ...change });
      assert.equal(r.status, 400);
      assert.equal(r.body.code, "VALIDATION");
      assert.match(r.body.error, msg);
    });
  }
});

describe("POST /auth/login", () => {
  test("TC-AUTH-06 logs in with the right email and password", async () => {
    await registerStudent(app);
    const r = await app.call("POST", "/auth/login", { email: "RAHIM@example.com", password: student.password });
    assert.equal(r.status, 200);
    assert.ok(r.body.token);
    assert.equal(r.body.user.name, student.name);
  });

  test("TC-AUTH-07 a wrong password gives 401 with the same message as an unknown email", async () => {
    await registerStudent(app);
    const wrong = await app.call("POST", "/auth/login", { email: student.email, password: "nope-nope" });
    const unknown = await app.call("POST", "/auth/login", { email: "nobody@example.com", password: "nope-nope" });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error, unknown.body.error); // does not reveal which emails exist
  });
});

describe("profile (/me)", () => {
  test("TC-AUTH-08 needs a token", async () => {
    const r = await app.call("GET", "/me");
    assert.equal(r.status, 401);
  });

  test("TC-AUTH-09 refuses a fake or broken token", async () => {
    const r = await app.call("GET", "/me", undefined, "abc.def.ghi");
    assert.equal(r.status, 401);
    assert.match(r.body.error, /expired|log in/i);
  });

  test("TC-AUTH-10 returns the logged-in student without the password hash", async () => {
    const { token } = await registerStudent(app);
    const r = await app.call("GET", "/me", undefined, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.email, student.email);
    assert.equal(r.body.passwordHash, undefined);
  });

  test("TC-AUTH-11 changes the avatar, and only to a known one", async () => {
    const { token } = await registerStudent(app);
    const ok = await app.call("POST", "/me/avatar", { avatar: "panda" }, token);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.avatar, "panda");
    const bad = await app.call("POST", "/me/avatar", { avatar: "dragon" }, token);
    assert.equal(bad.status, 400);
  });
});
