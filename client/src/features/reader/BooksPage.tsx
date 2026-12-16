import { CSSProperties, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import Mascot from "../../components/Mascot";
import { useSession } from "../../session";
import "./reader.css";

type Chapter = { _id: string; bookTitle: string; title: string; order: number; lineCount: number };

const COVERS = [["📖", "#E3F0FF"], ["🌳", "#E4F7EC"], ["🏫", "#FFF1CC"], ["🚌", "#FFE9E0"], ["🍎", "#FFE3EC"], ["🐘", "#EEE8FF"], ["🌈", "#E3F0FF"], ["🎨", "#FFE3EC"], ["⚽", "#E4F7EC"], ["🏞️", "#FFF1CC"]];

export default function BooksPage() {
  const { session } = useSession();
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<Chapter[]>("/chapters").then(setChapters).catch((e) => setErr(e.message)); }, []);

  const books = new Map<string, Chapter[]>();
  chapters?.forEach((c) => books.set(c.bookTitle, [...(books.get(c.bookTitle) ?? []), c]));

  return (
    <>
      <div className="pagehead">
        <div>
          <p className="eyebrow">DIGITAL READER · CLASS {session!.user.classLevel}</p>
          <h1 className="pagetitle">Choose a chapter</h1>
          <p className="lead">Open a chapter and tap any sentence to see its Bangla meaning, grammar and vocabulary.</p>
        </div>
        <div className="mhelp"><div className="bubble tailr">Pick a story and let's read together!</div><Mascot mood="happy" size={104} float /></div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {!chapters && !err && <p className="muted">Loading chapters<span className="dots" /></p>}
      {chapters?.length === 0 && (
        <div className="card"><b>No chapters for Class {session!.user.classLevel} yet.</b>
          <p className="muted">Run <code>npm run seed</code> in the server folder for sample text, or <code>npm run import-books</code> to load your PDF.</p></div>
      )}
      {[...books].map(([title, list]) => (
        <section className="bookgroup" key={title}>
          <h2>{title}</h2>
          {list.map((c) => {
            const [emoji, tint] = COVERS[(c.order - 1) % COVERS.length];
            return (
              <div className="card chrow lift" key={c._id}>
                <div className="left">
                  <span className="emo" style={{ width: 56, height: 56, fontSize: 30, background: tint } as CSSProperties}>{emoji}</span>
                  <div><b>{c.title}</b><p className="muted small">Chapter {c.order} · {c.lineCount} lines</p></div>
                </div>
                <div className="rbar" style={{ marginTop: 0 }}>
                  <Link className="btn" style={{ marginTop: 0 }} to={`/reader/${c._id}`}>Read</Link>
                  <Link className="btn2" style={{ marginTop: 0 }} to={`/quizzes/${c._id}`}>Quiz</Link>
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
