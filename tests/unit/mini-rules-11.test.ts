import { describe, it, expect } from "vitest";
import {
  stack,
  stOffset,
  stPeriod,
  ST_BASE,
  ST_RANGE,
  melon,
  MELON_TIME,
  tiles,
  tlCovers,
  TRAY,
} from "../../shared/mini/games/arena";
import { MiniEngine } from "../../server/games/mini";
import { vi } from "vitest";

describe("mini games, batch 11 rules", () => {
  it("叠叠高: the slab starts at one end and passes the middle a quarter of the way through", () => {
    expect(stOffset(1, 0)).toBe(-ST_RANGE);
    expect(stOffset(1, stPeriod(1) / 4)).toBeCloseTo(0);
    expect(stOffset(1, stPeriod(1) / 2)).toBeCloseTo(ST_RANGE);
  });
  it("叠叠高: an offset drop trims the slab, a centred one grows it, a miss loses", () => {
    const s = stack.init(2);
    stack.tick!(s, 1000);
    const turn = s.turn;
    const per = stPeriod(1);
    // 30 units past the middle; the first slab slides front to back (z)
    const t = per / 4 + (30 / (4 * ST_RANGE)) * per;
    stack.act(s, turn, "drop", { t }, 1000 + t);
    expect(s.slabs[1].d).toBeCloseTo(ST_BASE - 30);
    expect(s.slabs[1].z).toBeCloseTo(30);
    expect(s.slabs[1].w).toBe(ST_BASE);
    expect(s.turn).toBe(1 - turn);
    expect(() => stack.act(s, turn, "drop", { t: 0 }, 5000)).toThrow();
    // A screen that claims a much earlier time is held to at most 700 ms before what the server saw.
    const since = s.since!;
    const per2 = stPeriod(2);
    stack.act(
      s,
      s.turn,
      "drop",
      { t: per2 / 4 - 5000 },
      since + per2 / 4 + 700,
    );
    expect(s.slabs[2].w).toBe(ST_BASE); // perfect along x: no trim
    expect(s.slabs[2].d).toBeCloseTo(ST_BASE - 30);
    expect(s.score[1 - turn]).toBe(2);
    stack.act(s, s.turn, "drop", { t: 0 }, s.since!); // at the far end: misses
    expect(stack.end(s)?.stats.winner).toBe(1 - turn);
  });
  it("pausing keeps the tower stable and moves an active mole timer", () => {
    const ctx = {
      custom: [],
      seen: [],
      pair: 0,
      imageRatio: 1,
      emit: vi.fn(),
      seenQuestion: vi.fn(),
      gallery: vi.fn(),
    };
    const g = new MiniEngine("m-stack", "r", {}, 3, 0, ctx as any);
    const tower = structuredClone(g.state);
    g.shift(5000);
    expect(g.state).toEqual(tower);
    const mole = new MiniEngine("m-whack", "r", {}, 3, 0, ctx as any);
    mole.act(mole.state.turn, "play", { i: mole.state.den }, 1000);
    const deadline = mole.state.deadline;
    mole.shift(5000);
    expect(mole.state.deadline).toBe(deadline + 5000);
    expect(mole.tick(deadline)).toBe(false);
    expect(mole.tick(deadline + 5000)).toBe(true);
  });
  it("合成大西瓜: merges score, big ones send fruit across, time ends it", () => {
    const s = melon.init(1);
    expect(() => melon.act(s, 0, "merge", { seq: 0, lvs: [1] }, 0)).toThrow(); // not started
    melon.tick!(s, 0);
    melon.act(s, 0, "merge", { seq: 0, lvs: [1, 2, 6] }, 2000);
    expect(s.score[0]).toBe(1 + 3 + 21);
    expect(s.junk[1]).toBe(2);
    expect(() =>
      melon.act(s, 1, "merge", { seq: 0, lvs: [0] }, 2000),
    ).toThrow();
    expect(() =>
      melon.act(s, 1, "merge", { seq: 0, lvs: Array(41).fill(1) }, 2000),
    ).toThrow();
    melon.tick!(s, 1500 + MELON_TIME);
    expect(melon.end(s)?.stats.winner).toBe(0);
  });
  it("合成大西瓜: an overflowing jar loses", () => {
    const s = melon.init(1);
    melon.tick!(s, 0);
    melon.act(s, 0, "merge", { seq: 0, lvs: [9] }, 2000);
    melon.act(s, 0, "over", {}, 3000);
    expect(melon.end(s)?.stats.winner).toBe(1);
  });
  it("叠了个叠: covered tiles can't be picked, three alike clear, a full tray loses", () => {
    const s = tiles.init(4);
    expect(s.tiles).toHaveLength(48);
    const counts = new Map<number, number>();
    s.tiles.forEach((t) => counts.set(t.k, (counts.get(t.k) || 0) + 1));
    expect([...counts.values()].every((c) => c % 3 === 0)).toBe(true);
    const covered = s.tiles.findIndex((a) =>
      s.tiles.some((b) => tlCovers(a, b)),
    );
    expect(() => tiles.act(s, 0, "pick", { i: covered }, 0)).toThrow();
    // Put three alike on top by hand and pick them.
    const top = s.tiles.map((t, i) => i).filter((i) => s.tiles[i].z === 3);
    for (const i of top.slice(0, 3)) s.faces[0][i] = 0;
    for (const i of top.slice(0, 3)) tiles.act(s, 0, "pick", { i }, 0);
    expect(s.tray[0]).toEqual([]);
    expect(s.gone[1].some(Boolean)).toBe(false); // the other pile is untouched
    // Undo puts the last tile back, once.
    tiles.act(s, 1, "pick", { i: top[0] }, 0);
    tiles.act(s, 1, "undo", {}, 0);
    expect(s.gone[1][top[0]]).toBe(false);
    expect(() => tiles.act(s, 1, "undo", {}, 0)).toThrow();
    // Fill player 2's tray with pairs that never make three.
    s.tray[1] = [];
    const byKind = new Map<number, number[]>();
    s.tiles.forEach((t, i) => byKind.set(t.k, [...(byKind.get(t.k) || []), i]));
    const picks = [...byKind.values()]
      .flatMap((v) => v.slice(0, 2))
      .slice(0, TRAY);
    s.gone[1] = s.tiles.map((_, i) => !picks.includes(i));
    for (const i of picks) tiles.act(s, 1, "pick", { i }, 0);
    expect(tiles.end(s)?.stats.winner).toBe(0);
    expect(tiles.end(s)?.highlights[0]).toBe("玩家 2的收纳槽已满");
  });
});
