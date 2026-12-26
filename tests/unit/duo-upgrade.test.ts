import { expect, it } from "vitest";
import { games } from "../../shared/catalog";
import { trails, trailProgress } from "../../shared/trails";
import { snake } from "../../shared/mini/games/trend";
import { liar } from "../../shared/mini/games/minds";
import { taboo } from "../../shared/mini/games/chat";
import type { Seat } from "../../shared/protocol";

it("uses every game once and lets the pair return for challenge stamps", () => {
  const all = trails.flatMap((t) => t.stops);
  expect(all.map((g) => g.id).sort()).toEqual(games.map((g) => g.id).sort());
  const [a, b] = all;
  expect(trailProgress([a, b], { [a.id]: 1 }).next).toBe(b);
  expect(trailProgress([a, b], { [a.id]: 1, [b.id]: 3 }).next).toBe(a);
  expect(trailProgress([a, b], { [a.id]: 3, [b.id]: 3 }).next).toBeUndefined();
});
it("snake stays put without input, grows once and stops even after a long delay", () => {
  const s = snake.init(14);
  s.food = 40;
  snake.tick!(s, 100);
  snake.tick!(s, 5000);
  expect(s.body[0][0]).toBe(39);
  snake.act(s, 0, "turn", { d: 1 }, 5100);
  snake.tick!(s, 5200);
  const after = structuredClone(s.body);
  snake.tick!(s, 82000);
  expect(s.body).toEqual(after);
  expect(s.body[0]).toEqual([40, 39, 38, 37]);
  expect(s.len).toEqual([4, 3]);
  expect(s.body[1]).toEqual([104, 105, 106]);
  expect(s.body.flat()).not.toContain(s.food);
});
it("a resting snake keeps its tail; a simultaneous head-on crash is a draw", () => {
  for (const both of [true, false]) {
    const s = snake.init(19);
    s.food = 85;
    s.body[1] = both ? [41, 42, 43] : [42, 41, 40];
    snake.act(s, 0, "turn", { d: 1 }, 120);
    if (both) snake.act(s, 1, "turn", { d: 3 }, 145);
    snake.tick!(s, 150);
    expect(s.dead).toEqual([true, both]);
    expect(snake.end(s)?.stats.winner).toBe(both ? -1 : 1);
  }
});
it("dice are private until the call and the maximal bid can only be called", () => {
  const s = liar.init(6);
  s.dice = [
    [3, 3, 4, 1],
    [4, 4, 6, 6],
  ];
  const before = liar.view(s, 0);
  expect(before.dice?.hand).toEqual(s.dice[0]);
  expect(JSON.stringify(before)).not.toContain("[4,4,6,6]");
  liar.act(s, 0, "bid", { v: 86 }, 0);
  expect(() => liar.act(s, 1, "bid", { v: 86 }, 0)).toThrow();
  liar.act(s, 1, "call", {}, 0);
  expect(liar.view(s, 1).dice?.reveal).toMatchObject({
    have: 3,
    loser: 0,
    dice: [
      [3, 3, 4, 1],
      [4, 4, 6, 6],
    ],
  });
});
it("only the speaker sees the word, the clues tighten, and swap is spent once", () => {
  const s = taboo.init(13);
  taboo.act(s, 0, "swap", {}, 0);
  expect(() => taboo.act(s, 0, "swap", {}, 1)).toThrow();
  for (let i = 0; i < 6; i++) {
    const d = (i % 2) as Seat,
      g = (1 - d) as Seat;
    const { word, limit } = taboo.view(s, d).taboo!;
    expect(limit).toBe([18, 18, 12, 12, 8, 8][i]);
    expect(taboo.view(s, g).taboo?.word).toBeUndefined();
    expect(taboo.view(s, g).taboo?.banned).toBeUndefined();
    expect(() =>
      taboo.act(s, d, "clue", { text: "哦".repeat(limit + 1) }, 0),
    ).toThrow();
    taboo.act(s, d, "clue", { text: "嗯嗯" }, 1);
    taboo.act(s, g, "guess", { text: word }, 2);
  }
  expect(s.score).toEqual([48, 48]);
  expect(taboo.end(s)).toBeTruthy();
});
