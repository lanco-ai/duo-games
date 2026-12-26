import { describe, it, expect } from "vitest";
import {
  tug,
  whack,
  mathrace,
  quickdraw,
  stopwatch,
  type ReflexData,
} from "../../shared/mini/games/action";

describe("reflex mechanics", () => {
  it("tug rewards the first accurate pull per beat only", () => {
    const s = tug.init(1);
    tug.tick!(s, 100);
    tug.act(s, 0, "pull", {}, 640);
    expect(s.rope).toBe(-3);
    tug.act(s, 0, "pull", {}, 660);
    tug.act(s, 0, "pull", {}, 675);
    expect(s.rope).toBe(-4);
    tug.act(s, 1, "pull", {}, 730);
    expect(s.rope).toBe(-1);
    tug.act(s, 0, "pull", {}, 2000);
    expect(s.rope).toBe(-4);
  });
  it("shrinks windows, scores golden moles and ignores stale hits", () => {
    const s = whack.init(1);
    for (let n = 1; n <= 20; n++) {
      const t = n * 2000;
      whack.tick!(s, t);
      expect(s.until - t).toBe(1300 - 35 * (n - 1));
      whack.act(s, 0, "whack", { i: s.mole }, n === 1 ? s.until : t + 110);
    }
    // First hit expired. The 19 valid hits include four crowns and six completed streaks.
    expect(s.chain).toEqual([19, 0]);
    expect(s.score).toEqual([19 + 4 * 2 + 6, 0]);
    expect(whack.end(s)?.stats.winner).toBe(0);
  });
  it("shows the decoy without revealing when the heart will appear", () => {
    const s = quickdraw.init(1);
    quickdraw.tick!(s, 0);
    quickdraw.tick!(s, s.at! - s.decoyOffset + 100);
    const view = quickdraw.view(s, 0) as { reflex?: ReflexData };
    expect(view.reflex?.star).toBe(true);
    expect(view.reflex?.shown).toBe(false);
    expect(view.reflex).not.toHaveProperty("at");
    quickdraw.act(s, 1, "tap", {}, s.at! - s.decoyOffset + 110);
    expect(s.score).toEqual([1, 0]);
  });
  it("keeps the opponent's stop private", () => {
    const s = stopwatch.init(20);
    stopwatch.tick!(s, 0);
    expect(() => stopwatch.act(s, 0, "stop", {}, 100)).toThrow();
    stopwatch.act(s, 0, "stop", {}, s.start! + 3300);
    const view = stopwatch.view(s, 1) as { reflex?: ReflexData };
    expect(view.reflex?.stop).toBeNull();
  });
  it("produces nonnegative integer keypad answers and a mixed final phase", () => {
    for (let seed = 1; seed < 16; seed++) {
      const s = mathrace.init(seed);
      for (let n = 0; n < 10; n++) {
        const answer =
          (s.op === "+"
            ? s.a + s.b
            : s.op === "−"
              ? s.a - s.b
              : s.op === "×"
                ? s.a * s.b
                : s.a / s.b) + s.extra;
        expect(Number.isInteger(answer) && answer >= 0).toBe(true);
        expect(s.extra !== 0).toBe(n >= 6);
        mathrace.act(s, 0, "answer", { text: String(answer) }, 0);
      }
      expect(s.score[0]).toBe(10);
    }
  });
});
