import { useEffect, useMemo, useState } from "react";

// Falling emoji for a celebration. Set show to true to start it. It stops by itself after a few seconds.
export default function Confetti({ show }: { show: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!show) return;
    setOn(true);
    const t = setTimeout(() => setOn(false), 4800);
    return () => clearTimeout(t);
  }, [show]);
  const bits = useMemo(
    () => Array.from({ length: 36 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.9, dur: 2.6 + Math.random() * 1.8, size: 16 + Math.random() * 16, e: ["🎉", "⭐", "✨", "🎊", "💚", "🌟"][i % 6] })),
    [show]
  );
  if (!on) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => <span key={i} style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, fontSize: b.size }}>{b.e}</span>)}
    </div>
  );
}
