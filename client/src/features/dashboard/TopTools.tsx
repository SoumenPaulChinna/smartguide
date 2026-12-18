import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import { useSession } from "../../session";
import "./dashboard.css";
import { Icon } from "./icons";
import { useSummary } from "./useSummary";

type Hit = { chapterId: string; chapterTitle: string; line: number; text: string };

export default function TopTools() {
  const { session } = useSession();
  const nav = useNavigate();
  const s = useSummary();
  const level = session?.user.classLevel;
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => {
      api<Hit[]>(`/chapters/search?q=${encodeURIComponent(q.trim())}`).then(setHits).catch(() => setHits([]));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <>
      <div className="search" ref={box}>
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder={`Search sentences in Class ${level}`} aria-label="Search sentences" />
        {open && q.trim().length >= 2 && (
          <div className="results">
            {hits.length === 0 && <p className="muted small" style={{ padding: "8px 10px" }}>No sentences found.</p>}
            {hits.map((h, i) => (
              <button key={i} className="hit" onClick={() => { setOpen(false); setQ(""); nav(`/reader/${h.chapterId}?line=${h.line}`); }}>
                <b>{h.chapterTitle}</b><span>{h.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <span className="pill streak"><Icon name="flame" size={16} />{s?.streak ?? 0}-day streak</span>
      <span className="pill"><Icon name="cap" size={16} />Class {level}</span>
    </>
  );
}
