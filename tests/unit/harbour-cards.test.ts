import { describe, expect, it } from "vitest";
import {
  blackjack,
  oldmaid,
  gofish,
  yacht,
  shutbox,
  crazy8,
  sevens,
} from "../../shared/mini/games/cards";
import { treasure } from "../../shared/mini/games/board2";

describe("harbour cards and dice", () => {
  it("a face can only be claimed once, even when both seats ask at the same moment", () => {
    const s = blackjack.init(2);
    s.hands = [
      [1, 2],
      [3, 4],
    ];
    s.done = [false, false];
    s.market = [6, 10];
    blackjack.act(s, 0, "take", { card: 6 }, 0);
    expect(s.hands[0]).toEqual([1, 2, 6]);
    const after = structuredClone(s);
    expect(() => blackjack.act(s, 1, "take", { card: 6 }, 0)).toThrow();
    expect(() => blackjack.act(s, 0, "take", { card: 10 }, 0)).toThrow();
    expect(s).toEqual(after);
    blackjack.act(s, 1, "take", { card: 10 }, 0);
    expect(s.market).toEqual([]);
  });
  it("the final round commits the taker immediately, without affecting the other seat", () => {
    const s = blackjack.init(1);
    s.hands = [
      [2, 3],
      [6, 4],
    ];
    s.done = [false, false];
    s.market = [5];
    s.round = 4;
    blackjack.act(s, 1, "take", { card: 5 }, 0);
    expect(s.done).toEqual([false, true]);
    expect(() => blackjack.act(s, 1, "stand", {}, 0)).toThrow();
    blackjack.act(s, 0, "stand", {}, 0);
    expect(blackjack.end(s)?.stats.winner).toBe(1);
  });
  it("the sealed animal earns only one extra draw, the lamp never discloses an inspection", () => {
    const s = oldmaid.init(2);
    s.hands = [
      [0, 1, 2, 3],
      [8, 9, 10, 11, 16],
    ];
    s.bait = 0;
    const opponent = structuredClone(oldmaid.view(s, 1));
    oldmaid.act(s, 0, "lamp", { i: 0 }, 0);
    expect(oldmaid.view(s, 1)).toEqual(opponent);
    oldmaid.act(s, 0, "draw", { i: 0 }, 0);
    expect(s.turn).toBe(0);
    expect(s.bonus).toBe(true);
    expect(s.bait).toBe(-1);
    const keep = s.hands[0].findIndex((c) => c === 2);
    oldmaid.act(s, 0, "draw", { i: s.hands[1].indexOf(9), bait: keep }, 0);
    expect(s.turn).toBe(1);
    expect(s.hands[0][s.bait]).toBe(2);
    expect(s.bonus).toBe(false);
  });
  it("the marked ghost spends the attempted thief's lamp; forged bait cannot mutate cards", () => {
    const s = oldmaid.init(0);
    s.bait = s.hands[1].indexOf(16);
    if (s.bait < 0) {
      s.hands.reverse();
      s.bait = s.hands[1].indexOf(16);
    }
    const pre = structuredClone(s);
    expect(() =>
      oldmaid.act(s, 0, "draw", { i: s.bait, bait: -1 }, 0),
    ).toThrow();
    expect(s).toEqual(pre);
    oldmaid.act(s, 0, "draw", { i: s.bait }, 0);
    expect(s.lamp[0]).toBe(-1);
  });
  it("only shallow fish and hand counts are public, and a requested fish caught in open water keeps the turn", () => {
    const s = gofish.init(0);
    s.hands = [
      [3, 4],
      [6, 7],
    ];
    s.pond = [2, 11, 12, 13, 14, 15, 16];
    s.turn = 0;
    const before = structuredClone(gofish.view(s, 0));
    [s.pond[3], s.pond[4]] = [s.pond[4], s.pond[3]];
    s.hands[1] = [1, 2];
    expect(gofish.view(s, 0)).toEqual(before);
    expect(() => gofish.act(s, 0, "ask", { v: 3, slot: 2 }, 0)).toThrow();
    gofish.act(s, 0, "ask", { v: 3, slot: 1 }, 0);
    expect(s.turn).toBe(0);
    expect(s.hands[0]).toContain(11);
    expect(Reflect.get(gofish.view(s, 0), "fishing").slots).toEqual([2]);
    gofish.act(s, 0, "ask", { v: 4, slot: 0 }, 0);
    expect(s.turn).toBe(1);
  });
  it("a successful request never consumes a backup catch", () => {
    const s = gofish.init(2);
    s.hands = [
      [1, 4],
      [9, 3],
    ];
    const before = s.pond.slice();
    gofish.act(s, 0, "ask", { v: 1, slot: 1 }, 0);
    expect(s.pond).toEqual(before);
  });
  it("a carried die has a soft lock in the middle leg and a hard lock in the last", () => {
    for (const sailed of [0, 3, 9]) {
      const s = yacht.init(0);
      s.sailed = sailed;
      s.dice = [1, 2, 3, 4, 6];
      const before = structuredClone(s);
      expect(() => yacht.act(s, 0, "score", { v: 0, pass: 5 }, 0)).toThrow();
      expect(s).toEqual(before);
      yacht.act(s, 0, "score", { v: 0, pass: 4 }, 0);
      expect(s.dice[0]).toBe(6);
      if (sailed === 0)
        expect(() => yacht.act(s, 1, "hold", { i: 0 }, 0)).not.toThrow();
      else {
        expect(() => yacht.act(s, 1, "hold", { i: 0 }, 0)).toThrow();
        yacht.act(s, 1, "roll", {}, 0);
        expect(s.dice[0]).toBe(6);
        if (sailed === 9)
          expect(() => yacht.act(s, 1, "hold", { i: 0 }, 0)).toThrow();
        else expect(() => yacht.act(s, 1, "hold", { i: 0 }, 0)).not.toThrow();
      }
    }
  });
  it("a lock cannot make the other player's only combination impossible", () => {
    let met = 0,
      escaped = 0;
    for (let seed = 0; seed < 160; seed += 2) {
      const s = shutbox.init(seed);
      s.roll = [1, 1];
      s.sel = [2];
      s.open[1] = [2];
      expect(() => shutbox.act(s, 0, "shut", { pins: [3] }, 0)).toThrow();
      shutbox.act(s, 0, "shut", { pins: [2] }, 0);
      if (s.turn === 1 && !s.out[1]) {
        met++;
        expect(s.locks).toEqual([]);
        if (s.roll[0] === 2) escaped++;
      }
    }
    expect(met).toBeGreaterThan(0);
    expect(escaped).toBeGreaterThan(0);
  });
  it("a double lock filters advice, bot moves, and submitted tiles", () => {
    const s = shutbox.init(0);
    s.tries = 4;
    s.roll = [4, 4];
    s.sel = [1, 7];
    s.r = 0;
    shutbox.act(s, 0, "shut", { pins: [1, 7] }, 0);
    expect(s.locks).toEqual([1, 7]);
    const options = Reflect.get(shutbox.view(s, 1), "chest");
    expect(options.fits).not.toContain(1);
    expect(() => shutbox.act(s, 1, "tile", { i: 0 }, 0)).toThrow();
    expect(s.locks).not.toContain(shutbox.bot(s, 1)![1].i + 1);
  });
  it("a train only carries adjacent cards, with a longer route after twenty placements", () => {
    const s = sevens.init(2);
    s.table = [4];
    s.hands = [[5, 6, 7, 8], [1]];
    for (const relay of [[0], [2], [1, 2], [1, 1], ["1"]]) {
      const before = structuredClone(s);
      expect(() => sevens.act(s, 0, "play", { i: 0, relay }, 0)).toThrow();
      expect(s).toEqual(before);
    }
    sevens.act(s, 0, "play", { i: 0, relay: [1] }, 0);
    expect(s.table).toEqual([4, 5, 6]);
    const t = sevens.init(2);
    t.table = [...Array.from({ length: 18 }, (_, i) => 18 + i), 4, 14];
    t.hands = [[5, 6, 7, 8], [1]];
    sevens.act(t, 0, "play", { i: 0, relay: [1, 2] }, 0);
    expect(t.table.slice(-3)).toEqual([5, 6, 7]);
    expect(t.hands[0]).toEqual([8]);
  });
  it("twos can stack across suits and force a penalty, eights cancel before choosing suit", () => {
    const s = crazy8.init(0);
    s.hands = [
      [1, 7, 4],
      [14, 15],
    ];
    s.suit = 0;
    s.pile = [5];
    s.plays = 3;
    crazy8.act(s, 0, "play", { i: 0 }, 0);
    expect(s.debt).toBe(1);
    expect(() => crazy8.act(s, 1, "play", { i: 1 }, 0)).toThrow();
    crazy8.act(s, 1, "play", { i: 0 }, 0);
    expect(s.debt).toBe(3);
    const penalty = structuredClone(s);
    crazy8.act(penalty, 0, "draw", {}, 0);
    expect(penalty.hands[0]).toHaveLength(5);
    expect(penalty.turn).toBe(1);
    crazy8.act(s, 0, "play", { i: 0 }, 0);
    expect(s.debt).toBe(0);
    expect(s.choosing).toBe(true);
    crazy8.act(s, 0, "suit", { v: 3 }, 0);
    expect(s.turn).toBe(1);
  });
  it("decoys stay private until dug, sonar returns a count to the scanner only and can recharge", () => {
    const s = treasure.init(2);
    s.ships[1] = [[0, 1, 2], [6, 7], [12, 13], [18]];
    const before = structuredClone(treasure.view(s, 0));
    treasure.act(s, 1, "decoy", { i: 8 }, 0);
    expect(treasure.view(s, 0)).toEqual(before);
    expect(() => treasure.act(s, 1, "decoy", { i: 6 }, 0)).toThrow();
    for (const seat of [0, 1] as const) treasure.act(s, seat, "ready", {}, 0);
    expect(() => treasure.act(s, 1, "decoy", { i: 9 }, 0)).toThrow();
    const peer = structuredClone(treasure.view(s, 1));
    treasure.act(s, 0, "sonar", { i: 8 }, 0);
    expect(treasure.view(s, 1)).toEqual(peer);
    const info = () => Reflect.get(treasure.view(s, 0), "treasureTrip");
    expect(info().count).toBe(5);
    expect(info().busted).toBe(-1);
    expect(() => treasure.act(s, 0, "sonar", { i: 9 }, 0)).toThrow();
    treasure.act(s, 0, "dig", { i: 8 }, 0);
    expect(info().busted).toBe(8);
    expect(info().count).toBe(4);
    expect(s.turn).toBe(1);
    const blank = Array.from({ length: 36 }, (_, i) => i).filter(
      (i) => !s.ships[0].flat().includes(i),
    );
    for (let k = 0; k < 2; k++) {
      treasure.act(s, 1, "dig", { i: blank[k] }, 0);
      treasure.act(s, 0, "dig", { i: 9 + k }, 0);
    }
    expect(s.charge[0]).toBe(3);
  });
  it("two completed chests shrink the next scan to a cross", () => {
    const s = treasure.init(2);
    s.ready = [true, true];
    s.shots[0] = s.ships[1].slice(0, 2).flat();
    const at = [7, 8, 9, 10, 13, 14, 15, 16].find(
      (i) => !s.shots[0].includes(i),
    )!;
    treasure.act(s, 0, "sonar", { i: at }, 0);
    expect(s.sweep[0].length).toBe(5);
    expect(s.sweep[0]).not.toContain(at + 7);
  });
});
