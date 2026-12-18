import { ComponentType, useEffect, useRef, useState } from "react";
import { api } from "../../api";
import Mascot from "../../components/Mascot";
import "./explainer.css";

type Explain = { bangla: string; words: { en: string; bn: string }[]; grammar: string; example: string };
type Props = { sentence: string | null; chapterId?: string; hasNext: boolean; onNext: () => void };
type VoiceProps = { english: string | null; bangla?: string | null; onCommand?: (c: "next") => void };

// The voice assistant feature adds this. The panel works without it.
const voiceFiles = import.meta.glob<{ default: ComponentType<VoiceProps> }>("../voice/VoiceControls.tsx", { eager: true });
const Voice = Object.values(voiceFiles)[0]?.default;

export default function ExplainPanel({ sentence, chapterId, hasNext, onNext }: Props) {
  const [ex, setEx] = useState<Explain | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cache = useRef(new Map<string, Explain>());

  useEffect(() => {
    setErr("");
    if (!sentence) { setEx(null); return; }
    const hit = cache.current.get(sentence);
    if (hit) { setEx(hit); setBusy(false); return; }
    let stale = false;
    setEx(null); setBusy(true);
    api<Explain>("/explain", { sentence, chapterId })
      .then((d) => { cache.current.set(sentence, d); if (!stale) setEx(d); })
      .catch((e) => { if (!stale) setErr(e.message); })
      .finally(() => { if (!stale) setBusy(false); });
    return () => { stale = true; };
  }, [sentence, chapterId]);

  return (
    <>
      {!sentence && (
        <div className="mempty"><Mascot mood="happy" size={112} float /><b>Tap any line!</b><p className="muted small">I will show its Bangla meaning, grammar and an example.</p></div>
      )}
      {busy && <div className="mempty" role="status"><Mascot mood="think" size={96} float /><p>Let me think<span className="dots" /></p></div>}
      {err && <div className="mempty"><Mascot mood="oops" size={96} /><p className="err" role="alert">{err}</p></div>}
      {sentence && (
        <>
          <p className="tag">Selected line</p>
          <p><b>{sentence}</b></p>
        </>
      )}
      {ex && (
        <>
          <h2>Bangla translation</h2>
          <p className="bn" style={{ fontSize: 18 }}>{ex.bangla}</p>
          <h2>Word meanings</h2>
          <ul>{ex.words.map((w) => <li key={w.en}>{w.en} = <span className="bn">{w.bn}</span></li>)}</ul>
          <h2>Grammar</h2>
          <p>{ex.grammar}</p>
          <h2>Example</h2>
          <p>{ex.example}</p>
        </>
      )}
      {Voice && sentence && <Voice english={sentence} bangla={ex?.bangla ?? null} onCommand={(c) => { if (c === "next" && hasNext) onNext(); }} />}
      {hasNext && <button className="btn" onClick={onNext}>Next line</button>}
    </>
  );
}
