import { vi } from "vitest";

/** jsdom has no speech. This adds a fake speechSynthesis with the given voices (for example ["en-US", "bn-BD"]). */
export function fakeSpeech(voiceLangs: string[] = ["en-US"]) {
  const spoken: SpeechSynthesisUtterance[] = [];
  const synth = {
    speak: vi.fn((u: SpeechSynthesisUtterance) => { spoken.push(u); }),
    cancel: vi.fn(),
    getVoices: vi.fn(() => voiceLangs.map((lang) => ({ lang, name: `Voice ${lang}` }) as SpeechSynthesisVoice)),
  };
  class Utterance {
    lang = ""; rate = 1; voice: SpeechSynthesisVoice | null = null;
    onend: (() => void) | null = null; onerror: (() => void) | null = null;
    constructor(public text: string) {}
  }
  vi.stubGlobal("speechSynthesis", synth);
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  return { synth, spoken, last: () => spoken[spoken.length - 1] };
}

/** A fake speech recogniser (Chrome's webkitSpeechRecognition). Call hear("next") to act like the student spoke. */
export function fakeRecognition() {
  const made: any[] = [];
  class Recognition {
    lang = ""; onresult: any = null; onerror: any = null; onend: any = null;
    start = vi.fn(); stop = vi.fn();
    constructor() { made.push(this); }
  }
  vi.stubGlobal("webkitSpeechRecognition", Recognition);
  const r = () => made[made.length - 1];
  return {
    made,
    hear: (words: string) => { r().onresult({ results: [[{ transcript: words }]] }); r().onend(); },
    fail: (error: string) => { r().onerror({ error }); r().onend(); },
  };
}
