import { describe, it, expect } from "vitest";
import {
  stepJar,
  overflowing,
  RAD,
  LEFT,
  RIGHT,
  FLOOR,
  type Fruit,
} from "../../web/src/games/arena/melon-sim";

function rng(seed: number) {
  return () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

describe("fruit jar physics", () => {
  it("fruit settles inside the jar, merges, and stays calm", () => {
    for (let seed = 1; seed <= 5; seed++) {
      const r = rng(seed),
        fs: Fruit[] = [],
        merges: number[] = [];
      let clock = 0;
      for (let frame = 0; frame < 120 * 40; frame++) {
        if (frame % 70 === 0 && frame < 120 * 30)
          fs.push({
            x: LEFT + 30 + r() * 230,
            y: 46,
            vx: 0,
            vy: 0,
            lv: Math.floor(r() * 4),
            born: clock,
          });
        stepJar(fs, 1 / 120, clock, (lv) => merges.push(lv));
        clock += 1 / 120;
      }
      expect(merges.length).toBeGreaterThan(5);
      for (const f of fs) {
        expect(Number.isFinite(f.x) && Number.isFinite(f.y)).toBe(true);
        expect(f.x - RAD[f.lv]).toBeGreaterThan(LEFT - 3);
        expect(f.x + RAD[f.lv]).toBeLessThan(RIGHT + 3);
        expect(f.y + RAD[f.lv]).toBeLessThan(FLOOR + 3);
        expect(Math.abs(f.vy)).toBeLessThan(80);
      }
    }
  });
  it("two alike touching become one bigger fruit", () => {
    const fs: Fruit[] = [
      { x: 100, y: 400, vx: 0, vy: 0, lv: 2, born: 0 },
      { x: 140, y: 400, vx: 0, vy: 0, lv: 2, born: 0 },
    ];
    const got: number[] = [];
    stepJar(fs, 1 / 120, 0, (lv) => got.push(lv));
    expect(got).toEqual([3]);
    expect(fs).toHaveLength(1);
    expect(fs[0].lv).toBe(3);
  });
  it("a jar piled above the line counts as full", () => {
    const fs: Fruit[] = [{ x: 150, y: 60, vx: 0, vy: 0, lv: 10, born: 0 }];
    expect(overflowing(fs, 1)).toBe(false);
    expect(overflowing(fs, 2)).toBe(true);
  });
});

import { melon, MAX_CUT, BLADE_COST } from "../../shared/mini/games/arena";
import { sliceHits, starterFruit } from "../../web/src/games/arena/melon-sim";

describe("fruit slicing", () => {
  it("counts a fast swipe in travel order, ignores revisits, and caps a combo at four", () => {
    const row = starterFruit();
    const a = { x: 5, y: 414 },
      b = { x: 292, y: 414 };
    expect(sliceHits(row, [a, b], MAX_CUT)).toEqual(row.slice(0, 4));
    expect(sliceHits(row, [b, a], MAX_CUT)).toEqual(row.slice(2).reverse());
    expect(sliceHits(row, [a, { x: 90, y: 414 }, a], MAX_CUT)).toEqual(
      row.slice(0, 2),
    );
    expect(sliceHits(row, [a, a], MAX_CUT)).toEqual([]);
    expect(
      sliceHits(
        row,
        [
          { x: 0, y: 12 },
          { x: 300, y: 12 },
        ],
        MAX_CUT,
      ),
    ).toEqual([]);
  });
  it("keeps a falling fruit hit, ignores late arrivals, and retires merged hits", () => {
    const [falling, late] = starterFruit();
    falling.y = 185;
    late.y = 30;
    const jar = [falling, late];
    const end = { x: 160, y: 185 };
    const first = sliceHits(jar, [{ x: 0, y: 185 }, end], MAX_CUT);
    expect(first).toEqual([falling]);
    falling.y = 285;
    late.y = 185;
    const rest = [end, { x: 240, y: 185 }];
    expect(sliceHits(jar, rest, MAX_CUT, first)).toEqual([falling]);
    expect(sliceHits([{ ...falling }, late], rest, MAX_CUT, first)).toEqual([]);
  });
  it("rejects all scoring and overflow during the starting countdown", () => {
    const s = melon.init(61);
    melon.tick!(s, 100);
    const before = structuredClone(s);
    expect(melon.bot(s, 0)).toBeNull();
    for (const cmd of ["merge", "over", "slice"]) {
      expect(() =>
        melon.act(s, 0, cmd, { lvs: [6], count: 4, seq: 0 }, 1599),
      ).toThrow();
      expect(s).toEqual(before);
    }
    expect(melon.tick!(s, 1600)).toBe(true);
    melon.act(s, 0, "merge", { seq: 0, lvs: [1] }, 1600);
    expect(s.score[0]).toBe(1);
  });
  it("requires an earned charge, rejects a repeated sequence and assigns attacks to the opponent", () => {
    const s = melon.init(33);
    melon.tick!(s, 0);
    const slice = (seq: number, count: number, now = 5000) =>
      melon.act(s, 0, "slice", { seq, count }, now);
    expect(() => slice(0, 1, 10)).toThrow();
    for (const n of [-1, 0, 0.5, 5, Infinity, NaN])
      expect(() => slice(0, n)).toThrow();
    expect(s.charge).toEqual([BLADE_COST, BLADE_COST]);
    slice(0, 4);
    expect(s.score).toEqual([10, 0]);
    expect(s.junk).toEqual([0, 2]);
    expect(() => slice(1, 2)).toThrow();
    melon.act(s, 0, "merge", { seq: 0, lvs: [1, 1, 1, 1] }, 5100);
    expect(() => slice(1, 2, 5200)).toThrow();
    melon.act(s, 0, "merge", { seq: 1, lvs: [1] }, 5300);
    expect(() => slice(0, 4, 5400)).toThrow();
    slice(1, 3, 5500);
    expect(s.charge).toEqual([0, BLADE_COST]);
    expect(s.junk).toEqual([0, 3]);
    expect(s.score).toEqual([21, 0]);
    expect(s.best).toEqual([4, 0]);
    melon.act(s, 1, "slice", { seq: 0, count: 2 }, 5600);
    expect(s.junk).toEqual([0, 3]);
    expect(s.score).toEqual([21, 3]);
  });
  it("validates a whole merge batch before awarding points or charging the blade", () => {
    const s = melon.init(61);
    melon.tick!(s, 0);
    expect(() => melon.act(s, 1, "merge", { seq: 0, lvs: [5, 0] }, 2000)).toThrow();
    expect(s.charge[1]).toBe(BLADE_COST);
    expect(s.score[1]).toBe(0);
    expect(s.junk[0]).toBe(0);
    melon.act(s, 1, "merge", { seq: 0, lvs: Array(11).fill(1) }, 2100);
    expect(s.charge[1]).toBe(2 * BLADE_COST);
  });
});
