import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { allowedOrigins } from "./config";
import { dbStatus } from "./db";
import { log } from "./logger";
import { router } from "./routes";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Basic security headers (a small, dependency-free subset of what "helmet" sets).
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  app.use(cors({ origin: allowedOrigins }));
  app.use(express.json({ limit: "100kb" }));

  // Request log: method, path, status and time taken.
  app.use((req, res, next) => {
    const t = Date.now();
    res.on("finish", () => { if (req.path !== "/api/health") log.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - t}ms`); });
    next();
  });

  // Health check: used by the website banner, by "npm run doctor" and by hosting platforms.
  app.get("/api/health", (_req, res) => {
    const db = dbStatus();
    res.status(db.state === "connected" ? 200 : 503).json({ ok: db.state === "connected", uptime: Math.round(process.uptime()), database: db });
  });

  // Every other API call needs the database. Answer at once with a clear message instead of hanging.
  app.use("/api", (_req, res, next) => {
    const db = dbStatus();
    if (db.state === "connected") return next();
    res.status(503).json({ error: "The database is not connected yet, so this cannot be saved. Please try again in a moment.", code: "DB_UNAVAILABLE" });
  });

  app.use("/api", router);
  app.use("/api", (_req, res) => res.status(404).json({ error: "Unknown API address", code: "NOT_FOUND" }));

  // Central error handler: validation errors are shown to the user, anything unexpected is logged.
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) return res.status(400).json({ error: err.issues[0].message, code: "VALIDATION" });
    if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "The request body is not valid JSON", code: "BAD_JSON" });
    if (err?.name === "MongoServerSelectionError" || err?.name === "MongoNotConnectedError")
      return res.status(503).json({ error: "The database is not reachable right now. Please try again.", code: "DB_UNAVAILABLE" });
    const status = err?.status || 500;
    if (status >= 500) log.error(`${req.method} ${req.originalUrl}`, err);
    res.status(status).json({ error: err?.status ? err.message : "Something went wrong on the server", code: status >= 500 ? "SERVER_ERROR" : "REQUEST_ERROR" });
  });
  return app;
}
