import { Schema, model } from "mongoose";

export const User = model("User", new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  // Empty for students who only sign in with Google.
  passwordHash: { type: String },
  // Google's id for the student ("sub" in the ID token). Unique when present.
  googleId: { type: String, unique: true, sparse: true },
  classLevel: { type: Number, required: true, min: 6, max: 10 },
  avatar: { type: String, default: "fox" },
}, { timestamps: true }));
