import type { Seat } from "../protocol";
import { pick, shuffle, other } from "./kit";
import {
  duel,
  table,
  empty,
  seq,
  who,
  coord,
  compare,
  dirs,
  shift,
  finish,
  endTurn,
  type Score,
  type Action,
} from "./table-engine";

const header = (q: Seat, t: Seat) => (q === t ? "轮到你 · " : "等对方 · ");

// An animal is identified by side * 8 + strength - 1. A carried cub stays on the board.
const shore = (n: number) =>
  n < 10
    ? [15, 16, 18, 19]
    : n < 22
      ? [15, 16, 18, 19, 10, 11, 13, 14, 20, 21, 23, 24]
      : [16, 18];
type Safari = { board: number[]; n: number; carriers: Score; lost: number[] };
function stepsJungle(s: Safari, q: Seat) {
  const water = shore(s.n),
    out: Action[] = [];
  s.board.forEach((p, i) => {
    if (Math.floor(p / 8) !== q) return;
    const power = p % 8;
    for (const [dx, dy] of dirs.slice(0, power === 1 || power === 3 ? 8 : 4)) {
      let j = shift(i, 5, 7, dx, dy);
      if (j === -1) continue;
      if (water.includes(j) && power > 0) {
        if (power !== 5 && power !== 6) continue;
        while (j >= 0 && water.includes(j) && s.board[j] === -1)
          j = shift(j, 5, 7, dx, dy);
        if (j < 0 || water.includes(j)) continue;
      }
      const b = s.board[j];
      if (
        b >= 0 &&
        (Math.floor(b / 8) === q ||
          (power === 7 && b % 8 === 0) ||
          (power < b % 8 && !(power === 0 && b % 8 === 7)))
      )
        continue;
      out.push([i, j]);
    }
  });
  return out;
}
export const jungle = duel("m-jungle", {
  name: "斗兽棋",
  caption: "护送幼崽",
  init: (r) => {
    const board = empty(35);
    [5, 1, 7, 3, 6, 0, 4, 2].forEach((p, i) => {
      const j = [0, 1, 2, 3, 4, 6, 7, 8][i];
      board[j] = p + 8;
      board[34 - j] = p;
    });
    return {
      ...table(r),
      board,
      carriers: [-1, -1] as Score,
      lost: [12, 17, 22],
      spot: -1,
    };
  },
  status: (s, q) =>
    header(q, s.turn) +
    (s.carriers[s.turn] === -1
      ? "接上幼崽，带回己方底线"
      : "护送中，避免被截胡"),
  look: (s) => ({
    stage: s.n < 10 ? 0 : s.n < 22 ? 1 : 2,
    board: s.board,
    lost: s.lost,
    water: shore(s.n),
    carriers: s.carriers,
    spot: s.spot,
  }),
  moves: (s, q) => stepsJungle(s, q),
  play(s, q, [i, j]) {
    const foe = other(q),
      b = s.board[j],
      p = s.board[i];
    s.board[i] = -1;
    s.board[j] = p;
    s.spot = j;
    s.last = who(q) + "到 " + coord(j, 5) + (b >= 0 ? " · 吃子" : "");
    if (b >= 0 && s.carriers[foe] === b) {
      s.carriers[foe] = -1;
      s.lost.push(j);
    }
    if (s.carriers[q] === -1 && s.lost.includes(j)) {
      s.carriers[q] = p;
      s.lost.splice(s.lost.indexOf(j), 1);
      s.last += " · 接到幼崽";
    }
    if (s.carriers[q] === p && Math.floor(j / 5) === (q ? 0 : 6)) {
      s.score[q]++;
      s.carriers[q] = -1;
      s.last = who(q) + "成功救援";
      if (s.score[q] >= 2) finish(s, q, "救回两只幼崽");
    }
    endTurn(s, q, stepsJungle);
  },
  bot: (s, q, a) => {
    const routes = a.filter(
      ([i, j]) =>
        s.board[j] !== -1 ||
        s.lost.includes(j) ||
        (s.board[i] === s.carriers[q] && (j - i) * (q ? -1 : 1) > 0),
    );
    return pick(s, routes.length ? routes : a);
  },
});
type Night = { board: number[]; reveal: number[]; n: number; bonus: number };
const night = (s: Night) =>
  s.reveal.length < 10 ? 0 : s.reveal.length < 20 ? 1 : 2;
function lanternSteps(s: Night, q: Seat) {
  const moves: Action[] = [];
  for (const [i, p] of s.board.entries()) {
    if (s.bonus >= 0 && s.bonus !== i) continue;
    if (!s.reveal.includes(i)) {
      moves.push([i, -1]);
      continue;
    }
    if (Math.floor(p / 6) !== q) continue;
    for (const [dx, dy] of dirs.slice(0, night(s) === 2 ? 8 : 4)) {
      for (let d = 1; d <= (night(s) > 0 ? 2 : 1); d++) {
        const j = shift(i, 6, 5, dx * d, dy * d);
        if (j < 0 || !s.reveal.includes(j)) break;
        const t = s.board[j];
        if (t === -1) moves.push([i, j]);
        else {
          if (
            Math.floor(t / 6) !== q &&
            !(p % 6 === 5 && t % 6 === 0) &&
            (p % 6 >= t % 6 || (p % 6 === 0 && t % 6 === 5))
          )
            moves.push([i, j]);
          break;
        }
      }
    }
  }
  return moves;
}
export const darkchess = duel("m-darkchess", {
  name: "翻翻棋",
  caption: "擒获 · 先取 5",
  init: (r) => {
    const s = table(r);
    return {
      ...s,
      board: shuffle(
        s,
        seq(30).map((n) => Math.floor(n / 15) * 6 + ((n % 15) % 6)),
      ),
      captured: [] as number[],
      reveal: [] as number[],
      bonus: -1,
      spot: -1,
    };
  },
  status: (s, q) =>
    header(q, s.turn) +
    (s.bonus >= 0 ? "翻到己方，马上走这枚棋" : "翻石板或走棋，明子可互吃"),
  look: (s) => ({
    stage: night(s),
    captured: s.captured,
    board: s.board.map((p, i) => (s.reveal.includes(i) ? p : -2)),
    spot: s.spot,
    bonus: s.bonus,
  }),
  moves: (s, q) => lanternSteps(s, q),
  play(s, q, [i, j]) {
    if (j === -1) {
      s.reveal.push(i);
      s.spot = i;
      s.last = who(q) + "揭开 " + coord(i, 6);
      if (Math.floor(s.board[i] / 6) === q) {
        s.bonus = i;
        if (lanternSteps(s, q).length) {
          s.last += " · 追击";
          return;
        }
      }
    } else {
      const t = s.board[j];
      if (t >= 0) {
        s.score[q]++;
        s.captured.push(t);
      }
      s.board[j] = s.board[i];
      s.board[i] = -1;
      s.spot = j;
      s.last = who(q) + (t >= 0 ? "擒获一子" : "移至 " + coord(j, 6));
      if (s.score[q] >= 5) finish(s, q, "擒获五名守卫");
    }
    s.bonus = -1;
    endTurn(s, q, lanternSteps);
  },
  bot: (s, q, a) =>
    pick(
      s,
      a.filter((x) => x[1] < 0 || s.board[x[1]] >= 0).length
        ? a.filter((x) => x[1] < 0 || s.board[x[1]] >= 0)
        : a,
    ),
});
type Rally = { n: number; board: number[]; flag: Score };
const gates = (n: number) =>
  n < 6 ? [1, 5] : n < 14 ? [0, 3, 6] : [0, 1, 2, 3, 4, 5, 6];
function chargeOptions(s: Rally, q: Seat) {
  const a: Action[] = [];
  const dy = q ? 1 : -1;
  for (const [i, p] of s.board.entries())
    if (p === q) {
      for (const dx of [0, 1, -1]) {
        const j = shift(i, 7, 7, dx, dy);
        if (j < 0 || s.board[j] === q || (!dx && s.board[j] === 1 - q))
          continue;
        if (Math.floor(j / 7) === 3 && !gates(s.n).includes(j % 7)) continue;
        a.push([i, j]);
        if (!dx && s.board[shift(i, 7, 7, 0, -dy)] === q) {
          const k = shift(i, 7, 7, 0, 2 * dy);
          if (
            k >= 0 &&
            s.board[k] === -1 &&
            (Math.floor(k / 7) !== 3 || gates(s.n).includes(k % 7))
          )
            a.push([i, k]);
        }
      }
    }
  return a;
}
export const breakthrough = duel("m-breakthrough", {
  name: "冲锋棋",
  caption: "过线兵数",
  init: (r) => ({
    ...table(r),
    board: seq(49).map((i) => (i < 14 ? 1 : i >= 35 ? 0 : -1)),
    flag: [3, 45] as Score,
    trail: [] as number[],
  }),
  status: (s, q) => header(q, s.turn) + "前后结队冲两格，夺对岸旗帜",
  look: (s) => ({
    stage: s.n < 6 ? 0 : s.n < 14 ? 1 : 2,
    board: s.board,
    gates: gates(s.n),
    flag: s.flag,
    trail: s.trail,
  }),
  moves: (s, q) => chargeOptions(s, q),
  play(s, q, [i, j]) {
    const fx = other(q);
    s.board[j] = q;
    s.board[i] = -1;
    s.trail = [i, j];
    s.last =
      who(q) + (Math.abs(j - i) === 14 ? " · 借力冲刺" : "进至 " + coord(j, 7));
    if (Math.floor(j / 7) === (q ? 6 : 0)) {
      s.score[q]++;
      s.board[j] = -1;
      if (j === s.flag[q] || s.score[q] >= 2)
        finish(s, q, j === s.flag[q] ? "占领对岸旗位，直接获胜" : "两兵过线");
      else {
        s.last = who(q) + "过线 · 对岸旗位转移";
        s.flag[q] = 7 * (q ? 6 : 0) + (j % 7 < 3 ? 5 : 1);
      }
    }
    endTurn(s, q, chargeOptions);
  },
});
type Jumps = { board: number[]; n: number; score: Score };
const crown = (s: Jumps) =>
  s.score[0] + s.score[1] < 4 ? 0 : s.score[0] + s.score[1] < 10 ? 1 : 2;
function paths(s: Jumps, q: Seat) {
  const captures: Action[] = [],
    steps: Action[] = [];
  function follow(i: number, b: number[], path: Action, rank: number) {
    let next = false;
    for (const [dx, dy] of dirs.slice(4)) {
      if (rank < 2 && dy !== (q ? 1 : -1) && crown(s) === 0) continue;
      const j = shift(i, 8, 8, dx, dy),
        k = shift(i, 8, 8, 2 * dx, 2 * dy);
      if (j < 0) continue;
      if (
        b[j] === -1 &&
        path.length === 1 &&
        (rank >= 2 || dy === (q ? 1 : -1))
      )
        steps.push([i, j]);
      if (k >= 0 && b[j] >= 0 && b[j] % 2 !== q && b[k] === -1) {
        next = true;
        const copy = b.slice();
        copy[i] = copy[j] = -1;
        copy[k] = rank;
        const a = path.concat(k);
        if (rank < 2 && Math.floor(k / 8) === (q ? 7 : 0)) captures.push(a);
        else follow(k, copy, a, rank);
      }
    }
    if (!next && path.length > 1) captures.push(path);
  }
  s.board.forEach((p, i) => {
    if (p >= 0 && p % 2 === q) follow(i, s.board, [i], p);
  });
  if (!captures.length) return steps;
  const best = Math.max(...captures.map((p) => p.length));
  return crown(s) === 2 ? captures.filter((p) => p.length === best) : captures;
}
export const checkers = duel("m-checkers", {
  name: "西洋跳棋",
  caption: "吃子数",
  init: (r) => ({
    ...table(r),
    board: seq(64).map<number>((i) =>
      ((i % 8) + Math.floor(i / 8)) % 2 ? (i < 24 ? 1 : i >= 40 ? 0 : -1) : -1,
    ),
    path: [] as number[],
  }),
  status: (s, q) =>
    header(q, s.turn) +
    (paths(s, s.turn).some((a) => Math.abs((a[0] % 8) - (a[1] % 8)) === 2)
      ? "有吃必吃，选完整连跳路线"
      : "选斜向落点，冲底升王"),
  look: (s) => ({ stage: crown(s), board: s.board, path: s.path }),
  moves: (s, q) => paths(s, q),
  play(s, q, a) {
    const j = a.at(-1)!;
    s.path = a;
    const p = s.board[a[0]];
    s.board[a[0]] = -1;
    for (let i = 1; i < a.length; i++)
      if (Math.abs((a[i] % 8) - (a[i - 1] % 8)) === 2) {
        s.board[(a[i] + a[i - 1]) / 2] = -1;
        s.score[q]++;
      }
    const up = p < 2 && Math.floor(j / 8) === (q ? 7 : 0);
    s.board[j] = up ? q + 2 : p;
    s.last =
      who(q) + " " + a.map((i) => coord(i, 8)).join("→") + (up ? " 升王" : "");
    endTurn(s, q, paths);
  },
});

type Floe = { board: number[]; n: number; anchor: number };
function iceOptions(s: Floe, q: Seat) {
  const i = s.board.indexOf(q),
    out: number[][] = [];
  if (s.anchor >= 0) {
    for (const [dx, dy] of dirs) {
      let j = i;
      while ((j = shift(j, 7, 7, dx, dy)) >= 0 && s.board[j] === -1)
        out.push([j]);
    }
  } else {
    for (const [dx, dy] of dirs.slice(0, s.n < 4 ? 4 : 8)) {
      let j = i;
      while ((j = shift(j, 7, 7, dx, dy)) >= 0 && s.board[j] === -1)
        out.push([j]);
    }
  }
  return out;
}
export const isolation = duel("m-isolation", {
  name: "孤岛跳跳",
  caption: "击沉的岛",
  init: (r) => {
    const board = empty(49);
    board[45] = 0;
    board[3] = 1;
    for (const i of [9, 12, 21, 27, 36, 39]) board[i] = -2;
    return { ...table(r), board, anchor: -1, trail: [] as number[] };
  },
  status: (s, q) =>
    header(q, s.turn) +
    (s.anchor < 0 ? "先跳到金色岛上" : "再射一箭，击沉一座岛"),
  look: (s) => ({
    stage: s.n < 4 ? 0 : s.n < 9 ? 1 : 2,
    board: s.board,
    anchor: s.anchor,
    trail: s.trail,
  }),
  moves: (s, q) => iceOptions(s, q),
  play(s, q, [j]) {
    if (s.anchor < 0) {
      const i = s.board.indexOf(q);
      s.board[i] = s.n >= 9 ? -2 : -1;
      s.board[j] = q;
      s.trail = [i, j];
      s.anchor = i;
      if (iceOptions(s, q).length) return;
    } else {
      s.board[j] = -2;
      s.score[q]++;
      s.trail.push(j);
    }
    s.anchor = -1;
    s.last = who(q) + " · " + s.trail.map((i) => coord(i, 7)).join("→");
    endTurn(s, q, iceOptions);
  },
});
