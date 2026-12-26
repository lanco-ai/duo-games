import { expect, it } from "vitest";
import {
  onestroke,
  sudoku,
  lock,
  type PuzzleDisplay,
} from "../../shared/mini/games/coop";
import type { MiniView } from "../../shared/mini/kit";

type Trail = ReturnType<typeof onestroke.init>;
const drawing = (view: MiniView) =>
  (view as MiniView & { puzzle: PuzzleDisplay }).puzzle;

// Solve using only the visible board, independent of the generation algorithm.
// Prune any move which disconnects the remaining squares.
function solve(s: Trail): number[] | null {
  const w = Math.sqrt(s.open.length);
  const neighbours = s.open.map((_, i) =>
    s.open.flatMap((ok, j) =>
      ok &&
      Math.abs((i % w) - (j % w)) +
        Math.abs(Math.floor(i / w) - Math.floor(j / w)) ===
        1
        ? [j]
        : [],
    ),
  );
  const free = new Set(
    s.open.flatMap((ok, i) => (ok && !s.path.includes(i) ? [i] : [])),
  );
  const path = [...s.path];
  function visit(i: number): boolean {
    if (!free.size) return i === s.goal;
    const flood = new Set([s.goal]);
    for (const j of flood)
      for (const k of neighbours[j]) if (free.has(k)) flood.add(k);
    if (flood.size !== free.size) return false;
    const needed = s.gates.find((g) => free.has(g));
    for (const j of neighbours[i]) {
      if (
        !free.has(j) ||
        (j === s.goal && free.size > 1) ||
        (s.gates.includes(j) && j !== needed)
      )
        continue;
      free.delete(j);
      path.push(j);
      if (visit(j)) return true;
      path.pop();
      free.add(j);
    }
    return false;
  }
  return visit(path.at(-1)!) ? path : null;
}

it("all three islands can be solved in order with legal alternating moves", () => {
  for (const seed of [1, 7, 23, 3321, 65535]) {
    const s = onestroke.init(seed);
    for (let level = 0; level < 3; level++) {
      expect(s.round).toBe(level);
      expect(s.open.length).toBe((5 + level) ** 2);
      expect(() =>
        onestroke.act(s, s.turn, "step", { i: s.goal }, 0),
      ).toThrow();
      const moves = solve(s);
      expect(moves).not.toBeNull();
      for (const i of moves!.slice(1))
        onestroke.act(s, s.turn, "step", { i }, 0);
    }
    expect(onestroke.end(s)?.stats.won).toBe(1);
  }
});
it("idle player can suggest but not move; restart preserves the same puzzle", () => {
  const s = onestroke.init(8);
  const [start, i] = solve(s)!;
  const idle = s.turn === 0 ? 1 : 0;
  expect(() => onestroke.act(s, idle, "step", { i }, 0)).toThrow();
  expect(() => onestroke.act(s, s.turn, "suggest", { i }, 0)).toThrow();
  onestroke.act(s, idle, "suggest", { i }, 0);
  expect(s.path).toEqual([start]);
  expect(s.mark).toBe(i);
  onestroke.act(s, s.turn, "step", { i }, 0);
  expect(s.mark).toBe(-1);
  onestroke.act(s, s.turn, "restart", {}, 0);
  expect(s.path).toEqual([start]);
  onestroke.act(s, s.turn, "step", { i }, 0);
  expect(() => onestroke.act(s, s.turn, "restart", {}, 0)).toThrow();
});
it("shared pencil marks respect ownership and disappear after a correct fill", () => {
  const s = sudoku.init(4);
  const i = s.board.indexOf(0),
    owner = i < 18 ? 0 : 1;
  const v = s.solution[i];
  sudoku.act(s, owner, "select", { i }, 0);
  sudoku.act(s, owner, "note", { v }, 0);
  expect(s.mistakes).toBe(0);
  const partner = owner === 0 ? 1 : 0;
  expect(drawing(sudoku.view(s, partner))).toMatchObject({
    notes: s.notes,
    watching: i,
  });
  expect(s.notes[i]).toBe(1 << v);
  expect(() => sudoku.act(s, partner, "note", { v }, 0)).toThrow();
  sudoku.act(s, owner, "fill", { v }, 0);
  expect(s.notes[i]).toBe(0);
});
it("each code lock panel receives only its own clue", () => {
  const s = lock.init(2);
  s.code = [2, 2, 3, 5];
  for (const v of [2, 2, 5, 0]) lock.act(s, s.turn, "add", { v }, 0);
  lock.act(s, s.turn, "try", {}, 0);
  for (const seat of [0, 1] as const)
    expect(drawing(lock.view(s, seat))).toEqual({
      kind: "lock",
      lens: true,
      linked: -1,
      draft: [],
      history: [{ colors: [2, 2, 5, 0], hits: seat === 0 ? 2 : 1 }],
    });
});
