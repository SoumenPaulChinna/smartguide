import { Router } from "express";
import { z } from "zod";
import { AVATARS } from "../avatars";
import { auth, wrap } from "../middleware";
import { User } from "../models/user";
import { publicUser } from "../utils";

const router = Router();

router.get("/me", auth, wrap(async (_req, res) => {
  const u = await User.findById(res.locals.uid);
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

// The student picks a new avatar.
router.post("/me/avatar", auth, wrap(async (req, res) => {
  const { avatar } = z.object({ avatar: z.enum(AVATARS) }).parse(req.body);
  const u = await User.findByIdAndUpdate(res.locals.uid, { avatar }, { new: true });
  if (!u) return res.status(404).json({ error: "Account not found" });
  res.json(publicUser(u));
}));

export default router;
