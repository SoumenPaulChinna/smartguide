import { Schema, model } from "mongoose";

export const ScanResult = model("ScanResult", new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: String,
  confidence: Number,
}, { timestamps: true }));
