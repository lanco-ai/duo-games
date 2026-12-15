import { describe, it, expect } from "vitest";
import { connect4, ultimate, reversi, boxes, nim } from "../../shared/mini/games/board1";
import { memory, kalah, race, treasure } from "../../shared/mini/games/board2";

describe("mini games, batch 1 rules", () => {
  it("connect four drops to the bottom and spots a diagonal", () => {
    const s = connect4.init(2); // seat 0 starts
    const drop = (seat: 0 | 1, col: number) => connect4.act(s, seat, "drop", { i: col }, 0);
    drop(0, 0);
    expect(s.board[35]).toBe(0);
    // build a rising diagonal for seat 0: (5,0) (4,1) (3,2) (2,3)
    drop(1, 1); drop(0, 1); drop(1, 2); drop(0, 2); drop(1, 3); drop(0, 2);
    drop(1, 3); drop(0, 3); drop(1, 6);
    expect(connect4.end(s)).toBeNull();
    drop(0, 3);
    expect(connect4.end(s)?.value).toBe("玩家 1 获胜");
    expect(s.win).toEqual(expect.arrayContaining([35, 29, 23, 17]));
  });
  it("ultimate tic-tac-toe sends the next player to the matching small board", () => {
    const s = ultimate.init(2);
    ultimate.act(s, 0, "play", { i: 13 }, 0); // board 1, centre cell
    expect(s.forced).toBe(4);
    expect(() => ultimate.act(s, 1, "play", { i: 0 }, 0)).toThrow();
    ultimate.act(s, 1, "play", { i: 30 }, 0); // board 4
  });
  it("reversi flips the sandwiched discs", () => {
    const s = reversi.init(1);
    reversi.act(s, 0, "play", { i: 19 }, 0);
    expect(s.board[27]).toBe(0);
    expect(() => reversi.act(s, 1, "play", { i: 0 }, 0)).toThrow();
  });
  it("dots and boxes gives the box and another line to whoever closes it", () => {
    const s = boxes.init(2);
    const line = (seat: 0 | 1, i: number) => boxes.act(s, seat, "line", { i }, 0);
    line(0, 1); line(1, 9); line(0, 11);
    expect(s.turn).toBe(1);
    line(1, 19); // closes box at 10
    expect(s.owner[10]).toBe(1);
    expect(s.turn).toBe(1);
  });
  it("nim takes a stone and everything to its right", () => {
    const s = nim.init(4);
    s.piles = [3, 0, 0, 0];
    s.turn = 0;
    s.misere = true;
    nim.act(s, 0, "take", { i: 1 }, 0);
    expect(s.piles[0]).toBe(1);
    nim.act(s, 1, "take", { i: 0 }, 0);
    expect(nim.end(s)?.value).toBe("玩家 1 获胜");
  });
  it("memory keeps the turn on a match and passes it on a miss", () => {
    const s = memory.init(2);
    const a = s.cards[0],
      twin = s.cards.indexOf(a, 1),
      odd = s.cards.findIndex((c, i) => i > 0 && c !== a);
    memory.act(s, 0, "flip", { i: 0 }, 0);
    memory.act(s, 0, "flip", { i: twin }, 0);
    expect(s.owner[0]).toBe(0);
    expect(s.turn).toBe(0);
    const b = s.cards.findIndex((_, i) => s.owner[i] < 0);
    const miss = s.cards.findIndex((c, i) => s.owner[i] < 0 && c !== s.cards[b]);
    memory.act(s, 0, "flip", { i: b }, 0);
    memory.act(s, 0, "flip", { i: miss }, 0);
    expect(s.turn).toBe(1);
    void odd;
  });
  it("kalah grants another move for landing in your store, and captures", () => {
    const s = kalah.init(2);
    kalah.act(s, 0, "sow", { i: 11 }, 0); // pit 2: 4 seeds end in store 6
    expect(s.pits[6]).toBe(1);
    expect(s.turn).toBe(0);
    s.pits = [0, 0, 0, 1, 0, 0, 0, 4, 9, 4, 4, 4, 4, 0];
    kalah.act(s, 0, "sow", { i: 12 }, 0); // pit 3 -> lands in empty pit 4, takes pit 8
    expect(s.pits[6]).toBe(10);
    expect(s.pits[8]).toBe(0);
  });
  it("race stops exactly on the goal", () => {
    const s = race.init(3);
    s.count = s.goal - 1;
    expect(() => race.act(s, s.turn, "say", { v: 2 }, 0)).toThrow();
    const who = s.turn;
    race.act(s, who, "say", { v: 1 }, 0);
    expect(race.end(s)?.value).toBe(`玩家 ${who + 1} 获胜`);
  });
  it("treasure hunt lets you keep digging after a hit", () => {
    const s = treasure.init(2);
    treasure.act(s, 0, "ready", {}, 0);
    expect(() => treasure.act(s, 0, "dig", { i: 0 }, 0)).toThrow();
    treasure.act(s, 1, "ready", {}, 0);
    const who = s.turn,
      target = s.ships[1 - who][0][0];
    treasure.act(s, who, "dig", { i: target }, 0);
    expect(s.turn).toBe(who);
    const miss = [...Array(36).keys()].find((i) => !s.ships[1 - who].flat().includes(i))!;
    treasure.act(s, who, "dig", { i: miss }, 0);
    expect(s.turn).toBe(1 - who);
  });
});
