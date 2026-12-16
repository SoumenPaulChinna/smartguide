import { useEffect, useState } from "react";
import { api } from "../../api";

export type Summary = {
  chaptersRead: number; linesExplained: number; quizzesTaken: number; quizAverage: number | null; streak: number; scansDone: number;
  todayMinutes: number; goalMinutes: number; classLinesTotal: number; classLinesExplained: number;
  weakTopics: { topic: string; percent: number }[];
  lastChapter: { id: string; title: string; bookTitle: string; lines: number; explained: number } | null;
};

// One request is shared by the sidebar, the top bar and the dashboard page. It refreshes every minute.
let cache: { at: number; p: Promise<Summary> } | null = null;
const load = () => {
  if (!cache || Date.now() - cache.at > 20_000) cache = { at: Date.now(), p: api<Summary>("/progress/summary") };
  return cache.p;
};

// Returns null until the progress tracker is installed and the data has arrived.
export function useSummary() {
  const [s, setS] = useState<Summary | null>(null);
  useEffect(() => {
    let alive = true;
    const run = () => load().then((d) => alive && setS(d)).catch(() => { cache = null; });
    run();
    const t = setInterval(run, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return s;
}
