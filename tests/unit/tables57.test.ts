import { it, expect, describe, vi } from "vitest";
import type { Seat } from "../../shared/protocol";
import { Gomoku } from "../../server/games/gomoku";
import { TideChess } from "../../server/games/tide";
import { rand } from "../../shared/mini/kit";
import type { MiniDef } from "../../shared/mini/kit";
import type { Table } from "../../shared/mini/table-engine";
import {
  capturego,
  connect6,
  fadettt,
  morris,
  reversi,
} from "../../shared/mini/table-lines";
import {
  breakthrough,
  jungle,
  darkchess,
  checkers,
  isolation,
} from "../../shared/mini/table-routes";
import {
  auction,
  liar,
  shutbox,
  treasure,
} from "../../shared/mini/table-market";
import { crazy8, sevens, oldmaid, gofish } from "../../shared/mini/table-hands";

function game<S extends Table>(d: MiniDef<S>) {
  const s = d.init(0);
  const view = (q: Seat = s.turn) => (d.view(s, q) as any).expedition;
  const play = (a: number[], q: Seat = s.turn, r = s.round) =>
    d.act(
      s,
      q,
      d.id === "m-liar" ? ["bid", "call", "next"][a[0]] : "go",
      { a, r },
      0,
    );
  return { s, view, play };
}
const ctx = () => ({
  custom: [],
  seen: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});

describe("棋路、局势与阶段转换", () => {
  it("六边蜂房围气，禁止伪造提子数，开门前不能占岩石", () => {
    const { s, play } = game(capturego);
    s.board.fill(-1);
    s.board[0] = 1;
    s.board[1] = 0;
    s.board[14] = -2;
    s.n = 7;
    expect(() => play([14, 0])).toThrow();
    expect(() => play([6, 0])).toThrow();
    play([6, 1]);
    expect(s.board[0]).toBe(-1);
    expect(s.score[0]).toBe(1);
    expect(s.board[14]).toBe(-1);
  });
  it("内外轨道双方各决定一次旋向，幽灵随轨道移动", () => {
    const { s, play, view } = game(fadettt);
    play([0, 0]);
    expect(view().rotate).toBe(true);
    play([2, 1]);
    expect(s.board[1]).toBe(0);
    expect(s.board[3]).toBe(1);
    expect(view().rotate).toBe(true);
    play([5, -1]);
    expect(s.board[0]).toBe(0);
    expect(view().rotate).toBe(false);
  });
  it("定首星后拒绝非直线次星，光束只拦下个首星", () => {
    const { s, play } = game(connect6);
    play([60]);
    play([0]);
    expect(s.turn).toBe(1);
    expect(() => play([12])).toThrow();
    play([3]);
    expect(s.shadow).toEqual([1, 2]);
    expect(() => play([1])).toThrow();
    play([4]);
    expect(s.shadow).toEqual([]);
    play([1]);
    expect(s.turn).toBe(1);
  });
  it("三塔成线可拆塔，整环转动后不能连续转同环", () => {
    const { s, view, play } = game(morris);
    for (const n of [0, 8, 1, 9, 2]) play([n, -1]);
    expect(s.take).toBe(true);
    play([8, -2]);
    expect(s.board[8]).toBe(-1);
    expect(s.score[0]).toBe(1);
    s.stock = [0, 0];
    s.board.fill(-1);
    for (const i of [0, 5, 9, 17]) s.board[i] = 0;
    for (const i of [1, 3, 12, 19]) s.board[i] = 1;
    play([24, 1]);
    expect(s.board[2]).toBe(1);
    expect(s.board[1]).toBe(0);
    expect(view().options.filter((a: number[]) => a[0] === 24)).toEqual([]);
  });
  it("反射期只选一束光，折射期可同时翻两束", () => {
    const { s, play, view } = game(reversi);
    s.board.fill(-1);
    s.board[1] = s.board[8] = 1;
    s.board[2] = s.board[16] = 0;
    const beams = () => view().options.filter((a: number[]) => a[0] === 0);
    expect(beams()).toHaveLength(2);
    expect(() => play([0, 8, 1])).toThrow();
    s.n = 12;
    expect(beams()).toHaveLength(1);
    play(beams()[0]);
    expect(s.score).toEqual([5, 0]);
    expect(s.win).toBe(0);
  });
  it("护送者被吃会转交幼崽，回到本方底线才得分", () => {
    const { s, play } = game(jungle);
    s.board.fill(-1);
    s.board[22] = 5;
    s.board[27] = 9;
    s.board[0] = 10;
    s.carriers[1] = 9;
    s.lost = [12, 17];
    play([22, 27]);
    expect(s.carriers).toEqual([5, -1]);
    expect(s.score[0]).toBe(0);
    play([0, 1]);
    play([27, 32]);
    expect(s.score).toEqual([1, 0]);
    expect(s.carriers[0]).toBe(-1);
  });
  it("暗灯不暴露身份，两军同级牌数相等；翻出可走的己方子必须追击", () => {
    const { s, play, view } = game(darkchess);
    expect(view().board).toEqual(Array(30).fill(-2));
    for (let i = 0; i < 6; i++)
      expect(s.board.filter((x) => x === i).length).toBe(
        s.board.filter((x) => x === i + 6).length,
      );
    s.board[0] = 0;
    s.board[1] = 11;
    s.reveal = [1];
    play([0, -1]);
    expect(view().options).toEqual([[0, 1]]);
    play([0, 1]);
    expect(s.captured).toEqual([11]);
    expect(s.score[0]).toBe(1);
  });
  it("队友助推能跨两格，桥位变化改变合法终点", () => {
    const { s, view, play } = game(breakthrough);
    expect(view().options).toContainEqual([36, 22]);
    expect(() => play([38, 24])).toThrow();
    s.n = 6;
    expect(() => play([36, 22])).toThrow();
    play([38, 24]);
    expect(s.board[24]).toBe(0);
  });
  it("不可提前结束连跳，抵达对岸自动加冕", () => {
    const { s, play } = game(checkers);
    s.board.fill(-1);
    s.board[33] = 0;
    s.board[26] = 1;
    s.board[12] = 1;
    expect(() => play([33, 19])).toThrow();
    play([33, 19, 5]);
    expect(s.board[5]).toBe(2);
    expect(s.score[0]).toBe(2);
  });
  it("孤岛要先跳再凿，薄冰期起跳格自动消失", () => {
    const { s, play } = game(isolation);
    s.n = 9;
    play([38]);
    expect(s.turn).toBe(0);
    expect(s.board[45]).toBe(-2);
    play([31]);
    expect(s.turn).toBe(1);
    expect(s.board[31]).toBe(-2);
  });
});

describe("双人桌面的暗手、资源与结算", () => {
  it("首轮掷骰会消耗随机序列，第二轮从下一颗继续", () => {
    const stream = { r: 0 };
    const roll = (n: number) =>
      Array.from({ length: n }, () => 1 + Math.floor(rand(stream) * 6));
    const x = game(liar);
    expect(x.s.dice).toEqual([roll(5), roll(5)]);
    x.play([0, 1, 2]);
    x.play([1, 0]);
    x.play([2]);
    expect(x.s.dice).toEqual([roll(5), roll(5)]);
    stream.r = 0;
    const y = game(shutbox);
    expect(y.s.dice).toEqual(roll(3));
    y.play(y.view().options[0]);
    expect(y.s.dice).toEqual(roll(3));
  });
  it("吹牛骰验骰前不泄露对方骰子，百搭正好扣双甲", () => {
    const { s, view, play } = game(liar);
    s.dice = [
      [1, 2, 3, 3, 3],
      [4, 4, 5, 5, 6],
    ];
    expect(view(1).other).toBeNull();
    play([0, 2, 2]);
    expect(() => play([0, 2, 2])).toThrow();
    play([1, 1]);
    expect(view(1).other).toEqual(s.dice[0]);
    expect(s.score).toEqual([2, 4]);
    play([2]);
    expect(view(1).other).toBeNull();
  });
  it("关箱子在镜像期敲开对方 10 减去余骰号的窗户", () => {
    const { s, play } = game(shutbox);
    s.n = 8;
    s.dice = [4, 2, 1];
    s.open[1] = [1, 4, 8];
    play([0, 3, 1, 2]);
    expect(s.open[1]).toContain(6);
    expect(s.score).toEqual([42, 19]);
  });
  it("同一轮两人同时密封报价，不能重复报价或重放旧轮", () => {
    const { s, play, view } = game(auction);
    play([20, 0], 0, 0);
    expect(view(1).pick).toEqual([]);
    expect(view(1).sales).toEqual([]);
    expect(() => play([30, 0], 0, 0)).toThrow();
    play([0, 20], 1, 0);
    expect(s.balance).toEqual([80, 80]);
    expect(s.won[0]).toHaveLength(1);
    expect(s.won[1]).toHaveLength(1);
    expect(() => play([10, 0], 1, 0)).toThrow("STALE");
    expect(() => play([80, 5], 0)).toThrow();
  });
  it("宝藏不可紧邻、不可透视，命中后继续沿同排或同列寻宝", () => {
    const { s, play, view } = game(treasure);
    play([0]);
    expect(() => play([1])).toThrow();
    expect(view(1).own).toEqual([]);
    expect(view(1).loc).toBeUndefined();
    for (const i of [2, 4, 6, 25, 0, 2, 4, 6, 25]) play([i]);
    play([0]);
    expect(s.turn).toBe(0);
    expect(() => play([6])).toThrow();
    play([1]);
    expect(s.scans[0]).toEqual([0, 3]);
  });
  it("鬼牌可藏在金面，揭中不配对，视图不展示暗手", () => {
    const { s, play, view } = game(oldmaid);
    s.hands = [
      [1, 2, 8],
      [1, 2],
    ];
    s.offer = true;
    play([2]);
    expect(view(1).hands).toBeUndefined();
    expect(view(1).hand).toEqual([1, 2]);
    play([s.altar]);
    expect(s.hands[1]).toContain(8);
    expect(s.offer).toBe(true);
    expect(s.score).toEqual([0, 0]);
  });
  it("同饵索到全部目标鱼，饵归对方，四条同种自动收鱼群", () => {
    const { s, play } = game(gofish);
    s.hands = [
      [1, 1, 3],
      [1, 4],
    ];
    s.deck = [1, 4, 3];
    s.wins = [[], []];
    s.score = [0, 0];
    play([1, 0]);
    expect(s.turn).toBe(0);
    expect(s.hands[1]).toEqual([1, 4]);
    play([1, 0]);
    expect(s.wins[0]).toEqual([1]);
    expect(s.score[0]).toBe(1);
  });
  it("接龙先按花色，跨轨期才允许异色接端点", () => {
    const { s, view, play } = game(sevens);
    s.hand[0] = [3, 12];
    s.lanes[0] = [4];
    expect(view().options).toEqual([[3, 0, 0]]);
    s.n = 10;
    play([12, 0, 0]);
    expect(s.lanes[0]).toEqual([12, 4]);
    expect(s.score[0]).toBe(2);
  });
  it("双道八点限定反击车道，八可拆弹并换色", () => {
    const { s, play } = game(crazy8);
    s.hand = [
      [1, 13],
      [16, 12],
    ];
    s.tops = [2, 3];
    s.suits = [0, 0];
    s.n = 5;
    play([1, 0, 0]);
    expect(s.debt).toBe(2);
    expect(() => play([16, 1, 3])).toThrow();
    play([16, 0, 3]);
    expect(s.debt).toBe(0);
    expect(s.suits[0]).toBe(3);
  });
});
describe("结算保留统计，说明胜因并结束操作提示", () => {
  it("双方各六子时按连线判胜，结算不把落子数当成比分", () => {
    const { s, play } = game(connect6);
    for (const i of [55, 44, 45, 56, 57, 46, 47, 58, 59, 48, 0, 60]) play([i]);
    const result = connect6.end(s)!;
    expect(result.stats).toMatchObject({ winner: 0, score0: 6, score1: 6 });
    expect(result.highlights.slice(0, 2)).toEqual(["连成六星", "共落子 12 手"]);
  });
  it("同样四对，最后抽牌者留下鬼牌，另一方先清空手牌", () => {
    const { s, play } = game(oldmaid);
    s.hands = [[0, 8], [0]];
    s.score = [3, 4];
    s.altar = 0;
    play([0]);
    const result = oldmaid.end(s)!;
    expect(result.stats).toMatchObject({ winner: 1, score0: 4, score1: 4 });
    expect(result.highlights[0]).toContain("玩家 2 先出完手牌");
    expect(result.highlights.join()).not.toContain("追抽");
  });
  it("反复修改宝箱位置不会提前触发 120 手平局，第四箱才结算", () => {
    const { s, play } = game(treasure);
    for (let q = 0; q < 2; q++) {
      for (let i = 0; i < 54; i++) play([0]);
      for (const i of [0, 2, 4, 14, 25]) play([i]);
    }
    play([10]);
    play([10]);
    expect(s.round).toBe(120);
    expect(s.n).toBe(2);
    expect(treasure.end(s)).toBeNull();
    for (const i of [0, 2, 4, 14]) play([i]);
    expect(treasure.end(s)?.stats.winner).toBe(0);
    expect(s.score).toEqual([4, 0]);
  });
  it("最后一个宝箱不会要求继续挖掘", () => {
    const { s, play } = game(treasure);
    s.ready = [true, true];
    s.loc[1] = [0, 2, 4, 14];
    for (const i of s.loc[1]) play([i]);
    expect(treasure.end(s)?.highlights).toContain("四箱全部打捞");
    expect(s.last).toContain("找到最后一箱");
    expect(s.last).not.toContain("再挖");
  });
  it("最后一条鱼凑齐八群后不再要求出牌", () => {
    const { s, play } = game(gofish);
    s.hands = [[0, 0, 0], []];
    s.deck = [0];
    s.wins = [
      [1, 2, 3, 4],
      [5, 6, 7],
    ];
    s.score = [4, 3];
    play([0, 0]);
    expect(gofish.end(s)?.highlights).toContain("八群鱼全部收齐");
    expect(s.last).not.toContain("再问");
  });
  it("第九十手双轨同点按剩牌结算，不再显示追加", () => {
    const { s, play } = game(crazy8);
    s.n = 89;
    s.hand = [[0, 2], [3, 4]];
    s.tops = [1, 9];
    s.suits = [0, 1];
    play([0, 0, 0]);
    expect(crazy8.end(s)?.highlights).toContain("剩牌少者获胜");
    expect(s.last).not.toContain("追加");
  });
  it("最后一张牌双轨同点也不显示追加", () => {
    const { s, play } = game(crazy8);
    s.hand = [[0], [3, 4]];
    s.tops = [1, 9];
    s.suits = [0, 1];
    play([0, 0, 0]);
    expect(crazy8.end(s)?.highlights).toContain("清空手牌");
    expect(s.last).not.toContain("追加");
  });
});

describe("棋院与港口", () => {
  it("夹取两子后的双方同意悔棋，同时还原被夹的棋和樱花计数", () => {
    const g = new Gomoku(
      "g",
      { first: "房主", forbidden: true, wager: "", seconds: 0 },
      18,
      100,
      ctx(),
    );
    const first = g.turn,
      second = (1 - first) as Seat;
    for (const i of [112, 113, 127, 114, 115])
      g.act(
        g.turn,
        "place",
        {
          x: i % 15,
          y: Math.floor(i / 15),
          move: g.moves.length,
          revision: g.revision,
        },
        200,
      );
    expect(g.pairs[first]).toBe(1);
    expect(g.board.slice(113, 115)).toEqual([-1, -1]);
    g.act(first, "undo", {}, 210);
    g.act(second, "accept", {}, 220);
    expect(g.pairs[first]).toBe(0);
    expect(g.board.slice(113, 116)).toEqual([second, second, -1]);
  });
  it.each([true, false])(
    "密封的港口可撤回，同港平手不收运费，异港各自结算。撞港 %s",
    (same) => {
      const g = new TideChess("t", {}, 19, 0, ctx());
      g.state.hands = [["lamp"], ["lamp"]];
      g.state.tides[0] = 0;
      const plan = { turn: 0, card: "lamp", at: 0, dock: 0 };
      g.act(0, "play", plan, 30);
      expect(g.view(1).dock).toBe(-1);
      expect(g.view(1).pick).toBeNull();
      g.act(0, "retract", { turn: 0 }, 33);
      expect(g.view(0).dock).toBe(-1);
      g.act(0, "play", plan, 37);
      g.act(1, "play", { ...plan, at: same ? 36 : 41, dock: same ? 0 : 2 }, 41);
      expect(g.freight).toEqual(same ? [0, 0] : [2, 2]);
      expect(g.view(0).dock).toBe(-1);
    },
  );
});
