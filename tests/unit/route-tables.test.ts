import { describe, expect, it } from "vitest";
import { ultimate, reversi, boxes } from "../../shared/mini/games/board1";
import { memory, kalah } from "../../shared/mini/games/board2";
import { cattrap, morris, fadettt } from "../../shared/mini/games/finale";
import type { MiniView } from "../../shared/mini/kit";

const cells = (v: MiniView) => v.blocks.find((b) => b.b === "grid")!.cells;
describe("route tables", () => {
  it("turns a route around once and recharges when a third palace closes", () => {
    const s = ultimate.init(0);
    ultimate.act(s, 0, "play", { i: 0, reflect: true }, 0);
    expect(s.forced).toBe(8);
    expect(s.mirrors).toEqual([false, true]);
    ultimate.act(s, 1, "play", { i: 70 }, 0);
    expect(() =>
      ultimate.act(s, 0, "play", { i: 30, reflect: true }, 0),
    ).toThrow();
    expect(s.cells[30]).toBe(-1);
    s.small[0] = 0;
    s.small[1] = 1;
    s.cells[31] = s.cells[32] = 0;
    ultimate.act(s, 0, "play", { i: 30 }, 0);
    expect(s.mirrors).toEqual([true, true]);
    expect(s.forced).toBe(-1);
  });
  it("a shield blocks a single line until the opponent plays", () => {
    const s = reversi.init(0);
    s.board.fill(-1);
    s.board[25] = s.board[61] = 0;
    s.board[26] = s.board[19] = s.board[60] = 1;
    reversi.act(s, 0, "play", { i: 27, shield: true }, 0);
    expect(s.shield).toBe(27);
    expect(cells(reversi.view(s, 1))[35].on).toBeUndefined();
    expect(() => reversi.act(s, 1, "play", { i: 35 }, 0)).toThrow();
    reversi.act(s, 1, "play", { i: 62 }, 0);
    expect(s.shield).toBe(-1);
    expect(s.charge[0]).toBe(false);
  });
  it("grows two more crops at each threshold and counts a double close only once per field", () => {
    const s = boxes.init(0);
    for (const i of [1, 3, 9, 13, 19, 21, 11])
      boxes.act(s, s.turn, "line", { i }, 0);
    expect(s.chain).toBe(2);
    expect(s.owner[10]).toBe(s.owner[12]);
    expect(boxes.view(s, s.turn).score![s.turn]).toBe(
      2 + s.bonus[10] + s.bonus[12],
    );
    const box = (i: number) => Math.floor(i / 9) % 2 === 1 && i % 2 === 0;
    while (!boxes.end(s)) {
      const [cmd, p] = boxes.bot(s, s.turn)!;
      boxes.act(s, s.turn, cmd, p, 0);
      const count = s.owner.filter((v, i) => v !== -1 && box(i)).length;
      expect(s.bonus.reduce((a, b) => a + b)).toBe(
        count >= 11 ? 12 : count >= 5 ? 6 : 2,
      );
    }
    expect(boxes.view(s, 0).score!.reduce((a, b) => a + b)).toBe(28);
  });
  it("keeps the private peek out of public cards, clears it on a miss and enforces spending", () => {
    const s = memory.init(0);
    memory.act(s, 0, "peek", { i: 0 }, 0);
    const view = (q: 0 | 1) => Reflect.get(memory.view(s, q), "memory");
    expect(view(0).glimpse.value).toBe(s.cards[0]);
    expect(view(1).glimpse).toBeNull();
    expect(cells(memory.view(s, 1)).every((c) => c.t === "?")).toBe(true);
    expect(() => memory.act(s, 0, "peek", { i: 1 }, 0)).toThrow();
    memory.act(s, 0, "flip", { i: 0 }, 0);
    memory.act(
      s,
      0,
      "flip",
      { i: s.cards.findIndex((x) => x !== s.cards[0]) },
      0,
    );
    expect(s.turn).toBe(1);
    expect(view(1).glimpse).toBeNull();
    expect(s.peek).toBe(-1);
  });
  it("recharges lenses from the fourth pair without changing card order", () => {
    const s = memory.init(0);
    const deck = s.cards.slice();
    s.lens = [false, false];
    for (let i = 0; i < 4; i++) {
      const a = s.owner.indexOf(-1);
      memory.act(s, 0, "flip", { i: a }, 0);
      memory.act(s, 0, "flip", { i: s.cards.indexOf(s.cards[a], a + 1) }, 0);
    }
    expect(s.lens).toEqual([true, true]);
    expect(s.cards).toEqual(deck);
  });
  it("skips the rival barn in reverse previews and never mutates on view", () => {
    const s = kalah.init(0),
      before = structuredClone(s);
    const g = Reflect.get(kalah.view(s, 0), "grove");
    expect(s).toEqual(before);
    expect(g.back[9].path).toEqual([1, 2, 3, 4]);
    kalah.act(s, 0, "sow", { i: 9, reverse: true }, 0);
    expect(cells(kalah.view(s, 1)).map((c) => Number(c.t || 0))).toEqual(
      g.back[9].counts,
    );
    expect(s.pits.reduce((a, b) => a + b)).toBe(48);
    expect(s.winds).toEqual([false, true]);
    s.turn = 0;
    expect(() => kalah.act(s, 0, "sow", { i: 10, reverse: true }, 0)).toThrow();
  });
  it("drawbridges go to the adjacent ring and consume exactly one charge", () => {
    const s = morris.init(0);
    s.hand = [1, 0];
    for (const i of [0, 4, 8]) s.b[i] = 0;
    for (const i of [10, 15, 17, 23]) s.b[i] = 1;
    morris.act(s, 0, "tap", { i: 23 }, 0);
    expect(s.bridge[0]).toBe(true);
    s.turn = 0;
    morris.act(s, 0, "tap", { i: 0 }, 0);
    expect(() => morris.act(s, 0, "tap", { i: 16 }, 0)).toThrow();
    morris.act(s, 0, "tap", { i: 8 }, 0);
    expect(s.crossed).toBe(true);
    expect(s.bridge[0]).toBe(false);
    expect(s.b[3]).toBe(0);
  });
  it("prevents a jump through a sealed corner and rejects a split pair of pots atomically", () => {
    const s = cattrap.init(0);
    s.wall.fill(false);
    expect(() => cattrap.act(s, 1, "tap", { i: 31, pair: 39 }, 0)).toThrow();
    expect(s.wall.some(Boolean)).toBe(false);
    s.wall[39] = true;
    cattrap.act(s, 1, "tap", { i: 31, pair: 32 }, 0);
    expect(s.pairs).toBe(0);
    expect(() => cattrap.act(s, 0, "tap", { i: 30 }, 0)).toThrow();
    cattrap.act(s, 0, "tap", { i: 50 }, 0);
    expect(s.leaps).toBe(0);
    expect(() => cattrap.act(s, 1, "tap", { i: 0, pair: 1 }, 0)).toThrow();
    cattrap.act(s, 1, "tap", { i: 0 }, 0);
    expect(() => cattrap.act(s, 0, "tap", { i: 60 }, 0)).toThrow();
  });
  it("uses both leaps in shortest routes and refreshes both roles on the second map", () => {
    const s = cattrap.init(0);
    s.wall.fill(false);
    s.pos = 10;
    cattrap.act(s, 1, "tap", { i: 40 }, 0);
    cattrap.act(s, 0, "tap", { i: 1 }, 0);
    expect([s.cat, s.leaps, s.pairs]).toEqual([1, 2, 2]);
    s.wall.fill(true);
    for (const i of [40, 41, 32, 33, 24, 15, 6]) s.wall[i] = false;
    expect(Reflect.get(cattrap.view(s, 1), "yard").route).toEqual([
      32, 24, 15, 6,
    ]);
  });
  it("the hourglass can retire a newer piece for an immediate winning line, never a rival piece", () => {
    const s = fadettt.init(0);
    for (const i of [0, 3, 1, 4, 8, 6]) fadettt.act(s, s.turn, "tap", { i }, 0);
    expect(() => fadettt.act(s, 0, "tap", { i: 2, retire: 6 }, 0)).toThrow();
    fadettt.act(s, 0, "tap", { i: 2, retire: 8 }, 0);
    expect(s.marks[0]).toEqual([0, 1, 2]);
    expect(s.sand[0]).toBe(false);
    expect(fadettt.end(s)?.stats.winner).toBe(0);
  });
});
