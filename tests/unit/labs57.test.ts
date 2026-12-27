import { it, expect } from "vitest";
import { coins, forge, pixeltrace } from "../../shared/mini/lab/atelier";
import { stack, lights, sudoku } from "../../shared/mini/lab/craft";
import { whack } from "../../shared/mini/lab/arcade";
import { spot, bulls, sweeper } from "../../shared/mini/lab/expedition";
import { miniDef } from "../../shared/mini/registry";

it("a long beam affects the next builder, replaying a stale move cannot consume a life", () => {
  const s = stack.init(8);
  stack.act(s, 0, "play", { b: 1, x: 1, r: 0 }, 0);
  expect(s.turn).toBe(1);
  expect(s.stock[1]).toBeLessThan(s.stock[0]);
  expect(() => stack.act(s, 1, "play", { b: 0, x: 0, r: 0 }, 0)).toThrow();
  expect(s.hearts).toBe(3);
});
it("a player can't toggle the other colour or receive the sudoku key", () => {
  const s = lights.init(71);
  expect(() => lights.act(s, 1, "play", { i: 0 }, 1)).toThrow();
  expect(s.moves).toBe(0);
  const puzzle = sudoku.init(923);
  for (const q of [0, 1] as const)
    expect(sudoku.view(puzzle, q)).not.toHaveProperty("lab.solution");
});
it("whack requires two hands and the sixth escape ends the game immediately", () => {
  const s = whack.init(8);
  whack.act(s, 0, "play", { i: s.den }, 10);
  expect(() => whack.act(s, 0, "play", { i: s.mole }, 12)).toThrow();
  for (let i = 0; i < 6; i++) expect(whack.tick!(s, s.deadline)).toBe(true);
  expect(whack.end(s)?.stats).toMatchObject({ won: 0, caught: 0 });
  expect(whack.tick!(s, 999999)).toBe(false);
});
it("a coin weighing needs both signatures on the same distribution", () => {
  const s = coins.init(101);
  coins.act(s, 0, "play", { i: 1 }, 0);
  coins.act(s, 1, "play", { i: 2 }, 0);
  coins.act(s, 1, "play", { weigh: true }, 0);
  expect(() => coins.act(s, 1, "play", { weigh: true }, 0)).toThrow();
  coins.act(s, 0, "play", { i: 1 }, 0);
  expect(s.seals).toEqual([false, false]);
  coins.act(s, 0, "play", { i: 3 }, 0);
  coins.act(s, 0, "play", { weigh: true }, 0);
  expect(s.tries).toBe(0);
  coins.act(s, 1, "play", { weigh: true }, 0);
  expect(s.tries).toBe(1);
  expect(s.history[0]).toMatchObject({ left: [3], right: [2] });
  expect(coins.view(s, 1)).not.toHaveProperty("lab.fake");
});
it("wrong coordinates or stale skips never spend an alchemy recipe", () => {
  const s = forge.init(19);
  forge.act(s, 1, "play", { rev: 0, skip: true }, 0);
  expect(() => forge.act(s, 0, "play", { rev: 0, skip: true }, 0)).toThrow();
  expect(() =>
    forge.act(s, 0, "play", { rev: 1, a: 0, b: 0, k: 0 }, 0),
  ).toThrow();
  expect(s.round).toBe(0);
  forge.act(s, 0, "play", { rev: 1, skip: true }, 0);
  expect(s.round).toBe(1);
});
it("each print changes role, keeps the reference private and remaps its stamps", () => {
  const s = pixeltrace.init(27);
  for (const level of [0, 1, 2]) {
    const guide = s.guide,
      artist = guide === 0 ? 1 : 0;
    expect(pixeltrace.view(s, artist)).not.toHaveProperty("lab.pic");
    const pic = (pixeltrace.view(s, guide) as any).lab.pic as number[];
    const xy = (i: number) =>
      level === 0
        ? i
        : level === 1
          ? (4 - Math.floor(i / 5)) * 5 + (i % 5)
          : (i % 5) * 5 + 4 - Math.floor(i / 5);
    pixeltrace.act(s, guide, "play", { i: pic.indexOf(1) }, 0);
    expect((pixeltrace.view(s, artist) as any).lab.cursor).toBe(
      xy(pic.indexOf(1)),
    );
    pic.forEach((v, i) => {
      if (v) pixeltrace.act(s, artist, "play", { i: xy(i), b: 0 }, 0);
    });
    pixeltrace.act(s, artist, "play", { check: true }, 0);
    if (level < 2) expect(s.guide).toBe(artist);
  }
  expect(pixeltrace.end(s)?.stats.won).toBe(1);
  expect(s.errors).toBe(0);
});
it("the album only sends one film and lock paths cannot teleport", () => {
  const s = spot.init(8);
  spot.act(s, 0, "play", { i: 0 }, 0);
  expect((spot.view(s, 1) as any).lab).toMatchObject({
    photos: s.photos[1],
    pending: s.photos[0][0],
  });
  const lock = bulls.init(8);
  expect(() => bulls.act(lock, 1, "play", { path: [0, 8, 1] }, 0)).toThrow();
  expect(lock.history[1]).toHaveLength(0);
});
it("one rescued buoy, or three with incorrect flags, cannot finish the harbour", () => {
  expect(miniDef("m-sweeper")).toBe(sweeper);
  const s = sweeper.init(45);
  sweeper.act(s, s.turn, "dig", { i: 9 }, 1);
  expect(s.buoys).toHaveLength(3);
  expect(s.buoys.some((i) => s.mines.includes(i))).toBe(false);
  s.flags = s.mines.slice(0, 5);
  s.rescued = 1;
  expect(sweeper.end(s)).toBeNull();
  s.rescued = 3;
  s.flags.push(s.harbour);
  expect(sweeper.end(s)).toBeNull();
  s.flags.pop();
  expect(sweeper.end(s)?.stats.won).toBe(1);
});
