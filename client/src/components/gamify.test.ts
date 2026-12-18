import { describe, expect, test } from "vitest";
import { BADGES, levelOf, type Stats, xpOf } from "./gamify";

const zero: Stats = { chaptersRead: 0, linesExplained: 0, quizzesTaken: 0, quizAverage: null, streak: 0 };

describe("xpOf", () => {
  test("TC-UI-01 every action earns the right points", () => {
    expect(xpOf(zero)).toBe(0);
    expect(xpOf({ ...zero, linesExplained: 2, chaptersRead: 1, quizzesTaken: 1, scansDone: 1, streak: 1 })).toBe(10 + 40 + 20 + 10 + 10);
  });
});

describe("levelOf", () => {
  test.each([
    [0, 1, "Newbie Reader", 0],
    [49, 1, "Newbie Reader", 98],
    [50, 2, "Word Explorer", 0],
    [200, 3, "Grammar Scout", 0],
  ])("TC-UI-02 %i XP is level %i (%s), %i%% to the next", (xp, level, title, pct) => {
    const l = levelOf(xp);
    expect([l.level, l.title, l.pct]).toEqual([level, title, pct]);
    expect(l.toNext).toBe(l.next - xp);
  });

  test("TC-UI-03 the title stops at the last one for very high XP", () => {
    expect(levelOf(1_000_000).title).toBe("English Champion");
  });
});

describe("BADGES", () => {
  const has = (s: Stats) => BADGES.filter((b) => b.test(s)).map((b) => b.id);

  test("TC-UI-04 a new student has no badges", () => {
    expect(has(zero)).toEqual([]);
  });

  test("TC-UI-05 Sharp Mind needs 3 quizzes AND an 80% average", () => {
    expect(has({ ...zero, quizzesTaken: 3, quizAverage: 79 })).not.toContain("sharp");
    expect(has({ ...zero, quizzesTaken: 2, quizAverage: 95 })).not.toContain("sharp");
    expect(has({ ...zero, quizzesTaken: 3, quizAverage: 80 })).toContain("sharp");
  });

  test("TC-UI-06 streak badges unlock at 3 and 7 days", () => {
    expect(has({ ...zero, streak: 3 })).toEqual(["streak3"]);
    expect(has({ ...zero, streak: 7 })).toEqual(["streak3", "streak7"]);
  });
});
