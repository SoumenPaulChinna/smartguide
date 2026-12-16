import { useEffect, useRef, useState } from "react";
import { canSpeak, hasVoice, listen, speak, stopSpeaking } from "./speech";
import "./voice.css";

type Props = { english: string | null; bangla?: string | null; onCommand?: (c: "next") => void };

export default function VoiceControls({ english, bangla, onCommand }: Props) {
  const [playing, setPlaying] = useState<"en" | "bn" | null>(null);
  const [mic, setMic] = useState(false);
  const [msg, setMsg] = useState("");
  const rec = useRef<{ stop: () => void } | null>(null);

  useEffect(() => { stopSpeaking(); setPlaying(null); }, [english]);
  useEffect(() => () => { stopSpeaking(); rec.current?.stop(); }, []);
  // Voices load a moment after the page opens in some browsers.
  useEffect(() => { if (canSpeak()) window.speechSynthesis.getVoices(); }, []);

  function say(lang: "en" | "bn") {
    const text = lang === "en" ? english : bangla;
    if (!text) return;
    if (lang === "bn" && !hasVoice("bn")) setMsg("This device may not have a Bangla voice. Add one in your system language settings.");
    else setMsg("");
    setPlaying(lang);
    if (!speak(text, lang, () => setPlaying(null))) { setPlaying(null); setMsg("Your browser cannot read text aloud."); }
  }
  function stop() { stopSpeaking(); setPlaying(null); }
  function command() {
    setMsg("Listening. Say: next, read, bangla or stop.");
    setMic(true);
    rec.current = listen(
      (t) => {
        if (t.includes("next")) { setMsg(`Heard "${t}". Going to the next line.`); onCommand?.("next"); }
        else if (t.includes("bangla") || t.includes("bengali")) { setMsg(`Heard "${t}".`); say("bn"); }
        else if (t.includes("read") || t.includes("listen") || t.includes("repeat") || t.includes("english")) { setMsg(`Heard "${t}".`); say("en"); }
        else if (t.includes("stop")) { setMsg(`Heard "${t}".`); stop(); }
        else setMsg(`I heard "${t}". Try: next, read, bangla or stop.`);
      },
      () => setMic(false),
      (m) => setMsg(m)
    );
  }

  if (!canSpeak()) return null;
  return (
    <div className="voice">
      <h2>Voice assistant</h2>
      <div className="vrow">
        <button className={playing === "en" ? "live" : ""} onClick={() => say("en")} disabled={!english}>🔊 Listen in English</button>
        <button className={playing === "bn" ? "live" : ""} onClick={() => say("bn")} disabled={!bangla}>🗣️ Listen in Bangla</button>
        <button onClick={stop} disabled={!playing}>⏹ Stop</button>
        <button className={mic ? "live" : ""} onClick={command} disabled={mic}>{mic ? "🎤 Listening" : "🎤 Voice command"}</button>
      </div>
      {msg && <p className="muted small" role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  );
}
