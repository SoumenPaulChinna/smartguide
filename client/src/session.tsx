import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { loadSession, saveSession, Session, setUnauthorizedHandler } from "./api";

type Ctx = { session: Session | null; setSession: (s: Session | null) => void };
const SessionCtx = createContext<Ctx>({ session: null, setSession: () => {} });
export const useSession = () => useContext(SessionCtx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, set] = useState<Session | null>(loadSession);
  const setSession = (s: Session | null) => { saveSession(s); set(s); };
  // An expired token logs the student out instead of showing errors on every page.
  useEffect(() => setUnauthorizedHandler(() => setSession(null)), []);
  return <SessionCtx.Provider value={{ session, setSession }}>{children}</SessionCtx.Provider>;
}
