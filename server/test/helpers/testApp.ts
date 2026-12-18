// Starts the real Express app against a throw-away in-memory MongoDB, so API tests
// are fast, repeatable and never touch the real database.
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

export type TestApp = {
  base: string;
  /** Calls the API like the website does. Returns the HTTP status and the JSON body. */
  call: (method: string, path: string, body?: unknown, token?: string) => Promise<{ status: number; body: any }>;
  /** Empties every collection (run before each test so tests do not affect each other). */
  reset: () => Promise<void>;
  stop: () => Promise<void>;
};

export type TestAppOptions = {
  /** Point the OpenAI library at a fake server (see helpers/fakeOpenAI.ts) instead of the real one. */
  openaiBaseUrl?: string;
};

export async function startTestApp(opts: TestAppOptions = {}): Promise<TestApp> {
  // TEST_MONGO_URI (for example mongodb://127.0.0.1:27017 in CI) uses a real server instead of the
  // in-memory one. Every test file gets its own database, because test files run at the same time.
  const shared = process.env.TEST_MONGO_URI?.replace(/\/+$/, "");
  const mongo = shared ? null : await MongoMemoryServer.create();
  const dbName = `smartguide-test-${process.pid}`;
  const uri = shared ? `${shared}/${dbName}` : mongo!.getUri(dbName);
  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET ??= "test-secret-at-least-16-characters";
  process.env.NODE_ENV = "test";
  process.env.OPENAI_API_KEY = opts.openaiBaseUrl ? "test-key" : "";
  if (opts.openaiBaseUrl) process.env.OPENAI_BASE_URL = opts.openaiBaseUrl;
  process.env.GOOGLE_CLIENT_ID ??= "";

  await mongoose.connect(uri);
  const { createApp } = await import("../../src/app");
  const server: Server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  return {
    base,
    async call(method, path, body, token) {
      const headers: Record<string, string> = {};
      if (body !== undefined) headers["Content-Type"] = "application/json";
      if (token) headers.Authorization = `Bearer ${token}`;
      const r = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: r.status, body: await r.json().catch(() => null) };
    },
    async reset() {
      for (const c of Object.values(mongoose.connection.collections)) await c.deleteMany({});
    },
    async stop() {
      await new Promise((r) => server.close(r));
      if (shared) await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
      await mongo?.stop();
    },
  };
}

export const student = { name: "Rahim Uddin", email: "rahim@example.com", password: "secret123", classLevel: 6, avatar: "fox" };

/** Registers a student and returns their token. */
export async function registerStudent(app: TestApp, over: Partial<typeof student> = {}) {
  const r = await app.call("POST", "/auth/register", { ...student, ...over });
  if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body as { token: string; user: { id: string; email: string; classLevel: number } };
}
