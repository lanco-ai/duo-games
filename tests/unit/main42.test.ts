import { expect, it } from "vitest";
import { snake, blockduo, hanzi } from "../../shared/mini/games/trend";
import { melon, MELON_TIME } from "../../shared/mini/games/arena";
import {
  lock,
  sudoku,
  hanoi,
  onestroke,
  slider,
  twenty48,
} from "../../shared/mini/games/coop";
import {
  spot,
  pixeltrace,
  numbomb,
  pipes,
} from "../../shared/mini/games/finale";
import { other } from "../../shared/mini/kit";

it("snake stops on release and saves star growth until an ordinary move", () => {
  const s = snake.init(6);
  snake.tick!(s, 0);
  s.sun = 40;
  s.food = 41;
  const step = (n: number) => {
    snake.act(s, 0, "turn", { d: 1 }, n);
    snake.tick!(s, n + 100);
  };
  step(100);
  expect(s.growth[0]).toBe(1);
  snake.tick!(s, 500);
  expect(s.body[0][0]).toBe(40);
  step(600);
  expect(s.growth[0]).toBe(1);
  s.food = 80;
  step(800);
  expect(s.growth[0]).toBe(0);
  expect(s.len[0]).toBe(6);
  expect(s.wave).toBe(1);
  expect(s.food).toBe(80);
  expect(s.sun).not.toBe(80);
});
it("a basket absorbs four-fruit slash and orders require the right sequence", () => {
  const s = melon.init(6);
  melon.tick!(s, 0);
  melon.tick!(s, 1600);
  melon.act(s, 1, "guard", {}, 1700);
  expect(() => melon.act(s, 1, "guard", {}, 1701)).toThrow();
  melon.act(s, 0, "slice", { count: 4, seq: 0 }, 1800);
  expect(s.junk[1]).toBe(0);
  expect(s.shields[1]).toBe(0);
  melon.act(s, 1, "merge", { seq: 0, lvs: [3, 2, 5] }, 1900);
  expect(s.orders[1]).toBe(1);
  melon.act(s, 1, "merge", { seq: 1, lvs: [3, 5] }, 2000);
  expect(s.orders[1]).toBe(3);
});
it("turning cargo consumes only its owner's allowance", () => {
  const s = blockduo.init(8);
  s.offer[0] = 1;
  blockduo.act(s, 0, "pick", { v: 0 }, 0);
  blockduo.act(s, 0, "bend", {}, 0);
  expect(s.offer[0]).toBe(2);
  expect(s.bend).toEqual([false, true]);
  expect(() => blockduo.act(s, 0, "bend", {}, 1)).toThrow();
});
it("shared clues persist separately while future clues stay private", () => {
  const s = lock.init(6);
  s.code = [0, 1, 2, 3];
  for (let n = 1; n <= 3; n++) {
    const q = s.turn;
    for (const v of [1, 0, 2, 4]) lock.act(s, q, "add", { v }, 0);
    lock.act(s, q, "try", {}, 0);
    expect(() => lock.act(s, s.turn, "lens", { n }, 0)).toThrow();
    if (n < 3) lock.act(s, q, "lens", { n }, 0);
  }
  for (const q of [0, 1] as const) {
    const d = (
      lock.view(s, q) as {
        puzzle?: import("../../shared/mini/games/coop").PuzzleDisplay;
      }
    ).puzzle;
    if (d?.kind !== "lock") throw Error();
    expect(d.history.map((t) => t.both)).toEqual([[1, 2], [1, 2], undefined]);
    expect(d.history[2].hits).toBe(q ? 2 : 1);
  }
});
it("candidate scan follows the partner's selection and does not disclose the solution", () => {
  const s = sudoku.init(22);
  const i = s.board.indexOf(0);
  expect(() => sudoku.act(s, 1, "scan", { i }, 0)).toThrow();
  sudoku.act(s, 0, "select", { i }, 0);
  sudoku.act(s, 1, "scan", { i }, 0);
  expect(s.notes[i] & (1 << s.solution[i])).toBeTruthy();
  expect(s.scans).toEqual([2, 1]);
  expect(sudoku.view(s, 1)).not.toHaveProperty("solution");
  sudoku.act(s, 0, "fill", { v: s.solution[i] }, 0);
  expect(() => sudoku.act(s, 1, "scan", { i }, 0)).toThrow();
});
it("a borrowed disk cannot be stolen back and resolving returns control", () => {
  const s = hanoi.init(2),
    q = s.turn,
    t = other(q);
  hanoi.act(s, q, "peg", { i: 0 }, 0);
  hanoi.act(s, t, "lift", { from: 0, step: 0 }, 0);
  expect(() => hanoi.act(s, q, "lift", { from: 0, step: 0 }, 0)).toThrow();
  hanoi.act(s, t, "peg", { i: 2 }, 0);
  expect(s.turn).toBe(q);
  expect(s.moves).toBe(1);
});
it("slider rewind restores the layout but not the budget", () => {
  const s = slider.init(8),
    before = s.tiles.slice(),
    q = s.turn,
    b = before.indexOf(0);
  slider.act(s, q, "slide", { i: b % 3 === 0 ? b + 1 : b - 1 }, 0);
  expect(() => slider.act(s, s.turn, "rewind", { step: 0 }, 0)).toThrow();
  slider.act(s, s.turn, "rewind", { step: 1 }, 0);
  expect(s.tiles).toEqual(before);
  expect(s.moves).toBe(1);
  expect(s.undo).toBe(false);
  expect(s.turn).toBe(q);
});
it("the checkpoint keeps the last lit gate and cannot be reused", () => {
  const s = onestroke.init(9);
  s.bridge = 1;
  s.path = [0, 1, 2, 3, 4];
  s.gates = [1, 3];
  onestroke.act(s, s.turn, "checkpoint", { len: 5 }, 0);
  expect(s.path).toEqual([0, 1, 2, 3]);
  expect(s.bridge).toBe(2);
  expect(() => onestroke.act(s, s.turn, "checkpoint", { len: 4 }, 0)).toThrow();
});
it("only a successful wish is spent", () => {
  const s = twenty48.init(2);
  s.board = Array(16).fill(0);
  s.board[1] = 2;
  const q = s.turn,
    t = other(q);
  twenty48.act(s, t, "wish", { i: 0 }, 0);
  twenty48.act(s, q, "move", { v: 2 }, 0);
  expect(s.wishes[t]).toBe(1);
  twenty48.act(s, q, "wish", { i: 12 }, 0);
  twenty48.act(s, t, "move", { v: 3 }, 0);
  expect(s.board[12]).toBe(2);
  expect(s.wishes[q]).toBe(0);
});
it("fork reports both ends and evaluates the middle segment", () => {
  for (const [bomb, lo, hi] of [
    [8, 0, 20],
    [50, 20, 81],
    [95, 81, 101],
  ]) {
    const s = numbomb.init(2);
    s.bomb = bomb;
    const q = s.turn;
    numbomb.act(s, q, "fork", { text: "20" }, 0);
    expect([s.lo, s.hi, s.split[q]]).toEqual([lo, hi, false]);
  }
});
it("a new lens is earned after two correct photos", () => {
  const s = spot.init(12);
  spot.act(s, 0, "focus", {}, 0);
  expect(s.masked[1]).toHaveLength(1);
  for (let k = 0; k < 2; k++)
    spot.act(s, 0, "tap", { i: s.bottom.indexOf(s.same) }, 0);
  expect(s.focus[0]).toBe(1);
  expect(s.album).toHaveLength(2);
});
it("the wash reveals the same row for both and cannot stack", () => {
  const s = hanzi.init(8);
  hanzi.act(s, 0, "wash", {}, 0);
  expect(s.row).toBe(Math.floor(s.odd / 5));
  expect(() => hanzi.act(s, 1, "wash", {}, 0)).toThrow();
  expect(s.wash).toEqual([false, true]);
});
it("only the guide sends one row per picture", () => {
  const s = pixeltrace.init(9);
  expect(() => pixeltrace.act(s, 1, "stripe", { i: 2 }, 0)).toThrow();
  pixeltrace.act(s, 0, "stripe", { i: 2 }, 0);
  expect(() => pixeltrace.act(s, 0, "stripe", { i: 3 }, 0)).toThrow();
  expect(s.stripe).toBe(2);
});
it("gear couples adjacent pipes only with consent from opposite seats", () => {
  const s = pipes.init(6);
  s.tile[4]=s.tile[3]=s.tile[5]=10;
  pipes.act(s, 0, "link", { i: 4 }, 0);
  expect(() => pipes.act(s, 0, "turn", { i: 3, joint: 8 }, 0)).toThrow();
  expect(() => pipes.act(s, 1, "turn", { i: 5, joint: 8 }, 0)).toThrow();
  expect(() => pipes.act(s, 1, "turn", { i: 3, joint: 6 }, 0)).toThrow();
  const before = s.tile.slice();
  pipes.act(s, 1, "turn", { i: 3, joint: 8 }, 0);
  expect(s.tile[3]).not.toBe(before[3]);
  expect(s.tile[4]).not.toBe(before[4]);
  expect(s.taps).toBe(1);
  expect(() => pipes.act(s, 0, "link", { i: 9 }, 0)).toThrow();
});

it("keeps a dead end playable when the earned checkpoint is the only way back", () => {
  const s = onestroke.init(9);
  const go = (i: number) => onestroke.act(s, s.turn, "step", { i }, 0);
  go(14);
  onestroke.act(s, s.turn, "restart", {}, 0);
  for (let i = 0; i < 5; i++) {
    go(14);
    onestroke.act(s, s.turn, "undo", {}, 0);
  }
  for (const i of [14, 9, 4, 3, 8, 7, 2, 1, 6, 11, 10, 5, 0]) {
    if (!s.bridge) onestroke.act(s, other(s.turn), "suggest", { i }, 0);
    go(i);
  }
  expect(s.undo).toBe(0);
  expect(s.restart).toBe(false);
  expect(onestroke.end(s)).toBeNull();
  expect(onestroke.bot(s, s.turn)?.[0]).toBe("checkpoint");
  const controls = onestroke
    .view(s, s.turn)
    .blocks.find((b) => b.b === "buttons");
  const action = controls?.items.find((it) => it.cmd === "checkpoint" && it.on);
  expect(action?.p).toEqual({ len: s.path.length });
  onestroke.act(s, s.turn, action!.cmd, action!.p, 0);
  expect(s.path.at(-1)).toBe(s.gates[0]);
  expect(onestroke.end(s)).toBeNull();
});

it("rotation alone can keep a deal alive, but only with an unused turn", () => {
  for (const available of [true, false]) {
    const s = blockduo.init(4);
    s.r = 5265;
    s.board.fill(0);
    for (let r = 0; r < 8; r++) s.board[r * 8 + ((3 * r) % 8)] = null;
    s.board[8] = s.board[7] = null;
    s.bend[1] = available;
    s.offer = [0, 7, 15];
    blockduo.act(s, 0, "pick", { v: 0 }, 0);
    blockduo.act(s, 0, "place", { i: 7 }, 0);
    expect(s.offer).toEqual([1, 7, 15]);
    expect(s.stuck).toBe(available ? null : 1);
    if (!available) continue;
    const choices = blockduo.view(s, 1).blocks.find((b) => b.b === "choices");
    expect(choices?.items.map((i) => i.on)).toEqual([true, false, false]);
    for (const cmd of ["pick", "bend", "place"]) {
      const [move, p] = blockduo.bot(s, 1)!;
      expect(move).toBe(cmd);
      blockduo.act(s, 1, move, p, 0);
    }
    expect(s.bend[1]).toBe(false);
  }
});

it("explains a higher-scoring jar overflowing before the timer", () => {
  const s = melon.init(1);
  melon.tick!(s, 0);
  melon.tick!(s, 1500);
  melon.act(s, 1, "merge", { seq: 0, lvs: [2] }, 1600);
  melon.act(s, 1, "over", {}, 1700);
  const result = melon.end(s)!;
  expect(result.stats.score1).toBeGreaterThan(result.stats.score0);
  expect(result.stats.winner).toBe(0);
  expect(result.highlights[1]).toBe("玩家 2的果罐先满，提前判负");
});

it("settles by points at the melon deadline, including a last-frame overflow", () => {
  const s = melon.init(1);
  melon.tick!(s, 0);
  melon.tick!(s, 1500);
  melon.act(s, 1, "merge", { seq: 0, lvs: [2] }, 1600);
  melon.act(s, 1, "over", {}, 1500 + MELON_TIME);
  expect(melon.end(s)).toMatchObject({
    stats: { winner: 1 },
    highlights: expect.arrayContaining(["时间到，按总分判胜"]),
  });
});
