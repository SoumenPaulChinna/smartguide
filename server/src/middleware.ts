import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "./config";

export function auth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return res.status(401).json({ error: "Please log in" });
  try {
    res.locals.uid = (jwt.verify(h.slice(7), config.JWT_SECRET) as { id: string }).id;
    next();
  } catch {
    res.status(401).json({ error: "Your session expired. Please log in again" });
  }
}

export const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);
