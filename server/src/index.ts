import mongoose from "mongoose";
import { createApp } from "./app";
import { config } from "./config";
import { applyDnsSettings, connectWithRetry } from "./db";
import { log } from "./logger";

applyDnsSettings(config.DNS_SERVERS);
const app = createApp();

const server = app.listen(config.PORT, () => {
  log.info(`API running on http://localhost:${config.PORT} (${config.NODE_ENV})`);
  if (!config.OPENAI_API_KEY) log.warn("OPENAI_API_KEY is empty: the line explainer and quiz maker will not work.");
});
server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    log.error(`Port ${config.PORT} is already in use.` + (config.PORT === 5000 ? " On a Mac this is usually AirPlay Receiver." : ""));
    log.error("Close the other server, or set another PORT in server/.env and the same port in client/.env (VITE_API_URL).");
  } else log.error(err);
  process.exit(1);
});

void connectWithRetry(config.MONGO_URI);

// Close cleanly on Ctrl+C or when a host stops the app.
let closing = false;
for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, async () => {
    if (closing) return;
    closing = true;
    log.info(`${sig} received, shutting down`);
    server.close();
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
}
