import { Router } from "express";
import mongoose, { Model } from "mongoose";
import { z } from "zod";
import { auth, wrap } from "../middleware";
import { FinishedChapter, StudyDay } from "../models/progress";

const router = Router();
const GOAL_MINUTES = 10;
// Models of other features are looked up by name, so this route still works if a feature is not installed yet.
const M = (name: string) => mongoose.models[name] as Model<any> | undefined;
const dayOf = (d: Date) => new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10); // Bangladesh time, UTC+6

router.post("/progress/finish", auth, wrap(async (req, res) => {
  const { chapterId } = z.object({ chapterId: z.string() }).parse(req.body);
  if (!mongoose.isValidObjectId(chapterId)) return res.status(400).json({ error: "Chapter not found" });
  await FinishedChapter.updateOne({ userId: res.locals.uid, chapterId }, { $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  res.json({ ok: true });
}));

// The website calls this every 30 seconds while the student is active.
router.post("/progress/ping", auth, wrap(async (req, res) => {
  const { seconds } = z.object({ seconds: z.number().min(1).max(60) }).parse(req.body);
  await StudyDay.updateOne({ userId: res.locals.uid, day: dayOf(new Date()) }, { $inc: { seconds } }, { upsert: true });
  res.json({ ok: true });
}));

router.get("/progress/summary", auth, wrap(async (_req, res) => {
  const userId = new mongoose.Types.ObjectId(res.locals.uid);
  const User = M("User"), Chapter = M("Chapter"), Explained = M("ExplainedLine"), Attempt = M("Attempt"), Scan = M("ScanResult");
  const level = (await User?.findById(userId))?.classLevel;

  const [chaptersRead, linesExplained, attempts, study, expDates, scanDates] = await Promise.all([
    FinishedChapter.countDocuments({ userId }),
    Explained ? Explained.countDocuments({ userId }) : 0,
    Attempt ? Attempt.find({ userId }).sort({ createdAt: -1 }).limit(300).lean() : [],
    StudyDay.find({ userId }).lean(),
    Explained ? Explained.find({ userId }).select("createdAt").lean() : [],
    Scan ? Scan.find({ userId }).select("createdAt").lean() : [],
  ]);

  // Quizzes and topics
  const quizzesTaken = attempts.length;
  const quizAverage = quizzesTaken ? Math.round((attempts.reduce((s: number, a: any) => s + (a.total ? a.score / a.total : 0), 0) / quizzesTaken) * 100) : null;
  const tm = new Map<string, { correct: number; total: number }>();
  for (const a of attempts) for (const t of (a as any).topics ?? []) {
    const x = tm.get(t.topic) ?? { correct: 0, total: 0 };
    x.correct += t.correct; x.total += t.total; tm.set(t.topic, x);
  }
  const topics = [...tm].map(([topic, v]) => ({ topic, correct: v.correct, total: v.total, percent: Math.round((v.correct / v.total) * 100) })).sort((a, b) => a.percent - b.percent);
  const recentRaw = (attempts as any[]).slice(0, 8);
  const ids = [...new Set(recentRaw.map((a) => String(a.chapterId)))];
  const chDocs = Chapter && ids.length ? await Chapter.find({ _id: { $in: ids } }).select("title").lean() : [];
  const titleOf = new Map((chDocs as any[]).map((c) => [String(c._id), c.title]));
  const recent = recentRaw.map((a) => ({ id: String(a._id), title: titleOf.get(String(a.chapterId)) ?? "Chapter", score: a.score, total: a.total, at: a.createdAt }));

  // Streak: days in a row with any study, quiz, explained line or scan
  const days = new Set<string>();
  (study as any[]).forEach((s) => { if (s.seconds > 0) days.add(s.day); });
  [...(attempts as any[]), ...(expDates as any[]), ...(scanDates as any[])].forEach((x) => days.add(dayOf(new Date(x.createdAt))));
  let streak = 0;
  const cur = new Date();
  if (!days.has(dayOf(cur))) cur.setUTCDate(cur.getUTCDate() - 1);
  while (days.has(dayOf(cur))) { streak++; cur.setUTCDate(cur.getUTCDate() - 1); }
  const todayMinutes = Math.round((((study as any[]).find((s) => s.day === dayOf(new Date()))?.seconds) ?? 0) / 60);

  // Class progress
  let classLinesTotal = 0, classLinesExplained = 0;
  if (Chapter && level) {
    const g = await Chapter.aggregate([{ $match: { classLevel: level } }, { $group: { _id: null, total: { $sum: { $size: "$sentences" } }, ids: { $push: "$_id" } } }]);
    classLinesTotal = g[0]?.total ?? 0;
    if (Explained && g[0]) classLinesExplained = await Explained.countDocuments({ userId, chapterId: { $in: g[0].ids } });
  }

  // Continue reading: the chapter the student explained a line in most recently
  let lastChapter = null;
  if (Explained && Chapter) {
    const last = await Explained.findOne({ userId, chapterId: { $ne: null } }).sort({ lastAt: -1 }).lean();
    if (last) {
      const c = await Chapter.aggregate([{ $match: { _id: (last as any).chapterId } }, { $project: { title: 1, bookTitle: 1, lines: { $size: "$sentences" } } }]);
      if (c[0]) lastChapter = { id: String(c[0]._id), title: c[0].title, bookTitle: c[0].bookTitle, lines: c[0].lines, explained: await Explained.countDocuments({ userId, chapterId: (last as any).chapterId }) };
    }
  }

  res.json({
    chaptersRead, linesExplained, quizzesTaken, quizAverage, streak, scansDone: (scanDates as any[]).length, todayMinutes, goalMinutes: GOAL_MINUTES,
    classLinesTotal, classLinesExplained, topics, weakTopics: topics.filter((t) => t.percent < 70), recent, lastChapter,
  });
}));

export default router;
