import { Schema, model } from "mongoose";

export const User = model("User", new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  classLevel: { type: Number, required: true, min: 6, max: 10 },
  avatar: { type: String, default: "fox" },
}, { timestamps: true }));
