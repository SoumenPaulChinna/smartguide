import { ReactNode } from "react";
import Mascot from "./Mascot";

const perks = ["Bangla meaning for any sentence", "Quizzes, badges and levels to collect", "Hear every line read aloud"];

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="split">
      <section className="hero">
        <span className="deco" style={{ top: "12%", right: "14%", fontSize: 34 }} aria-hidden="true">📚</span>
        <span className="deco" style={{ top: "30%", right: "6%", fontSize: 28, animationDelay: "1s" }} aria-hidden="true">⭐</span>
        <span className="deco" style={{ top: "56%", right: "22%", fontSize: 30, animationDelay: "2s" }} aria-hidden="true">✏️</span>
        <span className="deco" style={{ top: "8%", left: "46%", fontSize: 26, animationDelay: "3s" }} aria-hidden="true">🎒</span>
        <div className="logo"><span className="mark">N</span><b>NCTB SmartGuide</b></div>
        <div>
          <h1>Learn English the fun way!</h1>
          <p>Your NCTB English book comes alive. Tap a line and your owl friend explains it.</p>
          <ul className="perks">
            {perks.map((p) => <li key={p}><span className="tick" aria-hidden="true">✓</span>{p}</li>)}
          </ul>
        </div>
        <div className="heroscene">
          <div className="bubble tailr">
            <b>Hi, I am Gyani!</b> Tap this line:<br />
            <span className="sample">Rahim goes to school every day.</span><br />
            <span className="bn">রহিম প্রতিদিন স্কুলে যায়।</span>
          </div>
          <Mascot mood="cheer" size={150} float />
        </div>
      </section>
      <div className="authside">{children}</div>
    </div>
  );
}
