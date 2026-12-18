// A tiny stand-in for the OpenAI API, so AI features can be tested offline, for free,
// and with answers that are the same every time.
import http from "node:http";
import type { AddressInfo } from "node:net";

export type FakeOpenAI = {
  baseUrl: string;
  /** What the "AI" answers next: an object (sent as JSON text) or raw text. */
  reply: (content: unknown) => void;
  /** The user messages the server sent to the AI, oldest first. */
  prompts: string[];
  stop: () => Promise<void>;
};

export async function startFakeOpenAI(): Promise<FakeOpenAI> {
  let content = "{}";
  const prompts: string[] = [];
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const msgs = (JSON.parse(body || "{}").messages ?? []) as { role: string; content: string }[];
      prompts.push(msgs.find((m) => m.role === "user")?.content ?? "");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        id: "chatcmpl-test", object: "chat.completion", created: 0, model: "gpt-4o-mini",
        choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content } }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }));
    });
  });
  server.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  return {
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`,
    reply: (c) => { content = typeof c === "string" ? c : JSON.stringify(c); },
    prompts,
    stop: () => new Promise((r) => server.close(() => r())),
  };
}
