import { afterEach, describe, expect, test, vi } from "vitest";
import { fakeRecognition, fakeSpeech } from "../../test/fakeSpeech";
import { canSpeak, hasVoice, listen, speak, stopSpeaking } from "./speech";

afterEach(() => {
  // vi.unstubAllGlobals in setup removes the fakes; make sure nothing is left behind.
  delete (window as any).speechSynthesis;
});

describe("reading aloud", () => {
  test("TC-VOICE-01 a browser without speech: nothing is spoken and speak() says so", () => {
    expect(canSpeak()).toBe(false);
    expect(hasVoice("en")).toBe(false);
    expect(speak("Hello", "en")).toBe(false);
    expect(() => stopSpeaking()).not.toThrow();
  });

  test("TC-VOICE-02 English is read in US English, a little slower", () => {
    const s = fakeSpeech(["en-US", "bn-BD"]);
    expect(speak("Rahim goes to school.", "en")).toBe(true);
    expect(s.last()).toMatchObject({ text: "Rahim goes to school.", lang: "en-US", rate: 0.85 });
    expect(s.last().voice?.lang).toBe("en-US");
  });

  test("TC-VOICE-03 Bangla is read with a Bangla voice", () => {
    const s = fakeSpeech(["en-US", "bn-BD"]);
    speak("রহিম স্কুলে যায়।", "bn");
    expect(s.last()).toMatchObject({ lang: "bn-BD", rate: 0.95 });
    expect(s.last().voice?.lang).toBe("bn-BD");
  });

  test("TC-VOICE-04 without a Bangla voice it still tries (no crash), and hasVoice tells the page", () => {
    const s = fakeSpeech(["en-US"]);
    expect(hasVoice("bn")).toBe(false);
    expect(hasVoice("en")).toBe(true);
    expect(speak("রহিম", "bn")).toBe(true);
    expect(s.last().voice).toBeNull();
  });

  test("TC-VOICE-05 a new line stops the old one first", () => {
    const s = fakeSpeech();
    speak("First line.", "en");
    speak("Second line.", "en");
    expect(s.synth.cancel).toHaveBeenCalledTimes(2);
    expect(s.spoken.map((u) => u.text)).toEqual(["First line.", "Second line."]);
  });

  test("TC-VOICE-06 the page is told when reading ends, or fails", () => {
    const s = fakeSpeech();
    const done = vi.fn();
    speak("One.", "en", done);
    s.last().onend!(new Event("end") as any);
    speak("Two.", "en", done);
    s.last().onerror!(new Event("error") as any);
    expect(done).toHaveBeenCalledTimes(2);
  });

  test("TC-VOICE-07 stop cancels the speech", () => {
    const s = fakeSpeech();
    stopSpeaking();
    expect(s.synth.cancel).toHaveBeenCalledOnce();
  });
});

describe("voice commands", () => {
  test("TC-VOICE-08 a browser without speech recognition explains why", () => {
    const onError = vi.fn(), onEnd = vi.fn();
    expect(listen(vi.fn(), onEnd, onError)).toBeNull();
    expect(onError).toHaveBeenCalledWith("Voice commands need Chrome or Edge.");
    expect(onEnd).toHaveBeenCalled();
  });

  test("TC-VOICE-09 hears the words in lower case", () => {
    const sr = fakeRecognition();
    const onText = vi.fn();
    listen(onText, vi.fn(), vi.fn());
    expect(sr.made[0].start).toHaveBeenCalled();
    expect(sr.made[0].lang).toBe("en-US");
    sr.hear("Next Line");
    expect(onText).toHaveBeenCalledWith("next line");
  });

  test("TC-VOICE-10 a blocked microphone gives a clear message", () => {
    const sr = fakeRecognition();
    const onError = vi.fn();
    listen(vi.fn(), vi.fn(), onError);
    sr.fail("not-allowed");
    expect(onError).toHaveBeenCalledWith("Microphone permission was denied.");
    listen(vi.fn(), vi.fn(), onError);
    sr.fail("no-speech");
    expect(onError).toHaveBeenLastCalledWith("I could not hear you. Try again.");
  });
});
