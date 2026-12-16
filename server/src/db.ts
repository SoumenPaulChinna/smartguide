import dns from "dns";
import mongoose from "mongoose";
import { explainMongoError, maskUri } from "./dbErrors";
import { log } from "./logger";

// Fail fast instead of hanging: queries made while the database is down return an error at once.
mongoose.set("bufferCommands", false);
mongoose.set("strictQuery", true);

export type DbState = "connecting" | "connected" | "disconnected";
let lastError: { cause: string; fix: string } | null = null;

export function dbStatus(): { state: DbState; error: typeof lastError } {
  const s = mongoose.connection.readyState; // 0 down, 1 up, 2 connecting, 3 closing
  return { state: s === 1 ? "connected" : s === 2 ? "connecting" : "disconnected", error: s === 1 ? null : lastError };
}

export function applyDnsSettings(servers: string) {
  // Node 17+ prefers IPv6 for "localhost". Many Macs run MongoDB on IPv4 only, so prefer IPv4.
  dns.setDefaultResultOrder("ipv4first");
  const list = servers.split(",").map((s) => s.trim()).filter(Boolean);
  if (list.length) { dns.setServers(list); log.info(`Using DNS servers ${list.join(", ")} for database lookups`); }
}

const options: mongoose.ConnectOptions = {
  serverSelectionTimeoutMS: 10_000, // how long to wait for the database before giving up
  connectTimeoutMS: 10_000,
  family: 4, // IPv4 only: fixes common macOS "connection refused" on ::1
  maxPoolSize: 10,
};

// Connects, and keeps retrying in the background (5 s, 10 s, … up to 60 s) so the server stays up and reports the problem.
export async function connectWithRetry(uri: string, attempt = 1): Promise<void> {
  log.info(`Connecting to MongoDB ${maskUri(uri)} (attempt ${attempt})`);
  try {
    await mongoose.connect(uri, options);
    lastError = null;
    log.info(`MongoDB connected: database "${mongoose.connection.name}"`);
  } catch (err) {
    lastError = explainMongoError(err, uri);
    log.error(`MongoDB connection failed.\n    Cause: ${lastError.cause}\n    Fix:   ${lastError.fix}`);
    const wait = Math.min(60, 5 * attempt);
    log.warn(`Retrying in ${wait} s. The API answers with "database unavailable" until then.`);
    setTimeout(() => void connectWithRetry(uri, attempt + 1), wait * 1000).unref();
  }
}

mongoose.connection.on("disconnected", () => log.warn("MongoDB disconnected"));
mongoose.connection.on("reconnected", () => { lastError = null; log.info("MongoDB reconnected"); });
