import { describe, expect, it } from "vitest";
import { outlinePoints } from "../../web/src/games/ClassicTools";
import { setting } from "../../web/src/games/Gauge";
import { gardenCell } from "../../web/src/games/Mill";
import { breaths, replies } from "../../web/src/games/board-sight";
import type { Cell } from "../../shared/mini/kit";
import { balanceAngle } from "../../web/src/games/Workshop";
describe("direct manipulation", () => {
  it("drops the heavier pan, with the target on the right", () => {
    expect(balanceAngle(12, 1)).toBeGreaterThan(0);
    expect(balanceAngle(24, 1)).toBe(0);
    expect(balanceAngle(36, 1)).toBeLessThan(0);
    expect(balanceAngle(48, 2)).toBe(0);
    expect(balanceAngle(47, 2)).toBeGreaterThan(0);
  });
  it("maps all pipes bijectively, with the waterwheel above and the five planters below", () => {
    const garden = Array.from({ length: 25 }, (_, i) => gardenCell(i));
    expect(new Set(garden).size).toBe(25);
    expect(garden[10]).toBe(2);
    for (let i = 0; i < 25; i++) {
      expect(garden[i]).toBeGreaterThanOrEqual(0);
      expect(garden[i]).toBeLessThan(25);
      if (i % 5 === 4) expect(garden[i]).toBeGreaterThanOrEqual(20);
      else expect(garden[i + 1]).toBe(garden[i] + 5);
      if (i < 20) expect(garden[i + 5]).toBe(garden[i] - 1);
    }
  });
  it("selects within the surviving arc, including double calls and the last single value", () => {
    expect(setting(-1, 1, 5, 35)).toBe(5);
    expect(setting(0, -1, 5, 35)).toBe(20);
    expect(setting(1, 1, 5, 35)).toBe(35);
    expect(setting(1, 0, 5, 5)).toBe(5);
  });
  for (const kind of ["heart", "star"] as const)
    it(
      kind + " sends one bounded, closed stroke in either drag direction",
      () => {
        for (const [x, y] of [
          [0, 0],
          [0, 1000],
          [1000, 1000],
          [1000, 0],
          [301, 622],
        ]) {
          const line = outlinePoints(kind, [x, y], [1000 - x, 1000 - y]);
          expect(line.length).toBeLessThanOrEqual(128);
          expect(line.length % 2).toBe(0);
          expect(line.slice(-2)).toEqual(line.slice(0, 2));
          expect(
            line.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000),
          ).toBe(true);
        }
      },
    );
  it("counts liberties after a capture without wrapping to another row", () => {
    const cells: Cell[] = Array.from({ length: 25 }, () => ({}));
    cells[5].k = "a";
    cells[3].k = "a";
    cells[9].k = "b";
    const p = breaths(cells, 4, 0, [9], 5);
    expect([...p.joined]).toEqual([4, 3]);
    expect([...p.empty].sort()).toEqual([2, 8, 9]);
  });
  it("returns the shield when it would prevent the only legal reply", () => {
    const cells: Cell[] = Array.from({ length: 64 }, () => ({}));
    cells[0].k = "b";
    expect(replies(cells, 1, [], 0, true)).toEqual({
      moves: [2],
      refunded: true,
    });
    expect(replies(cells, 1, [], 0, false)).toEqual({
      moves: [2],
      refunded: false,
    });
    cells[0] = {};
    cells[7].k = "b";
    expect(replies(cells, 8, [], 0, false).moves).toEqual([]);
  });
});
