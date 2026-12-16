import crypto from "crypto";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { explainSentence } from "../ai-explain";
import { aiLimit } from "../limits";
import { auth, wrap } from "../middleware";
import { ExplainedLine } from "../models/explained";
import { Explanation } from "../models/explanation";

const router = Router();

router.post("/explain", auth, aiLimit, wrap(async (req, res) => {
  const b = z.object({
    sentence: z.string().trim().min(3, "The sentence is too short").max(400, "The sentence is too long (400 characters at most)"),
    chapterId: z.string().optional(),
  }).parse(req.body);
  const hash = crypto.createHash("sha1").update(b.sentence.toLowerCase().replace(/\s+/g, " ")).digest("hex");
  let doc = await Explanation.findOne({ hash });
  if (!doc) doc = await Explanation.create({ hash, sentence: b.sentence, data: await explainSentence(b.sentence) });

  // Remember that this student explained this line (for progress and "continue reading").
  const now = new Date();
  const set: Record<string, unknown> = { lastAt: now };
  if (b.chapterId && mongoose.isValidObjectId(b.chapterId)) set.chapterId = b.chapterId;
  await ExplainedLine.updateOne({ userId: res.locals.uid, hash }, { $set: set, $setOnInsert: { createdAt: now } }, { upsert: true });

  res.json(doc.data);
}));

export default router;
