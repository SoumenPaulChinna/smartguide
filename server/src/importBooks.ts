import fs from "fs";
import mongoose from "mongoose";
import path from "path";
import { config } from "./config";
import { applyDnsSettings } from "./db";
import { splitChapters } from "./bookParser";
import { Chapter } from "./models/chapter";

const pdf = require("pdf-parse/lib/pdf-parse.js");
const DIR = path.join(__dirname, "../books");
const dry = process.argv.includes("--dry");
const byPage = process.argv.includes("--by-page");

async function readPages(file: string): Promise<string[]> {
  const pages: string[] = [];
  await pdf(fs.readFileSync(file), {
    pagerender: async (page: any) => {
      const content = await page.getTextContent();
      let y: number | undefined;
      let text = "";
      for (const it of content.items) {
        if (y !== undefined && Math.abs(it.transform[5] - y) > 2) text += "\n";
        text += it.str;
        y = it.transform[5];
      }
      pages.push(text);
      return text;
    },
  });
  return pages;
}

(async () => {
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".pdf")) : [];
  if (!files.length) {
    console.error(`No PDF found. Save your book in ${DIR} with the class number in its name, for example class-6-english-for-today.pdf`);
    process.exit(1);
  }
  if (!dry) {
    applyDnsSettings(config.DNS_SERVERS);
    await mongoose.connect(config.MONGO_URI, { serverSelectionTimeoutMS: 10_000, family: 4 });
  }

  for (const f of files) {
    const classLevel = Number(f.match(/(?:^|\D)(10|[6-9])(?!\d)/)?.[1]);
    if (!classLevel) { console.warn(`Skipped ${f}: put the class number in the file name, for example class-6.pdf`); continue; }

    const pages = await readPages(path.join(DIR, f));
    if (pages.join("").replace(/\s/g, "").length < 200) {
      console.error(`${f}: no selectable text found. This looks like a scanned PDF, so it needs OCR first.`);
      continue;
    }
    const { chapters, mode } = splitChapters(pages, byPage);
    const bookTitle = path.basename(f, path.extname(f)).replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    console.log(`\n${f}: ${pages.length} pages, ${chapters.length} chapters (split by ${mode})`);
    chapters.forEach((c, i) => console.log(`  ${i + 1}. ${c.title} - ${c.sentences.length} sentences`));

    if (!dry) {
      await Chapter.deleteMany({ classLevel, bookTitle });
      await Chapter.insertMany(chapters.map((c, i) => ({ classLevel, bookTitle, title: c.title, order: i + 1, sentences: c.sentences })));
      console.log(`Saved to MongoDB as "${bookTitle}" for Class ${classLevel}`);
    }
  }
  if (!dry) await mongoose.disconnect();
})();
