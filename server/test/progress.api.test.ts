// Integration tests: progress tracker (finished chapters, study minutes, streak, quiz average, weak topics).
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { registerStudent, startTestApp, type TestApp } from "./helpers/testApp";

let app: TestApp;
let token = "";
let userId = "";
let ch1 = "", ch2 = "", ch9 = "";

// Same day rule as the server: the date in Bangladesh (UTC+6).
const bdDay = (daysAgo = 0) => new Date(Date.now() + 6 * 3600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const summary = async (t = token) => (await app.call("GET", "/progress/summary", undefined, t)).body;

before(async () => { app = await startTestApp(); });
after(async () => { await app.stop(); });
beforeEach(async () => {
  await app.reset();
  const { Chapter } = await import("../src/models/chapter");
  const [a, b, c] = await Chapter.create([
    { classLevel: 6, bookTitle: "English For Today", title: "Unit 1", order: 1, sentences: ["One.", "Two.", "Three."] },
    { classLevel: 6, bookTitle: "English For Today", title: "Unit 2", order: 2, sentences: ["Four.", "Five."] },
    { classLevel: 9, bookTitle: "English For Today", title: "Unit 9", order: 1, sentences: ["Nine."] },
  ]);
  [ch1, ch2, ch9] = [a.id, b.id, c.id];
  const r = await registerStudent(app, { classLevel: 6 });
  token = r.token; userId = r.user.id;
});

describe("GET /progress/summary", () => {
  test("TC-PROG-01 needs a login", async () => {
    assert.equal((await app.call("GET", "/progress/summary")).status, 401);
  });

  test("TC-PROG-02 a new student starts at zero", async () => {
    const s = await summary();
    assert.deepEqual(
      [s.chaptersRead, s.linesExplained, s.quizzesTaken, s.quizAverage, s.streak, s.scansDone, s.todayMinutes, s.goalMinutes],
      [0, 0, 0, null, 0, 0, 0, 10],
    );
    assert.deepEqual([s.classLinesTotal, s.classLinesExplained], [5, 0], "Class 6 has 5 lines; Class 9 is not counted");
    assert.deepEqual([s.topics, s.weakTopics, s.recent, s.lastChapter], [[], [], [], null]);
  });

  test("TC-PROG-03 quiz average, topic scores and weak topics (below 70%)", async () => {
    const { Attempt } = await import("../src/models/quiz");
    await Attempt.create([
      { userId, chapterId: ch1, quizId: ch1, score: 4, total: 5, topics: [{ topic: "Vocabulary", correct: 3, total: 3 }, { topic: "Tense", correct: 1, total: 2 }] },
      { userId, chapterId: ch2, quizId: ch2, score: 2, total: 5, topics: [{ topic: "Vocabulary", correct: 1, total: 2 }, { topic: "Tense", correct: 1, total: 3 }] },
    ]);
    const s = await summary();
    assert.equal(s.quizzesTaken, 2);
    assert.equal(s.quizAverage, 60); // (80% + 40%) / 2
    assert.deepEqual(s.topics.map((t: any) => [t.topic, t.percent]), [["Tense", 40], ["Vocabulary", 80]]); // weakest first
    assert.deepEqual(s.weakTopics.map((t: any) => t.topic), ["Tense"]);
    assert.deepEqual(s.recent.map((r: any) => r.title).sort(), ["Unit 1", "Unit 2"]);
  });

  test("TC-PROG-04 one student never sees another student's progress", async () => {
    const { Attempt } = await import("../src/models/quiz");
    await Attempt.create({ userId, chapterId: ch1, quizId: ch1, score: 5, total: 5 });
    const other = await registerStudent(app, { email: "sumi@example.com" });
    const s = await summary(other.token);
    assert.equal(s.quizzesTaken, 0);
  });

  test("TC-PROG-05 explained lines count toward the class and 'continue reading'", async () => {
    const { ExplainedLine } = await import("../src/models/explained");
    await ExplainedLine.create([
      { userId, hash: "a", chapterId: ch1, lastAt: daysAgo(2) },
      { userId, hash: "b", chapterId: ch1, lastAt: daysAgo(2) },
      { userId, hash: "c", chapterId: ch2, lastAt: daysAgo(0) },
      { userId, hash: "d", chapterId: ch9, lastAt: daysAgo(5) }, // other class
    ]);
    const s = await summary();
    assert.equal(s.linesExplained, 4);
    assert.deepEqual([s.classLinesTotal, s.classLinesExplained], [5, 3]);
    assert.deepEqual(s.lastChapter, { id: ch2, title: "Unit 2", bookTitle: "English For Today", lines: 2, explained: 1 });
  });

  test("TC-PROG-06 counts the student's scans", async () => {
    const { ScanResult } = await import("../src/models/scan");
    await ScanResult.create([{ userId, text: "a" }, { userId, text: "b" }]);
    assert.equal((await summary()).scansDone, 2);
  });
});

describe("streak (days in a row)", () => {
  async function studied(...ago: number[]) {
    const { StudyDay } = await import("../src/models/progress");
    await StudyDay.create(ago.map((n) => ({ userId, day: bdDay(n), seconds: 120 })));
  }

  test("TC-PROG-07 today, yesterday and the day before: 3", async () => {
    await studied(0, 1, 2);
    assert.equal((await summary()).streak, 3);
  });

  test("TC-PROG-08 not yet today, but yesterday and before: the streak is kept (2)", async () => {
    await studied(1, 2);
    assert.equal((await summary()).streak, 2);
  });

  test("TC-PROG-09 a missed day breaks the streak", async () => {
    await studied(0, 2, 3, 4);
    assert.equal((await summary()).streak, 1);
  });

  test("TC-PROG-10 last studied 2 days ago: 0", async () => {
    await studied(2, 3);
    assert.equal((await summary()).streak, 0);
  });

  test("TC-PROG-11 quizzes, explained lines and scans also count as study days", async () => {
    const { Attempt } = await import("../src/models/quiz");
    const { ExplainedLine } = await import("../src/models/explained");
    const { ScanResult } = await import("../src/models/scan");
    await Attempt.create({ userId, chapterId: ch1, quizId: ch1, score: 1, total: 5, createdAt: daysAgo(0) });
    await ExplainedLine.create({ userId, hash: "x", createdAt: daysAgo(1) });
    await ScanResult.create({ userId, text: "x", createdAt: daysAgo(2) });
    assert.equal((await summary()).streak, 3);
  });
});

describe("POST /progress/ping (study time)", () => {
  test("TC-PROG-12 adds up today's study minutes", async () => {
    for (let i = 0; i < 4; i++) assert.equal((await app.call("POST", "/progress/ping", { seconds: 30 }, token)).status, 200);
    const s = await summary();
    assert.equal(s.todayMinutes, 2);
    assert.equal(s.streak, 1, "studying today starts a streak");
  });

  test("TC-PROG-13 seconds must be 1 to 60 (boundary values)", async () => {
    for (const seconds of [0, 61, -5, "30"]) {
      assert.equal((await app.call("POST", "/progress/ping", { seconds }, token)).status, 400, `seconds=${seconds}`);
    }
    assert.equal((await app.call("POST", "/progress/ping", { seconds: 1 }, token)).status, 200);
    assert.equal((await app.call("POST", "/progress/ping", { seconds: 60 }, token)).status, 200);
  });

  test("TC-PROG-14 needs a login", async () => {
    assert.equal((await app.call("POST", "/progress/ping", { seconds: 30 })).status, 401);
  });
});

describe("POST /progress/finish (chapter finished)", () => {
  test("TC-PROG-15 finishing a chapter counts once, even if sent twice", async () => {
    await app.call("POST", "/progress/finish", { chapterId: ch1 }, token);
    await app.call("POST", "/progress/finish", { chapterId: ch1 }, token);
    await app.call("POST", "/progress/finish", { chapterId: ch2 }, token);
    assert.equal((await summary()).chaptersRead, 2);
  });

  test("TC-PROG-16 a malformed chapter id is refused", async () => {
    assert.equal((await app.call("POST", "/progress/finish", { chapterId: "nope" }, token)).status, 400);
    assert.equal((await app.call("POST", "/progress/finish", {}, token)).status, 400);
  });
});
