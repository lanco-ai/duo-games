import { describe, it, expect } from "vitest";
import {
  dateveto, packing, mazeduo, meld, domino, sim, chomp, nonogram, bomb, bombAnswer,
} from "../../shared/mini/games/coop2";

describe("mini games, batch 8 rules", () => {
  it("date veto ends with the one idea nobody crossed out", () => {
    const s = dateveto.init(1);
    for (let i = 0; i < 7; i++) dateveto.act(s, s.turn, "veto", { i }, 0);
    expect(dateveto.end(s)?.stats.idea).toBe(s.ideas[7]);
    expect(() => dateveto.act(s, s.turn, "veto", { i: 7 }, 0)).toThrow();
  });
  it("packing refuses overweight bags and needs both to agree after the last change", () => {
    const s = packing.init(2);
    let i = 0;
    while (true) {
      const k = s.items[i];
      const w = s.bag.reduce((a, x) => a + [3, 1, 1, 6, 2, 4, 3, 4, 2, 1, 3, 1, 5, 3, 1][x], 0);
      if (w + [3, 1, 1, 6, 2, 4, 3, 4, 2, 1, 3, 1, 5, 3, 1][k] > 15) break;
      packing.act(s, 0, "toggle", { i }, 0);
      i++;
      if (i >= s.items.length) break;
    }
    if (i < s.items.length) expect(() => packing.act(s, 0, "toggle", { i }, 0)).toThrow();
    packing.act(s, 0, "ok", {}, 0);
    packing.act(s, 1, "toggle", { i: 0 }, 0);
    expect(s.ok).toEqual([false, false]);
    packing.act(s, 0, "ok", {}, 0);
    packing.act(s, 1, "ok", {}, 0);
    expect(packing.end(s)?.stats.best).toBeGreaterThan(0);
  });
  it("the maze is solvable and walls cost a bump", () => {
    const s = mazeduo.init(3);
    expect(() => mazeduo.act(s, 0, "step", { i: s.pos + 1 }, 0)).toThrow(); // guide can't walk
    const wall = s.pos - 11; // row 0 is always wall
    mazeduo.act(s, 1, "step", { i: wall }, 0);
    expect(s.bumps).toBe(1);
    expect(() => mazeduo.act(s, 1, "step", { i: wall }, 0)).toThrow();
    for (let n = 0; n < 200 && !mazeduo.end(s); n++) mazeduo.act(s, 1, "step", { i: mazeduo.bot(s, 1)![1].i }, 0);
    expect(mazeduo.end(s)).not.toBeNull();
  });
  it("meld succeeds when both write the same number", () => {
    const s = meld.init(4);
    meld.act(s, 0, "say", { text: "30" }, 0);
    meld.act(s, 1, "say", { text: "70" }, 0);
    expect(() => meld.act(s, 0, "say", { text: "101" }, 0)).toThrow();
    meld.act(s, 0, "say", { text: "50" }, 0);
    meld.act(s, 1, "say", { text: "50" }, 0);
    expect(meld.end(s)?.stats.met).toBe(1);
  });
  it("domineering: vertical for player 1, horizontal for player 2", () => {
    const s = domino.init(2);
    s.turn = 0;
    domino.act(s, 0, "place", { i: 0 }, 0);
    expect(s.board[0]).toBe(0);
    expect(s.board[6]).toBe(0);
    expect(() => domino.act(s, 1, "place", { i: 5 }, 0)).toThrow(); // right edge
    domino.act(s, 1, "place", { i: 1 }, 0);
    expect(s.board[2]).toBe(1);
  });
  it("sim: your own triangle loses", () => {
    const s = sim.init(2);
    s.turn = 0;
    // AB = 0, BC = 5, AC = 1
    sim.act(s, 0, "edge", { i: 0 }, 0);
    sim.act(s, 1, "edge", { i: 14 }, 0);
    sim.act(s, 0, "edge", { i: 5 }, 0);
    sim.act(s, 1, "edge", { i: 13 }, 0);
    sim.act(s, 0, "edge", { i: 1 }, 0);
    expect(sim.end(s)?.stats.winner).toBe(1);
  });
  it("chomp bites everything below and to the right", () => {
    const s = chomp.init(2);
    s.turn = 0;
    chomp.act(s, 0, "bite", { i: 8 }, 0); // row 1, col 2
    expect(s.left.filter((v) => !v)).toHaveLength(3 * 4);
    chomp.act(s, 1, "bite", { i: 0 }, 0);
    expect(chomp.end(s)?.stats.winner).toBe(0);
  });
  it("a nonogram is solved by any filling that matches the clues", () => {
    const s = nonogram.init(5);
    expect(() => nonogram.act(s, 0, "fill", { i: 3 }, 0)).toThrow(); // a clue square
    s.pic.forEach((v, k) => {
      if (v) nonogram.act(s, k % 2 ? 0 : 1, "fill", { i: (Math.floor(k / 5) + 1) * 6 + (k % 5) + 1 }, 0);
    });
    expect(nonogram.end(s)).not.toBeNull();
  });
  it("the bomb manual picks one wire, and three wrong cuts explode", () => {
    expect(bombAnswer([0, 2, 1])).toBe(1); // first yellow
    expect(bombAnswer([4, 0, 1])).toBe(2);
    expect(bombAnswer([1, 1, 3, 0])).toBe(0);
    expect(bombAnswer([0, 1, 2, 3, 4])).toBe(4);
    expect(bombAnswer([1, 2, 3, 2, 4, 1])).toBe(3);
    const s = bomb.init(6);
    s.wires = [0, 0, 0, 0];
    s.cut = [];
    expect(() => bomb.act(s, 1, "cut", { i: 0 }, 0)).toThrow();
    for (const i of [0, 1, 2]) bomb.act(s, 0, "cut", { i }, 0); // the answer is the last
    expect(bomb.end(s)?.value).toContain("爆炸");
  });
});
