import { describe, it, expect } from "vitest";
import { stepJar, overflowing, RAD, LEFT, RIGHT, FLOOR, type Fruit } from "../../web/src/games/arena/melon-sim";

function rng(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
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
          fs.push({ x: LEFT + 30 + r() * 230, y: 46, vx: 0, vy: 0, lv: Math.floor(r() * 4), born: clock });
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
