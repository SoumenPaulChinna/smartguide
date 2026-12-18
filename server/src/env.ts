import "dotenv/config";
import { z } from "zod";

// All settings come from server/.env. They are checked once at start-up so mistakes show a clear message.
const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // 5050, not 5000: on macOS 12+ the AirPlay Receiver already listens on port 5000.
  PORT: z.coerce.number().int().min(1).max(65535).default(5050),
  MONGO_URI: z.string().trim().min(1, "MONGO_URI is empty").refine((v) => /^mongodb(\+srv)?:\/\//.test(v), "MONGO_URI must start with mongodb:// or mongodb+srv://"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  OPENAI_API_KEY: z.string().optional().default(""),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  // Optional. OAuth client id from Google Cloud Console, for "Sign in with Google".
  GOOGLE_CLIENT_ID: z.string().trim().optional().default(""),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  // Optional, comma separated, e.g. "8.8.8.8,1.1.1.1". Fixes "querySrv ECONNREFUSED" on some Macs and networks.
  DNS_SERVERS: z.string().optional().default(""),
});

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const r = schema.safeParse(env);
  if (!r.success) {
    const lines = r.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid settings in server/.env:\n${lines.join("\n")}\nCopy server/.env.example to server/.env and fill it in. Run "npm run doctor" for help.`);
  }
  return r.data;
}
