import { Schema, model } from "mongoose";

// One saved AI explanation per sentence, so the same sentence is never paid for twice.
export const Explanation = model("Explanation", new Schema({
  hash: { type: String, required: true, unique: true },
  sentence: String,
  data: Schema.Types.Mixed,
}, { timestamps: true }));
