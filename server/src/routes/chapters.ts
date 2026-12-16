import { Router } from "express";
import mongoose from "mongoose";
import { auth, wrap } from "../middleware";
import { Chapter } from "../models/chapter";
import { User } from "../models/user";

const router = Router();
const levelOf = async (uid: string, q: unknown) => Number(q) || (await User.findById(uid))?.classLevel;

// All chapters of the student's class, with the number of lines in each.
router.get("/chapters", auth, wrap(async (req, res) => {
  const classLevel = await levelOf(res.locals.uid, req.query.classLevel);
  res.json(await Chapter.aggregate([
    { $match: { classLevel } },
    { $project: { title: 1, bookTitle: 1, order: 1, classLevel: 1, lineCount: { $size: "$sentences" } } },
    { $sort: { bookTitle: 1, order: 1 } },
  ]));
}));

// Search sentences in the student's class (used by the search box in the top bar).
router.get("/chapters/search", auth, wrap(async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) return res.json([]);
  const classLevel = await levelOf(res.locals.uid, req.query.classLevel);
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const chapters = await Chapter.find({ classLevel, sentences: re }).limit(10);
  const out: { chapterId: string; chapterTitle: string; line: number; text: string }[] = [];
  for (const c of chapters) c.sentences.forEach((s, i) => { if (out.length < 12 && re.test(s)) out.push({ chapterId: c.id, chapterTitle: c.title, line: i, text: s }); });
  res.json(out);
}));

router.get("/chapters/:id", auth, wrap(async (req, res) => {
  const ch = mongoose.isValidObjectId(req.params.id) ? await Chapter.findById(req.params.id) : null;
  if (!ch) return res.status(404).json({ error: "Chapter not found" });
  res.json(ch);
}));

export default router;
