import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, Session } from "../../api";
import { AvatarPicker } from "../../components/Avatar";
import AuthShell from "../../components/AuthShell";
import { useSession } from "../../session";
import GoogleButton from "../login/GoogleButton";
import "../login/google.css";

export default function RegisterPage() {
  const { session, setSession } = useSession();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", classLevel: "6", avatar: "fox" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const len = f.password.length;
  const strength = len >= 10 ? 3 : len >= 8 ? 2 : len >= 6 ? 1 : 0;
  if (session) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      setSession(await api<Session>("/auth/register", f));
      nav("/");
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  return (
    <AuthShell>
      <form className="form" onSubmit={submit}>
        <h1>Create your account</h1>
        <p className="sub">Start learning English from your NCTB book today.</p>
        <label htmlFor="n">Full name</label>
        <input id="n" className="in" placeholder="Your full name" value={f.name} onChange={on("name")} required />
        <label htmlFor="e">Email</label>
        <input id="e" type="email" className="in" placeholder="you@example.com" value={f.email} onChange={on("email")} required />
        <fieldset className="chips">
          <legend>Your class</legend>
          <div className="chiprow">
            {[6, 7, 8, 9, 10].map((c) => (
              <label key={c} className={"chip" + (f.classLevel === String(c) ? " on" : "")}>
                <input type="radio" name="classLevel" value={c} checked={f.classLevel === String(c)} onChange={on("classLevel")} />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="avwrap"><span className="lbl2" id="avl">Pick your avatar</span>
          <AvatarPicker value={f.avatar} onChange={(id) => setF({ ...f, avatar: id })} /></div>
        <label htmlFor="p">Password</label>
        <div className="pw">
          <input id="p" type={show ? "text" : "password"} className="in" placeholder="At least 6 characters" value={f.password} onChange={on("password")} minLength={6} required />
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
        </div>
        <div className="meter" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={strength >= n ? "on" : ""} />)}</div>
        <p className="muted small">{["Use at least 6 characters", "Okay", "Good", "Strong"][strength]}</p>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Creating account" : "Create account"}</button>
        <GoogleButton text="signup_with" />
        <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
