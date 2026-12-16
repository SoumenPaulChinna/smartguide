import { loadConfig } from "./env";

export type { Config } from "./env";
export { loadConfig };

export const config = loadConfig();
export const allowedOrigins = config.CLIENT_URL.split(",").map((s) => s.trim()).filter(Boolean);
