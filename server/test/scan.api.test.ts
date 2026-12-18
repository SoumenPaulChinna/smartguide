// Integration tests: picture scanner (photo → text with Tesseract OCR).
// The photos are made inside the test from text, so the expected result is known exactly.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import sharp from "sharp";
import { registerStudent, startTestApp, type TestApp } from "./helpers/testApp";

let app: TestApp;
let token = "";
before(async () => { app = await startTestApp(); });
after(async () => { await app.stop(); });
beforeEach(async () => { await app.reset(); token = (await registerStudent(app)).token; });

/** A white "book page" with black text lines, as a PNG (or another format). */
async function page(lines: string[], format: "png" | "jpeg" | "webp" = "png", rotate = 0) {
  const text = lines.map((l, i) => `<text x="40" y="${110 + i * 90}" font-family="Arial, DejaVu Sans, Liberation Sans, sans-serif" font-size="56" fill="black">${l}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="${80 + lines.length * 90}"><rect width="100%" height="100%" fill="white"/>${text}</svg>`;
  return sharp(Buffer.from(svg)).rotate(rotate, { background: "white" }).toFormat(format).toBuffer();
}

/** Uploads a file the way the website does (multipart form, field "image"). */
async function upload(file: Buffer | null, type = "image/png", t: string | null = token) {
  const form = new FormData();
  if (file) form.append("image", new Blob([new Uint8Array(file)], { type }), "page");
  const r = await fetch(`${app.base}/scan`, { method: "POST", body: form, headers: t ? { Authorization: `Bearer ${t}` } : {} });
  return { status: r.status, body: await r.json() };
}

describe("POST /scan: checks before reading", () => {
  test("TC-SCAN-01 needs a login", async () => {
    assert.equal((await upload(await page(["Hello there friends."]), "image/png", null)).status, 401);
  });

  test("TC-SCAN-02 no photo chosen: 400 with a clear message", async () => {
    const r = await upload(null);
    assert.equal(r.status, 400);
    assert.match(r.body.error, /JPG, PNG or WebP/);
  });

  test("TC-SCAN-03 a file that is not a photo (PDF, text) is refused", async () => {
    assert.equal((await upload(Buffer.from("%PDF-1.4 fake"), "application/pdf")).status, 400);
    assert.equal((await upload(Buffer.from("just text"), "text/plain")).status, 400);
  });

  test("TC-SCAN-04 a broken file that claims to be a PNG is refused, not a crash", async () => {
    const r = await upload(Buffer.from("this is not really a png"), "image/png");
    assert.equal(r.status, 400);
    assert.match(r.body.error, /not a readable image/);
  });

  test("TC-SCAN-05 a photo over 8 MB is refused", async () => {
    const r = await upload(Buffer.alloc(8 * 1024 * 1024 + 1), "image/jpeg");
    assert.equal(r.status, 400);
    assert.match(r.body.error, /too large/);
  });
});

describe("POST /scan: reading the page (real OCR)", { timeout: 120_000 }, () => {
  test("TC-SCAN-06 reads the text of a page and joins the lines of a paragraph", async () => {
    const r = await upload(await page(["Rahim goes to school every day.", "He likes his teachers."]));
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.match(r.body.text, /Rahim goes to school every day\./);
    assert.ok(!r.body.text.includes("\n"), "lines of one paragraph are joined into one");
    assert.ok(r.body.confidence > 60 && r.body.confidence <= 100);
  });

  test("TC-SCAN-07 saves the scan for the student's progress", async () => {
    await upload(await page(["Sumi has a small family."]));
    const { ScanResult } = await import("../src/models/scan");
    const saved = await ScanResult.find().lean();
    assert.equal(saved.length, 1);
    assert.match(saved[0].text!, /Sumi has a small family/);
  });

  test("TC-SCAN-08 JPG and WebP photos work too", async () => {
    for (const format of ["jpeg", "webp"] as const) {
      const r = await upload(await page(["My mother cooks rice."], format), `image/${format}`);
      assert.equal(r.status, 200, format);
      assert.match(r.body.text, /mother cooks rice/);
    }
  });

  test("TC-SCAN-09 a blank photo gives 422 'No readable text', and nothing is saved", async () => {
    const r = await upload(await page([]));
    assert.equal(r.status, 422);
    assert.match(r.body.error, /No readable text/);
    const { ScanResult } = await import("../src/models/scan");
    assert.equal(await ScanResult.countDocuments(), 0);
  });
});
