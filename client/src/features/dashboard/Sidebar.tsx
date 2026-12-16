import { CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import "./dashboard.css";
import { useSession } from "../../session";
import { Icon } from "./icons";
import { useSummary } from "./useSummary";

const items = [
  { label: "Dashboard", sub: "Your study overview", emoji: "🏠", tint: "#E4F7EC", to: "/" },
  { label: "Digital Reader", sub: "Line-by-line explainer", emoji: "📖", tint: "#E3F0FF", to: "/reader" },
  { label: "Picture Scanner", sub: "Snap & learn (OCR)", emoji: "📸", tint: "#FFE3EC", to: "/scanner" },
  { label: "Quiz Maker", sub: "Auto-generated quizzes", emoji: "📝", tint: "#FFF1CC", to: "/quizzes" },
  { label: "Progress Tracker", sub: "Your learning dashboard", emoji: "🏅", tint: "#EEE8FF", to: "/progress" },
];

const RING = 2 * Math.PI * 23;

export default function Sidebar() {
  const { session } = useSession();
  const s = useSummary();
  const level = session?.user.classLevel;
  const goal = s?.goalMinutes ?? 10, done = s?.todayMinutes ?? 0;
  const pct = s && s.classLinesTotal ? Math.round((s.classLinesExplained / s.classLinesTotal) * 100) : 0;
  return (
    <nav className="side" aria-label="Study tools">
      <p className="sidelabel">STUDY TOOLS</p>
      {items.map((it) => (
        <NavLink key={it.label} to={it.to} end={it.to === "/"} className={({ isActive }) => "tool" + (isActive ? " on" : "")}>
          <span className="tbox emo" style={{ background: it.tint } as CSSProperties}>{it.emoji}</span>
          <span><b>{it.label}</b><small>{it.sub}</small></span>
        </NavLink>
      ))}
      <div className="sidebottom">
        <div className="goal">
          <span className="ring">
            <svg className="r" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="23" fill="none" stroke="#E3EAE3" strokeWidth="6" />
              <circle cx="28" cy="28" r="23" fill="none" stroke="#22C55E" strokeWidth="6" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - Math.min(1, done / goal))} transform="rotate(-90 28 28)" />
            </svg>
            <Icon name="target" size={20} />
          </span>
          <div><b>Today's Goal</b><p className="small muted"><b className="gtext">{done}</b> / {goal} minutes of study</p></div>
        </div>
        <div className="goal col">
          <div className="between"><b>Class {level} Progress</b><b className="gtext">{pct}%</b></div>
          <div className="bar"><i style={{ width: `${pct}%` }} /></div>
          <p className="small muted">{s?.classLinesExplained ?? 0} of {s?.classLinesTotal ?? 0} lines explained</p>
        </div>
      </div>
    </nav>
  );
}
