import fs from "fs";
import mongoose from "mongoose";
import path from "path";
import { config } from "./config";
import { applyDnsSettings } from "./db";
import { Chapter } from "./models/chapter";

(async () => {
  applyDnsSettings(config.DNS_SERVERS);
  await mongoose.connect(config.MONGO_URI, { serverSelectionTimeoutMS: 10_000, family: 4 });
  const books = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/books.json"), "utf8"));
  let n = 0;
  for (const b of books) {
    for (const [i, c] of (b.chapters as { title: string; text: string }[]).entries()) {
      const sentences = c.text.match(/[^.!?]+[.!?]+["']?/g)?.map((s) => s.trim()) ?? [c.text.trim()];
      await Chapter.updateOne(
        { classLevel: b.classLevel, bookTitle: b.bookTitle, title: c.title },
        { $set: { order: i + 1, sentences } },
        { upsert: true }
      );
      n++;
    }
  }
  console.log(`Seeded ${n} chapters`);
  await mongoose.disconnect();
})();
