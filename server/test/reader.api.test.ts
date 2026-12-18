// Integration tests: digital reader (chapters, search) and line explainer.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, beforeEach, describe, test } from "node:test";
import { registerStudent, startTestApp, type TestApp } from "./helpers/testApp";

let app: TestApp;
let token = "";
let class6Id = "";

before(async () => { app = await startTestApp(); });
after(async () => { await app.stop(); });
beforeEach(async () => {
  await app.reset();
  const { Chapter } = await import("../src/models/chapter");
  const [c6] = await Chapter.create([
    { classLevel: 6, bookTitle: "English For Today", title: "Unit 1 Greetings", order: 1, sentences: ["Rahim goes to school every day.", "He likes (math) very much."] },
    { classLevel: 6, bookTitle: "English For Today", title: "Unit 2 Family", order: 2, sentences: ["Sumi has a small family."] },
    { classLevel: 9, bookTitle: "English For Today", title: "Unit 1 Freedom", order: 1, sentences: ["Rahim reads about freedom."] },
  ]);
  class6Id = c6.id;
  token = (await registerStudent(app, { classLevel: 6 })).token;
});

describe("GET /chapters", () => {
  test("TC-READ-01 lists only the chapters of the student's class, in order, with line counts", async () => {
    const r = await app.call("GET", "/chapters", undefined, token);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.map((c: any) => [c.title, c.lineCount]), [["Unit 1 Greetings", 2], ["Unit 2 Family", 1]]);
  });

  test("TC-READ-02 needs a login", async () => {
    assert.equal((await app.call("GET", "/chapters")).status, 401);
  });
});

describe("GET /chapters/:id", () => {
  test("TC-READ-03 returns the chapter with its sentences", async () => {
    const r = await app.call("GET", `/chapters/${class6Id}`, undefined, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.sentences[0], "Rahim goes to school every day.");
  });

  test("TC-READ-04 unknown or malformed id gives 404, not a crash", async () => {
    assert.equal((await app.call("GET", "/chapters/64b000000000000000000000", undefined, token)).status, 404);
    assert.equal((await app.call("GET", "/chapters/not-an-id", undefined, token)).status, 404);
  });
});

describe("GET /chapters/search", () => {
  test("TC-READ-05 finds sentences in the student's class only", async () => {
    const r = await app.call("GET", "/chapters/search?q=rahim", undefined, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 1);
    assert.equal(r.body[0].text, "Rahim goes to school every day.");
    assert.equal(r.body[0].line, 0);
  });

  test("TC-READ-06 a query shorter than 2 letters returns nothing", async () => {
    assert.deepEqual((await app.call("GET", "/chapters/search?q=r", undefined, token)).body, []);
  });

  test("TC-READ-07 special characters are searched literally (no regex injection)", async () => {
    const r = await app.call("GET", `/chapters/search?q=${encodeURIComponent("(math)")}`, undefined, token);
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 1);
    const bad = await app.call("GET", `/chapters/search?q=${encodeURIComponent(".*(")}`, undefined, token);
    assert.equal(bad.status, 200);
  });
});

describe("POST /explain", () => {
  const sentence = "Rahim goes to school every day.";
  const cached = { bangla: "রহিম প্রতিদিন স্কুলে যায়।", words: [{ en: "every", bn: "প্রতি" }], grammar: "Simple present tense.", example: "Sumi reads every day." };

  test("TC-EXPL-01 rejects a sentence that is too short or too long", async () => {
    assert.equal((await app.call("POST", "/explain", { sentence: "Hi" }, token)).status, 400);
    assert.equal((await app.call("POST", "/explain", { sentence: "a".repeat(401) }, token)).status, 400);
  });

  test("TC-EXPL-02 without an OpenAI key the student gets a clear 503", async () => {
    const r = await app.call("POST", "/explain", { sentence: "A brand new sentence here." }, token);
    assert.equal(r.status, 503);
    assert.match(r.body.error, /OPENAI_API_KEY/);
  });

  test("TC-EXPL-03 a saved explanation is reused (no AI call) and the line is recorded", async () => {
    const { Explanation } = await import("../src/models/explanation");
    const { ExplainedLine } = await import("../src/models/explained");
    // Same normalisation as the server: lower case, single spaces.
    const hash = crypto.createHash("sha1").update(sentence.toLowerCase()).digest("hex");
    await Explanation.create({ hash, sentence, data: cached });

    const r = await app.call("POST", "/explain", { sentence: "  RAHIM goes   to school every day. ", chapterId: class6Id }, token);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, cached);
    assert.equal(await ExplainedLine.countDocuments({ hash }), 1);
  });
});
