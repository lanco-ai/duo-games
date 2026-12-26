import { it, describe, expect, vi } from "vitest";
import { Gomoku } from "../../server/games/gomoku";
import { CoupleLudo } from "../../server/games/ludo";
import { TideChess } from "../../server/games/tide";
import { shiftTarget, shiftReady } from "../../shared/games/gomoku/rules";
import {
  tideRace,
  newGame,
  validPlay,
  resolve,
  placeTargets,
  netTargets,
  boatTargets,
  type Play,
} from "../../shared/games/tide/rules";
import { relayPaths } from "../../shared/games/couple-ludo/board";
import type { Seat } from "../../shared/protocol";

const ctx = () => ({
  custom: [],
  seen: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});
const stones = () =>
  new Gomoku(
    "x",
    { first: "房主", forbidden: true, wager: "", seconds: 0 },
    18,
    100,
    ctx(),
  );
const play = (g: Gomoku, i: number, from?: number) =>
  g.act(
    g.turn,
    "place",
    {
      move: g.moves.length,
      x: i % 15,
      y: Math.floor(i / 15),
      revision: g.revision,
      from,
    },
    200,
  );
const season = () => new TideChess("x", {}, 19, 0, ctx());
const travel = (victory = "coop") =>
  new CoupleLudo("x", { mode: "pure", victory }, 19, 0, ctx());

describe("tactics remaster", () => {
  it("a shift is adjacent, legal and undoable without losing a charge", () => {
    const g = stones();
    play(g, 112);
    play(g, 97);
    expect(() => play(g, 113, 112)).toThrow();
    for (const i of [113, 98, 129, 99]) play(g, i);
    expect(shiftTarget(14, 15)).toBe(false);
    expect(() => play(g, 110, 112)).toThrow();
    expect(() => play(g, 96, 97)).toThrow();
    play(g, 114, 129);
    expect(g.board[129]).toBe(-1);
    expect(g.view().shift).toEqual([false, true]);
    g.act(0, "undo", {}, 250);
    g.act(1, "accept", {}, 260);
    expect(g.board[129]).toBe(0);
    expect(g.board[114]).toBe(-1);
    expect(g.view().shift).toEqual([true, true]);
    expect(() =>
      g.act(0, "place", { x: 9, y: 7, from: 129, move: 6, revision: 6 }, 270),
    ).toThrow("STALE");
  });
  it("rejects the move if lifting the old piece exposes a forbidden double three", () => {
    const g = stones();
    for (const i of [111, 0, 113, 1, 97, 2, 127, 15, 128, 16]) play(g, i);
    const before = g.board.slice();
    expect(() => play(g, 112, 128)).toThrow("INVALID");
    expect(g.board).toEqual(before);
    expect(g.turn).toBe(0);
    expect(g.view().shift[0]).toBe(true);
  });
  it("resets move permissions at both checkpoints and recognizes five after a legal shift", () => {
    const g = stones();
    for (const i of [112, 0, 113, 1, 114, 15, 115, 16, 131, 31]) play(g, i);
    play(g, 116, 131);
    expect(g.result?.stats.winner).toBe(0);
    for (const n of [20, 36]) {
      const moves = Array.from({ length: n }, (_, i) => ({
        seat: 0,
        from: i === n - 2 ? 22 : undefined,
      }));
      expect(shiftReady(moves.slice(0, -1), 0)).toBe(false);
      expect(shiftReady(moves, 0)).toBe(true);
    }
  });
  it("allows only the other player to split two dice, applies the bank only to the lead, and records the departure", () => {
    const g = travel();
    g.positions = [7, 4];
    g.bank = [1, 2];
    g.act(0, "roll", {}, 10);
    g.dice = [5, 4];
    g.act(0, "inviteRelay", { moves: 1 }, 11);
    expect(() => g.act(0, "split", { moves: 1, index: 0 }, 12)).toThrow();
    expect(() => g.act(1, "split", { moves: 0, index: 0 }, 12)).toThrow();
    g.act(1, "split", { moves: 1, index: 0 }, 13);
    expect(g.positions).toEqual([13, 7]);
    expect(g.bank).toEqual([0, 2]);
    expect(g.stamps).toEqual([[1], []]);
    expect(g.phase).toBe("fork");
    expect(g.canRelay()).toBe(false);
  });
  it("a declined relay keeps the roll and stamps intact, and both modes can still reach the finish", () => {
    const g = travel();
    g.act(0, "roll", {}, 1);
    const dice = g.dice.slice();
    g.act(0, "inviteRelay", { moves: 1 }, 2);
    g.act(1, "passRelay", { moves: 1 }, 3);
    expect(g.dice).toEqual(dice);
    expect(g.stamps).toEqual([[], []]);
    expect(g.phase).toBe("choose");
    for (const victory of ["coop", "versus"]) {
      const f = travel(victory);
      f.positions = [34, 34];
      f.act(0, "roll", {}, 4);
      f.act(0, "inviteRelay", { moves: 1 }, 5);
      f.act(1, "split", { moves: 1, index: 1 }, 6);
      expect(f.result?.stats.winner).toBe(victory === "versus" ? 0 : -1);
      expect(f.positions).toEqual([35, 35]);
    }
  });
  it("respects each region cap and can finish in versus as the invited traveller", () => {
    for (let z = 0; z < 5; z++)
      expect(relayPaths([7 * z, 0], [1, 6], [0, 0], 0)[0].companion).toBe(
        2 + z,
      );
    const g = travel("versus");
    g.positions = [0, 34];
    g.act(0, "roll", {}, 1);
    g.act(0, "inviteRelay", { moves: 1 }, 2);
    g.act(1, "split", { moves: 1, index: 0 }, 3);
    expect(g.result?.stats.winner).toBe(1);
  });
  it("keeps unrevealed cards and local tide adjustments private and retractable", () => {
    const g = season();
    g.state.hands = [["lamp", "coral"], ["wave"]];
    g.state.tides[0] = 2;
    const v = { card: "lamp", at: 7, turn: 0, trim: -1 };
    g.act(0, "play", v, 10);
    expect(g.view(1).pick).toBeNull();
    expect(g.view(1).picked).toEqual([true, false]);
    expect(g.view(1).helm).toEqual([true, true]);
    g.act(0, "retract", { turn: 0 }, 20);
    expect(() => g.act(0, "play", { ...v, trim: 2 }, 21)).toThrow();
    g.act(0, "play", v, 22);
    g.act(1, "play", { card: "wave", turn: 0 }, 23);
    expect(g.view(1).last?.tide).toEqual([2, 2]);
    expect(g.state.helm).toEqual([false, true]);
    expect(() =>
      g.act(0, "play", { card: "coral", at: 8, turn: 1, trim: 1 }, 24),
    ).toThrow();
  });
  it("scores light, neighboring doubles and combined lamp/coral goals only after resolution", () => {
    for (const turn of [0, 4, 8]) {
      const g = season(),
        s = g.state;
      s.turn = turn;
      s.tides[turn] = 0;
      const cell = tideRace(turn).cells[0];
      s.board[cell] = { kind: "lamp", owner: 0 };
      expect(resolve(s, [null, null]).history.at(-1)?.pearls?.[0]).toBe(
        turn === 0 ? 1 : 0,
      );
      if (turn === 4) s.board[cell - 1] = { kind: "lamp", owner: 0 };
      if (turn === 8) s.board[20] = { kind: "coral", owner: 0 };
      expect(resolve(s, [null, null]).history.at(-1)?.pearls?.[0]).toBe(
        turn / 4 + 1,
      );
    }
  });
  it("leaves asynchronous tables untouched and denies discarding with a tide boost", () => {
    const s = newGame(18);
    s.hands = [["net"], ["wave"]];
    expect(validPlay(s, 1, { card: "wave", trim: 1 })).toBe(false);
    expect(
      validPlay({ ...s, helm: [true, true] }, 0, { card: "net", trim: 1 }),
    ).toBe(false);
    expect(resolve(s, [null, null])).not.toHaveProperty("helm");
  });
  it("resolves twelve live rounds and recharges both helms between legs", () => {
    for (let seed = 1; seed <= 15; seed++) {
      const g = new TideChess("x", {}, seed, 0, ctx());
      for (let turn = 0; turn < 12; turn++) {
        for (const seat of [0, 1] as Seat[]) {
          const s = g.state,
            card = s.hands[seat][0],
            play: Play = { card };
          if (card === "boat") {
            const i = s.board.findIndex(
              (p, j) => p?.owner === seat && boatTargets(s.board, j).length > 0,
            );
            if (i >= 0) {
              play.at = i;
              play.to = boatTargets(s.board, i)[0];
            }
          } else if (card === "net") play.at = netTargets(s.board, seat)[0];
          else if (card !== "wave") play.at = placeTargets(s, seat, card)[0];
          if (s.helm?.[seat] && (play.at !== undefined || card === "wave"))
            play.trim = seat ? 1 : -1;
          expect(validPlay(s, seat, play)).toBe(true);
          g.act(seat, "play", { ...play, turn }, turn * 200);
        }
        if (turn === 3 || turn === 7)
          expect(g.state.helm).toEqual([true, true]);
      }
      expect(g.result).toBeTruthy();
      expect(g.state.history).toHaveLength(12);
    }
  });
});
