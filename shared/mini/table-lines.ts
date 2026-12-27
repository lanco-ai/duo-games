import { beamOptions, starStage, beamShadow } from "./star-path";
import type { Seat } from "../protocol";
import { pick, other } from "./kit";
import {
  duel,
  table,
  empty,
  seq,
  coord,
  finish,
  who,
  rotate,
  run,
  dirs,
  shift,
  recount,
  compare,
  endTurn,
  type Score,
  type Action,
} from "./table-engine";
const say = (q: Seat, turn: Seat, action: string) =>
  q === turn ? action : "看对方布局 · " + action;

const ghostLanes = [
  [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4],
  [5, 6, 10, 9],
];
const canDance = (n: number) => [1, 2].includes(n % 4);
const dance = (n: number) => (n < 6 ? 0 : n < 12 ? 1 : 2);
export const fadettt = duel("m-fadettt", {
  name: "消失井字棋",
  max: 30,
  init: (r) => ({ ...table(r), board: empty(16), age: empty(16), spot: -1 }),
  status: (s, q) =>
    say(
      q,
      s.turn,
      canDance(s.n) ? "选择落点与旋向，转完才判三连" : "布下幽灵，本手不转动",
    ),
  look: (s) => ({
    board: s.board,
    rotate: canDance(s.n),
    stage: dance(s.n),
    age: s.age,
    spot: s.spot,
  }),
  moves: (s) =>
    s.board.flatMap((v, i) =>
      v >= 0
        ? []
        : canDance(s.n)
          ? [
              [i, 1],
              [i, -1],
            ]
          : [[i, 0]],
    ),
  play(s, q, [i, d]) {
    const mine = s.age.filter((a, j) => s.board[j] === q);
    if (mine.length === 3) {
      const gone = s.age.indexOf(Math.min(...mine));
      s.board[gone] = s.age[gone] = -1;
    }
    s.board[i] = q;
    s.age[i] = s.n;
    if (d)
      for (const [j, cells] of ghostLanes.entries()) {
        if (dance(s.n) === j || dance(s.n) === 2) {
          const k = dance(s.n) === 2 && j === 1 ? -d : d;
          rotate(s.board, cells, k);
          rotate(s.age, cells, k);
        }
      }
    s.spot = s.age.indexOf(s.n);
    s.score = recount(s.board);
    s.n++;
    s.turn = other(q);
    s.last =
      who(q) +
      "落在 " +
      coord(i, 4) +
      (d ? (d === 1 ? " · 顺转" : " · 逆转") : "");
    const a = run(s.board, 0, 4, 3),
      b = run(s.board, 1, 4, 3);
    if (a || b)
      finish(s, a && b ? -1 : a ? 0 : 1, a && b ? "同时连线" : "幽灵三连");
    else if (s.n >= 30) finish(s, -1, "舞会散场");
  },
});
export const connect6 = duel("m-connect6", {
  name: "六子棋",
  max: 121,
  init: (r) => ({
    ...table(r),
    board: empty(121),
    shadow: [] as number[],
    first: -1,
    beam: [] as number[],
  }),
  status: (s, q) =>
    say(
      q,
      s.turn,
      !s.n
        ? "开局一子，率先连六"
        : s.first < 0
          ? "避开暗影带，定第一颗星"
          : "选第二颗，线间空点会封一手",
    ),
  look: (s) => ({
    stage: starStage(s.n),
    board: s.board,
    shadow: s.shadow,
    beam: s.beam,
    first: s.first,
  }),
  moves: (s) => beamOptions(s).map((i) => [i]),
  play(s, q, [i]) {
    const first = s.first;
    s.board[i] = q;
    s.n++;
    s.score = recount(s.board);
    s.shadow = [];
    if (first !== -1) {
      s.beam = [first, i];
      s.shadow = beamShadow(s.board, first, i);
      s.first = -1;
      s.turn = other(q);
    } else if (s.n > 1) {
      s.first = i;
      s.beam = [];
    } else s.turn = other(q);
    s.last =
      who(q) +
      " · " +
      coord(i, 11) +
      (s.shadow.length ? " · 封住 " + s.shadow.length + " 点" : "");
    if (run(s.board, q, 11, 6)) finish(s, q, "连成六星");
    else if (s.n === 121) finish(s, -1, "星盘已满");
  },
});

type Reef = { board: number[]; previous: string; n: number; score: Score };
const shoal = (n: number) => (n < 8 ? 0 : n < 16 ? 1 : 2);
function hexNear(i: number) {
  const x = Math.floor(i / 6) % 2;
  return [
    [1, 0],
    [-1, 0],
    [x, 1],
    [x - 1, 1],
    [x, -1],
    [x - 1, -1],
  ]
    .map(([a, b]) => shift(i, 6, 6, a, b))
    .filter((j) => j >= 0);
}
function trapped(b: number[], i: number) {
  const cells = new Set([i]);
  for (const a of cells)
    for (const j of hexNear(a)) {
      if (b[j] === -1) return [];
      if (b[j] === b[i]) cells.add(j);
    }
  return [...cells];
}
function placeReef(s: Reef, q: Seat, i: number) {
  const board = s.board.slice();
  board[i] = q;
  const caps = new Set<number>();
  for (const j of hexNear(i))
    if (board[j] === 1 - q) for (const k of trapped(board, j)) caps.add(k);
  for (const j of caps) board[j] = -1;
  if (trapped(board, i).length || board.join() === s.previous) return null;
  return { board, count: caps.size };
}
function reefActions(s: Reef, q: Seat) {
  return s.board.flatMap((v, i) => {
    if (v !== -1) return [];
    const r = placeReef(s, q, i);
    return r ? [[i, r.count]] : [];
  });
}
export const capturego = duel("m-capturego", {
  name: "吃子棋",
  caption: "提子 · 先取 3",
  init: (r) => {
    const board = empty(36);
    for (const i of [2, 33, 14, 21]) board[i] = -2;
    board[8] = board[16] = 1;
    board[19] = board[27] = 0;
    return { ...table(r), board, previous: "", spot: -1 };
  },
  status: (s, q) => say(q, s.turn, "六边围气，金圈可直接提子"),
  look: (s) => ({ stage: shoal(s.n), board: s.board, spot: s.spot }),
  moves: (s, q) => reefActions(s, q),
  play(s, q, [i, taken]) {
    const r = placeReef(s, q, i)!;
    s.previous = s.board.join();
    s.board = r.board;
    s.spot = i;
    s.score[q] += taken;
    s.last =
      who(q) + "占 " + coord(i, 6) + (taken ? " · 提 " + taken + " 枚" : "");
    s.n++;
    s.turn = other(q);
    if (s.n === 8 || s.n === 16)
      for (const j of s.n === 8 ? [14, 21] : [2, 33]) s.board[j] = -1;
    if (s.score[q] >= 3) finish(s, q, "率先提取至少三子");
    else if (!reefActions(s, s.turn).length) {
      s.turn = q;
      if (!reefActions(s, q).length)
        finish(s, compare(s.score), "双方无气可争");
    }
  },
  bot: (s, q, a) => pick(s, a.some((x) => x[1]) ? a.filter((x) => x[1]) : a),
});

const mills = seq(3)
  .flatMap((k) =>
    seq(4).map((i) => [
      8 * k + i * 2,
      8 * k + i * 2 + 1,
      8 * k + ((i * 2 + 2) % 8),
    ]),
  )
  .concat([1, 3, 5, 7].map((i) => [i, i + 8, i + 16]));
const millLines = (b: number[], q: Seat) =>
  mills.filter((m) => m.every((i) => b[i] === q));
const frame = (i: number) => seq(8).map((n) => 8 * i + n);
type Mill = {
  board: number[];
  stock: Score;
  take: boolean;
  score: Score;
  n: number;
  lock: number;
};
function millMoves(s: Mill, q: Seat): Action[] {
  const free = seq(24).filter((i) => s.board[i] < 0);
  if (s.take) {
    const owned = seq(24).filter((i) => s.board[i] === 1 - q),
      safe = millLines(s.board, other(q)).flat(),
      targets = owned.filter((i) => !safe.includes(i));
    return (targets.length ? targets : owned).map((i) => [i, -2]);
  }
  if (s.stock[q]) return free.map((i) => [i, -1]);
  const out: Action[] = [];
  for (const i of seq(24))
    if (s.board[i] === q) {
      for (const j of free) {
        const d = Math.abs(i - j);
        if (
          recount(s.board)[q] <= 3 ||
          (Math.floor(i / 8) === Math.floor(j / 8) && (d === 1 || d === 7)) ||
          (d === 8 && i % 2)
        )
          out.push([i, j]);
      }
    }
  if (out.length)
    for (const r of seq(3))
      if (r !== s.lock && frame(r).some((i) => s.board[i] === q))
        for (const d of [-1, 1]) out.push([24 + r, d]);
  return out;
}
export const morris = duel("m-morris", {
  name: "九子直棋",
  caption: "拆除塔数",
  init: (r) => ({
    ...table(r),
    stock: [9, 9] as Score,
    take: false,
    board: empty(24),
    lock: -1,
    spot: -1,
  }),
  status: (s, q) =>
    say(
      q,
      s.turn,
      s.take
        ? "三塔成线，点对手塔拆除"
        : s.stock[q]
          ? "选空槽筑塔，三连拆塔"
          : "走塔或旋转整环，双方都会动",
    ),
  look: (s) => ({
    board: s.board,
    stock: s.stock,
    take: s.take,
    stage: s.stock.some((x) => x)
      ? 0
      : Math.min(...recount(s.board)) > 3
        ? 1
        : 2,
    lock: s.lock,
    spot: s.spot,
  }),
  moves: (s, q) => millMoves(s, q),
  play(s, q, [i, j]) {
    const foe = other(q);
    if (s.take) {
      s.board[i] = -1;
      s.take = false;
      s.score[q]++;
      s.last = who(q) + "拆塔";
      if (!s.stock[foe] && recount(s.board)[foe] < 3)
        finish(s, q, "敌塔不足三座");
    } else {
      const a = millLines(s.board, q),
        b = millLines(s.board, foe);
      s.lock = -1;
      if (i >= 24) {
        rotate(s.board, frame(i - 24), j);
        s.lock = i - 24;
        s.spot = -1;
        s.last = who(q) + "旋转" + ["外", "中", "内"][i - 24] + "环";
      } else if (j < 0) {
        s.board[i] = q;
        s.stock[q]--;
        s.spot = i;
        s.last = who(q) + "筑塔";
      } else {
        s.board[i] = -1;
        s.board[j] = q;
        s.spot = j;
        s.last = who(q) + "移塔";
      }
      if (
        millLines(s.board, q).some((m) => !a.includes(m)) &&
        s.board.includes(foe)
      ) {
        s.take = true;
        return;
      }
      if (
        millLines(s.board, foe).some((m) => !b.includes(m)) &&
        s.board.includes(q)
      ) {
        s.take = true;
        s.turn = foe;
        return;
      }
    }
    endTurn(s, q, millMoves);
  },
});

type RV = { board: number[]; n: number };
function reversiDeltas(s: RV, q: Seat) {
  const out: number[][] = [];
  for (const i of seq(64))
    if (s.board[i] < 0) {
      const paths: number[][] = [];
      for (const [dx, dy] of dirs) {
        let j = i;
        const path: number[] = [];
        while ((j = shift(j, 8, 8, dx, dy)) >= 0 && s.board[j] === 1 - q)
          path.push(j);
        if (path.length && j >= 0 && s.board[j] === q) paths.push(path);
      }
      const k = s.n < 12 ? 1 : s.n < 30 ? 2 : 8;
      if (!paths.length) continue;
      if (paths.length <= k) out.push([i, ...paths.flat()]);
      else
        for (const [z, path] of paths.entries())
          if (k === 1) out.push([i, ...path]);
          else for (const p of paths.slice(z + 1)) out.push([i, ...path, ...p]);
    }
  return out;
}
export const reversi = duel("m-reversi", {
  name: "黑白棋",
  caption: "棋子",
  init: (r) => {
    const board = empty(64);
    board[27] = board[36] = 0;
    board[28] = board[35] = 1;
    return { ...table(r), board, score: recount(board), path: [] as number[] };
  },
  status: (s, q) =>
    say(
      q,
      s.turn,
      s.n < 12
        ? "选落点，只能翻一个方向"
        : s.n < 30
          ? "折射期，最多翻两条线"
          : "满潮期，夹住的全部翻转",
    ),
  look: (s) => ({
    stage: s.n < 12 ? 0 : s.n < 30 ? 1 : 2,
    board: s.board,
    path: s.path,
  }),
  moves: (s, q) => reversiDeltas(s, q),
  play(s, q, a) {
    for (const i of a) s.board[i] = q;
    s.n++;
    s.path = a;
    s.score = recount(s.board);
    s.turn = other(q);
    s.last =
      (q ? "白方" : "黑方") +
      "占 " +
      coord(a[0], 8) +
      " · 翻 " +
      (a.length - 1) +
      " 枚";
    if (!reversiDeltas(s, s.turn).length) {
      s.turn = q;
      if (!reversiDeltas(s, q).length) finish(s, compare(s.score), "全盘清点");
      else s.last += " · 对手跳过";
    }
  },
});
