import { describe, expect, it } from "vitest";
import {
  stack,
  stPeriod,
  stTrack,
  tiles,
  tlCovers,
  tlLayout,
} from "../../shared/mini/games/arena";
describe("airship port", () => {
  it("only a partner can light each beacon, once, and a late tap cannot light the next floor", () => {
    const s = stack.init(2);
    stack.tick!(s, 400);
    const t = stPeriod(1) / 4,
      signal = () => stack.act(s, 1, "signal", { level: 1, t }, 400 + t);
    expect(() => stack.act(s, 0, "signal", { level: 1, t }, 400 + t)).toThrow();
    signal();
    expect(s.beacon).toBe("lit");
    expect(signal).toThrow();
    stack.act(s, 0, "drop", { t: t + 100 }, 500 + t);
    expect(s.score).toEqual([1, 1]);
    expect(s.slabs[1].d).toBeCloseTo(100 - ((520 * 100) / stPeriod(1)) * 0.55);
    expect(s.links).toBe(1);
    expect(signal).toThrow();
    expect(() =>
      stack.act(s, 0, "signal", { level: 2, t }, 500 + t + 1800),
    ).not.toThrow();
    expect(s.beacon).toBe("miss");
  });
  it("restores both axes on floor four and still crosses centre on every course", () => {
    const s = stack.init(2);
    stack.tick!(s, 0);
    for (let i = 1; i <= 12; i++) {
      const t = stPeriod(i) / 4 + (i <= 2 ? 100 : 0);
      expect(stTrack(i, stPeriod(i) / 4)).toBeCloseTo(0);
      stack.act(s, s.turn, "drop", { t }, s.since! + t);
      if (i === 4) {
        expect(s.slabs[i].d).toBeGreaterThan(s.slabs[i - 1].d);
        expect(s.slabs[i].w).toBeGreaterThan(s.slabs[i - 1].w);
      }
    }
    expect(stTrack(9, 0)).toBe(130);
  });
});
describe("farm fair", () => {
  it("claims one shared order, then the other player can race for the next", () => {
    const s = tiles.init(47),
      target = s.order;
    const top = s.tiles
      .map((t, i) => (t.z === 3 ? i : -1))
      .filter((i) => i >= 0);
    for (const q of [0, 1] as const)
      for (const i of top.slice(0, 3)) {
        s.faces[q][i] = target;
        tiles.act(s, q, "pick", { i }, 0);
      }
    expect(s.deliveries).toEqual([1, 0]);
    expect(s.hooks).toEqual([2, 1]);
    expect(s.order).not.toBe(target);
  });
  it("lets you fish a buried match only for a pair and consumes a hook", () => {
    const s = tiles.init(80),
      k = s.faces[0][0];
    s.order = (k + 1) % 8;
    const a = s.tiles.findIndex((t, i) => s.tiles.some((b) => tlCovers(t, b)));
    s.faces[0][a] = k;
    expect(() => tiles.act(s, 0, "hook", { i: a }, 0)).toThrow();
    for (const i of [46, 47]) {
      s.faces[0][i] = k;
      tiles.act(s, 0, "pick", { i }, 0);
    }
    tiles.act(s, 0, "hook", { i: a }, 0);
    expect(s.hooks[0]).toBe(0);
    expect(s.tray[0]).toEqual([]);
    expect(s.gone[1][a]).toBe(false);
  });
  it("always has a route to clear by uncovering batch by batch", () => {
    for (let seed = 0; seed < 24; seed++) {
      const s = tiles.init(seed);
      const path: number[] = [];
      expect(tlLayout({ r: seed }, path)).toEqual(s.tiles);
      const levels = new Set();
      for (const i of path) {
        const view = tiles.view(s, 0).blocks[0];
        if (view.b === "arena") levels.add(view.data.stage);
        tiles.act(s, 0, "pick", { i }, 0);
      }
      expect([...levels]).toEqual([1, 2, 3]);
      expect(s.lost).toBeNull();
      expect(tiles.end(s)?.stats.winner).toBe(0);
      expect(tiles.end(s)?.highlights[0]).toBe("玩家 1先清空了全部牌");
    }
  });
});
