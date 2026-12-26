import { describe, it, expect } from "vitest";
import {
  quickdraw, stopwatch, tug, simon, whack, schulte, stroop, mathrace, pat7,
} from "../../shared/mini/games/action";

describe("mini games, batch 7 rules", () => {
  it("quick draw: tapping before the heart gives the round away", () => {
    const s = quickdraw.init(1);
    quickdraw.tick!(s, 0);
    quickdraw.act(s, 0, "tap", {}, 100);
    expect(s.score).toEqual([0, 1]);
    quickdraw.tick!(s, 1000);
    expect(s.shown).toBe(false);
    quickdraw.tick!(s, 10_000);
    expect(s.shown).toBe(true);
    quickdraw.act(s, 0, "tap", {}, 10_050);
    expect(s.score).toEqual([1, 1]);
  });
  it("stopwatch gives the round to the closer stop", () => {
    const s = stopwatch.init(2);
    s.target = 5;
    stopwatch.tick!(s, 0);
    stopwatch.act(s, 0, "stop", {}, 300 + 5200);
    expect(() => stopwatch.act(s, 0, "stop", {}, 9000)).toThrow();
    stopwatch.act(s, 1, "stop", {}, 300 + 4500);
    expect(s.score).toEqual([1, 0]);
    expect(s.round).toBe(1);
  });
  it("tug of war moves the bow and ends on time", () => {
    const s = tug.init(3);
    expect(() => tug.act(s, 0, "pull", {}, 0)).toThrow(); // not started
    tug.tick!(s, 0);
    tug.act(s, 0, "pull", {}, 10);
    tug.act(s, 0, "pull", {}, 20);
    tug.act(s, 1, "pull", {}, 30);
    expect(s.rope).toBe(-1);
    tug.tick!(s, 25_000);
    expect(tug.end(s)?.stats.winner).toBe(0);
  });
  it("simon grows the sequence and passes the turn", () => {
    const s = simon.init(4);
    const first = s.turn;
    simon.act(s, first, "go", {}, 0);
    simon.act(s, first, "pad", { i: s.seq[0] }, 0);
    expect(s.seq).toHaveLength(2);
    expect(s.turn).toBe(1 - first);
    simon.act(s, s.turn, "go", {}, 0);
    simon.act(s, s.turn, "pad", { i: (s.seq[0] + 1) % 4 }, 0);
    expect(simon.end(s)?.value).toContain("1");
  });
  it("whack-a-mole: only the mole can be hit, and it hides again", () => {
    const s = whack.init(5);
    whack.tick!(s, 0);
    expect(s.mole).toBeGreaterThanOrEqual(0);
    expect(() => whack.act(s, 0, "whack", { i: (s.mole + 1) % 9 }, 0)).toThrow();
    whack.tick!(s, 2000);
    expect(s.mole).toBe(-1);
    whack.tick!(s, 2500);
    whack.act(s, 1, "whack", { i: s.mole }, 2600);
    expect(s.score).toEqual([0, 1]);
  });
  it("schulte counts slips and wins at 25", () => {
    const s = schulte.init(6);
    schulte.act(s, 0, "find", { i: s.board.indexOf(2) }, 0);
    expect(s.slips[0]).toBe(1);
    schulte.act(s, 0, "find", { i: s.board.indexOf(1) }, 300); // still waiting: ignored
    expect(s.next[0]).toBe(1);
    for (let n = 1; n <= 25; n++) schulte.act(s, 0, "find", { i: s.board.indexOf(n) }, 1000);
    expect(schulte.end(s)?.stats.winner).toBe(0);
  });
  it("stroop wants the ink, not the word", () => {
    const s = stroop.init(7);
    expect(s.ink).not.toBe(s.word);
    stroop.act(s, 0, "ink", { v: s.word }, 0);
    expect(s.locked[0]).toBe(true);
    stroop.act(s, 1, "ink", { v: s.ink }, 0);
    expect(s.score).toEqual([0, 1]);
    expect(s.round).toBe(1);
  });
  it("math race takes the first right answer", () => {
    const s = mathrace.init(8);
    s.a = 7; s.b = 6; s.op = "×";
    mathrace.act(s, 1, "answer", { text: "41" }, 0);
    expect(() => mathrace.act(s, 1, "answer", { text: "42" }, 0)).toThrow();
    mathrace.act(s, 0, "answer", { text: "42" }, 0);
    expect(s.score).toEqual([1, 0]);
  });
  it("pat seven: clap on sevens, and slow players lose", () => {
    const s = pat7.init(2);
    s.turn = 0;
    s.n = 6;
    pat7.act(s, 0, "say", { v: 0 }, 0);
    pat7.act(s, 1, "say", { v: 1 }, 100); // 7
    expect(s.n).toBe(8);
    pat7.tick!(s, 100 + 7000);
    expect(pat7.end(s)?.stats.winner).toBe(1);
    const t = pat7.init(2);
    t.turn = 0;
    t.n = 14;
    pat7.act(t, 0, "say", { v: 0 }, 0);
    expect(pat7.end(t)?.stats.winner).toBe(1);
  });
});
