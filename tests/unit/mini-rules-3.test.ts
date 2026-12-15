import { describe, it, expect } from "vitest";
import {
  sweeper, lights, twentyfour, evaluate, lock, sudoku, countSolutions, twenty48, hanoi, slider, onestroke,
} from "../../shared/mini/games/coop";

describe("mini games, batch 3 rules", () => {
  it("minesweeper keeps the first dig safe and flood-fills empty space", () => {
    for (let seed = 1; seed < 20; seed++) {
      const s = sweeper.init(seed);
      sweeper.act(s, s.turn, "dig", { i: 27 }, 0);
      expect(s.boom).toBe(-1);
      expect(s.mines).toHaveLength(10);
      expect(s.open.length).toBeGreaterThan(1);
    }
  });
  it("lights out only lets you press your own squares", () => {
    const s = lights.init(2);
    s.turn = 0;
    expect(() => lights.act(s, 0, "press", { i: 1 }, 0)).toThrow();
    lights.act(s, 0, "press", { i: 0 }, 0);
    expect(s.turn).toBe(1);
  });
  it("24 points checks the numbers used and the exact value", () => {
    expect(evaluate("(8-2)×4×1").value).toEqual([24, 1]);
    expect(evaluate("8/(3-8/3)").value).toEqual([24, 1]);
    expect(evaluate("(1+2)*3").used).toEqual([1, 2, 3]);
    expect(() => evaluate("2^3")).toThrow();
    const s = twentyfour.init(5);
    s.hand = [8, 2, 4, 1];
    twentyfour.act(s, 1, "answer", { text: "8*2+4+1" }, 0);
    expect(s.score).toEqual([0, 0]);
    twentyfour.act(s, 1, "answer", { text: "(8-2)×4×1" }, 0);
    expect(s.score).toEqual([0, 1]);
    expect(s.round).toBe(1);
  });
  it("the code lock shows each player only half of the clue", () => {
    const s = lock.init(1);
    s.code = [0, 1, 2, 3];
    for (const v of [0, 2, 1, 5]) lock.act(s, s.turn, "add", { v }, 0);
    lock.act(s, s.turn, "try", {}, 0);
    expect(s.tries[0]).toMatchObject({ exact: 1, near: 2 });
    const a = JSON.stringify(lock.view(s, 0)),
      b = JSON.stringify(lock.view(s, 1));
    expect(a).toContain("位置颜色都对 1");
    expect(a).not.toContain("颜色对位置错 2");
    expect(b).toContain("颜色对位置错 2");
  });
  it("sudoku puzzles have exactly one answer and each player fills only their half", () => {
    for (let seed = 1; seed < 8; seed++) {
      const s = sudoku.init(seed);
      expect(countSolutions([...s.board], 2)).toBe(1);
    }
    const s = sudoku.init(3);
    const bottom = s.board.findIndex((v, i) => !v && i >= 18);
    expect(() => sudoku.act(s, 0, "select", { i: bottom }, 0)).toThrow();
    sudoku.act(s, 1, "select", { i: bottom }, 0);
    sudoku.act(s, 1, "fill", { v: s.solution[bottom] }, 0);
    expect(s.board[bottom]).toBe(s.solution[bottom]);
  });
  it("2048 merges equal tiles once per move", () => {
    const s = twenty48.init(1);
    s.board = [2, 2, 2, 2, ...Array(12).fill(0)];
    twenty48.act(s, s.turn, "move", { v: 2 }, 0);
    expect(s.board.slice(0, 2)).toEqual([4, 4]);
    expect(s.points).toBe(8);
  });
  it("hanoi refuses a big disk on a small one", () => {
    const s = hanoi.init(2); // 4 disks, seat 0
    hanoi.act(s, 0, "peg", { i: 0 }, 0);
    hanoi.act(s, 0, "peg", { i: 1 }, 0); // move 1 to peg 1
    hanoi.act(s, 1, "peg", { i: 0 }, 0);
    expect(() => hanoi.act(s, 1, "peg", { i: 1 }, 0)).toThrow();
  });
  it("the slider only moves tiles next to the gap", () => {
    const s = slider.init(4);
    const gap = s.tiles.indexOf(0),
      far = [...Array(9).keys()].find((i) => i !== gap && Math.abs(i - gap) !== 1 && Math.abs(i - gap) !== 3)!;
    expect(() => slider.act(s, s.turn, "slide", { i: far }, 0)).toThrow();
  });
  it("one stroke only steps to an unvisited neighbour", () => {
    const s = onestroke.init(6);
    const head = s.path[0];
    expect(() => onestroke.act(s, s.turn, "step", { i: head }, 0)).toThrow();
  });
});
