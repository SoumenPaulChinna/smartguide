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
  const [clientId, setClientId] = useState<string | null>(null);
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

  // 1. Ask the server whether Google sign-in is set up, and for the client id.
  useEffect(() => {
    let live = true;
    api<{ enabled: boolean; clientId: string | null }>("/auth/google/config")
      .then((c) => { if (live && c.enabled && c.clientId) setClientId(c.clientId); })
      .catch(() => {}); // server or database down: the status banner already says so
    return () => { live = false; };
  }, []);

  // 2. Once the button's box is on the page, load Google's script and draw the button in it.
  useEffect(() => {
    if (!clientId || pending) return;
    let live = true;
    loadScript()
      .then(() => {
        if (!live || !box.current || !window.google) return;
        window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => void send(r.credential) });
        window.google.accounts.id.renderButton(box.current, { theme: "outline", size: "large", text, shape: "pill", width: 320 });
      })
      .catch((x) => live && setErr(x.message));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, pending]);

  if (!clientId) return null;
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
