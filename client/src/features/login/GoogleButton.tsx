import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, Session } from "../../api";
import { useSession } from "../../session";

// Minimal typing for Google Identity Services (https://accounts.google.com/gsi/client).
type Gsi = {
  accounts: { id: {
    initialize(o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string }): void;
    renderButton(el: HTMLElement, o: Record<string, unknown>): void;
  } };
};
declare global { interface Window { google?: Gsi } }

type GoogleReply = Session | { needsClass: true; name: string; email: string };
const SCRIPT = "https://accounts.google.com/gsi/client";

function loadScript(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = SCRIPT; s.async = true; s.onload = () => ok(); s.onerror = () => fail(new Error("Could not load Google sign-in"));
    document.head.appendChild(s);
  });
}

/** "Sign in with Google" (federated identity). Hidden when the server has no GOOGLE_CLIENT_ID. */
export default function GoogleButton({ text = "signin_with" }: { text?: "signin_with" | "signup_with" | "continue_with" }) {
  const { setSession } = useSession();
  const nav = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState<{ credential: string; name: string } | null>(null);
  const [classLevel, setClassLevel] = useState("6");
  const [busy, setBusy] = useState(false);

  async function send(credential: string, level?: string) {
    setErr(""); setBusy(true);
    try {
      const r = await api<GoogleReply>("/auth/google", level ? { credential, classLevel: level } : { credential });
      if ("needsClass" in r) setPending({ credential, name: r.name });
      else { setSession(r); nav("/"); }
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  useEffect(() => {
    let live = true;
    api<{ enabled: boolean; clientId: string | null }>("/auth/google/config")
      .then(async (c) => {
        if (!live || !c.enabled || !c.clientId) return;
        setEnabled(true);
        await loadScript();
        if (!live || !box.current || !window.google) return;
        window.google.accounts.id.initialize({ client_id: c.clientId, callback: (r) => void send(r.credential) });
        window.google.accounts.id.renderButton(box.current, { theme: "outline", size: "large", text, shape: "pill", width: 320 });
      })
      .catch((x) => live && setErr(x.message === "Could not load Google sign-in" ? x.message : ""));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!enabled && !err) return null;
  return (
    <div className="google" data-testid="google-signin">
      <div className="or"><span>or</span></div>
      {pending ? (
        <div className="gclass">
          <p><b>Welcome, {pending.name.split(" ")[0]}!</b> Which class are you in?</p>
          <div className="chiprow" role="radiogroup" aria-label="Your class">
            {[6, 7, 8, 9, 10].map((c) => (
              <label key={c} className={"chip" + (classLevel === String(c) ? " on" : "")}>
                <input type="radio" name="gclass" value={c} checked={classLevel === String(c)} onChange={(e) => setClassLevel(e.target.value)} />
                {c}
              </label>
            ))}
          </div>
          <button type="button" className="btn" disabled={busy} onClick={() => send(pending.credential, classLevel)}>{busy ? "Please wait" : "Continue"}</button>
        </div>
      ) : (
        <div ref={box} className="gbtn" />
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
