import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, test, vi } from "vitest";
import { fakeApi } from "../../test/fakeApi";
import QuizPage from "./QuizPage";

const quiz = {
  quizId: "q1", title: "Unit 1 Greetings",
  questions: [
    { question: "Where does Rahim go?", options: ["School", "Market", "River", "Home"], topic: "Comprehension" },
    { question: "Pick the verb.", options: ["boy", "goes", "red", "fast"], topic: "Grammar" },
  ],
};

function show() {
  return render(
    <MemoryRouter initialEntries={["/quizzes/ch1"]}>
      <Routes><Route path="/quizzes/:id" element={<QuizPage />} /></Routes>
    </MemoryRouter>
  );
}

describe("Quiz page", () => {
  test("TC-QUIZ-15 asks for a 5-question quiz on this chapter and shows it", async () => {
    const f = fakeApi({ "POST /api/quizzes/generate": { body: quiz } });
    show();
    expect(screen.getByRole("status")).toHaveTextContent("Making your quiz");
    expect(await screen.findByRole("heading", { name: "Quiz: Unit 1 Greetings" })).toBeInTheDocument();
    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(JSON.parse(f.mock.calls[0][1]!.body as string)).toEqual({ chapterId: "ch1", count: 5 });
  });

  test("TC-QUIZ-16 submit stays off until every question is answered", async () => {
    fakeApi({ "POST /api/quizzes/generate": { body: quiz } });
    show();
    const submit = await screen.findByRole("button", { name: "Answer every question to submit" });
    expect(submit).toBeDisabled();
    await userEvent.click(screen.getByLabelText("School"));
    expect(submit).toBeDisabled();
    await userEvent.click(screen.getByLabelText("goes"));
    expect(screen.getByRole("button", { name: "Submit answers" })).toBeEnabled();
  });

  test("TC-QUIZ-17 after submitting: score, right and wrong answers, and explanations", async () => {
    const f = fakeApi({
      "POST /api/quizzes/generate": { body: quiz },
      "POST /api/quizzes/q1/submit": { body: { score: 1, total: 2, results: [
        { correct: true, answer: 0, chosen: 0, explanation: "He goes to school." },
        { correct: false, answer: 1, chosen: 0, explanation: "'goes' is the action." },
      ] } },
    });
    show();
    await userEvent.click(await screen.findByLabelText("School"));
    await userEvent.click(screen.getByLabelText("boy"));
    await userEvent.click(screen.getByRole("button", { name: "Submit answers" }));

    expect(await screen.findByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByText(/Good job/)).toBeInTheDocument();
    const [q1, q2] = screen.getAllByRole("group");
    expect(within(q1).getByText(/Correct\. He goes to school\./)).toBeInTheDocument();
    expect(within(q2).getByText(/Not quite\. 'goes' is the action\./)).toBeInTheDocument();
    expect(within(q2).getByLabelText("goes").closest("label")).toHaveClass("right");
    expect(within(q2).getByLabelText("boy").closest("label")).toHaveClass("wrong");
    expect(q1).toBeDisabled(); // answers cannot be changed after marking
    const sent = f.mock.calls.find((c) => c[0] === "/api/quizzes/q1/submit")!;
    expect(JSON.parse(sent[1]!.body as string)).toEqual({ answers: [0, 0] });
    expect(screen.getByRole("button", { name: "Make a new quiz" })).toBeInTheDocument();
  });

  test("TC-QUIZ-18 shows the error and a 'Try again' button when the quiz cannot be made", async () => {
    const replies = [
      { status: 503, body: { error: "OPENAI_API_KEY is not set on the server" } },
      { status: 200, body: quiz },
    ];
    const reply = vi.fn(() => replies.shift()!);
    fakeApi({ "POST /api/quizzes/generate": reply });
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent("OPENAI_API_KEY");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Quiz: Unit 1 Greetings" })).toBeInTheDocument();
  });
});
