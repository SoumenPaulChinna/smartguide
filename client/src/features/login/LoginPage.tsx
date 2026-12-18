import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, Session } from "../../api";
import AuthShell from "../../components/AuthShell";
import { useSession } from "../../session";
import GoogleButton from "./GoogleButton";
import "./google.css";

export default function LoginPage() {
  const { session, setSession } = useSession();
  const nav = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      setSession(await api<Session>("/auth/login", f));
      nav("/");
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  return (
    <AuthShell>
      <form className="form" onSubmit={submit}>
        <h1>Log in</h1>
        <label htmlFor="e">Email</label>
        <input id="e" type="email" className="in" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        <label htmlFor="p">Password</label>
        <input id="p" type="password" className="in" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait" : "Log in"}</button>
        <GoogleButton />
        <p className="muted">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthShell>
  );
}
