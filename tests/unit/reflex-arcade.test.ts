import { describe, expect, it } from "vitest";
import {
  quickdraw as q,
  stopwatch as watch,
  simon,
  whack,
  schulte,
  mathrace as race,
  stroop as mix,
  pat7 as drum,
  type ReflexData,
} from "../../shared/mini/games/action";
import { MiniEngine } from "../../server/games/mini";
import type { MiniView } from "../../shared/mini/kit";
const data = (v: MiniView) => (v as MiniView & { reflex: ReflexData }).reflex;

describe("arcade showdowns", () => {
  it("feints once on the other screen, keeps the lane hidden and awards the wrong lantern to the rival", () => {
    const s = q.init(22);
    s.round = 2;
    q.tick!(s, 100);
    q.act(s, 0, "feint", {}, 180);
    expect(data(q.view(s, 0)).fooled).toBe(false);
    expect(data(q.view(s, 1)).fooled).toBe(true);
    expect(data(q.view(s, 1)).lane).toBeUndefined();
    expect(() => q.act(s, 0, "feint", {}, 200)).toThrow();
    q.tick!(s, 600);
    expect(data(q.view(s, 1)).fooled).toBe(false);
    q.tick!(s, s.at! + 10);
    expect(data(q.view(s, 1)).lane).toBe(s.lane);
    expect(() => q.act(s, 0, "tap", {}, s.at! + 20)).toThrow();
    q.act(s, 0, "tap", { i: 1 - s.lane }, s.at! + 45);
    expect(s.score).toEqual([0, 1]);
  });
  it("a resonance ticket replaces ordinary scoring and is private until the reveal", () => {
    for (const offset of [250, 251, 401]) {
      const s = watch.init(19);
      watch.tick!(s, 1);
      const goal = s.start! + s.target * 1000;
      const before = structuredClone(watch.view(s, 1));
      watch.act(s, 0, "stop", { sync: true }, goal);
      expect(watch.view(s, 1)).toEqual(before);
      watch.act(s, 1, "stop", {}, goal + offset);
      expect(s.score).toEqual([offset === 250 ? 2 : 0, 0]);
      expect(data(watch.view(s, 1)).errors).toEqual([0, offset]);
      watch.tick!(s, goal + 1000);
      expect(() =>
        watch.act(s, 0, "stop", { sync: true }, s.start! + 200),
      ).toThrow();
      expect(s.stops[0]).toBeNull();
    }
  });
  it("two close but both inaccurate stops miss the resonance", () => {
    const s = watch.init(2);
    watch.tick!(s, 1);
    for (const k of [0, 1] as const)
      watch.act(
        s,
        k,
        "stop",
        { sync: true },
        s.start! + s.target * 1000 + 410 + k,
      );
    expect(s.score).toEqual([0, 0]);
  });
  it("alternates a reverse melody without leaking the hidden notes, and spends a shield only once", () => {
    const s = simon.init(4);
    s.seq = [3, 1, 0];
    simon.act(s, 0, "go", {}, 0);
    for (const seat of [0, 1] as const) {
      expect(data(simon.view(s, seat)).sequence).toBeUndefined();
      expect(simon.view(s, seat).blocks.some((b) => b.b === "text")).toBe(
        false,
      );
    }
    simon.act(s, 0, "pad", { i: 0 }, 0);
    expect(() => simon.act(s, 0, "pad", { i: 1 }, 0)).toThrow("NOT_YOUR_TURN");
    simon.act(s, 1, "pad", { i: 1 }, 0);
    simon.act(s, 0, "pad", { i: 3 }, 0);
    expect(s.shield).toBe(true);
    simon.act(s, 1, "go", {}, 0);
    simon.act(s, 1, "pad", { i: 2 }, 0);
    expect(s.shield).toBe(false);
    expect(simon.end(s)).toBeNull();
    expect(s.pos).toBe(0);
    simon.act(s, 1, "pad", { i: 2 }, 0);
    expect(simon.end(s)?.stats.length).toBe(3);
  });
  it("reserves distinct holes, supports combos and contested nuts, and clears unclaimed nuts", () => {
    for (const [spawned, score] of [
      [6, 1],
      [11, 2],
      [20, 4],
    ]) {
      const s = whack.init(11);
      s.spawned = spawned - 1;
      whack.tick!(s, 100);
      expect(new Set([s.mole, s.nut, s.trap, s.thorn]).size).toBe(4);
      const nut = s.nut;
      whack.act(s, 0, "whack", { i: nut }, 110);
      expect(() => whack.act(s, 1, "whack", { i: nut }, 120)).toThrow();
      const solo = structuredClone(s);
      whack.act(solo, 0, "whack", { i: s.mole }, 130);
      expect(solo.score[0]).toBe(spawned === 20 ? 5 : 3);
      const late = structuredClone(s);
      whack.tick!(late, s.until);
      expect(late.holder).toBeNull();
      whack.act(s, 1, "whack", { i: s.mole }, 145);
      expect(s.score).toEqual([0, score]);
    }
  });
  it("clean checkpoints disrupt only the rival and each tide is a permutation", () => {
    const s = schulte.init(91);
    const initial = data(schulte.view(s, 1)).order;
    for (let n = 1; n <= 20; n++) {
      schulte.act(s, 0, "find", { i: s.board.indexOf(n) }, 100 * n);
      const order = data(schulte.view(s, 1)).order!;
      expect(new Set(order).size).toBe(25);
      if (n % 5 === 0) expect(order).not.toEqual(initial);
    }
    expect(s.tide).toEqual([0, 4]);
    expect(() =>
      schulte.act(s, 1, "find", { i: s.board.indexOf(1), tide: 0 }, 3000),
    ).toThrow("STALE");
    const clean = schulte.init(22);
    schulte.act(clean, 0, "find", { i: clean.board.indexOf(3) }, 0);
    for (let n = 1; n <= 5; n++)
      schulte.act(clean, 0, "find", { i: clean.board.indexOf(n) }, 1000);
    expect(clean.tide).toEqual([0, 0]);
    expect(clean.clean[0]).toBe(true);
  });
  it("requires the complete colour formula and rejects repeats of a previous step", () => {
    const s = mix.init(6);
    s.round = 9;
    expect(data(mix.view(s, 0)).layers).toEqual([2, 1, 0]);
    expect(data(mix.view(s, 1)).layers).toEqual([0, 1, 2]);
    expect(new Set([s.ink, s.word, s.cap]).size).toBe(3);
    mix.act(s, 0, "ink", { v: s.cap, step: 0 }, 0);
    expect(() => mix.act(s, 0, "ink", { v: s.cap, step: 0 }, 0)).toThrow(
      "STALE",
    );
    expect(s.score).toEqual([0, 0]);
    expect(data(mix.view(s, 1)).rivalStep).toBe(1);
    for (const v of [s.ink, s.word, s.cap]) mix.act(s, 1, "ink", { v }, 0);
    expect(mix.end(s)?.stats.score1).toBe(1);
  });
  it("lets the pilot choose a route while giving both players the same integral solution", () => {
    for (const course of ["×", "÷"]) {
      const s = race.init(2);
      for (let n = 0; n < 10; n++) {
        const answer =
          (s.op === "+"
            ? s.a + s.b
            : s.op === "−"
              ? s.a - s.b
              : s.op === "×"
                ? s.a * s.b
                : s.a / s.b) + s.extra;
        if (n >= 3) {
          expect(s.op).toBe(course);
          expect(data(race.view(s, 0)).inverse).toBe(true);
          expect(data(race.view(s, 1)).inverse).toBe(n === 9);
          const lhs = answer - s.extra;
          expect(s.op === "×" ? lhs / s.b : lhs * s.b).toBe(s.a);
          expect(race.view(s, 0).blocks[0]).toMatchObject({
            text: expect.stringContaining("□"),
          });
        }
        race.act(s, 0, "answer", { text: String(answer), course }, 1000);
      }
      expect(s.score[0]).toEqual(10);
    }
  });
  it("keeps the same clock for the two strokes and the same seat for the rebound", () => {
    const s = drum.init(0);
    s.n = 63;
    drum.tick!(s, 1000);
    drum.act(s, 0, "say", { v: 1 }, 1300);
    expect(s.follow).toBe(true);
    expect(s.n).toBe(63);
    expect(s.deadline).toBe(4000);
    const late = structuredClone(s);
    drum.act(late, 0, "say", { v: 1 }, 4000);
    expect(late.loser).toBe(0);
    drum.act(s, 0, "say", { v: 1 }, 3999);
    expect(s.n).toBe(64);
    expect(s.turn).toBe(0);
    drum.act(s, 0, "say", { v: 0 }, 4000);
    expect(s.turn).toBe(1);
  });
  it("rejects a repeated phrase and preserves the remaining challenge time", () => {
    const e = new MiniEngine("m-pat7", "q", {}, 0, 0, { emit() {} } as any);
    e.state.n = 70;
    e.tick(1000);
    e.act(0, "rhythm", { values: [2,1,1,1,1], r: 0 }, 1200);
    expect(() => e.act(0, "rhythm", { values: [2,1,1,1,1], r: 0 }, 1201)).toThrow("STALE");
    e.shift(9000);
    expect(e.state.deadline).toBe(22200);
    e.act(1, "rhythm", { i: 5, r: 1 }, 12000);
    expect(e.state.n).toBe(75);
  });
});
