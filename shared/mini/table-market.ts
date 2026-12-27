import type { Seat } from "../protocol";
import { pick, shuffle, other, rand } from "./kit";
import {
  duel,
  table,
  seq,
  who,
  coord,
  compare,
  finish,
  type Score,
  type Action,
} from "./table-engine";

const duo = (): [number[], number[]] => [[], []];
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const die = (s: { r: number }) => 1 + Math.floor(rand(s) * 6);
const throwDice = (s: { r: number }) => seq(5).map(() => die(s));
const stageDice = (hand: number) => (hand < 2 ? 0 : hand < 4 ? 1 : 2);
export const liar = duel("m-liar", {
  name: "吹牛骰",
  caption: "剩余船甲",
  max: 500,
  init: (r) => {
    const s = table(r);
    const dice = [throwDice(s), throwDice(s)];
    return {
      ...s,
      score: [4, 4] as Score,
      dice,
      bid: [] as number[],
      history: [] as number[][],
      reveal: false,
      wild: 1,
      hand: 0,
    };
  },
  status: (s, q) =>
    s.reveal
      ? "验骰完成 · 落败者开下一盅"
      : q === s.turn
        ? s.bid.length
          ? "往上喊、抓谎或猜正好"
          : "先喊两盅合计至少有几颗"
        : "听对方叫点，先看自己的骰子",
  look: (s, q) => ({
    stage: stageDice(s.hand),
    hand: s.hand,
    dice: s.dice[q],
    other: s.reveal ? s.dice[other(q)] : null,
    wild: s.wild,
    bid: s.bid,
    history: s.history,
    reveal: s.reveal,
  }),
  moves: (s) =>
    s.reveal
      ? [[2]]
      : [
          ...seq(60)
            .filter((i) => !s.bid.length || i >= 6 * (s.bid[0] - 1) + s.bid[1])
            .map((i) => [0, Math.floor(i / 6) + 1, (i % 6) + 1]),
          ...(s.bid.length
            ? [
                [1, 0],
                [1, 1],
              ]
            : []),
        ],
  play(s, q, [k, a, b]) {
    if (k === 2) {
      s.hand++;
      s.reveal = false;
      s.bid = [];
      s.history = [];
      s.wild = s.hand < 2 ? 1 : s.hand < 4 ? die(s) : 0;
      s.dice = [throwDice(s), throwDice(s)];
      s.last = "第 " + (s.hand + 1) + " 盅";
      return;
    }
    s.n++;
    if (k === 0) {
      s.bid = [a, b];
      s.history.push([q, a, b]);
      s.turn = other(q);
      s.last = who(q) + "喊 " + a + " 个 " + b + " 点";
      return;
    }
    const [count, face] = s.bid;
    const have = s.dice.flat().filter((x) => x === face || x === s.wild).length;
    const correct = a ? have === count : have < count;
    const loser = correct ? other(q) : q,
      damage = a ? 2 : 1;
    s.score[loser] = Math.max(0, s.score[loser] - damage);
    s.last = "实有 " + have + " 个 · " + who(loser) + "失去 " + damage + " 甲";
    s.reveal = true;
    s.turn = loser;
    if (!s.score[loser])
      finish(
        s,
        other(loser),
        `最后一盅喊 ${count} 个 ${face} 点，${a ? "猜正好" : "抓谎"}${correct ? "成功" : "失败"}`,
      );
  },
  bot: (s, q, a) =>
    s.reveal
      ? [2]
      : s.bid.length && s.bid[0] >= 4
        ? [1, 0]
        : a.find(
            (m) => m[1] === (s.bid[0] || 0) + 1 && m[2] === s.dice[q][0],
          ) || a[0],
});
const lockerStage = (n: number) => (n < 4 ? 0 : n < 8 ? 1 : 2);
function sums(board: number[], target: number): number[][] {
  if (!target) return [[]];
  return board.flatMap((n, i) =>
    n > target
      ? []
      : sums(board.slice(i + 1), target - n).map((l) => [n, ...l]),
  );
}
function pairs(board: number[], dice: number[], n: number) {
  const out: Action[] = [];
  for (const i of seq(3)) {
    const total = sum(dice) - dice[i];
    for (const arr of sums(board, total)) out.push([i, total, ...arr]);
    if (n >= 4)
      for (const arr of sums(board, dice[i])) out.push([i, dice[i], ...arr]);
  }
  return out;
}
export const shutbox = duel("m-shutbox", {
  name: "关箱子",
  caption: "剩点 · 少者胜",
  init: (r) => {
    const s = table(r);
    const dice = [die(s), die(s), die(s)];
    return {
      ...s,
      score: [45, 45] as Score,
      dice,
      open: [seq(9).map((i) => i + 1), seq(9).map((i) => i + 1)],
      pass: 0,
    };
  },
  status: (s, q) =>
    q !== s.turn
      ? "等对手关窗，余骰会敲开你的窗"
      : "选留给对方的骰子，再关同总点的窗",
  look: (s) => ({
    stage: lockerStage(s.n),
    dice: s.dice,
    open: s.open,
    pass: s.pass,
  }),
  moves: (s, q) => {
    const arr = pairs(s.open[q], s.dice, s.n);
    return arr.length ? arr : [[-1]];
  },
  play(s, q, [i, v, ...nums]) {
    const foe = other(q);
    if (i === -1) {
      s.pass++;
      s.last = who(q) + "无解，停一手";
    } else {
      s.pass = 0;
      s.open[q] = s.open[q].filter((x) => !nums.includes(x));
      const knock = lockerStage(s.n) === 2 ? 10 - s.dice[i] : s.dice[i];
      const hit = !s.open[foe].includes(knock);
      if (hit) s.open[foe].push(knock);
      s.last =
        who(q) + "关 " + nums.join("+") + (hit ? " · 敲开对方 " + knock : "");
    }
    s.score = [sum(s.open[0]), sum(s.open[1])];
    s.n++;
    s.turn = foe;
    s.dice = [die(s), die(s), die(s)];
    if (!s.score[q] || s.pass >= 2 || s.n >= 14)
      finish(
        s,
        compare([s.score[1], s.score[0]]),
        !s.score[q] ? "整箱关严" : s.pass === 2 ? "双方都无解" : "十四手结束",
      );
  },
  bot: (s, q, a) => a.slice().sort((x, y) => y[1] - x[1])[0],
});

const market = (n: number) => Math.floor(n / 2);
export const auction = duel("m-auction", {
  name: "心动拍卖",
  both: true,
  caption: "藏品价值",
  init: (r) => {
    const s = table(r);
    const lot = shuffle(s, seq(12));
    return {
      ...s,
      balance: [100, 100] as Score,
      won: duo(),
      picks: duo(),
      lot,
      sales: [] as number[][],
    };
  },
  status: (s, q) =>
    s.picks[q].length ? "已密封，等对方分配爱心" : "同时抢两件，把预算分给两边",
  look: (s, q) => ({
    stage: market(s.n),
    balance: s.balance,
    won: s.won,
    pick: s.picks[q],
    pair: s.picks[other(q)].length > 0,
    lots: s.lot.slice(s.n * 2, s.n * 2 + 2),
    sales: s.sales,
  }),
  moves: (s, q) =>
    s.picks[q].length
      ? []
      : seq(Math.floor(s.balance[q] / 5) + 1).flatMap((i) =>
          seq(Math.floor(s.balance[q] / 5) - i + 1).map((j) => [i * 5, j * 5]),
        ),
  play(s, q, a) {
    s.picks[q] = a;
    if (!s.picks[other(q)].length) return;
    const intro: string[] = [];
    for (const i of [0, 1]) {
      const item = s.lot[2 * s.n + i],
        left = s.picks[0][i],
        right = s.picks[1][i];
      const w = left === right ? -1 : left > right ? 0 : 1;
      if (w !== -1) {
        const cost =
          market(s.n) === 1 ? Math.min(left, right) + 5 : Math.max(left, right);
        const value =
          6 +
          (item % 4) * 2 +
          (s.won[w].some((v) => v % 4 === item % 4) ? 5 : 0);
        s.score[w] += value;
        s.balance[w] -= cost;
        s.won[w].push(item);
        if (market(s.n) === 2) s.balance[1 - w] -= Math.min(left, right);
        intro.push(who(w) + " +" + value);
      } else {
        intro.push("流拍");
        if (market(s.n) === 2) {
          s.balance[0] -= left;
          s.balance[1] -= right;
        }
      }
    }
    s.sales = [s.picks[0].slice(), s.picks[1].slice()];
    s.picks = duo();
    s.n++;
    s.last = intro.join("　");
    if (s.n === 6) finish(s, compare(s.score), "六场双拍结束");
  },
  bot: (s, q, a) =>
    pick(
      s,
      a.filter(([x, y]) => x + y <= Math.max(15, s.balance[q] / (6 - s.n))),
    ),
});
const grid = (i: number) =>
  seq(25).filter(
    (j) =>
      Math.abs((i % 5) - (j % 5)) +
        Math.abs(Math.floor(i / 5) - Math.floor(j / 5)) ===
      1,
  );
const radar = (n: number) => (n < 6 ? 0 : n < 14 ? 1 : 2);
export const treasure = duel("m-treasure", {
  name: "海底寻宝",
  caption: "已挖宝箱",
  // Placement toggles can be repeated freely. Once locked, each dig
  // consumes a distinct square, so the fourth chest always ends the hunt.
  max: Infinity,
  init: (r) => ({
    ...table(r),
    loc: duo(),
    shots: duo(),
    ready: [false, false],
    scans: duo(),
  }),
  status: (s, q) =>
    !s.ready[0] || !s.ready[1]
      ? s.turn === q
        ? "藏四箱，不能相邻，再锁定海域"
        : "等对方布藏宝箱"
      : s.turn === q
        ? "沿航线下潜，数字是身边的宝箱数"
        : "查看对手留下的探测痕迹",
  look: (s, q) => ({
    stage: radar(s.n),
    ready: s.ready,
    own: s.loc[q],
    shots: s.shots[q],
    attacks: s.shots[other(q)],
    scans: s.scans[q],
    found: s.shots[q].filter((i) => s.loc[other(q)].includes(i)),
  }),
  moves: (s, q) => {
    if (!s.ready[q]) {
      const mine = s.loc[q];
      return [
        ...seq(25)
          .filter(
            (i) =>
              mine.includes(i) ||
              (mine.length < 4 && mine.every((j) => !grid(j).includes(i))),
          )
          .map((i) => [i]),
        ...(mine.length === 4 ? [[25]] : []),
      ];
    }
    const last = s.shots[q].at(-1),
      free = seq(25).filter((i) => !s.shots[q].includes(i));
    if (last === undefined) return free.map((i) => [i]);
    const near = free.filter(
      (i) =>
        s.n >= 14 ||
        i % 5 === last % 5 ||
        Math.floor(i / 5) === Math.floor(last / 5) ||
        (s.n >= 6 &&
          Math.abs((i % 5) - (last % 5)) ===
            Math.abs(Math.floor(i / 5) - Math.floor(last / 5))),
    );
    return (near.length ? near : free).map((i) => [i]);
  },
  play(s, q, [i]) {
    if (!s.ready[q]) {
      const mine = s.loc[q];
      if (i === 25) {
        s.ready[q] = true;
        s.turn = other(q);
        s.last = who(q) + "布藏完成";
      } else if (mine.includes(i)) mine.splice(mine.indexOf(i), 1);
      else mine.push(i);
      return;
    }
    const rival = s.loc[other(q)];
    s.shots[q].push(i);
    s.scans[q].push(grid(i).filter((j) => rival.includes(j)).length);
    const hit = rival.includes(i);
    s.n++;
    if (hit) s.score[q]++;
    else s.turn = other(q);
    s.last =
      who(q) +
      " · " +
      coord(i, 5) +
      (hit
        ? s.score[q] >= 4
          ? " 找到最后一箱"
          : " 找到宝箱，再挖一次"
        : " 空箱，换手");
    if (s.score[q] >= 4) finish(s, q, "四箱全部打捞");
  },
  bot: (s, q, a) =>
    s.ready[q] ? pick(s, a) : a.find((x) => !s.loc[q].includes(x[0])) || a[0],
});
