import { describe, it, expect } from "vitest";
import {
  jungle, darkchess, checkers, capturego, connect6, achi, breakthrough, isolation, quarto,
} from "../../shared/mini/games/board3";

const empty = <T>(n: number, v: T) => Array<T>(n).fill(v);

describe("mini games, batch 4 rules", () => {
  it("jungle: the rat takes the elephant, but not from the river", () => {
    const s = jungle.init(1);
    s.board = empty(63, null);
    s.turn = 0;
    s.board[44] = { s: 0, k: 1 }; // rat on land at (6,2)
    s.board[45] = { s: 1, k: 8 }; // elephant at (6,3)
    s.board[0] = { s: 1, k: 2 };
    jungle.act(s, 0, "tap", { i: 44 }, 0);
    jungle.act(s, 0, "tap", { i: 45 }, 0);
    expect(s.board[45]).toEqual({ s: 0, k: 1 });
    const w = jungle.init(1);
    w.board = empty(63, null);
    w.turn = 0;
    w.board[30] = { s: 0, k: 1 }; // rat in the river at (4,2)
    w.board[31] = { s: 1, k: 8 }; // elephant on the bank at (4,3)
    w.board[0] = { s: 1, k: 2 };
    jungle.act(w, 0, "tap", { i: 30 }, 0);
    expect(() => jungle.act(w, 0, "tap", { i: 31 }, 0)).toThrow();
  });
  it("jungle: the lion leaps the river unless a rat swims in the way, and the den wins", () => {
    const s = jungle.init(1);
    s.board = empty(63, null);
    s.turn = 0;
    s.board[43] = { s: 0, k: 7 }; // lion below the river at (6,1)
    s.board[0] = { s: 1, k: 2 };
    jungle.act(s, 0, "tap", { i: 43 }, 0);
    jungle.act(s, 0, "tap", { i: 15 }, 0); // lands at (2,1)
    expect(s.board[15]?.k).toBe(7);
    const b = jungle.init(1);
    b.board = empty(63, null);
    b.turn = 0;
    b.board[43] = { s: 0, k: 7 };
    b.board[29] = { s: 1, k: 1 };
    b.board[0] = { s: 1, k: 2 };
    expect(() => {
      jungle.act(b, 0, "tap", { i: 43 }, 0);
      jungle.act(b, 0, "tap", { i: 15 }, 0);
    }).toThrow();
    const d = jungle.init(1);
    d.board = empty(63, null);
    d.turn = 0;
    d.board[10] = { s: 0, k: 2 };
    d.board[0] = { s: 1, k: 2 };
    jungle.act(d, 0, "tap", { i: 10 }, 0);
    jungle.act(d, 0, "tap", { i: 3 }, 0);
    expect(jungle.end(d)?.stats.winner).toBe(0);
  });
  it("dark chess: the first flip sets your colour and the soldier beats the general", () => {
    const s = darkchess.init(3);
    const first = s.board.findIndex((p) => p);
    darkchess.act(s, s.turn, "tap", { i: first }, 0);
    const flipper = 1 - s.turn;
    expect(s.color[flipper]).toBe(s.board[first]!.c);
    s.board = empty(32, null);
    s.color = [0, 1];
    s.turn = 0;
    s.board[0] = { c: 0, n: "兵", up: true };
    s.board[1] = { c: 1, n: "将", up: true };
    s.board[9] = { c: 1, n: "兵", up: true };
    darkchess.act(s, 0, "tap", { i: 0 }, 0);
    darkchess.act(s, 0, "tap", { i: 1 }, 0);
    expect(s.board[1]?.n).toBe("兵");
    s.board = empty(32, null);
    s.turn = 0;
    s.board[0] = { c: 0, n: "将", up: true };
    s.board[1] = { c: 1, n: "兵", up: true };
    s.board[20] = { c: 1, n: "兵", up: true };
    s.board[30] = { c: 0, n: "兵", up: true };
    expect(() => {
      darkchess.act(s, 0, "tap", { i: 0 }, 0);
      darkchess.act(s, 0, "tap", { i: 1 }, 0);
    }).toThrow();
  });
  it("dark chess: the cannon needs exactly one piece to jump over", () => {
    const s = darkchess.init(3);
    s.board = empty(32, null);
    s.color = [0, 1];
    s.turn = 0;
    s.board[0] = { c: 0, n: "炮", up: true };
    s.board[1] = { c: 1, n: "兵", up: false };
    s.board[3] = { c: 1, n: "车", up: true };
    darkchess.act(s, 0, "tap", { i: 0 }, 0);
    darkchess.act(s, 0, "tap", { i: 3 }, 0);
    expect(s.board[3]).toMatchObject({ c: 0, n: "炮" });
  });
  it("checkers forces a jump and keeps jumping", () => {
    const s = checkers.init(1);
    s.board = empty(64, null);
    s.turn = 0;
    s.board[54] = { s: 0, king: false }; // (6,6)
    s.board[45] = { s: 1, king: false }; // (5,5)
    s.board[27] = { s: 1, king: false }; // (3,3)
    s.board[49] = { s: 0, king: false }; // (6,1) could step, but must jump
    s.board[1] = { s: 1, king: false };
    expect(() => {
      const c = structuredClone(s);
      checkers.act(c, 0, "tap", { i: 49 }, 0);
    }).toThrow();
    checkers.act(s, 0, "tap", { i: 54 }, 0);
    checkers.act(s, 0, "tap", { i: 36 }, 0); // over (5,5) to (4,4)
    expect(s.board[45]).toBeNull();
    expect(s.turn).toBe(0);
    checkers.act(s, 0, "tap", { i: 18 }, 0); // over (3,3) to (2,2)
    expect(s.board[27]).toBeNull();
    expect(s.turn).toBe(1);
  });
  it("capture go removes a surrounded stone and forbids suicide", () => {
    const s = capturego.init(1);
    const B = (i: number, v: number) => (s.board[i] = v);
    B(1, 0); B(7, 0); B(8, 1); B(15, 0); B(14, 1);
    s.turn = 0;
    capturego.act(s, 0, "place", { i: 9 }, 0);
    expect(s.board[8]).toBe(-1);
    expect(s.caps[0]).toBe(1);
    const t = capturego.init(1);
    t.board[1] = 1; t.board[7] = 1;
    t.turn = 0;
    expect(() => capturego.act(t, 0, "place", { i: 0 }, 0)).toThrow();
  });
  it("connect6 gives one stone first, then two a turn, and six wins", () => {
    const s = connect6.init(1);
    connect6.act(s, 0, "place", { i: 0 }, 0);
    expect(s.turn).toBe(1);
    connect6.act(s, 1, "place", { i: 50 }, 0);
    expect(s.turn).toBe(1);
    connect6.act(s, 1, "place", { i: 51 }, 0);
    expect(s.turn).toBe(0);
    for (const i of [1, 2, 3, 4, 5]) s.board[i] = i < 5 ? 0 : -1;
    s.turn = 0;
    connect6.act(s, 0, "place", { i: 5 }, 0);
    expect(connect6.end(s)?.stats.winner).toBe(0);
  });
  it("achi places four stones, then moves to neighbours", () => {
    const s = achi.init(2);
    s.turn = 0;
    s.board = [0, 1, 0, 1, 0, 1, 1, 0, -1];
    s.placed = [4, 4];
    expect(() => achi.act(structuredClone(s), 0, "tap", { i: 0 }, 0)).toThrow(); // no free neighbour
    achi.act(s, 0, "tap", { i: 4 }, 0);
    achi.act(s, 0, "tap", { i: 8 }, 0);
    expect(s.board[8]).toBe(0);
    expect(s.board[4]).toBe(-1);
  });
  it("breakthrough captures only diagonally and wins on the far row", () => {
    const s = breakthrough.init(1);
    s.board = empty(36, -1);
    s.turn = 0;
    s.board[8] = 0; // (1,2)
    s.board[2] = 1; // straight ahead
    s.board[3] = 1;
    s.board[30] = 1;
    expect(() => {
      const c = structuredClone(s);
      breakthrough.act(c, 0, "tap", { i: 8 }, 0);
      breakthrough.act(c, 0, "tap", { i: 2 }, 0);
    }).toThrow();
    breakthrough.act(s, 0, "tap", { i: 8 }, 0);
    breakthrough.act(s, 0, "tap", { i: 3 }, 0);
    expect(breakthrough.end(s)?.stats.winner).toBe(0);
  });
  it("isolation sinks the ice you leave and ends when someone is stuck", () => {
    const s = isolation.init(1);
    s.turn = 0;
    s.pos = [0, 35];
    s.sunk = [2, 6, 7, 8, 12, 14];
    isolation.act(s, 0, "jump", { i: 1 }, 0);
    expect(s.sunk).toContain(0);
    expect(() => isolation.act(s, 1, "jump", { i: 0 }, 0)).toThrow();
    const t = isolation.init(1);
    t.turn = 0;
    t.pos = [0, 35];
    t.sunk = [1, 6, 8, 13, 14, 15, 9, 3];
    // seat 0 jumps to 7, leaving seat 1 free; now trap seat 1 in a corner
    t.sunk.push(34, 28, 29);
    isolation.act(t, 0, "jump", { i: 7 }, 0);
    expect(isolation.end(t)?.stats.winner).toBe(0);
  });
  it("quarto: you give the piece, TA places it, and a shared trait wins", () => {
    const s = quarto.init(2);
    s.turn = 0;
    quarto.act(s, 0, "give", { i: 1 }, 0);
    expect(s.turn).toBe(1);
    expect(() => quarto.act(s, 1, "give", { i: 2 }, 0)).toThrow();
    // three pink pieces already in the top row
    s.board[0] = 0; s.board[1] = 2; s.board[2] = 4;
    s.pool = s.pool.filter((n) => ![0, 2, 4].includes(n));
    s.hand = 6; // pink too
    quarto.act(s, 1, "place", { i: 3 }, 0);
    expect(quarto.end(s)?.stats.winner).toBe(1);
  });
});
