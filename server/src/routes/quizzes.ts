import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { makeQuiz } from "../ai-quiz";
import { aiLimit } from "../limits";
import { auth, wrap } from "../middleware";
import { Chapter } from "../models/chapter";
import { Attempt, Quiz } from "../models/quiz";

const router = Router();

// The student's last 10 quiz results.
router.get("/quizzes/attempts", auth, wrap(async (_req, res) => {
  res.json(await Attempt.find({ userId: res.locals.uid }).sort({ createdAt: -1 }).limit(10).populate("chapterId", "title"));
}));

router.post("/quizzes/generate", auth, aiLimit, wrap(async (req, res) => {
  const b = z.object({ chapterId: z.string(), count: z.coerce.number().int().min(3).max(10).default(5) }).parse(req.body);
  const ch = mongoose.isValidObjectId(b.chapterId) ? await Chapter.findById(b.chapterId) : null;
  if (!ch) return res.status(404).json({ error: "Chapter not found" });
  const questions = await makeQuiz(ch.sentences.join(" "), b.count);
  const quiz = await Quiz.create({ userId: res.locals.uid, chapterId: ch.id, questions });
  res.json({
    quizId: quiz.id,
    title: ch.title,
    questions: questions.map(({ question, options, topic }) => ({ question, options, topic })), // no answers sent
  });
}));

router.post("/quizzes/:id/submit", auth, wrap(async (req, res) => {
  const { answers } = z.object({ answers: z.array(z.number().int().min(0).max(3)) }).parse(req.body);
  const quiz = mongoose.isValidObjectId(req.params.id) ? await Quiz.findOne({ _id: req.params.id, userId: res.locals.uid }) : null;
  if (!quiz) return res.status(404).json({ error: "Quiz not found" });
  if (answers.length !== quiz.questions.length) return res.status(400).json({ error: "Answer every question first" });

  const topics = new Map<string, { correct: number; total: number }>();
  const results = quiz.questions.map((q, i) => {
    const correct = answers[i] === q.answer;
    const key = q.topic || "General";
    const t = topics.get(key) ?? { correct: 0, total: 0 };
    t.total++; if (correct) t.correct++; topics.set(key, t);
    return { correct, answer: q.answer, chosen: answers[i], explanation: q.explanation, topic: key };
  });
  const score = results.filter((r) => r.correct).length;
  await Attempt.create({
    userId: res.locals.uid, chapterId: quiz.chapterId, quizId: quiz.id, score, total: results.length,
    topics: [...topics].map(([topic, v]) => ({ topic, ...v })),
    weakTopics: [...topics].filter(([, v]) => v.correct / v.total < 0.7).map(([topic]) => topic),
  });
  res.json({ score, total: results.length, results });
}));

export default router;
