import { describe, it, expect } from "vitest";
import {
  blackjack, oldmaid, gofish, hilo, yacht, shutbox, sevens, crazy8, shipcaptain,
} from "../../shared/mini/games/cards";

// Card ids: suit = c / 13 (♠♥♣♦), rank = c % 13 + 1.
const card = (suit: number, rank: number) => suit * 13 + rank - 1;

describe("mini games, batch 5 rules", () => {
  it("blackjack counts aces softly and settles once both stand", () => {
    const s = blackjack.init(1);
    s.hands = [[card(0, 1), card(1, 9)], [card(2, 10), card(3, 7)]];
    s.done = [false, false];
    s.deck.push(card(0, 5));
    blackjack.act(s, 0, "hit", {}, 0); // A+9+5 = 15, the ace drops to 1
    expect(s.hands[0]).toHaveLength(3);
    blackjack.act(s, 0, "stand", {}, 0);
    expect(() => blackjack.act(s, 0, "hit", {}, 0)).toThrow();
    blackjack.act(s, 1, "stand", {}, 0);
    expect(s.score).toEqual([0, 1]);
    expect(s.round).toBe(1);
  });
  it("old maid discards pairs and the joker holder loses", () => {
    const s = oldmaid.init(3);
    for (const h of s.hands) {
      const ranks = h.filter((c) => c !== 16).map((c) => c % 8);
      expect(new Set(ranks).size).toBe(ranks.length);
    }
    s.hands = [[2], [10, 16]];
    s.turn = 0;
    const i = s.hands[1].indexOf(10);
    oldmaid.act(s, 0, "draw", { i }, 0);
    expect(s.hands[0]).toEqual([]);
    expect(oldmaid.end(s)?.stats.winner).toBe(0);
  });
  it("go fish hands over every card of the asked fruit and lets you ask again", () => {
    const s = gofish.init(4);
    s.hands = [[0, 1], [8, 16, 2]];
    s.books = [[], []];
    s.turn = 0;
    gofish.act(s, 0, "ask", { v: 0 }, 0);
    expect(s.hands[0].filter((c) => c % 8 === 0)).toHaveLength(3);
    expect(s.turn).toBe(0);
    expect(() => gofish.act(s, 0, "ask", { v: 5 }, 0)).toThrow();
    s.hands[1].push(24);
    gofish.act(s, 0, "ask", { v: 0 }, 0);
    expect(s.books[0]).toContain(0);
  });
  it("hi-lo banks a streak and loses it on a wrong guess", () => {
    const s = hilo.init(5);
    s.turn = 0;
    s.cur = card(0, 3);
    s.deck.push(card(1, 2), card(1, 9));
    hilo.act(s, 0, "high", {}, 0); // 9 > 3
    expect(s.streak).toBe(1);
    hilo.act(s, 0, "high", {}, 0); // 2 < 9: wrong
    expect(s.streak).toBe(0);
    expect(s.score[0]).toBe(0);
    expect(s.turn).toBe(1);
    expect(() => hilo.act(s, 1, "bank", {}, 0)).toThrow();
  });
  it("yacht scores categories and allows three rolls", () => {
    const s = yacht.init(6);
    s.turn = 0;
    s.dice = [3, 3, 3, 2, 2];
    yacht.act(s, 0, "score", { v: 3 }, 0);
    expect(s.cats[0][3]).toBe(25);
    expect(s.turn).toBe(1);
    expect(s.rolls).toBe(2);
    yacht.act(s, 1, "roll", {}, 0);
    yacht.act(s, 1, "roll", {}, 0);
    expect(() => yacht.act(s, 1, "roll", {}, 0)).toThrow();
    s.dice = [1, 2, 3, 4, 6];
    yacht.act(s, 1, "score", { v: 4 }, 0);
    expect(s.cats[1][4]).toBe(30);
  });
  it("shut the box only shuts tiles that add up to the roll", () => {
    const s = shutbox.init(7);
    s.turn = 0;
    s.roll = [3, 4];
    s.sel = [];
    shutbox.act(s, 0, "tile", { i: 6 }, 0); // tile 7
    expect(() => shutbox.act(s, 0, "tile", { i: 0 }, 0)).toThrow();
    shutbox.act(s, 0, "shut", {}, 0);
    expect(s.open[0]).not.toContain(7);
  });
  it("sevens starts from the fives and you must play when you can", () => {
    const s = sevens.init(8);
    s.turn = 0;
    s.table = [];
    s.hands = [[3, 4], [10]]; // seat 1 holds ♥2
    expect(() => sevens.act(structuredClone(s), 0, "play", { i: 0 }, 0)).toThrow(); // ♠4 needs ♠5
    expect(() => sevens.act(structuredClone(s), 0, "pass", {}, 0)).toThrow();
    sevens.act(s, 0, "play", { i: 1 }, 0); // ♠5
    sevens.act(s, 1, "pass", {}, 0);
    sevens.act(s, 0, "play", { i: 0 }, 0);
    expect(sevens.end(s)?.stats.winner).toBe(0);
  });
  it("crazy eights follows suit or rank and an eight changes the suit", () => {
    const s = crazy8.init(9);
    s.turn = 0;
    s.pile = [card(1, 5)];
    s.suit = 1;
    s.hands = [[card(0, 9), card(2, 8), card(0, 5)], [card(3, 2)]];
    expect(() => crazy8.act(structuredClone(s), 0, "play", { i: 0 }, 0)).toThrow();
    crazy8.act(s, 0, "play", { i: 1 }, 0);
    expect(s.choosing).toBe(true);
    crazy8.act(s, 0, "suit", { v: 0 }, 0);
    expect(s.suit).toBe(0);
    expect(s.turn).toBe(1);
  });
  it("ship, captain and crew must come in order before cargo counts", () => {
    const s = shipcaptain.init(10);
    s.turn = 0;
    s.rolls = 3;
    for (let k = 0; k < 3 && s.turn === 0; k++) shipcaptain.act(s, 0, "roll", {}, 0);
    if (s.turn === 0) shipcaptain.act(s, 0, "stop", {}, 0);
    expect(s.turn).toBe(1);
    expect(s.turns).toBe(1);
    const t = shipcaptain.init(10);
    t.turn = 0;
    t.crew = 3;
    t.dice = [6, 5];
    t.rolls = 1;
    shipcaptain.act(t, 0, "stop", {}, 0);
    expect(t.totals[0]).toBe(11);
  });
});
