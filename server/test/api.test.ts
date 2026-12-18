import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

// The database is NOT connected in these tests, on purpose: the API must answer quickly and clearly.
process.env.NODE_ENV = "test";
process.env.MONGO_URI = "mongodb://127.0.0.1:1/smartguide";
process.env.JWT_SECRET = "test-secret-at-least-16";
let base = "";
let close: () => void;

before(async () => {
  const { createApp } = await import("../src/app");
  const server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => server.close();
});
after(() => close());

test("health reports the database as down with status 503", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 503);
  const body = await r.json();
  assert.equal(body.ok, false);
  assert.equal(body.database.state, "disconnected");
});

test("API calls fail fast with DB_UNAVAILABLE instead of hanging", async () => {
  const t = Date.now();
  const r = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "a@b.c", password: "x" }) });
  assert.equal(r.status, 503);
  assert.equal((await r.json()).code, "DB_UNAVAILABLE");
  assert.ok(Date.now() - t < 1000);
});

test("security headers are set", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-powered-by"), null);
});
