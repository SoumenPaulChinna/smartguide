// Uses the speech tools built into the browser. No server, no cost.
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function hasVoice(lang: "en" | "bn") {
  return canSpeak() && window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang));
}

export function speak(text: string, lang: "en" | "bn", onEnd?: () => void) {
  if (!canSpeak()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "bn" ? "bn-BD" : "en-US";
  u.rate = lang === "en" ? 0.85 : 0.95;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voice) u.voice = voice;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.speak(u);
  return true;
}

export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel(); };

// Listens once and returns the words heard. Works in Chrome and Edge.
export function listen(onText: (t: string) => void, onEnd: () => void, onError: (m: string) => void) {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) { onError("Voice commands need Chrome or Edge."); onEnd(); return null; }
  const r = new SR();
  r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (e: any) => onText(String(e.results[0][0].transcript).toLowerCase());
  r.onerror = (e: any) => onError(e.error === "not-allowed" ? "Microphone permission was denied." : "I could not hear you. Try again.");
  r.onend = onEnd;
  r.start();
  return r;
}
