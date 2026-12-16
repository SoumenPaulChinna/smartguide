export type Stats = { chaptersRead: number; linesExplained: number; quizzesTaken: number; quizAverage: number | null; streak: number; scansDone?: number };

// Points: every action earns XP. XP gives a level and a title.
export const xpOf = (s: Stats) => s.linesExplained * 5 + s.chaptersRead * 40 + s.quizzesTaken * 20 + (s.scansDone ?? 0) * 10 + s.streak * 10;

const TITLES = ["Newbie Reader", "Word Explorer", "Grammar Scout", "Story Hunter", "Book Ranger", "Word Wizard", "Grammar Hero", "English Champion"];

export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const start = 50 * (level - 1) ** 2, next = 50 * level ** 2;
  return { level, title: TITLES[Math.min(level - 1, TITLES.length - 1)], xp, next, toNext: next - xp, pct: Math.round(((xp - start) / (next - start)) * 100) };
}

export const BADGES: { id: string; emoji: string; name: string; hint: string; test: (s: Stats) => boolean }[] = [
  { id: "first", emoji: "🌱", name: "First Step", hint: "Explain your first line", test: (s) => s.linesExplained >= 1 },
  { id: "lines", emoji: "💯", name: "Line Collector", hint: "Explain 25 lines", test: (s) => s.linesExplained >= 25 },
  { id: "book", emoji: "📚", name: "Bookworm", hint: "Finish a chapter", test: (s) => s.chaptersRead >= 1 },
  { id: "quiz", emoji: "🧠", name: "Quiz Starter", hint: "Take your first quiz", test: (s) => s.quizzesTaken >= 1 },
  { id: "sharp", emoji: "🎯", name: "Sharp Mind", hint: "Score 80% or more on 3 quizzes", test: (s) => s.quizzesTaken >= 3 && (s.quizAverage ?? 0) >= 80 },
  { id: "scan", emoji: "📸", name: "Page Scanner", hint: "Scan a page of your book", test: (s) => (s.scansDone ?? 0) >= 1 },
  { id: "streak3", emoji: "🔥", name: "3-Day Streak", hint: "Study 3 days in a row", test: (s) => s.streak >= 3 },
  { id: "streak7", emoji: "🏆", name: "Week Warrior", hint: "Study 7 days in a row", test: (s) => s.streak >= 7 },
];
