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
      for (let t = 0; t <= 86; t++) {
        const board = grid(pipes.view(s, 0));
        const { wet, exits, focus } = flowRun(board,s.targets);
        const supplied = board.cells.flatMap((c, i) => (c.hl ? [i] : []));
        expect([...wet.keys()].sort((a, b) => a - b)).toEqual(supplied);
        if (pipes.end(s)) {
          expect(pipes.end(s)?.stats.done).toBe(1);
          expect(exits).toHaveLength(5);
          break;
        }
        const w = pipes.view(s, 0).works!;
        expect(
          exits
            .map((i) => 4 - Math.floor(i / 5))
            .filter((i) => w.targets.includes(i))
            .sort(),
        ).toEqual(w.bloom);
        if (!w.clear) {
          expect(focus).toBeGreaterThanOrEqual(0);
          expect(focus).toBeLessThan(25);
        }
        const seat = s.ready[0] ? 1 : 0;
        const action = pipes.bot(s, seat)!;
        pipes.act(s, seat, action[0], action[1], 0);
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
it("requires every outlet at once, keeps the solved board, and waits for both people", () => {
  for (let seed = 0; seed < 120; seed++) {
    const s = pipes.init(seed);
    for (const n of [2, 3, 5]) {
      const r = s.round;
      expect(s.targets).toHaveLength(n);
      expect(pipes.view(s, 0).works?.bloom).toHaveLength(0);
      for (let m = 0; m < 50 && !pipes.view(s, 0).works?.clear; m++) {
        const [cmd, p] = pipes.bot(s, 0)!;
        pipes.act(s, 0, cmd, p, 1);
        expect(s.round).toBe(r);
      }
      const tile = s.tile.slice(),
        taps = s.taps;
      expect(pipes.view(s, 1).works?.bloom).toHaveLength(n);
      expect(pipes.end(s)).toBeNull();
      expect(() => pipes.act(s, 0, "turn", { i: 10, r }, 2)).toThrow();
      pipes.act(s, 1, "continue", { r }, 3);
      expect(() => pipes.act(s, 1, "continue", { r }, 4)).toThrow();
      expect(s.tile).toEqual(tile);
      expect(s.round).toBe(r);
      pipes.act(s, 0, "continue", { r }, 5);
      expect(s.taps).toBe(taps);
      expect(() => pipes.act(s, 0, "turn", { i: 10, r }, 6)).toThrow();
    }
    expect(pipes.end(s)?.stats.done).toBe(1);
  }
});
it("does not bank disconnected flowers or give a free last move", () => {
  const s = pipes.init(5);
  s.tile = s.sol.map((t, i) => t ?? s.tile[i]);
  const a = 4 + (4 - s.targets[0]) * 5,
    b = 4 + (4 - s.targets[1]) * 5;
  s.tile[a] = 5;
  expect(pipes.view(s, 0).works?.bloom).toEqual([s.targets[1]]);
  pipes.act(s, 0, "turn", { i: b }, 1);
  expect(pipes.view(s, 1).works?.bloom).toEqual([]);
  s.taps = 79;
  pipes.act(s, 0, "turn", { i: a }, 2);
  expect(pipes.view(s, 0).works?.bloom).toEqual([s.targets[0]]);
  expect(pipes.end(s)?.stats.done).toBe(0);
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
