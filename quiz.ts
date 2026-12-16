import { Schema, model } from "mongoose";

const ref = (to: string) => ({ type: Schema.Types.ObjectId, ref: to, required: true });
const opts = { timestamps: true };

export const Quiz = model("Quiz", new Schema({
  userId: ref("User"),
  chapterId: ref("Chapter"),
  questions: [{ question: String, options: [String], answer: Number, explanation: String, topic: String }],
}, opts));

export const Attempt = model("Attempt", new Schema({
  userId: ref("User"),
  chapterId: ref("Chapter"),
  quizId: ref("Quiz"),
  score: Number,
  total: Number,
  weakTopics: [String],
  topics: [{ topic: String, correct: Number, total: Number }],
}, opts));
