import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import Mascot from "../../components/Mascot";
import "./quiz.css";

type Chapter = { _id: string; bookTitle: string; title: string; lineCount: number };
type Attempt = { _id: string; score: number; total: number; createdAt: string; chapterId: { title: string } | null };

export default function QuizListPage() {
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    api<Chapter[]>("/chapters").then(setChapters).catch((e) => setErr(e.message));
    api<Attempt[]>("/quizzes/attempts").then(setAttempts).catch(() => {});
  }, []);

  return (
    <>
      <div className="pagehead">
        <div>
          <p className="eyebrow">QUIZ MAKER</p>
          <h1 className="pagetitle">Test yourself</h1>
          <p className="lead">Pick a chapter. The AI makes a short quiz from that chapter's text.</p>
        </div>
        <div className="mhelp"><div className="bubble tailr">Ready for a challenge? Score 80% for a surprise!</div><Mascot mood="cheer" size={104} float /></div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="qgrid">
        <section>
          <h2>Chapters</h2>
          {chapters?.length === 0 && <p className="card muted">No chapters yet. Add a book first.</p>}
          {chapters?.map((c) => (
            <div className="card qrow" key={c._id}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}><span className="emo" style={{ width: 44, height: 44, background: "#FFF1CC" }}>📝</span><div><b>{c.title}</b><p className="muted small">{c.bookTitle} · {c.lineCount} lines</p></div></div>
              <Link className="btn" style={{ marginTop: 0 }} to={`/quizzes/${c._id}`}>Start quiz</Link>
            </div>
          ))}
        </section>
        <section>
          <h2>Recent results</h2>
          {attempts.length === 0 && <p className="card muted">Your scores will show here.</p>}
          {attempts.map((a) => (
            <div className="card qrow" key={a._id}>
              <div><b>{a.chapterId?.title ?? "Chapter"}</b><p className="muted small">{new Date(a.createdAt).toLocaleDateString()}</p></div>
              <span className="tag">{a.score}/{a.total}</span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
