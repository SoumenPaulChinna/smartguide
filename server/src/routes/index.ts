import { Router } from "express";
import fs from "fs";
import path from "path";

export const router = Router();

// Every other file in this folder is one feature's routes and is mounted automatically.
for (const f of fs.readdirSync(__dirname)) {
  if (!/^(?!index\.)[\w-]+\.(ts|js)$/.test(f)) continue;
  router.use(require(path.join(__dirname, f)).default);
}
