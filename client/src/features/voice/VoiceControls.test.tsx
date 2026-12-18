import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { fakeRecognition, fakeSpeech } from "../../test/fakeSpeech";
import VoiceControls from "./VoiceControls";

afterEach(() => { delete (window as any).speechSynthesis; });

describe("Voice assistant buttons", () => {
  test("TC-VOICE-11 hidden in a browser that cannot speak", () => {
    const { container } = render(<VoiceControls english="Hello there." />);
    expect(container).toBeEmptyDOMElement();
  });

  test("TC-VOICE-12 'Listen in English' reads the English line; Stop stops it", async () => {
    const s = fakeSpeech(["en-US", "bn-BD"]);
    render(<VoiceControls english="Rahim goes to school." bangla="রহিম স্কুলে যায়।" />);
    expect(screen.getByRole("button", { name: /Stop/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /Listen in English/ }));
    expect(s.last().text).toBe("Rahim goes to school.");
    expect(screen.getByRole("button", { name: /Stop/ })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: /Stop/ }));
    expect(screen.getByRole("button", { name: /Stop/ })).toBeDisabled();
  });

  test("TC-VOICE-13 'Listen in Bangla' is off until there is a Bangla meaning", () => {
    fakeSpeech();
    render(<VoiceControls english="Rahim goes to school." bangla={null} />);
    expect(screen.getByRole("button", { name: /Listen in Bangla/ })).toBeDisabled();
  });

  test("TC-VOICE-14 warns when the device has no Bangla voice", async () => {
    fakeSpeech(["en-US"]);
    render(<VoiceControls english="Hi there you." bangla="হাই" />);
    await userEvent.click(screen.getByRole("button", { name: /Listen in Bangla/ }));
    expect(screen.getByRole("status")).toHaveTextContent("may not have a Bangla voice");
  });

  test("TC-VOICE-15 saying 'next' moves to the next line", async () => {
    fakeSpeech();
    const sr = fakeRecognition();
    const onCommand = vi.fn();
    render(<VoiceControls english="Line one here." onCommand={onCommand} />);
    await userEvent.click(screen.getByRole("button", { name: /Voice command/ }));
    expect(screen.getByRole("button", { name: /Listening/ })).toBeDisabled();
    act(() => sr.hear("Next"));
    expect(onCommand).toHaveBeenCalledWith("next");
    expect(screen.getByRole("button", { name: /Voice command/ })).toBeEnabled();
  });

  test("TC-VOICE-16 saying 'read' reads the line; an unknown word shows the help", async () => {
    const s = fakeSpeech();
    const sr = fakeRecognition();
    render(<VoiceControls english="Line one here." />);
    await userEvent.click(screen.getByRole("button", { name: /Voice command/ }));
    act(() => sr.hear("read it"));
    expect(s.last().text).toBe("Line one here.");
    await userEvent.click(screen.getByRole("button", { name: /Voice command/ }));
    act(() => sr.hear("banana"));
    expect(screen.getByRole("status")).toHaveTextContent('I heard "banana". Try: next, read, bangla or stop.');
  });
});
