import { describe, it, expect } from "vitest";
import { hanzi, blockduo, arrows, snake, wavelength } from "../../shared/mini/games/trend";

describe("mini games, batch 10 rules", () => {
  it("汉字找茬: a wrong tap locks you out; the right one scores and deals again", () => {
    const s = hanzi.init(3);
    const wrong = (s.odd + 1) % 36;
    hanzi.act(s, 0, "tap", { i: wrong }, 0);
    expect(s.locked[0]).toBe(true);
    expect(() => hanzi.act(s, 0, "tap", { i: s.odd }, 0)).toThrow();
    hanzi.act(s, 1, "tap", { i: s.odd }, 0);
    expect(s.score).toEqual([0, 1]);
    expect(s.round).toBe(2);
    expect(s.locked).toEqual([false, false]);
    const v = hanzi.view(s, 0).blocks[0];
    expect(v.b === "grid" && new Set(v.cells.map((c) => c.t)).size).toBe(2);
  });
  it("汉字找茬: both wrong moves on without a point", () => {
    const s = hanzi.init(4);
    hanzi.act(s, 0, "tap", { i: (s.odd + 1) % 36 }, 0);
    hanzi.act(s, 1, "tap", { i: (s.odd + 2) % 36 }, 0);
    expect(s.score).toEqual([0, 0]);
    expect(s.round).toBe(2);
  });
  it("方块消消: a full row clears and scores ten", () => {
    const s = blockduo.init(2);
    s.turn = 0;
    for (let c = 0; c < 7; c++) s.board[c] = 1;
    s.offer = [0, 0, 0]; // single cells
    blockduo.act(s, 0, "pick", { v: 0 }, 0);
    expect(() => blockduo.act(s, 0, "place", { i: 0 }, 0)).toThrow(); // taken
    blockduo.act(s, 0, "place", { i: 7 }, 0);
    expect(s.board.slice(0, 8).every((v) => v === null)).toBe(true);
    expect(s.score[0]).toBe(11);
    expect(s.turn).toBe(1);
  });
  it("方块消消: the player who can't place anything ends it", () => {
    const s = blockduo.init(5);
    s.turn = 0;
    s.board = s.board.map((_, i) => (i === 0 ? null : ((i % 2) as 0 | 1)));
    s.board[63] = null;
    s.offer = [7, 7, 7];
    s.score = [0, 0];
    expect(() => blockduo.act(s, 0, "pick", { v: 0 }, 0)).toThrow();
  });
  it("拔箭头: every board can be cleared newest first, and a blocked pull is a hit", () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = arrows.init(seed);
      expect(s.total).toBeGreaterThan(10);
      let guard = 0;
      while (s.gone < s.total && guard++ < 100) {
        const i = s.arrow.findIndex((a, k) => !!a && freeOf(s, k));
        expect(i, `seed ${seed}`).toBeGreaterThanOrEqual(0);
        arrows.act(s, s.arrow[i]!.s, "pull", { i }, 0);
      }
      expect(arrows.end(s)?.value).toBe("全部清空");
    }
    const s = arrows.init(9);
    const stuck = s.arrow.findIndex((a, k) => a && !freeOf(s, k));
    if (stuck >= 0) {
      arrows.act(s, s.arrow[stuck]!.s, "pull", { i: stuck }, 0);
      expect(s.hits).toBe(1);
    }
    const mine = s.arrow.findIndex((a) => a && a.s === 1);
    expect(() => arrows.act(s, 0, "pull", { i: mine }, 0)).toThrow();
  });
  it("双人贪吃蛇: no reversing, walls kill, and time decides by length", () => {
    const s = snake.init(1);
    expect(() => snake.act(s, 0, "turn", { d: 3 }, 0)).toThrow();
    snake.tick!(s, 0);
    snake.act(s, 0, "turn", { d: 0 }, 0);
    snake.tick!(s,100);
    expect(s.body[0][0]).toBe(27);
    snake.tick!(s,15_000);
    expect(s.body[0][0]).toBe(27);
    for(let step=1;step<=3;step++){
      snake.act(s,0,"turn",{d:0},15_000+step*200);
      snake.tick!(s,15_100+step*200);
    }
    expect(s.over).toBe(true);
    expect(snake.end(s)?.stats.winner).toBe(1);
    const k = snake.init(2);
    snake.tick!(k, 0);
    k.len = [5, 3];
    snake.tick!(k, 90000);
    expect(snake.end(k)?.stats.winner).toBe(0);
  });
  it("默契刻度: only the giver sees the target, and closeness scores", () => {
    const s = wavelength.init(7);
    s.target = 40;
    const giver = (s.round + 1) % 2 as 0 | 1;
    const guesser = (1 - giver) as 0 | 1;
    expect(JSON.stringify(wavelength.view(s, guesser))).not.toContain("目标在");
    expect(() => wavelength.act(s, giver, "clue", { text: "40" }, 0)).toThrow();
    expect(() => wavelength.act(s, giver, "clue", { text: "  " }, 0)).toThrow();
    expect(() => wavelength.act(s, guesser, "guess", { text: "40" }, 0)).toThrow();
    wavelength.act(s, giver, "clue", { text: "温水" }, 0);
    wavelength.act(s, guesser, "guess", { text: "44" }, 0);
    expect(s.points).toBe(4);
    expect(s.round).toBe(2);
  });
});

function freeOf(s: ReturnType<typeof arrows.init>, i: number) {
  const a = s.arrow[i];
  if (!a) return false;
  const step = [-6, 1, 6, -1][a.d];
  for (let j = i; ; ) {
    const c = j % 6,
      n = j + step;
    if (n < 0 || n >= 36 || (a.d === 1 && c === 5) || (a.d === 3 && c === 0)) return true;
    if (s.arrow[n]) return false;
    j = n;
  }
}
