/* Checks this computer step by step and explains how to fix each problem.
   Run from the server folder:  npm run doctor */
import dns from "dns/promises";
import fs from "fs";
import mongoose from "mongoose";
import net from "net";
import path from "path";
import { explainMongoError, maskUri } from "../dbErrors";
import { loadConfig, type Config } from "../env";

const ok = (m: string) => console.log(`  ✔ ${m}`);
const warn = (m: string) => console.log(`  ! ${m}`);
const bad = (m: string, fix?: string) => { console.log(`  ✘ ${m}`); if (fix) console.log(`      Fix: ${fix}`); problems++; };
let problems = 0;
const step = (n: number, t: string) => console.log(`\n${n}. ${t}`);
const withTimeout = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, r) => setTimeout(() => r(new Error(`timed out after ${ms / 1000} s`)), ms))]);

function portFree(port: number) {
  return new Promise<boolean>((resolve) => {
    const s = net.createServer().once("error", () => resolve(false)).once("listening", () => s.close(() => resolve(true)));
    s.listen(port);
  });
}
function tcp(host: string, port: number, ms = 6000) {
  return new Promise<void>((resolve, reject) => {
    const s = net.connect({ host, port, family: 4 });
    const t = setTimeout(() => { s.destroy(); reject(new Error("timed out")); }, ms);
    s.once("connect", () => { clearTimeout(t); s.end(); resolve(); });
    s.once("error", (e) => { clearTimeout(t); reject(e); });
  });
}

async function main() {
  console.log(`SmartGuide doctor (${process.platform}, Node ${process.versions.node})`);

  step(1, "Node.js version");
  const major = Number(process.versions.node.split(".")[0]);
  major >= 18 ? ok(`Node ${process.versions.node}`) : bad(`Node ${process.versions.node} is too old`, "Install the LTS version from nodejs.org (20 or newer).");

  step(2, "Settings file server/.env");
  const envPath = path.join(__dirname, "../../.env");
  if (!fs.existsSync(envPath)) {
    bad("server/.env was not found", 'Copy server/.env.example to server/.env (Mac: "cp .env.example .env"). In Finder press Cmd+Shift+. to see hidden files.');
    return;
  }
  ok("server/.env found");
  let cfg: Config;
  try { cfg = loadConfig(); ok("All required settings are present"); }
  catch (e) { bad((e as Error).message.split("\n").slice(0, -1).join("\n      ")); return; }
  if (!cfg.OPENAI_API_KEY) warn("OPENAI_API_KEY is empty: explanations and quizzes will not work (everything else will).");
  if (/[<>]/.test(cfg.MONGO_URI)) bad("MONGO_URI still contains < or >", "Remove the angle brackets around the password.");
  if (/mongodb\.net\/\?/.test(cfg.MONGO_URI)) warn('MONGO_URI has no database name. Add "smartguide" after mongodb.net/ (…mongodb.net/smartguide?…).');

  step(3, `Server port ${cfg.PORT}`);
  if (await portFree(cfg.PORT)) ok(`Port ${cfg.PORT} is free`);
  else bad(`Port ${cfg.PORT} is busy`, cfg.PORT === 5000 && process.platform === "darwin"
    ? "On a Mac, port 5000 is used by AirPlay Receiver. Set PORT=5050 in server/.env (and VITE_API_URL=http://127.0.0.1:5050 in client/.env)."
    : "Another server is already running (maybe in another terminal). Close it, or choose another PORT.");

  step(4, "Database address");
  console.log(`  Using ${maskUri(cfg.MONGO_URI)}`);
  if (cfg.DNS_SERVERS) { dns.setServers(cfg.DNS_SERVERS.split(",").map((s) => s.trim())); ok(`Using DNS_SERVERS ${cfg.DNS_SERVERS}`); }
  const u = new URL(cfg.MONGO_URI.replace(/^mongodb(\+srv)?:/, "http:"));
  let hosts: { name: string; port: number }[] = u.host.split(",").map((h) => ({ name: h.split(":")[0], port: Number(h.split(":")[1] || 27017) }));
  if (cfg.MONGO_URI.startsWith("mongodb+srv://")) {
    try {
      const srv = await withTimeout(dns.resolveSrv(`_mongodb._tcp.${u.hostname}`), 8000);
      hosts = srv.map((r) => ({ name: r.name, port: r.port }));
      ok(`Atlas address found (${hosts.length} servers)`);
    } catch (e) {
      bad(`Could not look up the Atlas address: ${(e as Error).message}`);
      try {
        const r = new dns.Resolver(); r.setServers(["8.8.8.8", "1.1.1.1"]);
        await withTimeout(r.resolveSrv(`_mongodb._tcp.${u.hostname}`), 8000);
        console.log("      Fix: It works with public DNS. Add this line to server/.env:  DNS_SERVERS=8.8.8.8,1.1.1.1");
      } catch {
        console.log("      Fix: Check the cluster name after @ in MONGO_URI (copy it again from Atlas > Connect > Drivers), or try another network.");
      }
      return;
    }
  }

  step(5, "Network path to the database");
  let reached = 0;
  for (const h of hosts.slice(0, 3)) {
    try { await tcp(h.name, h.port); ok(`${h.name}:${h.port} answers`); reached++; }
    catch (e) { warn(`${h.name}:${h.port} does not answer (${(e as Error).message})`); }
  }
  if (!reached) {
    const local = /^(localhost|127\.0\.0\.1)$/.test(hosts[0]?.name ?? "");
    bad("No database server could be reached", local
      ? "Start MongoDB (Mac: brew services start mongodb-community) or use your Atlas connection string."
      : "Your network blocks port 27017 (common on university Wi-Fi and VPNs). Try a phone hotspot or another network.");
  }

  step(6, "Log in to the database");
  try {
    await mongoose.connect(cfg.MONGO_URI, { serverSelectionTimeoutMS: 12_000, family: 4 });
    await mongoose.connection.db!.admin().command({ ping: 1 });
    ok(`Connected. Database "${mongoose.connection.name}" is ready.`);
    const cols = await mongoose.connection.db!.listCollections().toArray();
    console.log(`  Collections: ${cols.map((c) => c.name).join(", ") || "(none yet, they appear after the first sign-up)"}`);
    const chapters = cols.some((c) => c.name === "chapters") ? await mongoose.connection.db!.collection("chapters").countDocuments() : 0;
    chapters ? ok(`${chapters} chapters loaded`) : warn('No chapters yet. Run "npm run seed" (sample text) or "npm run import-books".');
  } catch (e) {
    const d = explainMongoError(e, cfg.MONGO_URI);
    bad(d.cause, d.fix);
    if (cfg.MONGO_URI.startsWith("mongodb+srv://")) {
      try {
        const r = await withTimeout(fetch("https://api.ipify.org"), 5000);
        console.log(`      Your current internet address is ${await r.text()}. It must be on the Atlas Network Access list.`);
      } catch { /* offline: skip */ }
    }
  } finally { await mongoose.disconnect().catch(() => {}); }
}

main().then(() => {
  console.log(problems ? `\n${problems} problem(s) found. Fix them from the top down and run "npm run doctor" again.` : "\nEverything looks good. Start the server with: npm run dev");
  process.exit(problems ? 1 : 0);
});
