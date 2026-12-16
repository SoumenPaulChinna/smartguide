import jwt from "jsonwebtoken";
import { config } from "./config";

export const sign = (id: string) => jwt.sign({ id }, config.JWT_SECRET, { expiresIn: "7d" });

type UserLike = { _id: unknown; name: string; email: string; classLevel: number; avatar?: string | null };

// The only user fields ever sent to the browser. Never includes the password hash.
export const publicUser = (u: UserLike) =>
  ({ id: String(u._id), name: u.name, email: u.email, classLevel: u.classLevel, avatar: u.avatar || "fox" });
