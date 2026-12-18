import { Schema, model } from "mongoose";

// Which sentences each student has explained. Used by the dashboard and the progress tracker.
const explainedSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  hash: { type: String, required: true },
  chapterId: { type: Schema.Types.ObjectId, ref: "Chapter" },
  createdAt: { type: Date, default: Date.now },
  lastAt: { type: Date, default: Date.now },
});
explainedSchema.index({ userId: 1, hash: 1 }, { unique: true });

export const ExplainedLine = model("ExplainedLine", explainedSchema);
