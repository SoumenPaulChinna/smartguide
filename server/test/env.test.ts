import assert from "node:assert/strict";
import { test } from "node:test";
import { loadConfig } from "../src/env";

const base = { MONGO_URI: "mongodb://127.0.0.1:27017/smartguide", JWT_SECRET: "a-long-enough-secret" };

test("uses safe defaults (port 5050, not the macOS AirPlay port)", () => {
  const c = loadConfig(base);
  assert.equal(c.PORT, 5050);
  assert.equal(c.OPENAI_MODEL, "gpt-4o-mini");
});

test("rejects a missing or wrong MONGO_URI", () => {
  assert.throws(() => loadConfig({ JWT_SECRET: base.JWT_SECRET }), /MONGO_URI/);
  assert.throws(() => loadConfig({ ...base, MONGO_URI: "cluster0.mongodb.net" }), /must start with mongodb/);
});

test("rejects a short JWT_SECRET", () => {
  assert.throws(() => loadConfig({ ...base, JWT_SECRET: "short" }), /JWT_SECRET/);
});
