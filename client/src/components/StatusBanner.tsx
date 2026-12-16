import { useEffect, useState } from "react";
import { checkHealth, Health } from "../api";

// A strip at the top of every page that appears only when the server or the database is down.
export default function StatusBanner() {
  const [h, setH] = useState<Health | "offline" | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    const run = () => checkHealth().then((r) => alive && setH(r));
    run();
    const t = setInterval(run, 15_000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!h || (h !== "offline" && h.ok)) return null;
  const offline = h === "offline";
  const err = offline ? null : h.database.error;
  return (
    <div className="status" role="alert">
      <b>{offline ? "The server is not running." : h.database.state === "connecting" ? "Connecting to the database…" : "The database is not connected."}</b>{" "}
      {offline ? "Start it with npm run dev in the server folder." : err?.cause}
      {!offline && err && <button className="linkbtn" onClick={() => setOpen(!open)}>{open ? "Hide fix" : "How to fix"}</button>}
      {open && err && <p className="statusfix">{err.fix} You can also run <code>npm run doctor</code> in the server folder.</p>}
    </div>
  );
}
