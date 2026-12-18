import { Schema, model } from "mongoose";

const finished = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  chapterId: { type: Schema.Types.ObjectId, ref: "Chapter", required: true },
  createdAt: { type: Date, default: Date.now },
});
finished.index({ userId: 1, chapterId: 1 }, { unique: true });
export const FinishedChapter = model("FinishedChapter", finished);

// Seconds of active study per student per day (Bangladesh date, like 2026-12-03).
const study = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true },
  seconds: { type: Number, default: 0 },
});
study.index({ userId: 1, day: 1 }, { unique: true });
export const StudyDay = model("StudyDay", study);
