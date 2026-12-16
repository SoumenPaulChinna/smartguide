export const TIPS = [
  "Tap any line in your book and I will explain it!",
  "Little and often works best. Read for 10 minutes today!",
  "Stuck on a word? Press Listen to hear how it sounds.",
  "Quizzes help you remember words. Try one!",
  "No book nearby? Take a photo of a page and I will read it.",
  "Study every day to grow your fire streak 🔥",
  "Wrong answers are fine. They show what to practise!",
];
export function greeting(name: string, now = new Date()) {
  const h = now.getHours();
  return `${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${name}!`;
}
