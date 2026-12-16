import { NextFunction, Request, Response, Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { createWorker } from "tesseract.js";
import { aiLimit } from "../limits";
import { auth, wrap } from "../middleware";
import { ScanResult } from "../models/scan";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)),
});
const oneImage = (req: Request, res: Response, next: NextFunction) =>
  upload.single("image")(req, res, (err: any) =>
    err ? next(Object.assign(new Error(err.code === "LIMIT_FILE_SIZE" ? "The image is too large (8 MB at most)" : err.message), { status: 400 })) : next());

// Join the lines of a paragraph and remove hyphen breaks.
const tidy = (t: string) =>
  t.replace(/\r/g, "").replace(/-\n/g, "").replace(/\n{2,}/g, "\n\n").replace(/([^\n])\n(?!\n)/g, "$1 ").replace(/[ \t]+/g, " ").trim();

router.post("/scan", auth, aiLimit, oneImage, wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Please choose a JPG, PNG or WebP photo" });
  let image: Buffer;
  try {
    // Clean the photo first: fix rotation, grayscale, stretch contrast, limit the size.
    image = await sharp(req.file.buffer).rotate().grayscale().normalize().resize({ width: 2000, withoutEnlargement: true }).png().toBuffer();
  } catch {
    return res.status(400).json({ error: "That file is not a readable image" });
  }
  const worker = await createWorker("eng");
  const { data } = await worker.recognize(image).finally(() => worker.terminate());
  const text = tidy(data.text);
  if (text.length < 10) return res.status(422).json({ error: "No readable text found. Try a clearer, well-lit photo" });
  const confidence = Math.round(data.confidence);
  await ScanResult.create({ userId: res.locals.uid, text, confidence });
  res.json({ text, confidence });
}));

export default router;
