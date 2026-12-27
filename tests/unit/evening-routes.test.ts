import { expect, it, vi } from "vitest";
import { KnowMe, MindMeld } from "../../server/games/conversation";
import { Survival } from "../../server/games/survival";
import * as talk from "../../shared/games/talk-cards/rules";
const ctx = {
  custom: [],
  seen: [],
  emit: vi.fn(),
  seenQuestion: vi.fn(),
  gallery: vi.fn(),
} as any;
it("exposes only a word length on the other player's limited probe", () => {
  const e = new MindMeld("m", {}, 11, 0, ctx);
  e.act(0, "axis", { round: 0, i: 1 }, 0);
  for (const seat of [0, 1] as const)
    e.act(seat, "chord", { round: 0, i: seat }, 0);
  e.act(0, "submit", { round: 0, word: "南瓜" }, 1);
  e.act(1, "beam", { round: 0 }, 2);
  expect(e.view(1).answers).toBeNull();
  expect(e.view(1).clue).toBe(2);
  expect(() => e.act(1, "beam", { round: 0 }, 3)).toThrow();
  e.act(1, "submit", { round: 0, word: "西瓜" }, 4);
  e.tick(900);
  expect(e.view(0).axis).toBe(-1);
  expect(e.view(0).clue).toBe(0);
});
it("keeps star bets private even when the answer is locked", () => {
  const e = new KnowMe("k", { categories: [], count: 1 }, 11, 0, {
    ...ctx,
    custom: [
      { kind: "question", id: "t", data: { options: ["a", "b", "c", "d"] } },
    ],
  });
  e.act(0, "deal", { idx: 0, i: 0 }, 1);
  e.act(0, "submit", { idx: 0, answer: 2, star: true }, 2);
  expect(e.view(1).bets).toBeNull();
  e.act(1, "submit", { idx: 0, answer: 2, star: true }, 3);
  e.tick(900);
  expect(e.stars).toBe(5);
});
it("shields once, swaps roles and blocks hints during a sprint", () => {
  const e = new Survival("s", {}, 11, 0, ctx);
  for (const seat of [0, 1] as const)
    e.act(seat, "supply", { idx: 0, i: seat }, 1);
  e.act(1, "gear", { gear: 1, idx: 0 }, 1);
  e.act(1, "submit", { choice: 1, idx: 0 }, 2);
  e.act(0, "submit", { choice: 0, idx: 0 }, 3);
  e.act(0, "rate", { value: -1, idx: 0 }, 4);
  expect(e.lives).toBe(3);
  expect(e.fuel).toBe(1);
  e.act(1, "next", { idx: 0 }, 5);
  for (const seat of [0, 1] as const)
    e.act(seat, "supply", { idx: 1, i: seat }, 6);
  e.act(0, "gear", { gear: 2, idx: 1 }, 6);
  expect(() => e.act(1, "hint", { idx: 1, item: 0 }, 7)).toThrow();
});
it("requires both seats to complete a single fireside prompt", () => {
  let s = talk.init({ decks: ["轻松"], limit: 10 }, 5, []);
  s = talk.apply(s, 0, { type: "draw" }, 2).s;
  const a = { type: "echo", cue: 1, idx: 0 } as const;
  s = talk.apply(s, 0, a, 700).s;
  expect(talk.apply(s, 0, a, 800).error).toBe("INVALID");
  s = talk.apply(s, 1, a, 900).s;
  expect(s.relay?.links).toBe(1);
  expect(talk.apply(s, 1, a, 910).error).toBe("INVALID");
});
