import { describe, it, expect } from "vitest";
import type { MiniView, MiniDef } from "../../shared/mini/kit";
import type { Expedition } from "../../shared/mini/expedition";
import {
  jungle,
  darkchess,
  checkers,
  capturego,
  connect6,
  breakthrough,
  isolation,
  quarto,
} from "../../shared/mini/games/board3";

const scene = (v: MiniView) =>
  (v as MiniView & { expedition: Expedition }).expedition;
describe("expedition boards", () => {
  it("jungle requires surviving a full reply, not merely landing on the second altar", () => {
    const s = jungle.init(0);
    s.board[31] = { s: 0, k: 1 };
    s.board[35] = { s: 0, k: 2 };
    s.board[21] = { s: 1, k: 3 };
    jungle.act(s, 0, "tap", { from: 35, i: 28 }, 0);
    expect(s.claim).toBe(0);
    expect(jungle.end(s)).toBeNull();
    const def = structuredClone(s);
    jungle.act(def, 1, "tap", { from: 21, i: 28 }, 0);
    expect(def.claim).toBeNull();
    expect(jungle.end(def)).toBeNull();
    jungle.act(s, 1, "tap", { from: 0, i: 1 }, 0);
    expect(jungle.end(s)?.stats.winner).toBe(0);
  });
  it("a sole central shrine only counts for two at sunset", () => {
    const s = jungle.init(0);
    s.ply = 23;
    s.board[38] = { s: 0, k: 1 };
    jungle.act(s, 0, "tap", { from: 38, i: 31 }, 0);
    expect(s.claim).toBe(0);
    expect(scene(jungle.view(s, 1)).secondary).toEqual([31]);
  });
  it("lantern previews are invariant under hidden-piece permutations, then skip mirrors that were already revealed", () => {
    const s = darkchess.init(4);
    for (const i of [0, 1, 2, 3]) darkchess.act(s, s.turn, "tap", { i }, 0);
    const copy = structuredClone(s);
    [copy.board[6], copy.board[13]] = [copy.board[13], copy.board[6]];
    for (const seat of [0, 1] as const)
      expect(darkchess.view(s, seat)).toEqual(darkchess.view(copy, seat));
    for (const i of [4, 5, 6, 7, 8, 9, 10, 11])
      darkchess.act(s, s.turn, "tap", { i }, 0);
    const view = scene(darkchess.view(s, 0));
    expect(view.stage).toBe(2);
    // The other mirrors of 12 and 19 have already been revealed.
    const open = [12, 19, 11, 20].filter((i) => !s.board[i]!.up);
    expect(view.links?.[12]).toEqual(open);
    darkchess.act(s, s.turn, "tap", { i: 12 }, 0);
    expect(s.lit).toEqual(open);
    expect(s.covered.flat().reduce((n, m) => n + m, 0)).toBe(12 - open.length);
  });
  it("the same revealed positions can trigger a true four-way illumination", () => {
    const s = darkchess.init(3);
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 28, 29, 30, 31, 8, 9])
      darkchess.act(s, s.turn, "tap", { i }, 0);
    const light = scene(darkchess.view(s, 0)).links?.[10];
    expect(light).toEqual([10, 21, 13, 18]);
    darkchess.act(s, s.turn, "tap", { i: 10 }, 0);
    expect(s.lit).toEqual(light);
    expect(s.lit.every((i) => s.board[i]?.up)).toBe(true);
  });
  it("checkers crowns are consumed even when the opponent immediately jumps the new king", () => {
    const s = checkers.init(0);
    const move = (from: number, i: number) =>
      checkers.act(s, s.turn, "tap", { from, i }, 0);
    move(42, 33);
    move(23, 30);
    move(33, 26);
    expect(s.board[26]?.king).toBe(true);
    expect(() => move(30, 39)).toThrow();
    move(17, 35);
    expect(s.board[26]).toBeNull();
    expect(scene(checkers.view(s, 0)).marks).not.toContain(26);
  });
  it("forced chain jumps cannot be bypassed with a forged drag source", () => {
    const s = checkers.init(0);
    s.board.fill(null);
    for (const i of [54, 52]) s.board[i] = { s: 0, king: false };
    for (const i of [45, 27, 43]) s.board[i] = { s: 1, king: false };
    checkers.act(s, 0, "tap", { from: 54, i: 36 }, 0);
    const before = structuredClone(s);
    expect(() => checkers.act(s, 0, "tap", { from: 52, i: 34 }, 0)).toThrow();
    expect(s).toEqual(before);
    checkers.act(s, 0, "tap", { from: 36, i: 18 }, 0);
    expect(s.board[27]).toBeNull();
  });
  it("double pearls are counted only on removal, including the point in the trial view", () => {
    const s = capturego.init(0);
    for (const i of [9, 16, 15, 48, 17, 47])
      capturego.act(s, s.turn, "place", { i }, 0);
    expect(s.caps).toEqual([0, 0]);
    expect(Reflect.get(capturego.view(s, 0), "reading")[23]).toMatchObject({
      removed: [16],
      gain: 2,
    });
    capturego.act(s, 0, "place", { i: 23 }, 0);
    expect(s.caps).toEqual([2, 0]);
    expect(scene(capturego.view(s, 1)).marks).toContain(24);
    expect(capturego.end(s)).toBeNull();
  });
  it("a star forces the next seat's first reply only, another star redirects it", () => {
    const s = connect6.init(0);
    const place = (i: number) => connect6.act(s, s.turn, "place", { i }, 0);
    place(36);
    expect(() => place(0)).toThrow();
    place(40);
    place(60);
    expect(s.link).toBe(40);
    expect(() => place(47)).toThrow();
    place(84);
    place(80);
    expect(s.link).toBe(80);
    expect(scene(connect6.view(s, 1)).secondary).not.toContain(7);
  });
  it("a filled cross releases the constraint instead of deadlocking the board", () => {
    const s = connect6.init(0);
    s.link = 36;
    for (let i = 0; i < 121; i++)
      if (Math.floor(i / 11) === 3 || i % 11 === 3) s.board[i] = i % 2;
    expect(scene(connect6.view(s, 0)).secondary).toHaveLength(0);
    expect(() => connect6.act(s, 0, "place", { i: 0 }, 0)).not.toThrow();
  });
  it("sprints are blocked by either occupied square and expand the wind lanes after crossing", () => {
    const s = breakthrough.init(0);
    const slide = (from: number, i: number) =>
      breakthrough.act(s, s.turn, "tap", { from, i }, 0);
    slide(25, 19);
    slide(7, 12);
    const closed = structuredClone(s);
    closed.board[13] = 1;
    expect(() =>
      breakthrough.act(closed, 0, "tap", { from: 19, i: 7 }, 0),
    ).toThrow();
    slide(19, 7);
    expect(s.advances).toBe(1);
    expect(scene(breakthrough.view(s, 1)).marks).toHaveLength(8);
  });
  it("the forecast accounts for the ice saved by landing and the other floe breaking", () => {
    const s = isolation.init(0);
    s.jumps = 2;
    s.ice = [27, 8, ...s.ice.filter((x) => x !== 27 && x !== 8)];
    const view = isolation.view(s, 0);
    expect(scene(view).marks).toEqual([27, 8]);
    isolation.act(s, 0, "jump", { i: 27 }, 0);
    expect(s.sunk).toEqual([33, 8]);
    expect(isolation.view(s, 1).score).toEqual(Reflect.get(view, "floes")[27]);
  });
  it("quarto seals only one placement. Final-row protection always leaves a legal cell", () => {
    const s = quarto.init(0);
    const give = (i: number, seal?: unknown) =>
      quarto.act(s, s.turn, "give", { i, seal }, 0);
    expect(() => give(0, 1)).toThrow();
    for (const i of [0, 1, 2]) {
      give(i * 2);
      quarto.act(s, s.turn, "place", { i }, 0);
    }
    expect(() => give(6, null)).toThrow();
    give(6, 3);
    expect(() => quarto.act(s, s.turn, "place", { i: 3 }, 0)).toThrow();
    quarto.act(s, s.turn, "place", { i: 4 }, 0);
    expect(s.ban).toEqual([]);
    const later = quarto.init(0);
    later.board = Array.from({ length: 16 }, (_, i) => (i < 8 ? i : -1));
    later.pool = [8, 9, 10, 11, 12, 13, 14, 15];
    expect(scene(quarto.view(later, 0)).seals?.[12]).toEqual([12, 13, 14, 15]);
    later.board.splice(8, 4, 8, 9, 10, 11);
    expect(scene(quarto.view(later, 0)).seals?.[12]).toEqual([12]);
    later.board.splice(12, 3, 12, 13, 14);
    expect(scene(quarto.view(later, 0)).seals).toEqual({});
  });
  for (const def of [jungle, darkchess, checkers, breakthrough] as MiniDef[]) {
    it(
      def.id + " rejects forged origins without selecting or modifying a piece",
      () => {
        const s = def.init(0);
        const before = structuredClone(s);
        for (const from of [-1, 0, 999, "0", null]) {
          expect(() => def.act(s, 0, "tap", { from, i: 1 }, 0)).toThrow();
          expect(s).toEqual(before);
        }
      },
    );
  }
});
