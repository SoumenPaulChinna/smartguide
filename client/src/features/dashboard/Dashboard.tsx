import { CSSProperties, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, User } from "../../api";
import Avatar, { AvatarPicker } from "../../components/Avatar";
import { BADGES, levelOf, xpOf } from "../../components/gamify";
import Mascot, { Mood } from "../../components/Mascot";
import { TIPS, greeting } from "../../components/mascotLines";
import { useSession } from "../../session";
import "./dashboard.css";
import { useSummary } from "./useSummary";

const WORDS = [
  { en: "brave", bn: "সাহসী", ex: "The brave boy saved the kitten." }, { en: "curious", bn: "কৌতূহলী", ex: "Mina is curious about everything." },
  { en: "gentle", bn: "কোমল", ex: "Be gentle with the baby bird." }, { en: "journey", bn: "যাত্রা", ex: "Our journey to the village was long." },
  { en: "neighbour", bn: "প্রতিবেশী", ex: "My neighbour is very kind." }, { en: "festival", bn: "উৎসব", ex: "We enjoy the Eid festival." },
  { en: "harvest", bn: "ফসল তোলা", ex: "Farmers harvest rice in autumn." }, { en: "protect", bn: "রক্ষা করা", ex: "We must protect our trees." },
  { en: "honest", bn: "সৎ", ex: "An honest student never cheats." }, { en: "healthy", bn: "সুস্থ", ex: "Fruits keep us healthy." },
  { en: "borrow", bn: "ধার নেওয়া", ex: "May I borrow your pencil?" }, { en: "village", bn: "গ্রাম", ex: "My grandmother lives in a village." },
  { en: "market", bn: "বাজার", ex: "We buy fish at the market." }, { en: "river", bn: "নদী", ex: "The river flows to the sea." },
  { en: "kind", bn: "দয়ালু", ex: "Our teacher is kind to everyone." },
];
const TOOLS = [
  { emoji: "📖", title: "Digital Reader", text: "Read a chapter and tap any line.", to: "/reader", tint: "#E3F0FF" },
  { emoji: "📸", title: "Picture Scanner", text: "Snap a page and get help.", to: "/scanner", tint: "#FFE3EC" },
  { emoji: "📝", title: "Quiz Maker", text: "Test yourself and win points.", to: "/quizzes", tint: "#FFF1CC" },
  { emoji: "🏅", title: "Progress Tracker", text: "See your badges and scores.", to: "/progress", tint: "#EEE8FF" },
];

function hear(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US"; u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

export default function Dashboard() {
  const { session, setSession } = useSession();
  const s = useSummary();
  const [me, setMe] = useState<User | null>(null);
  const [err, setErr] = useState("");
  const [tip, setTip] = useState(0);
  const [mood, setMood] = useState<Mood>("happy");
  const [pick, setPick] = useState(false);
  const user = me ?? session!.user;
  const first = user.name.split(" ")[0];

  useEffect(() => { api<User>("/me").then(setMe).catch((e) => setErr(e.message)); }, []);

  const stats = { chaptersRead: s?.chaptersRead ?? 0, linesExplained: s?.linesExplained ?? 0, quizzesTaken: s?.quizzesTaken ?? 0, quizAverage: s?.quizAverage ?? null, streak: s?.streak ?? 0, scansDone: s?.scansDone ?? 0 };
  const lv = levelOf(xpOf(stats));
  const unlocked = BADGES.filter((b) => b.test(stats)).length;
  const last = s?.lastChapter;
  const lastPct = last && last.lines ? Math.round((last.explained / last.lines) * 100) : 0;
  const word = WORDS[Math.floor(Date.now() / 86400000) % WORDS.length];
  const tiles = [
    { emoji: "📘", v: String(stats.chaptersRead), t: "Chapters finished", tint: "#E4F7EC" },
    { emoji: "💡", v: String(stats.linesExplained), t: "Lines explained", tint: "#E3F0FF" },
    { emoji: "🎯", v: stats.quizAverage === null ? "–" : `${stats.quizAverage}%`, t: "Quiz average", tint: "#FFE9E0" },
    { emoji: "🔥", v: String(stats.streak), t: "Day streak", tint: "#FFF1CC" },
  ];
  const quests = [
    { text: "Create your account", done: true }, { text: "Log in", done: true },
    { text: "Explain your first line", done: stats.linesExplained > 0 }, { text: "Take your first quiz", done: stats.quizzesTaken > 0 },
  ];

  function tapMascot() {
    setTip((t) => t + 1); setMood("cheer");
    setTimeout(() => setMood("happy"), 1200);
  }
  async function chooseAvatar(id: string) {
    setErr("");
    try {
      const u = await api<User>("/me/avatar", { avatar: id });
      setMe(u); setSession({ ...session!, user: { ...session!.user, ...u } }); setPick(false);
    } catch (e) { setErr((e as Error).message); }
  }

  return (
    <>
      <section className="hero2">
        <span className="deco" style={{ top: 14, right: "38%", fontSize: 26 }} aria-hidden="true">⭐</span>
        <span className="deco" style={{ bottom: 18, left: "46%", fontSize: 24, animationDelay: "2s" }} aria-hidden="true">✏️</span>
        <span className="deco" style={{ top: 22, left: "58%", fontSize: 22, animationDelay: "4s" }} aria-hidden="true">📚</span>
        <div className="hero2-text">
          <span className="lvl">⭐ Level {lv.level} · {lv.title}</span>
          <h1>{greeting(first)}</h1>
          <p>{stats.streak > 0 ? `You are on a ${stats.streak}-day streak. Keep it going! 🔥` : "Ready to learn something new today?"}</p>
          <div className="xp">
            <div className="xpbar" role="progressbar" aria-label="Progress to next level" aria-valuenow={lv.pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${lv.pct}%` }} /></div>
            <small>{lv.xp} XP · {lv.toNext} XP to reach Level {lv.level + 1}</small>
          </div>
          <div className="hero2-cta">
            <Link className="btn" to={last ? `/reader/${last.id}` : "/reader"}>{last ? "Continue reading" : "Start reading"}</Link>
            <Link className="btn2" to="/quizzes">Take a quiz</Link>
          </div>
        </div>
        <div className="hero2-mascot">
          <div className="bubble tailr" role="status">{TIPS[tip % TIPS.length]}</div>
          <button className={"mascotbtn" + (mood === "cheer" ? " wig" : "")} onClick={tapMascot} aria-label="Tap Gyani the owl for another tip"><Mascot mood={mood} size={140} float /></button>
        </div>
      </section>
      {err && <p className="err" role="alert">{err}</p>}

      <section className="stiles" aria-label="Your numbers">
        {tiles.map((t) => (
          <div className="stile lift" key={t.t} style={{ ["--tint" as string]: t.tint } as CSSProperties}>
            <span className="emo">{t.emoji}</span>
            <span><b>{t.v}</b><small>{t.t}</small></span>
          </div>
        ))}
      </section>

      <div className="dgrid">
        <div className="col">
          <section className="card">
            <h2>{last ? "Keep reading" : "Start your first chapter"}</h2>
            <div className="covercard">
              <span className="emo">{last ? "📖" : "🎒"}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>{last ? last.title : "No chapter opened yet"}</b>
                <p className="muted small">{last ? last.bookTitle : "Pick a chapter and tap a line to begin."}</p>
                <div className="bar"><i style={{ width: `${lastPct}%` }} /></div>
                <p className="small right"><b className="gtext">{last ? `${last.explained}/${last.lines}` : "0/0"}</b> lines explained</p>
              </div>
            </div>
            <Link className="btn" to={last ? `/reader/${last.id}` : "/reader"}>{last ? "Continue reading" : "Open a chapter"}</Link>
          </section>

          <section className="card">
            <h2>Study tools</h2>
            <p className="muted small">Pick an adventure.</p>
            <div className="toolgrid">
              {TOOLS.map((t) => (
                <Link className="toolcard lift" key={t.title} to={t.to} style={{ ["--tint" as string]: t.tint } as CSSProperties}>
                  <span className="emo big">{t.emoji}</span>
                  <div><b>{t.title}</b><p className="muted small">{t.text}</p></div>
                </Link>
              ))}
            </div>
          </section>

          <section className="card">
            <h2>Starter quests</h2>
            <p className="muted small">{quests.filter((q) => q.done).length} of {quests.length} done</p>
            <ul className="check">
              {quests.map((q) => <li key={q.text}><span className={"box" + (q.done ? " done" : "")} aria-hidden="true">{q.done ? "✓" : ""}</span>{q.text}</li>)}
            </ul>
          </section>
        </div>

        <div className="col">
          <section className="card">
            <div className="me">
              <Avatar id={user.avatar} size={64} />
              <div style={{ minWidth: 0 }}><b>{user.name}</b><p className="muted small">Class {user.classLevel} · Level {lv.level}</p></div>
            </div>
            <button className="btn2" onClick={() => setPick(!pick)} aria-expanded={pick}>{pick ? "Close" : "Change avatar"}</button>
            {pick && <AvatarPicker value={user.avatar ?? "fox"} onChange={chooseAvatar} />}
          </section>

          <section className="card wod">
            <p className="eyebrow">WORD OF THE DAY</p>
            <div className="wodrow"><span className="word">{word.en}</span><button className="hearbtn" onClick={() => hear(`${word.en}. ${word.ex}`)} aria-label={`Hear the word ${word.en}`}>🔊</button></div>
            <p className="bn" style={{ fontSize: 20, margin: "2px 0" }}>{word.bn}</p>
            <p className="muted small">“{word.ex}”</p>
          </section>

          <section className="card">
            <h2>Your badges <span className="tag">{unlocked}/{BADGES.length}</span></h2>
            <div className="badges">
              {BADGES.map((b) => {
                const on = b.test(stats);
                return (
                  <div className={"badge" + (on ? " on" : "")} key={b.id} title={b.hint} tabIndex={0} aria-label={`${b.name}: ${on ? "unlocked" : "locked. " + b.hint}`}>
                    <span className="emo">{on ? b.emoji : "🔒"}</span>
                    <b>{b.name}</b>
                    {!on && <small>{b.hint}</small>}
                  </div>
                );
              })}
            </div>
          </section>

          {s && s.weakTopics.length > 0 && (
            <section className="card">
              <h2>Topics to practise</h2>
              <ul className="check">
                {s.weakTopics.slice(0, 4).map((t) => <li key={t.topic}><span className="box" aria-hidden="true" />{t.topic} <span className="muted small">({t.percent}%)</span></li>)}
              </ul>
              <Link className="btn2" to="/quizzes">Practise now</Link>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
