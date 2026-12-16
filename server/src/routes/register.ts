import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { AVATARS } from "../avatars";
import { wrap } from "../middleware";
import { User } from "../models/user";
import { publicUser, sign } from "../utils";

const router = Router();

router.post("/auth/register", wrap(async (req, res) => {
  const b = z.object({
    name: z.string().trim().min(2, "Enter your name"),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    password: z.string().min(6, "Password needs at least 6 characters"),
    classLevel: z.coerce.number().int().min(6).max(10),
    avatar: z.enum(AVATARS).default("fox"),
  }).parse(req.body);
  if (await User.exists({ email: b.email })) return res.status(409).json({ error: "This email is already registered" });
  const u = await User.create({ ...b, passwordHash: await bcrypt.hash(b.password, 10) });
  res.status(201).json({ token: sign(u.id), user: publicUser(u) });
}));

export default router;
