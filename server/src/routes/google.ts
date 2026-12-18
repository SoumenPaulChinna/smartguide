import { Router } from "express";
import { z } from "zod";
import { AVATARS } from "../avatars";
import { config } from "../config";
import { verifyGoogleToken } from "../google";
import { wrap } from "../middleware";
import { User } from "../models/user";
import { publicUser, sign } from "../utils";

const router = Router();

// The website asks for the client id, so it only has to be set once (in server/.env).
router.get("/auth/google/config", (_req, res) => {
  res.json({ enabled: Boolean(config.GOOGLE_CLIENT_ID), clientId: config.GOOGLE_CLIENT_ID || null });
});

// Sign in (or sign up) with a Google account. Federated identity: Google proves who the student is.
router.post("/auth/google", wrap(async (req, res) => {
  const b = z.object({
    credential: z.string().min(10, "Missing Google credential"),
    classLevel: z.coerce.number().int().min(6).max(10).optional(),
    avatar: z.enum(AVATARS).optional(),
  }).parse(req.body);

  const g = await verifyGoogleToken(b.credential);
  if (!g.emailVerified) return res.status(401).json({ error: "Your Google email is not verified" });

  // 1. Seen this Google account before. 2. Same email registered with a password: link the two.
  let u = await User.findOne({ googleId: g.googleId });
  if (!u) {
    u = await User.findOne({ email: g.email });
    if (u) { u.googleId = g.googleId; await u.save(); }
  }
  // 3. A new student: Google does not know their class, so ask for it first.
  if (!u) {
    if (!b.classLevel) return res.json({ needsClass: true, name: g.name, email: g.email });
    u = await User.create({ name: g.name, email: g.email, googleId: g.googleId, classLevel: b.classLevel, avatar: b.avatar ?? "fox" });
    return res.status(201).json({ token: sign(u.id), user: publicUser(u) });
  }
  res.json({ token: sign(u.id), user: publicUser(u) });
}));

export default router;
