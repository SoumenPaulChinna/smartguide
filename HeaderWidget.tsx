import { useEffect } from "react";
import { api } from "../../api";

// Shows nothing. It counts the minutes a student is actively using the site (for Today's Goal and the streak).
export default function HeaderWidget() {
  useEffect(() => {
    let last = Date.now();
    const bump = () => { last = Date.now(); };
    const events = ["mousemove", "keydown", "scroll", "touchstart", "click"];
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - last < 60_000) api("/progress/ping", { seconds: 30 }).catch(() => {});
    }, 30_000);
    return () => { clearInterval(timer); events.forEach((e) => window.removeEventListener(e, bump)); };
  }, []);
  return null;
}
