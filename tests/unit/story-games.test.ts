import { describe, expect, it } from "vitest";
import { FateTarot } from "../../server/games/fate-tarot";
import { AnimalTavern } from "../../server/games/animal-tavern";
import type { EngineContext } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";
import { tarotCards } from "../../shared/games/fate-tarot/rules";
import { dealSpreads } from "../../shared/games/fate-tarot/spreads";
import {
  judgePour,
  possiblePours,
  tavernAnimals,
} from "../../shared/games/animal-tavern/rules";

function context(): EngineContext {
  const seen: string[] = [];
  return {
    custom: [],
    pair: 0,
    seen,
    imageRatio: 1,
    gallery() {},
    seenQuestion(topic) {
      seen.push(topic);
    },
    emit() {
      throw Error("Turn and reveal state must be reconnectable from the view");
    },
  };
}

function tarot(seed = 0, ctx = context()) {
  return new FateTarot("run", {}, seed, 100, ctx);
}
function tavern(seed = 0) {
  return new AnimalTavern("run", {}, seed, 100, context());
}
function other(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}
const opening = { round: 1, step: 0 };
function openGame(seed = 0, first = 0, second = 1) {
  const game = tavern(seed);
  game.act(0, "role", { ...opening, index: first });
  game.act(1, "role", { ...opening, index: second });
  return game;
}

describe("命运塔罗", () => {
  it("draws three chapters, prioritizes new stories and keeps all readings aligned to their card", () => {
    const seen: string[] = [];
    const questions = new Set<string>();
    const readings = new Map<string, string>();
    const cards = new Set<number>();
    for (let game = 0; game < 6; game++) {
      const deal = dealSpreads(709 + game, seen);
      expect(deal.map((s) => s.chapter)).toEqual([
        "过去",
        "过去",
        "此刻",
        "此刻",
        "未来",
        "未来",
      ]);
      for (const s of deal) {
        seen.push(s.id);
        questions.add(s.question);
        expect(new Set(s.options.map((o) => o.card)).size).toBe(3);
        expect(new Set(s.options.map((o) => o.text)).size).toBe(3);
        expect(s.followUp.endsWith("？")).toBe(true);
        for (const [i, o] of s.options.entries()) {
          expect(tarotCards[o.card]).toBeTruthy();
          cards.add(o.card);
          readings.set(s.id + "/" + o.card + "/" + o.text, s.readings[i]);
        }
      }
    }
    expect(questions.size).toBe(36);
    expect(new Set(readings.values()).size).toBe(108);
    expect(cards.size).toBe(12);
    expect(new Set(seen).size).toBe(seen.length);
    // A new seed reorders the faces. Readings must still refer to the
    // original face and choice, not whichever column they used to be in.
    for (let seed = 0; seed < 30; seed++) {
      const replay = dealSpreads(seed, seen);
      expect(new Set(replay.map((s) => s.question)).size).toBe(6);
      for (const s of replay) {
        for (const [i, o] of s.options.entries()) {
          expect(s.readings[i]).toBe(
            readings.get(s.id + "/" + o.card + "/" + o.text),
          );
        }
      }
    }
  });

  it("hides either seat's card until both lock in, even after a pause", () => {
    for (const first of [0, 1] as const) {
      const a = tarot();
      const b = tarot();
      a.act(first, "pick", { round: 1, index: 2 });
      b.act(first, "pick", { round: 1, index: 1 });
      a.shift(2200);
      expect(a.view(first).mine).toBe(2);
      expect(a.view(other(first))).toEqual(b.view(other(first)));
      expect(a.view(other(first))).toMatchObject({
        mine: null,
        reading: null,
        history: [],
      });
      expect(() => a.act(first, "pick", { round: 1, index: 1 })).toThrow();
      expect(() => a.act(first, "next", { round: 1 })).toThrow();
      a.act(other(first), "pick", { round: 1, index: 0 });
      expect(a.view(1).reading).toEqual(a.view(0).reading);
      expect(a.view(0).reading).toMatchObject({
        answer: first === 0 ? 2 : 0,
        guess: first === 0 ? 0 : 2,
        hit: false,
      });
    }
  });

  it("allows only the reader to spend one light per locked question, twice per game", () => {
    for (let seed = 0; seed < 12; seed++) {
      const game = tarot(seed);
      for (let round = 1; round <= 3; round++) {
        const { asker } = game.view(0);
        const reader = other(asker);
        const index = seed % 3;
        expect(() => game.act(reader, "light", { round })).toThrow();
        game.act(asker, "pick", { round, index });
        expect(() => game.act(asker, "light", { round })).toThrow();
        if (round < 3) {
          game.act(reader, "light", { round });
          const { removed } = game.view(reader);
          expect(removed).not.toBeNull();
          expect(removed).not.toBe(index);
          expect(game.view(asker).removed).toBe(removed);
          expect(() =>
            game.act(reader, "pick", { round, index: removed }),
          ).toThrow();
        } else expect(game.view(reader).removed).toBeNull();
        expect(() => game.act(reader, "light", { round })).toThrow();
        expect(game.view(reader).light).toBe(Math.max(0, 2 - round));
        game.act(reader, "pick", { round, index });
        expect(game.view(reader).reading?.assisted).toBe(round < 3);
        game.act(0, "next", { round });
        game.act(1, "next", { round });
      }
    }
  });

  it("does not mutate or reveal anything on invalid choices or stale acknowledgements", () => {
    const game = tarot();
    const view = game.view(0);
    for (const index of [-1, 3, 1.2, "1", null, undefined, NaN]) {
      expect(() => game.act(0, "pick", { round: 1, index })).toThrow();
    }
    expect(() => game.act(1, "pick", undefined)).toThrow("STALE");
    expect(game.view(0)).toEqual(view);
    game.act(0, "pick", { round: 1, index: 0 });
    game.act(1, "pick", { round: 1, index: 1 });
    game.act(1, "next", { round: 1 });
    expect(() => game.act(1, "next", { round: 1 })).toThrow();
    expect(game.view(0).ready).toEqual([false, true]);
    game.act(0, "next", { round: 1 });
    expect(() => game.act(0, "pick", { round: 1, index: 2 })).toThrow("STALE");
    expect(game.view(1)).toMatchObject({
      round: 2,
      reading: null,
      ready: [false, false],
      mine: null,
    });
  });

  it.each([
    ["111111", 6, 6],
    ["110001", 3, 2],
    ["010001", 2, 1],
    ["000000", 0, 0],
  ] as const)(
    "settles %s only after the last reading is confirmed by both",
    (outcomes, hits, best) => {
      const ctx = context();
      const game = tarot(13, ctx);
      const deck = dealSpreads(13, []);
      for (let round = 1; round <= 6; round++) {
        const index = round % 3;
        const asker = game.view(0).asker;
        expect(asker).toBe(round % 2);
        game.act(asker, "pick", { round, index });
        game.act(other(asker), "pick", {
          round,
          index: outcomes[round - 1] === "1" ? index : (index + 1) % 3,
        });
        expect(game.view(0).history).toHaveLength(round);
        expect(game.view(0).reading?.interpretation).toBe(
          deck[round - 1].readings[index],
        );
        expect(ctx.seen).toEqual(deck.slice(0, round).map((s) => s.id));
        game.act(0, "next", { round });
        expect(game.result).toBeNull();
        game.act(1, "next", { round });
      }
      expect(game.result?.stats).toMatchObject({
        hits,
        best,
        won: Number(hits >= 3),
        hints: 0,
      });
      expect(game.result!.stats.score0 + game.result!.stats.score1).toBe(hits);
      expect(game.view(0).history).toHaveLength(6);
      expect(() => game.act(0, "next", { round: 6 })).toThrow();
    },
  );
});

describe("动物酒馆", () => {
  it("keeps unpaired roles secret and never overwrites an earlier selection", () => {
    const a = tavern();
    const b = tavern();
    expect(() => a.act(0, "role", { ...opening, index: 4 })).toThrow();
    a.act(0, "role", { ...opening, index: 3 });
    b.act(0, "role", { ...opening, index: 1 });
    expect(a.view(1)).toEqual(b.view(1));
    expect(a.view(0).roles).toEqual([3, null]);
    expect(() => a.act(0, "role", { ...opening, index: 2 })).toThrow();
    a.act(1, "role", { ...opening, index: 3 });
    expect(a.view(0)).toMatchObject({
      roles: [3, 3],
      phase: "pour",
      locked: [true, true],
    });
  });

  it("shows exactly the same cup and claim for all legal secrets until judged", () => {
    for (const claim of [1, 2, 3, 4]) {
      const states = new Set<string>();
      for (const actual of possiblePours(claim)) {
        const game = openGame();
        const before = game.view(1);
        game.act(0, "pour", { ...opening, actual, claim });
        game.shift(5000);
        expect(game.view(0).actual).toBe(actual);
        expect(game.view(1)).toMatchObject({
          actual: null,
          level: before.level,
          log: [],
          phase: "judge",
          turn: 1,
        });
        states.add(JSON.stringify(game.view(1)));
      }
      expect(states.size).toBe(1);
    }
  });

  it("rejects malformed, wrong-seat, impossible and cross-step actions", () => {
    const game = openGame();
    const before = game.view(0);
    const pour = { ...opening, actual: 1, claim: 2 };
    for (const bad of [-2, 0, 1.5, 5, null, undefined, "2"]) {
      expect(() => game.act(0, "pour", { ...pour, actual: bad })).toThrow();
      expect(() => game.act(0, "pour", { ...pour, claim: bad })).toThrow();
    }
    expect(() => game.act(1, "pour", pour)).toThrow("NOT_YOUR_TURN");
    expect(() => game.act(0, "pour", { ...pour, claim: 3 })).toThrow();
    expect(() => game.act(0, "pour", { ...pour, actual: 4 })).toThrow();
    expect(game.view(0)).toEqual(before);
    game.act(0, "pour", pour);
    expect(() => game.act(0, "pour", pour)).toThrow();
    expect(() => game.act(0, "skill", opening)).toThrow();
    expect(() => game.act(1, "judge", { ...opening, challenge: 1 })).toThrow();
    game.act(1, "judge", { ...opening, challenge: false });
    expect(game.view(1)).toMatchObject({
      phase: "pour",
      level: before.level + 1,
      turn: 1,
      claim: null,
      step: 1,
      actual: null,
    });
    expect(() => game.act(1, "pour", pour)).toThrow("STALE");
    game.act(1, "pour", { ...pour, step: 1 });
    expect(() =>
      game.act(0, "judge", { ...opening, challenge: false }),
    ).toThrow("STALE");
  });

  it("offers distinct clues only to the receiver and keeps the spent flag across cups", () => {
    expect(tavernAnimals).toHaveLength(4);
    for (const index of [0, 1, 2, 3]) {
      const game = openGame(0, 0, index);
      game.act(0, "pour", { ...opening, actual: 3, claim: 2 });
      game.act(1, "skill", opening);
      const clue = game.view(1).clue;
      if (index === 3) expect(clue).toMatch(/^实倒 [12] 或 3 格$/);
      else
        expect(clue).toBe(
          ["对方少报了 1 格", "实倒是奇数", "实倒 3 或 4 格"][index],
        );
      expect(game.view(0).clue).toBeNull();
      expect(() => game.act(1, "skill", opening)).toThrow();
      game.act(1, "judge", { ...opening, challenge: true });
      expect(game.view(1).clue).toBeNull();
      game.act(1, "next", { round: 1, step: 1 });
      game.act(0, "next", { round: 1, step: 1 });
      expect(game.view(1).spent).toEqual([false, true]);
      const move = { round: 2, step: 0, actual: 1, claim: 1 };
      game.act(1, "pour", move);
      game.act(0, "judge", { ...move, challenge: false });
      game.act(0, "pour", { ...move, step: 1 });
      expect(() => game.act(1, "skill", { ...move, step: 1 })).toThrow();
    }
  });

  it("always narrows two-value claims, even with bear and otter, without leaking the clue", () => {
    for (const claim of [1, 4]) {
      for (const actual of possiblePours(claim)) {
        for (let role = 0; role < tavernAnimals.length; role++) {
          const game = openGame(0, role, role);
          const target = claim === 1 ? 7 : 5;
          const start = game.view(0).level;
          let step = 0;
          if (start < target) {
            game.act(0, "pour", {
              ...opening,
              actual: target - start,
              claim: target - start,
            });
            game.act(1, "judge", { ...opening, challenge: false });
            step++;
          }
          const pourer = game.view(0).turn;
          const receiver = other(pourer);
          game.act(pourer, "pour", { round: 1, step, actual, claim });
          expect(game.view(receiver).actual).toBeNull();
          expect(game.view(receiver).clue).toBeNull();
          game.act(receiver, "skill", { round: 1, step });
          expect(game.view(receiver).clue).toBe("实倒 " + actual + " 格");
          expect(game.view(pourer).clue).toBeNull();
          expect(game.view(receiver).spent[receiver]).toBe(true);
        }
      }
    }
  });

  it("distinguishes a spill, a safe pass and an exact fill for both seats", () => {
    for (const seat of [0, 1] as const) {
      for (let total = 4; total <= 11; total++) {
        expect(judgePour(seat, total, true)).toBe(
          total > 8 ? other(seat) : seat,
        );
        expect(judgePour(seat, total, false)).toBe(
          total > 8 ? seat : total === 8 ? other(seat) : null,
        );
      }
    }
  });

  it("alternates openers and always finishes within five pours per cup even if everyone accepts", () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = openGame(seed);
      const starts: number[][] = [[], []];
      for (let round = 1; round <= 6; round++) {
        const start = game.view(0);
        expect(start.turn).toBe((seed + round - 1) % 2);
        starts[start.turn].push(start.level);
        for (let step = 0; step < 8 - start.level; step++) {
          const seat = game.view(0).turn;
          game.act(seat, "pour", { round, step, actual: 1, claim: 1 });
          game.act(other(seat), "judge", { round, step, challenge: false });
        }
        const reveal = game.view(0);
        expect(reveal).toMatchObject({
          phase: "reveal",
          level: 8,
          winner: reveal.turn,
        });
        expect(reveal.history).toHaveLength(round);
        expect(reveal).toEqual(game.view(1));
        game.act(1, "next", reveal);
        expect(() => game.act(1, "next", reveal)).toThrow();
        expect(game.result).toBeNull();
        game.act(0, "next", reveal);
        expect(() => game.act(0, "next", reveal)).toThrow();
      }
      expect(starts[0].sort()).toEqual([3, 4, 5]);
      expect(starts[1].sort()).toEqual([3, 4, 5]);
      expect(game.result?.stats.winner).toBe(-1);
    }
  });

  it.each([0, 1, -1])(
    "can produce winner %s using legal challenge or bluff plays at the final line",
    (winner) => {
      const game = openGame();
      let bluffs = 0;
      let caught = 0;
      for (let round = 1; round <= 6; round++) {
        const { level, turn } = game.view(0);
        const expected = winner === -1 ? turn : winner;
        game.act(turn, "pour", {
          round,
          step: 0,
          actual: 7 - level,
          claim: 7 - level,
        });
        game.act(other(turn), "judge", { round, step: 0, challenge: false });
        game.act(other(turn), "pour", { round, step: 1, actual: 2, claim: 1 });
        const challenge = expected === turn;
        if (challenge) caught++;
        else bluffs++;
        game.act(turn, "judge", { round, step: 1, challenge });
        expect(game.view(0)).toMatchObject({
          level: 9,
          winner: expected,
          phase: "reveal",
        });
        game.act(0, "next", { round, step: 2 });
        game.act(1, "next", { round, step: 2 });
      }
      const stats = game.result!.stats;
      expect(stats.winner).toBe(winner);
      expect(stats.caught0 + stats.caught1).toBe(caught);
      expect(stats.bluff0 + stats.bluff1).toBe(bluffs);
      expect(stats.score0 + stats.score1).toBe(6);
      expect(game.result!.primary.value.length).toBeLessThanOrEqual(7);
    },
  );
});
