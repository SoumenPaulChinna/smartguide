// Integration tests: quiz maker (generate a quiz with AI, submit answers, see past results).
// The OpenAI API is replaced by a local fake, so the tests are offline, free and repeatable.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { startFakeOpenAI, type FakeOpenAI } from "./helpers/fakeOpenAI";
import { registerStudent, startTestApp, type TestApp } from "./helpers/testApp";

let app: TestApp;
let ai: FakeOpenAI;
let token = "";
let chapterId = "";

const q = (question: string, answer: number, topic: string) =>
  ({ question, options: ["A", "B", "C", "D"], answer, explanation: `Because of ${topic}.`, topic });
const fiveQuestions = [
  q("Where does Rahim go?", 0, "Comprehension"),
  q("What does 'every' mean?", 1, "Vocabulary"),
  q("Pick the present tense.", 2, "Present tense"),
  q("Pick the plural.", 3, "Nouns"),
  q("Which is a verb?", 0, "Present tense"),
];

before(async () => {
  ai = await startFakeOpenAI();
  app = await startTestApp({ openaiBaseUrl: ai.baseUrl });
});
after(async () => { await app.stop(); await ai.stop(); });
beforeEach(async () => {
  await app.reset();
  ai.reply({ questions: fiveQuestions });
  const { Chapter } = await import("../src/models/chapter");
  chapterId = (await Chapter.create({ classLevel: 6, bookTitle: "English For Today", title: "Unit 1 Greetings", sentences: ["Rahim goes to school every day.", "He likes his teachers."] })).id;
  token = (await registerStudent(app)).token;
});

/** Makes a quiz through the API (with the fake AI) and returns its id. */
async function makeQuiz(t = token) {
  const r = await app.call("POST", "/quizzes/generate", { chapterId }, t);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.quizId as string;
}

describe("POST /quizzes/generate", () => {
  test("TC-QUIZ-01 needs a login", async () => {
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId })).status, 401);
  });

  test("TC-QUIZ-02 makes a quiz from the chapter text and never sends the answers", async () => {
    const r = await app.call("POST", "/quizzes/generate", { chapterId }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.title, "Unit 1 Greetings");
    assert.equal(r.body.questions.length, 5);
    for (const x of r.body.questions) {
      assert.deepEqual(Object.keys(x).sort(), ["options", "question", "topic"]);
      assert.equal(x.answer, undefined, "the correct answer must stay on the server");
      assert.equal(x.explanation, undefined);
    }
    assert.match(ai.prompts.at(-1)!, /Rahim goes to school every day\. He likes his teachers\./);
  });

  test("TC-QUIZ-03 saves the quiz with the answers for marking later", async () => {
    const id = await makeQuiz();
    const { Quiz } = await import("../src/models/quiz");
    const saved = await Quiz.findById(id).lean();
    assert.deepEqual(saved!.questions.map((x) => x.answer), [0, 1, 2, 3, 0]);
  });

  test("TC-QUIZ-04 unknown or malformed chapter id gives 404 and does not call the AI", async () => {
    const before = ai.prompts.length;
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId: "64b000000000000000000000" }, token)).status, 404);
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId: "nope" }, token)).status, 404);
    assert.equal(ai.prompts.length, before);
  });

  test("TC-QUIZ-05 question count must be 3 to 10 (boundary values)", async () => {
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId, count: 2 }, token)).status, 400);
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId, count: 11 }, token)).status, 400);
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId, count: 3 }, token)).status, 200);
    assert.match(ai.prompts.at(-1)!, /Rahim/);
  });

  test("TC-QUIZ-06 an AI reply in the wrong format gives a clear 502, and nothing is saved", async () => {
    ai.reply({ questions: [{ question: "Only two options?", options: ["A", "B"], answer: 0, explanation: "", topic: "" }] });
    const r = await app.call("POST", "/quizzes/generate", { chapterId }, token);
    assert.equal(r.status, 502);
    assert.match(r.body.error, /expected format/);
    ai.reply("this is not JSON");
    assert.equal((await app.call("POST", "/quizzes/generate", { chapterId }, token)).status, 502);
    const { Quiz } = await import("../src/models/quiz");
    assert.equal(await Quiz.countDocuments(), 0);
  });
});

describe("POST /quizzes/:id/submit", () => {
  test("TC-QUIZ-07 all answers right: full score", async () => {
    const id = await makeQuiz();
    const r = await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 1, 2, 3, 0] }, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.score, 5);
    assert.equal(r.body.total, 5);
    assert.ok(r.body.results.every((x: any) => x.correct));
  });

  test("TC-QUIZ-08 marks each answer and explains it", async () => {
    const id = await makeQuiz();
    const r = await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 0, 2, 0, 1] }, token);
    assert.equal(r.body.score, 2);
    assert.deepEqual(r.body.results.map((x: any) => x.correct), [true, false, true, false, false]);
    assert.deepEqual(r.body.results[1], { correct: false, answer: 1, chosen: 0, explanation: "Because of Vocabulary.", topic: "Vocabulary" });
  });

  test("TC-QUIZ-09 saves the attempt with topic scores and weak topics (below 70%)", async () => {
    const id = await makeQuiz();
    await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 0, 2, 3, 1] }, token);
    const { Attempt } = await import("../src/models/quiz");
    const a = await Attempt.findOne().lean();
    assert.equal(a!.score, 3);
    const topic = (name: string) => a!.topics.find((t) => t.topic === name);
    assert.deepEqual([topic("Present tense")!.correct, topic("Present tense")!.total], [1, 2]);
    assert.deepEqual([...a!.weakTopics].sort(), ["Present tense", "Vocabulary"]);
  });

  test("TC-QUIZ-10 every question must be answered, with a choice from 0 to 3", async () => {
    const id = await makeQuiz();
    const few = await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 1] }, token);
    assert.equal(few.status, 400);
    assert.match(few.body.error, /every question/);
    assert.equal((await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 1, 2, 3, 4] }, token)).status, 400);
    assert.equal((await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 1, 2, 3, -1] }, token)).status, 400);
  });

  test("TC-QUIZ-11 a student cannot submit another student's quiz", async () => {
    const id = await makeQuiz();
    const other = await registerStudent(app, { email: "sumi@example.com" });
    const r = await app.call("POST", `/quizzes/${id}/submit`, { answers: [0, 1, 2, 3, 0] }, other.token);
    assert.equal(r.status, 404);
  });

  test("TC-QUIZ-12 unknown or malformed quiz id gives 404", async () => {
    assert.equal((await app.call("POST", "/quizzes/64b000000000000000000000/submit", { answers: [0] }, token)).status, 404);
    assert.equal((await app.call("POST", "/quizzes/nope/submit", { answers: [0] }, token)).status, 404);
  });
});

describe("GET /quizzes/attempts", () => {
  test("TC-QUIZ-13 lists only the student's own results, newest first, with the chapter title", async () => {
    const first = await makeQuiz();
    await app.call("POST", `/quizzes/${first}/submit`, { answers: [0, 0, 0, 0, 0] }, token);
    const second = await makeQuiz();
    await app.call("POST", `/quizzes/${second}/submit`, { answers: [0, 1, 2, 3, 0] }, token);
    const other = await registerStudent(app, { email: "sumi@example.com" });
    const theirs = await makeQuiz(other.token);
    await app.call("POST", `/quizzes/${theirs}/submit`, { answers: [0, 1, 2, 3, 0] }, other.token);

    const r = await app.call("GET", "/quizzes/attempts", undefined, token);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.map((a: any) => a.score), [5, 2]);
    assert.equal(r.body[0].chapterId.title, "Unit 1 Greetings");
  });

  test("TC-QUIZ-14 shows at most the last 10 results", async () => {
    const { Attempt } = await import("../src/models/quiz");
    const { User } = await import("../src/models/user");
    const me = await User.findOne({ email: "rahim@example.com" });
    await Attempt.insertMany(Array.from({ length: 12 }, (_, i) => ({ userId: me!._id, chapterId, quizId: chapterId, score: i, total: 5 })));
    const r = await app.call("GET", "/quizzes/attempts", undefined, token);
    assert.equal(r.body.length, 10);
  });
});
