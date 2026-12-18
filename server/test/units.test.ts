// Unit tests: small pieces of server logic, tested on their own (no database, no HTTP server).
import assert from "node:assert/strict";
import { describe, test } from "node:test";

process.env.NODE_ENV = "test";
process.env.MONGO_URI ??= "mongodb://127.0.0.1:1/smartguide";
process.env.JWT_SECRET ??= "unit-test-secret-1234";

describe("utils", () => {
  test("TC-UNIT-01 publicUser never exposes the password hash or Google id", async () => {
    const { publicUser } = await import("../src/utils");
    const u = publicUser({ _id: "abc", name: "Rahim", email: "r@x.com", classLevel: 6, avatar: null, passwordHash: "$2a$secret", googleId: "g-1" } as any);
    assert.deepEqual(u, { id: "abc", name: "Rahim", email: "r@x.com", classLevel: 6, avatar: "fox" });
  });

  test("TC-UNIT-02 sign() makes a token that expires in 7 days", async () => {
    const jwt = (await import("jsonwebtoken")).default;
    const { sign } = await import("../src/utils");
    const p = jwt.verify(sign("user-1"), process.env.JWT_SECRET!) as { id: string; iat: number; exp: number };
    assert.equal(p.id, "user-1");
    assert.equal(p.exp - p.iat, 7 * 24 * 3600);
  });
});

describe("auth middleware", () => {
  async function run(header?: string) {
    const { auth } = await import("../src/middleware");
    let status = 200, body: any = null, nextCalled = false;
    const res: any = { locals: {}, status(s: number) { status = s; return this; }, json(b: unknown) { body = b; return this; } };
    auth({ headers: header ? { authorization: header } : {} } as any, res, () => { nextCalled = true; });
    return { status, body, nextCalled, uid: res.locals.uid };
  }

  test("TC-UNIT-03 no header: 401 'Please log in'", async () => {
    const r = await run();
    assert.equal(r.status, 401);
    assert.equal(r.nextCalled, false);
  });

  test("TC-UNIT-04 token signed with another secret: 401", async () => {
    const jwt = (await import("jsonwebtoken")).default;
    const r = await run(`Bearer ${jwt.sign({ id: "x" }, "some-other-secret-value")}`);
    assert.equal(r.status, 401);
  });

  test("TC-UNIT-05 expired token: 401", async () => {
    const jwt = (await import("jsonwebtoken")).default;
    const r = await run(`Bearer ${jwt.sign({ id: "x" }, process.env.JWT_SECRET!, { expiresIn: -10 })}`);
    assert.equal(r.status, 401);
  });

  test("TC-UNIT-06 valid token: passes on and remembers the user id", async () => {
    const { sign } = await import("../src/utils");
    const r = await run(`Bearer ${sign("user-42")}`);
    assert.equal(r.nextCalled, true);
    assert.equal(r.uid, "user-42");
  });
});

describe("settings", () => {
  test("TC-UNIT-07 Google sign-in is optional (empty by default)", async () => {
    const { loadConfig } = await import("../src/env");
    assert.equal(loadConfig({ MONGO_URI: "mongodb://127.0.0.1/x", JWT_SECRET: "a-long-enough-secret" }).GOOGLE_CLIENT_ID, "");
  });
});
