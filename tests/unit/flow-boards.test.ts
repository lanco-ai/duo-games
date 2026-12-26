import { describe, expect, it } from "vitest";
import { arrows } from "../../shared/mini/games/trend";
import { pipes } from "../../shared/mini/games/finale";
import type { MiniView } from "../../shared/mini/kit";
import { arrowOrder, arrowRay, flowRun } from "../../web/src/games/FlowBoards";

const grid = (v: MiniView) => v.blocks.find((b) => b.b === "grid")!;

describe("接水管", () => {
  it("蓝色水流只在已接好的管内，出口和断点与规则一致", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = pipes.init(seed);
      for (let t = 0; t <= 80; t++) {
        const board = grid(pipes.view(s, 0));
        const { wet, exit, focus } = flowRun(board);
        const supplied = board.cells.flatMap((c, i) => (c.hl ? [i] : []));
        expect([...wet.keys()].sort((a, b) => a - b)).toEqual(supplied);
        if (pipes.end(s)) {
          expect(exit >= 0).toBe(pipes.end(s)?.stats.done === 1);
          if (exit >= 0) expect(exit % 5).toBe(4);
          break;
        }
        expect(focus).toBeGreaterThanOrEqual(0);
        expect(focus).toBeLessThan(25);
        const action = pipes.bot(s, 0)!;
        pipes.act(s, 0, action[0], action[1], 0);
      }
    }
  });
  it("从左向右直管按反方向流过，再沿弯头向上送水", () => {
    const s = pipes.init(5);
    s.tile.fill(5);
    s.tile[10] = 10;
    s.tile[11] = 9;
    const run = flowRun(grid(pipes.view(s, 1)));
    expect([...run.wet]).toEqual([
      [10, true],
      [11, false],
      [6, true],
      [1, true],
    ]);
    expect(run.focus).toBe(1);
  });
});
describe("箭头路线", () => {
  it("四边直接飞出不折回相邻行", () => {
    const s = arrows.init(9);
    s.arrow.fill({ s: 0, d: 0 });
    for (const [d, i] of [3, 11, 33, 24].entries()) {
      s.arrow[i] = { s: 0, d };
      expect(arrowRay(grid(arrows.view(s, 0)), i)).toEqual({
        d,
        path: [],
        hit: -1,
      });
    }
  });
  it("探路依次找到第一支可拔的箭，另一人拔走后立即刷新路径", () => {
    for (let seed = 1; seed <= 26; seed++) {
      const s = arrows.init(seed),
        g = grid(arrows.view(s, 0));
      const i = g.cells.findIndex((c, j) => c.on && arrowRay(g, j).hit >= 0);
      if (i < 0) continue;
      arrows.act(s, 0, "scan", { i }, 0);
      const order = arrowOrder(g, i);
      expect(order.at(-1)).toBe(i);
      expect(order.length).toBeGreaterThan(1);
      while (order.length) {
        const board = grid(arrows.view(s, 0));
        expect(arrowOrder(board, i)).toEqual(order);
        const first = order.shift()!;
        expect(arrowRay(board, first).hit).toBe(-1);
        arrows.act(s, s.arrow[first]!.s, "pull", { i: first }, 0);
        expect(s.hits).toBe(0);
      }
      expect(s.scan).toEqual([1, 2]);
    }
  });
});
