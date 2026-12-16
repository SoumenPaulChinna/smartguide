import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { BADGES, levelOf, xpOf } from "../../components/gamify";
import Mascot from "../../components/Mascot";
import "./progress.css";

type Summary = {
  chaptersRead: number; linesExplained: number; quizzesTaken: number; quizAverage: number | null; streak: number; scansDone: number;
  todayMinutes: number; goalMinutes: number; classLinesTotal: number; classLinesExplained: number;
  topics: { topic: string; correct: number; total: number; percent: number }[];
  weakTopics: { topic: string }[];
  recent: { id: string; title: string; score: number; total: number; at: string }[];
};

export default function ProgressPage() {
  const [s, setS] = useState<Summary | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<Summary>("/progress/summary").then(setS).catch((e) => setErr(e.message)); }, []);

  if (!s) return err ? <div className="mempty"><Mascot mood="oops" size={110} /><p className="err" role="alert">{err}</p></div> : <p className="muted">Loading your progress<span className="dots" /></p>;
  const classPct = s.classLinesTotal ? Math.round((s.classLinesExplained / s.classLinesTotal) * 100) : 0;
  const goalPct = Math.min(100, Math.round((s.todayMinutes / s.goalMinutes) * 100));
  const lv = levelOf(xpOf(s));
  const unlocked = BADGES.filter((b) => b.test(s)).length;
  const chips = [
    { v: String(s.chaptersRead), k: "CHAPTERS", t: "Finished" }, { v: String(s.linesExplained), k: "LINES", t: "Explained" },
    { v: s.quizAverage === null ? "–" : `${s.quizAverage}%`, k: "QUIZ", t: "Average score" }, { v: String(s.streak), k: "STREAK", t: "Days in a row" },
  ];
  return (
    <>
      <div className="pagehead">
        <div>
          <p className="eyebrow">PROGRESS TRACKER</p>
          <h1 className="pagetitle">Your report card</h1>
          <p className="lead">See your level, your badges, how you did in quizzes, and which grammar topics need more practice.</p>
        </div>
        <div className="mhelp"><div className="bubble tailr">{s.streak > 0 ? `${s.streak} days in a row! Wow! 🔥` : "Study today to start a streak!"}</div><Mascot mood={s.streak > 0 ? "cheer" : "happy"} size={104} float /></div>
      </div>

      <section className="card levelcard">
        <span className="emo lvbig">⭐</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="eyebrow">YOUR LEVEL</p>
          <h2>Level {lv.level}: {lv.title}</h2>
          <div className="pbar" style={{ margin: "8px 0" }} role="progressbar" aria-valuenow={lv.pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${lv.pct}%` }} /></div>
          <p className="muted small">{lv.xp} XP · {lv.toNext} XP to reach Level {lv.level + 1}</p>
        </div>
      </section>

      <section className="statrow" style={{ marginTop: 16 }}>
        {chips.map((c) => <div className="statchip" key={c.k}><span className="sv">{c.v}</span><span><small>{c.k}</small><b>{c.t}</b></span></div>)}
      </section>

      <div className="pgrid">
        <div className="col">
          <section className="card">
            <h2>Topics to practise</h2>
            <p className="muted small">Based on your quiz answers. Topics under 70% need more practice.</p>
            {s.topics.length === 0 && <p className="muted">Take a quiz and your grammar topics will show here.</p>}
            {s.topics.map((t) => (
              <div className="topic" key={t.topic}>
                <b>{t.topic}</b>
                <div className={"pbar" + (t.percent < 70 ? " warn" : "")} role="progressbar" aria-valuenow={t.percent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${t.percent}%` }} /></div>
                <span>{t.percent}% ({t.correct}/{t.total})</span>
              </div>
            ))}
            {s.weakTopics.length > 0 && <Link className="btn" to="/quizzes">Practise with a quiz</Link>}
          </section>
          <section className="card">
            <h2>Recent quizzes</h2>
            {s.recent.length === 0 && <p className="muted">No quizzes yet.</p>}
            {s.recent.map((r) => (
              <div className="prow" key={r.id}><div><b>{r.title}</b><p className="muted small">{new Date(r.at).toLocaleDateString()}</p></div><span className="tag">{r.score}/{r.total}</span></div>
            ))}
          </section>
        </div>
        <div className="col">
          <section className="card">
            <h2>Your badges <span className="tag">{unlocked}/{BADGES.length}</span></h2>
            <div className="badges">
              {BADGES.map((b) => {
                const on = b.test(s);
                return (
                  <div className={"badge" + (on ? " on" : "")} key={b.id} title={b.hint} tabIndex={0} aria-label={`${b.name}: ${on ? "unlocked" : "locked. " + b.hint}`}>
                    <span className="emo">{on ? b.emoji : "🔒"}</span><b>{b.name}</b>{!on && <small>{b.hint}</small>}
                  </div>
                );
              })}
            </div>
          </section>
          <section className="card">
            <h2>Class progress</h2>
            <p className="muted small">{s.classLinesExplained} of {s.classLinesTotal} lines explained</p>
            <div className="pbar" style={{ marginTop: 10 }}><i style={{ width: `${classPct}%` }} /></div>
            <p style={{ marginTop: 8 }}><b>{classPct}%</b></p>
          </section>
          <section className="card">
            <h2>Today's goal</h2>
            <p className="muted small">{s.todayMinutes} of {s.goalMinutes} minutes of study</p>
            <div className="pbar" style={{ marginTop: 10 }}><i style={{ width: `${goalPct}%` }} /></div>
            <p className="muted small" style={{ marginTop: 8 }}>Time counts while you are active on the site.</p>
          </section>
        </div>
      </div>
    </>
  );
}
