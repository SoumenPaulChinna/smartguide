import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanLines, splitChapters, toSentences } from "../src/bookParser";

test("cleanLines drops Bangla lines and page numbers", () => {
  assert.deepEqual(cleanLines("Hello there.\nআমি স্কুলে যাই\n12\n  Good   day.  "), ["Hello there.", "Good day."]);
});

test("toSentences keeps sentences of 3+ words", () => {
  assert.deepEqual(toSentences("Hi. Rahim goes to school. Is it far?"), ["Rahim goes to school.", "Is it far?"]);
});

test("splitChapters finds Unit headings and skips the contents page", () => {
  const pages = [
    "Contents\nUnit One Hello\nUnit Two Family\n3",
    "Unit One\nRahim is a student. He lives in Dhaka. He goes to school every day. He has many friends.",
    "Unit Two\nSumi has a small family. Her father is a teacher. Her mother works at home. They live in a village.",
  ];
  const r = splitChapters(pages);
  assert.equal(r.mode, "headings");
  assert.deepEqual(r.chapters.map((c) => [c.title, c.sentences.length]), [["Unit One", 4], ["Unit Two", 4]]);
});

test("splitChapters falls back to pages when there are no headings", () => {
  const r = splitChapters(["One two three four. Five six seven eight. Nine ten eleven twelve. Thirteen fourteen fifteen sixteen."]);
  assert.equal(r.mode, "pages");
  assert.equal(r.chapters.length, 1);
});
