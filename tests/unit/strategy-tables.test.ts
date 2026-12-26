import { describe, expect, it } from "vitest";
import { kalah, treasure } from "../../shared/mini/games/board2";
import { reversi } from "../../shared/mini/games/board1";
import { capturego, isolation } from "../../shared/mini/games/board3";
import {
  blackjack,
  oldmaid,
  shutbox,
  yacht,
} from "../../shared/mini/games/cards";
import type { MiniView } from "../../shared/mini/kit";

function field<T>(v: MiniView, k: string): T {
  return Reflect.get(v, k);
}
describe("strategy tables", () => {
  it("sowing previews include captures, extra turns and the final sweep", () => {
    const s = kalah.init(2);
    let trials = 0;
    for (let step = 0; step < 150 && !s.over; step++) {
      const seat = s.turn,
        before = structuredClone(s),
        v = kalah.view(s, seat);
      const previews = field<
        ({
          counts: number[];
          gain: number;
          again: boolean;
          final: boolean;
        } | null)[]
      >(v, "sowing");
      expect(s).toEqual(before);
      for (const [i, preview] of previews.entries()) {
        if (!preview) continue;
        const copy = structuredClone(s);
        kalah.act(copy, seat, "sow", { i }, 0);
        const end = kalah.view(copy, seat),
          g = end.blocks.find((b) => b.b === "grid")!;
        expect(preview).toEqual({
          counts: g.cells.map((c) => Number(c.t || 0)),
          gain: end.score![seat] - v.score![seat],
          again: end.turn === seat,
          final: copy.over,
        });
        trials++;
      }
      const [cmd, p] = kalah.bot(s, seat)!;
      kalah.act(s, seat, cmd, p, 0);
    }
    expect(s.over).toBe(true);
    expect(trials).toBeGreaterThan(10);
  });
  it("treasure checks bounds, overlap, ready lock and only shares the viewer's own setup", () => {
    const s = treasure.init(8);
    s.ships[0] = [[0, 1, 2], [6, 7], [12, 13], [18]];
    const hidden = structuredClone(treasure.view(s, 1));
    const move = (i: number, down = false) =>
      treasure.act(s, 0, "arrange", { ship: 0, i, down }, 0);
    for (const [i, down] of [
      [4, false],
      [26, true],
      [6, false],
      [-1, true],
      [2.1, true],
    ] as const)
      expect(() => move(i, down)).toThrow();
    expect(s.ships[0][0]).toEqual([0, 1, 2]);
    move(5, true);
    expect(s.ships[0][0]).toEqual([5, 11, 17]);
    expect(treasure.view(s, 1)).toEqual(hidden);
    treasure.act(s, 0, "ready", {}, 0);
    expect(() => move(0)).toThrow();
    expect(field(treasure.view(s, 0), "layout")).toBeUndefined();
  });
  it("the lamp sees one chosen back once and disappears when the hand is reshuffled", () => {
    const s = oldmaid.init(2);
    s.hands = [
      [0, 1, 2],
      [8, 16, 9, 10],
    ];
    const foe = structuredClone(oldmaid.view(s, 1));
    const inspect = (i: number) => oldmaid.act(s, 0, "lamp", { i }, 0);
    expect(() => inspect(7)).toThrow();
    expect(() => oldmaid.act(s, 1, "lamp", { i: 1 }, 0)).toThrow();
    inspect(1);
    expect(field(oldmaid.view(s, 0), "lamp")).toEqual({
      index: 1,
      ghost: true,
    });
    expect(oldmaid.view(s, 1)).toEqual(foe);
    expect(() => inspect(0)).toThrow();
    oldmaid.act(s, 0, "draw", { i: 0 }, 0);
    expect(field(oldmaid.view(s, 0), "lamp")).toEqual({});
    s.turn = 0;
    expect(() => inspect(2)).toThrow();
  });
  it("blackjack projection uses the player's hand only and treats soft aces correctly", () => {
    const s = blackjack.init(13);
    s.done = [false, false];
    s.hands = [
      [0, 8],
      [2, 5],
    ];
    const before = blackjack.view(s, 0);
    expect(field(before, "drawValues")).toEqual([
      21, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
    s.hands[1][1] = 9;
    s.deck.reverse();
    expect(blackjack.view(s, 0)).toEqual(before);
  });
  it("shut box indicates only extensions that can close the exact sum", () => {
    const s = shutbox.init(6);
    s.roll = [4, 6];
    s.open[0] = [2, 3, 5, 6, 8];
    s.sel = [2];
    const box = field<{ fits: number[] }>(shutbox.view(s, 0), "chest");
    expect(box.fits).toEqual([3, 5, 8]);
  });
  it("the yacht score forecast includes spent categories and actual yacht values", () => {
    const s = yacht.init(6);
    s.dice = [6, 6, 6, 6, 6];
    s.cats[1][1] = 0;
    const sheet = field<{ available: number[]; theirs: number[] }>(
      yacht.view(s, 0),
      "tally",
    );
    expect(sheet.available).toEqual([30, 30, 30, 0, 0, 0, 50]);
    expect(sheet.theirs[1]).toBe(0);
  });
  it("go and reversi identify actual pieces affected by a placement", () => {
    const s = capturego.init(1);
    s.board[0] = 1;
    s.board[1] = 0;
    const trial = field<
      Record<number, { removed: number[]; liberties: number }>
    >(capturego.view(s, 0), "reading")[7];
    expect(trial.removed).toEqual([0]);
    expect(trial.liberties).toBe(3);
    const r = reversi.init(2),
      flips = field<number[][]>(reversi.view(r, 0), "flips");
    const i = flips.findIndex((row) => row.length > 0);
    const before = [...r.board];
    reversi.act(r, 0, "play", { i }, 0);
    expect(flips[i]).toEqual(
      before.flatMap((b, j) => (b === 1 && r.board[j] === 0 ? [j] : [])),
    );
  });
  it("isolation projects both follow-up freedoms using the newly submerged origin", () => {
    const s = isolation.init(2);
    const forecasts = field<Record<number, [number, number]>>(
      isolation.view(s, 0),
      "floes",
    );
    for (const [i, projected] of Object.entries(forecasts)) {
      const copy = structuredClone(s);
      isolation.act(copy, 0, "jump", { i: Number(i) }, 0);
      expect(isolation.view(copy, 0).score).toEqual(projected);
    }
  });
});
