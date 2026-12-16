import { Schema, model } from "mongoose";

const chapterSchema = new Schema({
  classLevel: { type: Number, required: true },
  bookTitle: { type: String, required: true },
  title: { type: String, required: true },
  order: { type: Number, default: 1 },
  sentences: [String],
});
chapterSchema.index({ classLevel: 1, bookTitle: 1, order: 1 });

export const Chapter = model("Chapter", chapterSchema);
