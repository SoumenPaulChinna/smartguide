import { ComponentType, useEffect, useMemo, useState } from "react";
import { apiUpload } from "../../api";
import Mascot from "../../components/Mascot";
import "./scanner.css";

type PanelProps = { sentence: string | null; chapterId?: string; hasNext: boolean; onNext: () => void };
const panelFiles = import.meta.glob<{ default: ComponentType<PanelProps> }>("../explainer/ExplainPanel.tsx", { eager: true });
const Panel = Object.values(panelFiles)[0]?.default;

export default function ScannerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [text, setText] = useState("");
  const [conf, setConf] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const sentences = useMemo(
    () => (text.match(/[^.!?]+[.!?]+["')]?/g) ?? []).map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => s.split(" ").length >= 3 && s.length <= 400),
    [text]
  );
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(f?: File | null) { setFile(f ?? null); setText(""); setConf(null); setSel(null); setErr(""); }
  async function read() {
    if (!file) return;
    setBusy(true); setErr(""); setSel(null);
    try {
      const form = new FormData();
      form.append("image", file);
      const r = await apiUpload<{ text: string; confidence: number }>("/scan", form);
      setText(r.text); setConf(r.confidence);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  return (
    <>
      <div className="pagehead">
        <div>
          <p className="eyebrow">PICTURE SCANNER · SNAP AND LEARN</p>
          <h1 className="pagetitle">Scan a page of your book</h1>
          <p className="lead">Take a clear photo of a printed page. The scanner reads the text, and you can tap any sentence to get its explanation.</p>
        </div>
        <div className="mhelp"><div className="bubble tailr">Hold the page flat and use good light!</div><Mascot mood="happy" size={104} float /></div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="scan">
        <section className="card">
          <h2>1. Choose a photo</h2>
          <div className="drop">
            <span className="emo" style={{ width: 64, height: 64, fontSize: 34, background: "#FFE3EC" }}>📸</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" aria-label="Photo of a book page" onChange={(e) => choose(e.target.files?.[0])} />
            <p className="muted small">JPG, PNG or WebP, up to 8 MB. Use good light and keep the page flat.</p>
          </div>
          {preview && <img className="shot" src={preview} alt="Preview of your photo" />}
          <button className="btn" onClick={read} disabled={!file || busy}>{busy ? "Reading" : "Read the text"}</button>
          {busy && <div className="mrow" role="status"><Mascot mood="think" size={72} float /><p className="muted">Reading your page<span className="dots" />. This can take 10 to 30 seconds.</p></div>}
        </section>
        <section className="card">
          <h2>2. Check the text</h2>
          {!text && <p className="muted">The text found in your photo will appear here. You can fix any mistakes before explaining.</p>}
          {text && (
            <>
              <textarea className="in" aria-label="Detected text" value={text} onChange={(e) => { setText(e.target.value); setSel(null); }} />
              {conf !== null && <p className="muted small">Scanner confidence: {conf}%{conf < 70 ? ". The photo may be unclear, so check the text carefully." : ""}</p>}
              <h2>3. Tap a sentence</h2>
              {sentences.length === 0 && <p className="muted small">No complete sentences found yet. Add full stops in the text above.</p>}
              <div className="sentlist">
                {sentences.map((s, i) => <button key={i} className={"sline" + (sel === i ? " on" : "")} onClick={() => setSel(i)}>{s}</button>)}
              </div>
            </>
          )}
        </section>
      </div>
      {sel !== null && (
        <section className="card" style={{ marginTop: 20 }} aria-live="polite">
          {Panel
            ? <Panel sentence={sentences[sel]} hasNext={sel < sentences.length - 1} onNext={() => setSel(sel + 1)} />
            : <p className="muted">Install the line explainer to see explanations here.</p>}
        </section>
      )}
    </>
  );
}
