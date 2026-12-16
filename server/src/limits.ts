import rateLimit from "express-rate-limit";

export const aiLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  message: { error: "Too many requests. Wait a minute and try again" },
});
