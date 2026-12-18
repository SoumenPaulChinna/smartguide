// A tiny logger with time stamps. Kept dependency-free on purpose.
const stamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);
// Automated tests (NODE_ENV=test) only show errors, so the test report stays readable.
const quiet = () => process.env.NODE_ENV === "test";
export const log = {
  info: (...a: unknown[]) => { if (!quiet()) console.log(`[${stamp()}] INFO `, ...a); },
  warn: (...a: unknown[]) => { if (!quiet()) console.warn(`[${stamp()}] WARN `, ...a); },
  error: (...a: unknown[]) => console.error(`[${stamp()}] ERROR`, ...a),
};
