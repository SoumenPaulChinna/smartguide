import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api";
import Confetti from "../../components/Confetti";
import Mascot from "../../components/Mascot";
import "./quiz.css";

type Question = { question: string; options: string[]; topic: string };
type Quiz = { quizId: string; title: string; questions: Question[] };
type Result = { correct: boolean; answer: number; chosen: number; explanation: string };
type Outcome = { score: number; total: number; results: Result[] };

export default function QuizPage() {
  const { id } = useParams();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [out, setOut] = useState<Outcome | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setQuiz(null); setOut(null); setErr("");
    try {
      const q = await api<Quiz>("/quizzes/generate", { chapterId: id, count: 5 });
      setQuiz(q); setAnswers(q.questions.map(() => null));
    } catch (e) { setErr((e as Error).message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function submit() {
    setBusy(true); setErr("");
    try { setOut(await api<Outcome>(`/quizzes/${quiz!.quizId}/submit`, { answers })); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  if (!quiz) return (
    <>
      <Link to="/quizzes">Back to quizzes</Link>
      {err ? <div className="mempty"><Mascot mood="oops" size={110} /><p className="err" role="alert">{err}</p></div>
        : <div className="mempty" role="status"><Mascot mood="think" size={120} float /><p>Making your quiz<span className="dots" /></p><p className="muted small">This takes a few seconds.</p></div>}
      {err && <button className="btn" onClick={load}>Try again</button>}
    </>
  );

  const unanswered = answers.some((a) => a === null);
  const pct = out ? Math.round((out.score / out.total) * 100) : 0;
  return (
    <>
      <Link to={`/reader/${id}`}>Back to chapter</Link>
      <h1 className="pagetitle">Quiz: {quiz.title}</h1>
      <Confetti show={!!out && pct >= 80} />
      {out && (
        <div className="card result" role="status">
          <Mascot mood={pct >= 80 ? "cheer" : pct >= 50 ? "happy" : "think"} size={112} float />
          <div><p className="score">{out.score} / {out.total}</p>
            <p><b>{pct >= 80 ? "Amazing work! 🎉" : pct >= 50 ? "Good job! Keep practising 💪" : "Nice try! Read the answers below and try again 📚"}</b></p></div>
        </div>
      )}
      {quiz.questions.map((q, i) => (
        <fieldset className="card qcard" key={i} disabled={!!out}>
          <legend><b>{i + 1}. {q.question}</b></legend>
          {q.options.map((o, j) => {
            const r = out?.results[i];
            const cls = "opt" + (r && j === r.answer ? " right" : r && j === r.chosen ? " wrong" : "");
            return (
              <label className={cls} key={j}>
                <input type="radio" name={`q${i}`} checked={answers[i] === j}
                  onChange={() => setAnswers(answers.map((a, k) => (k === i ? j : a)))} /> {o}
              </label>
            );
          })}
          {out && <p className="muted">{out.results[i].correct ? "Correct. " : "Not quite. "}{out.results[i].explanation}</p>}
        </fieldset>
      ))}
      {err && <p className="err" role="alert">{err}</p>}
      {out ? (
        <div className="qrow"><button className="btn" onClick={load}>Make a new quiz</button><Link className="btn2" to="/progress">See my progress</Link></div>
      ) : (
        <button className="btn" onClick={submit} disabled={busy || unanswered}>
          {unanswered ? "Answer every question to submit" : busy ? "Checking" : "Submit answers"}
        </button>
      )}
    </>
  );
}
