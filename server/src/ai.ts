import OpenAI from "openai";
import { z } from "zod";
import { config } from "./config";

let client: OpenAI | undefined;

export async function askJson<T>(system: string, user: string, schema: z.ZodType<T>): Promise<T> {
  if (!config.OPENAI_API_KEY) {
    throw Object.assign(new Error("OPENAI_API_KEY is not set on the server"), { status: 503 });
  }
  client ??= new OpenAI({ apiKey: config.OPENAI_API_KEY });
  const r = await client.chat.completions.create({
    model: config.OPENAI_MODEL,
    response_format: { type: "json_object" },
    temperature: 0.3,
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
  });
  try {
    return schema.parse(JSON.parse(r.choices[0].message.content || "{}"));
  } catch {
    throw Object.assign(new Error("The AI reply was not in the expected format. Please try again"), { status: 502 });
  }
}
