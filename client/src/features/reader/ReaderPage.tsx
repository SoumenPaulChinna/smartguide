import { ComponentType, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../../api";
import Confetti from "../../components/Confetti";
import Mascot from "../../components/Mascot";
import "./reader.css";

type Chapter = { _id: string; bookTitle: string; title: string; sentences: string[] };
type PanelProps = { sentence: string | null; chapterId?: string; hasNext: boolean; onNext: () => void };

// The explainer feature adds this panel. The reader still works without it.
const panelFiles = import.meta.glob<{ default: ComponentType<PanelProps> }>("../explainer/ExplainPanel.tsx", { eager: true });
const Panel = Object.values(panelFiles)[0]?.default;

export default function ReaderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [ch, setCh] = useState<Chapter>();
  const [sel, setSel] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setCh(undefined); setErr(""); setDone(false);
    api<Chapter>(`/chapters/${id}`).then((c) => {
      setCh(c);
      const line = Number(params.get("line"));
      setSel(params.get("line") !== null && Number.isInteger(line) && line >= 0 && line < c.sentences.length ? line : null);
    }).catch((e) => setErr(e.message));
  }, [id]);

  async function finish() {
    setErr("");
    try { await api("/progress/finish", { chapterId: id }); setDone(true); }
    catch (e) { setErr((e as Error).message); }
  }

  if (!ch) return err ? <p className="err" role="alert">{err}</p> : <p className="muted">Loading chapter</p>;
  const n = ch.sentences.length;
  return (
    <>
      <Confetti show={done} />
      <div className="crumbs"><Link to="/reader">Digital Reader</Link><span className="muted">/</span><span className="muted">{ch.bookTitle}</span></div>
      <h1 className="pagetitle">{ch.title}</h1>
      <div className="rmeta">
        <span className="tag">{sel === null ? `${n} lines` : `Line ${sel + 1} of ${n}`}</span>
        <div className="rbar" style={{ marginTop: 0 }}>
          <button className="btn2" style={{ marginTop: 0 }} disabled={sel === null || sel === 0} onClick={() => setSel(sel! - 1)}>Previous line</button>
          <button className="btn2" style={{ marginTop: 0 }} disabled={sel !== null && sel >= n - 1} onClick={() => setSel(sel === null ? 0 : sel + 1)}>{sel === null ? "Start" : "Next line"}</button>
        </div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="rdgrid">
        <article className="card rdtext">
          {ch.sentences.map((s, i) => (
            <button key={i} className={"sent" + (sel === i ? " on" : "")} onClick={() => setSel(i)}>{s} </button>
          ))}
        </article>
        <aside className="card rdpanel" aria-live="polite">
          {Panel
            ? <Panel sentence={sel === null ? null : ch.sentences[sel]} chapterId={ch._id} hasNext={sel !== null && sel < n - 1} onNext={() => setSel((sel ?? -1) + 1)} />
            : <p className="muted">Tap a sentence to select it.</p>}
          <div className="rbar">
            <button className="btn2" onClick={finish} disabled={done}>{done ? "Chapter finished" : "Mark chapter as finished"}</button>
            <Link className="btn2" to={`/quizzes/${ch._id}`}>Take a quiz</Link>
          </div>
          {done && (
            <div className="cheer" role="status"><Mascot mood="cheer" size={72} float /><div><b>Great job! 🎉</b><p className="small">You finished this chapter and earned 40 XP.</p></div></div>
          )}
        </aside>
      </div>
    </>
  );
}
