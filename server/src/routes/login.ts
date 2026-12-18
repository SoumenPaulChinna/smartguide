import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { wrap } from "../middleware";
import { User } from "../models/user";
import { publicUser, sign } from "../utils";

const router = Router();

router.post("/auth/login", wrap(async (req, res) => {
  const b = z.object({ email: z.string().trim().toLowerCase(), password: z.string() }).parse(req.body);
  const u = await User.findOne({ email: b.email });
  if (u && !u.passwordHash) {
    return res.status(401).json({ error: "This account uses Google. Press \"Sign in with Google\"", code: "USE_GOOGLE" });
  }
  if (!u || !(await bcrypt.compare(b.password, u.passwordHash!))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json({ token: sign(u.id), user: publicUser(u) });
}));

export default router;
