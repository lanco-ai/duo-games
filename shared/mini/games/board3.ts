// Batch 4a: classic boards with pieces that move.
import type { Seat } from "../../protocol";
import {
  bad,
  idx,
  lines,
  other,
  pick,
  shuffle,
  turnText,
  winner,
  type Cell,
  type MiniDef,
  type MiniState,
} from "../kit";

const rc = (i: number, w: number) => [Math.floor(i / w), i % w];

// ---------- 斗兽棋 ----------
const JW = 7,
  JH = 9;
const ANIMALS = ["", "🐭", "🐱", "🐶", "🐺", "🐆", "🐯", "🦁", "🐘"];
const RIVER = new Set([22, 23, 25, 26, 29, 30, 32, 33, 36, 37, 39, 40]);
const DEN = [59, 3]; // seat 0's den at (8,3), seat 1's at (0,3)
const TRAPS: [number[], number[]] = [
  [58, 60, 52],
  [2, 4, 10],
];
type JP = { s: Seat; k: number } | null;
interface JG extends MiniState {
  board: JP[];
  turn: Seat;
  sel: number;
  quiet: number;
  win: Seat | null | -1;
}
function jgTargets(b: JP[], from: number): number[] {
  const p = b[from];
  if (!p) return [];
  const [r, c] = rc(from, JW),
    out: number[] = [];
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let rr = r + dr,
      cc = c + dc;
    if (rr < 0 || rr >= JH || cc < 0 || cc >= JW) continue;
    let to = rr * JW + cc;
    if (RIVER.has(to) && p.k !== 1) {
      if (p.k !== 6 && p.k !== 7) continue;
      // Lion and tiger leap across the river unless a rat is in the way.
      let blocked = false;
      while (RIVER.has(to)) {
        if (b[to]) blocked = true;
        rr += dr;
        cc += dc;
        to = rr * JW + cc;
      }
      if (blocked) continue;
    }
    if (to === DEN[p.s]) continue;
    const t = b[to];
    if (t) {
      if (t.s === p.s) continue;
      const rank = TRAPS[p.s].includes(to) ? 0 : t.k;
      // A rat can't attack between water and land, either way.
      if (p.k === 1 && RIVER.has(from) !== RIVER.has(to)) continue;
      // An elephant may not eat a rat, unless the rat sits in its trap.
      if (p.k === 8 && t.k === 1 && rank !== 0) continue;
      if (!(p.k >= rank || (p.k === 1 && t.k === 8))) continue;
    }
    out.push(to);
  }
  return out;
}
const jgMoves = (b: JP[], seat: Seat) =>
  b.flatMap((p, i) => (p && p.s === seat ? jgTargets(b, i).map((t) => [i, t]) : []));
export const jungle: MiniDef<JG> = {
  id: "m-jungle",
  init(seed) {
    const b: JP[] = Array(JW * JH).fill(null);
    const top: [number, number][] = [[0, 7], [6, 6], [8, 3], [12, 2], [14, 1], [16, 5], [18, 4], [20, 8]];
    for (const [i, k] of top) {
      b[i] = { s: 1, k };
      b[JW * JH - 1 - i] = { s: 0, k };
    }
    return { r: seed, board: b, turn: (seed % 2) as Seat, sel: -1, quiet: 0, win: null };
  },
  view(s, seat) {
    const b = s.board,
      over = s.win !== null,
      can = !over && s.turn === seat,
      targets = can && s.sel >= 0 ? jgTargets(b, s.sel) : [];
    return {
      status: over ? "这一盘结束了" : can ? (s.sel >= 0 ? "走到哪？再点自己的子可以换一个" : "点一个你的动物") : "等 TA 走",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: JW,
          cmd: "tap",
          cells: b.map((p, i): Cell => ({
            bg: RIVER.has(i) ? "#bfe3f5" : DEN.includes(i) ? "#f7d58b" : TRAPS[0].includes(i) || TRAPS[1].includes(i) ? "#e9c9a8" : "#e8f3dc",
            t: p ? ANIMALS[p.k] : DEN.includes(i) ? "🏠" : TRAPS[0].includes(i) || TRAPS[1].includes(i) ? "🕳️" : "",
            ...(p ? { k: p.s === 0 ? ("a" as const) : ("b" as const) } : {}),
            ...(i === s.sel ? { hl: 1 as const } : {}),
            ...(can && ((p && p.s === seat && jgTargets(b, i).length) || targets.includes(i)) ? { on: 1 as const } : {}),
            ...(targets.includes(i) ? { hl: 1 as const } : {}),
          })),
        },
        { b: "text", text: "大吃小：象>狮>虎>豹>狼>狗>猫>鼠，但老鼠能吃大象。老鼠会游泳，狮虎能跳河。走进对方的兽穴就赢", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const b = s.board,
      i = idx(p?.i, JW * JH);
    if (b[i]?.s === seat) {
      if (!jgTargets(b, i).length) bad();
      s.sel = i;
      return;
    }
    if (s.sel < 0 || !jgTargets(b, s.sel).includes(i)) bad();
    s.quiet = b[i] ? 0 : s.quiet + 1;
    b[i] = b[s.sel];
    b[s.sel] = null;
    s.sel = -1;
    const foe = other(seat);
    if (i === DEN[foe] || !b.some((x) => x && x.s === foe) || !jgMoves(b, foe).length) s.win = seat;
    else if (s.quiet >= 60) s.win = -1;
    s.turn = foe;
  },
  end: (s) => (s.win === null ? null : winner("斗兽棋", s.win === -1 ? null : (s.win as Seat), null)),
  bot(s, seat) {
    if (s.win !== null || s.turn !== seat) return null;
    const b = s.board;
    if (s.sel >= 0) return ["tap", { i: pick(s, jgTargets(b, s.sel)) }];
    const [from] = pick(s, jgMoves(b, seat));
    return ["tap", { i: from }];
  },
};

// ---------- 翻翻棋 (Chinese dark chess) ----------
const DW = 8,
  DH = 4;
const RANK: Record<string, number> = { 将: 7, 士: 6, 象: 5, 车: 4, 马: 3, 炮: 2, 兵: 1 };
const RED_NAME: Record<string, string> = { 将: "帅", 士: "仕", 象: "相", 车: "俥", 马: "傌", 炮: "炮", 兵: "兵" };
const BLACK_NAME: Record<string, string> = { 将: "将", 士: "士", 象: "象", 车: "车", 马: "马", 炮: "砲", 兵: "卒" };
type DP = { c: 0 | 1; n: string; up: boolean } | null; // c 0 red, 1 black
interface DC extends MiniState {
  board: DP[];
  color: (0 | 1 | null)[];
  turn: Seat;
  sel: number;
  quiet: number;
  result: Seat | null | -1;
}
function dcTargets(b: DP[], from: number): number[] {
  const p = b[from];
  if (!p || !p.up) return [];
  const [r, c] = rc(from, DW),
    out: number[] = [];
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const rr = r + dr,
      cc = c + dc;
    if (rr >= 0 && rr < DH && cc >= 0 && cc < DW) {
      const to = rr * DW + cc,
        t = b[to];
      if (!t) out.push(to);
      else if (p.n !== "炮" && t.up && t.c !== p.c) {
        const ok =
          p.n === "兵" ? t.n === "将" || t.n === "兵" : p.n === "将" ? t.n !== "兵" : RANK[p.n] >= RANK[t.n];
        if (ok) out.push(to);
      }
    }
    if (p.n === "炮") {
      let k = 1,
        screens = 0;
      for (;;) {
        const r2 = r + dr * k,
          c2 = c + dc * k;
        if (r2 < 0 || r2 >= DH || c2 < 0 || c2 >= DW) break;
        const t = b[r2 * DW + c2];
        if (t) {
          if (screens === 1) {
            if (t.up && t.c !== p.c) out.push(r2 * DW + c2);
            break;
          }
          screens++;
        }
        k++;
      }
    }
  }
  return out;
}
const dcCanMove = (s: DC, seat: Seat) =>
  s.board.some((p, i) => !p?.up && p) ||
  s.board.some((p, i) => p && p.up && p.c === s.color[seat] && dcTargets(s.board, i).length);
export const darkchess: MiniDef<DC> = {
  id: "m-darkchess",
  init(seed) {
    const set = ["将", "士", "士", "象", "象", "车", "车", "马", "马", "炮", "炮", "兵", "兵", "兵", "兵", "兵"];
    const s: DC = { r: seed, board: [], color: [null, null], turn: (seed % 2) as Seat, sel: -1, quiet: 0, result: null };
    s.board = shuffle(s, [...set.map((n) => ({ c: 0 as const, n, up: false })), ...set.map((n) => ({ c: 1 as const, n, up: false }))]);
    return s;
  },
  view(s, seat) {
    const over = s.result !== null,
      can = !over && s.turn === seat,
      mine = s.color[seat],
      targets = can && s.sel >= 0 ? dcTargets(s.board, s.sel) : [];
    return {
      status: over
        ? "这一盘结束了"
        : (mine === null ? "先翻一张定颜色。" : `你执${mine === 0 ? "红" : "黑"}。`) + (can ? (s.sel >= 0 ? "走到哪？" : "翻一张，或者走一步") : "等 TA"),
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.board.filter((p) => p && s.color[q] !== null && p.c === s.color[q]).length) as [number, number],
      scoreLabel: "剩下的子",
      blocks: [
        {
          b: "grid",
          cols: DW,
          cmd: "tap",
          shape: "round",
          cells: s.board.map((p, i): Cell => {
            const legal =
              can &&
              ((p && !p.up && s.sel < 0) ||
                (p && p.up && p.c === mine && dcTargets(s.board, i).length > 0) ||
                targets.includes(i));
            return {
              ...(p ? (p.up ? { t: (p.c === 0 ? RED_NAME : BLACK_NAME)[p.n], k: p.c === 0 ? ("a" as const) : ("z" as const) } : { t: "？", k: "c" as const }) : {}),
              ...(i === s.sel || targets.includes(i) ? { hl: 1 as const } : {}),
              ...(legal ? { on: 1 as const } : {}),
            };
          }),
        },
        { b: "text", text: "大吃小：帅仕相俥傌，兵能吃帅；炮要隔一个子才能吃。吃光对方或让对方无路可走就赢", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.result !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, DW * DH),
      t = s.board[i];
    if (t && !t.up && s.sel < 0) {
      t.up = true;
      if (s.color[seat] === null) {
        s.color[seat] = t.c;
        s.color[other(seat)] = (1 - t.c) as 0 | 1;
      }
      s.quiet = 0;
    } else if (t && t.up && t.c === s.color[seat]) {
      if (!dcTargets(s.board, i).length) bad();
      s.sel = s.sel === i ? -1 : i;
      return;
    } else {
      if (s.sel < 0 || !dcTargets(s.board, s.sel).includes(i)) bad();
      s.quiet = t ? 0 : s.quiet + 1;
      s.board[i] = s.board[s.sel];
      s.board[s.sel] = null;
      s.sel = -1;
    }
    const foe = other(seat);
    if (s.color[foe] !== null && !s.board.some((q) => q && q.c === s.color[foe])) s.result = seat;
    else if (!dcCanMove(s, foe)) s.result = seat;
    else if (s.quiet >= 60) s.result = -1;
    s.turn = foe;
  },
  end: (s) => (s.result === null ? null : winner("翻翻棋", s.result === -1 ? null : (s.result as Seat), null)),
  bot(s, seat) {
    if (s.result !== null || s.turn !== seat) return null;
    if (s.sel >= 0) return ["tap", { i: pick(s, dcTargets(s.board, s.sel)) }];
    const flips = s.board.map((p, i) => (p && !p.up ? i : -1)).filter((i) => i >= 0),
      movers = s.board
        .map((p, i) => (p && p.up && p.c === s.color[seat] && dcTargets(s.board, i).length ? i : -1))
        .filter((i) => i >= 0);
    const all = [...flips, ...movers];
    return ["tap", { i: pick(s, all) }];
  },
};

// ---------- 西洋跳棋 ----------
type CP = { s: Seat; king: boolean } | null;
interface CK extends MiniState {
  board: CP[];
  turn: Seat;
  sel: number;
  chain: number; // piece that must keep jumping, or -1
  quiet: number;
  result: Seat | null | -1;
}
function ckSteps(b: CP[], from: number, jumpsOnly: boolean) {
  const p = b[from]!,
    [r, c] = rc(from, 8),
    dirs = p.king ? [-1, 1] : [p.s === 0 ? -1 : 1],
    moves: number[] = [],
    jumps: number[] = [];
  for (const dr of dirs)
    for (const dc of [-1, 1]) {
      const r1 = r + dr,
        c1 = c + dc;
      if (r1 < 0 || r1 > 7 || c1 < 0 || c1 > 7) continue;
      const mid = r1 * 8 + c1;
      if (!b[mid]) {
        if (!jumpsOnly) moves.push(mid);
      } else if (b[mid]!.s !== p.s) {
        const r2 = r1 + dr,
          c2 = c1 + dc;
        if (r2 >= 0 && r2 <= 7 && c2 >= 0 && c2 <= 7 && !b[r2 * 8 + c2]) jumps.push(r2 * 8 + c2);
      }
    }
  return { moves, jumps };
}
function ckLegal(s: CK, seat: Seat): Map<number, number[]> {
  const out = new Map<number, number[]>();
  const pieces = s.chain >= 0 ? [s.chain] : s.board.map((p, i) => (p && p.s === seat ? i : -1)).filter((i) => i >= 0);
  const anyJump = pieces.some((i) => ckSteps(s.board, i, true).jumps.length);
  for (const i of pieces) {
    const { moves, jumps } = ckSteps(s.board, i, false);
    const list = anyJump ? jumps : moves;
    if (list.length) out.set(i, list);
  }
  return out;
}
export const checkers: MiniDef<CK> = {
  id: "m-checkers",
  init(seed) {
    const board: CP[] = Array(64).fill(null);
    for (let i = 0; i < 64; i++) {
      const [r, c] = rc(i, 8);
      if ((r + c) % 2 === 1) {
        if (r < 3) board[i] = { s: 1, king: false };
        if (r > 4) board[i] = { s: 0, king: false };
      }
    }
    return { r: seed, board, turn: 0, sel: -1, chain: -1, quiet: 0, result: null };
  },
  view(s, seat) {
    const over = s.result !== null,
      can = !over && s.turn === seat,
      legal = can ? ckLegal(s, seat) : new Map(),
      targets = s.sel >= 0 ? legal.get(s.sel) || [] : [];
    return {
      status: over ? "这一盘结束了" : can ? (s.chain >= 0 ? "还能接着跳，继续" : "有子能吃就必须吃") : "等 TA 走",
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.board.filter((p) => p?.s === q).length) as [number, number],
      scoreLabel: "棋子",
      blocks: [
        {
          b: "grid",
          cols: 8,
          cmd: "tap",
          shape: "round",
          cells: s.board.map((p, i): Cell => ({
            bg: (Math.floor(i / 8) + (i % 8)) % 2 ? "#b98a5e" : "#f4e2c4",
            ...(p ? { k: p.s === 0 ? ("a" as const) : ("b" as const), t: p.king ? "👑" : "" } : {}),
            ...(i === s.sel || targets.includes(i) ? { hl: 1 as const } : {}),
            ...(legal.has(i) || targets.includes(i) ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "斜着走一格，能吃必须吃，连跳要跳完。走到对面底线升为王，王可以前后走", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.result !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, 64),
      legal = ckLegal(s, seat);
    if (legal.has(i)) {
      s.sel = i;
      return;
    }
    if (s.sel < 0 || !(legal.get(s.sel) || []).includes(i)) bad();
    const from = s.sel,
      piece = s.board[from]!,
      [r0, c0] = rc(from, 8),
      [r1, c1] = rc(i, 8),
      jumped = Math.abs(r1 - r0) === 2;
    s.board[i] = piece;
    s.board[from] = null;
    if (jumped) s.board[((r0 + r1) / 2) * 8 + (c0 + c1) / 2] = null;
    s.quiet = jumped ? 0 : s.quiet + 1;
    const crowned = !piece.king && (r1 === 0 || r1 === 7);
    if (crowned) piece.king = true;
    s.sel = -1;
    if (jumped && !crowned && ckSteps(s.board, i, true).jumps.length) {
      s.chain = i;
      s.sel = i;
      return;
    }
    s.chain = -1;
    const foe = other(seat);
    s.turn = foe;
    if (!ckLegal(s, foe).size) s.result = seat;
    else if (s.quiet >= 60) s.result = -1;
  },
  end: (s) => (s.result === null ? null : winner("西洋跳棋", s.result === -1 ? null : (s.result as Seat), null)),
  bot(s, seat) {
    if (s.result !== null || s.turn !== seat) return null;
    const legal = ckLegal(s, seat);
    if (s.sel >= 0 && legal.has(s.sel)) return ["tap", { i: pick(s, legal.get(s.sel)!) }];
    return ["tap", { i: pick(s, [...legal.keys()]) }];
  },
};

// ---------- 吃子棋 (capture go) ----------
const GN = 7,
  GOAL = 3;
interface GO extends MiniState {
  board: number[];
  prev: string;
  turn: Seat;
  caps: [number, number];
  last: number;
  stuck: boolean;
}
const gNbr = (i: number) => {
  const [r, c] = rc(i, GN);
  return [r > 0 && i - GN, r < GN - 1 && i + GN, c > 0 && i - 1, c < GN - 1 && i + 1].filter((x) => x !== false) as number[];
};
function group(b: number[], at: number) {
  const color = b[at],
    seen = new Set([at]),
    stack = [at];
  let libs = 0;
  const libSet = new Set<number>();
  while (stack.length) {
    const x = stack.pop()!;
    for (const y of gNbr(x)) {
      if (b[y] === -1) libSet.add(y);
      else if (b[y] === color && !seen.has(y)) {
        seen.add(y);
        stack.push(y);
      }
    }
  }
  libs = libSet.size;
  return { stones: [...seen], libs };
}
function goPlay(b0: number[], at: number, seat: Seat) {
  if (b0[at] !== -1) return null;
  const b = [...b0];
  b[at] = seat;
  let taken = 0;
  for (const y of gNbr(at))
    if (b[y] === other(seat)) {
      const g = group(b, y);
      if (!g.libs) {
        for (const x of g.stones) b[x] = -1;
        taken += g.stones.length;
      }
    }
  if (!group(b, at).libs) return null; // no suicide
  return { b, taken };
}
const goLegal = (s: GO, seat: Seat) =>
  s.board.map((_, i) => i).filter((i) => {
    const r = goPlay(s.board, i, seat);
    return r && r.b.join() !== s.prev;
  });
const goOver = (s: GO) => Math.max(...s.caps) >= GOAL || s.stuck;
export const capturego: MiniDef<GO> = {
  id: "m-capturego",
  init: (seed) => ({ r: seed, board: Array(GN * GN).fill(-1), prev: "", turn: 0, caps: [0, 0], last: -1, stuck: false }),
  view(s, seat) {
    const over = goOver(s),
      can = !over && s.turn === seat,
      legal = can ? goLegal(s, seat) : [];
    return {
      status: over ? "这一盘结束了" : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      score: s.caps,
      scoreLabel: `吃掉的子，先到 ${GOAL}`,
      blocks: [
        {
          b: "grid",
          cols: GN,
          cmd: "place",
          shape: "round",
          cells: s.board.map((v, i): Cell => ({
            bg: "#f1d9a6",
            ...(v === 0 ? { k: "a" as const } : v === 1 ? { k: "b" as const } : {}),
            ...(i === s.last ? { hl: 1 as const } : {}),
            ...(legal.includes(i) ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "围棋的入门玩法：把对方一块棋的气全部堵住就吃掉它，先吃到三颗的人赢", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "place" || goOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, GN * GN),
      r = goPlay(s.board, i, seat);
    if (!r || r.b.join() === s.prev) bad();
    s.prev = s.board.join();
    s.board = r!.b;
    s.caps[seat] += r!.taken;
    s.last = i;
    s.turn = other(seat);
    if (!goOver(s) && !goLegal(s, s.turn).length) s.stuck = true;
  },
  end: (s) =>
    goOver(s)
      ? winner("吃子棋", s.caps[0] === s.caps[1] ? null : s.caps[0] > s.caps[1] ? 0 : 1, s.caps)
      : null,
  bot: (s, seat) => (goOver(s) || s.turn !== seat ? null : ["place", { i: pick(s, goLegal(s, seat)) }]),
};

// ---------- 六子棋 ----------
const SIX = 11;
const SIX_LINES = lines(SIX, SIX, 6);
interface C6 extends MiniState {
  board: number[];
  turn: Seat;
  left: number;
  win: number[] | null;
  full: boolean;
  last: number[];
}
export const connect6: MiniDef<C6> = {
  id: "m-connect6",
  init: (seed) => ({ r: seed, board: Array(SIX * SIX).fill(-1), turn: 0, left: 1, win: null, full: false, last: [] }),
  view(s, seat) {
    const over = !!s.win || s.full,
      can = !over && s.turn === seat;
    return {
      status: over ? "这一盘结束了" : can ? `轮到你了，还能下 ${s.left} 颗` : "等 TA 下",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: SIX,
          cmd: "place",
          shape: "round",
          cells: s.board.map((v, i): Cell => ({
            bg: "#f1d9a6",
            ...(v === 0 ? { k: "a" as const } : v === 1 ? { k: "b" as const } : {}),
            ...(s.win?.includes(i) || s.last.includes(i) ? { hl: 1 as const } : {}),
            ...(can && v === -1 ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "先手第一步下一颗，之后每人每次下两颗，先连成六颗的人赢", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "place" || s.win || s.full) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, SIX * SIX);
    if (s.board[i] !== -1) bad();
    s.board[i] = seat;
    if (s.left === 2 || s.last.length === 2) s.last = [];
    s.last.push(i);
    s.win = SIX_LINES.find((l) => l.every((x) => s.board[x] === seat)) || null;
    s.full = s.board.every((v) => v !== -1);
    s.left--;
    if (!s.left) {
      s.turn = other(seat);
      s.left = 2;
    }
  },
  end: (s) => (s.win || s.full ? winner("六子棋", s.win ? (s.board[s.win[0]] as Seat) : null, null) : null),
  bot(s, seat) {
    if (s.win || s.full || s.turn !== seat) return null;
    const free = s.board.map((v, i) => (v === -1 ? i : -1)).filter((i) => i >= 0);
    return ["place", { i: pick(s, free) }];
  },
};

// ---------- 走三棋 (Achi) ----------
const ACHI_LINES = lines(3, 3, 3);
interface AC extends MiniState {
  board: number[];
  turn: Seat;
  placed: [number, number];
  sel: number;
  moves: number;
  win: number[] | null;
}
const acAdj = (a: number, b: number) => {
  const [r1, c1] = rc(a, 3),
    [r2, c2] = rc(b, 3);
  // The board's diagonals run through the corners and the centre only, so
  // two edge midpoints (odd squares) are not joined.
  return a !== b && Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1 && !(a % 2 === 1 && b % 2 === 1);
};
const acPlacing = (s: AC, seat: Seat) => s.placed[seat] < 4;
function acLegal(s: AC, seat: Seat): number[] {
  if (acPlacing(s, seat)) return s.board.map((v, i) => (v === -1 ? i : -1)).filter((i) => i >= 0);
  if (s.sel >= 0) return s.board.map((v, i) => (v === -1 && acAdj(s.sel, i) ? i : -1)).filter((i) => i >= 0);
  return s.board
    .map((v, i) => (v === seat && s.board.some((w, j) => w === -1 && acAdj(i, j)) ? i : -1))
    .filter((i) => i >= 0);
}
const acOver = (s: AC) => !!s.win || s.moves >= 40;
export const achi: MiniDef<AC> = {
  id: "m-achi",
  init: (seed) => ({ r: seed, board: Array(9).fill(-1), turn: (seed % 2) as Seat, placed: [0, 0], sel: -1, moves: 0, win: null }),
  view(s, seat) {
    const over = acOver(s),
      can = !over && s.turn === seat,
      legal = can ? acLegal(s, seat) : [];
    return {
      status: over
        ? "这一盘结束了"
        : !can
          ? "等 TA 走"
          : acPlacing(s, seat)
            ? `放下一颗子（还剩 ${4 - s.placed[seat]} 颗）`
            : s.sel >= 0
              ? "挪到旁边的空位（再点自己的子可以换）"
              : "选一颗子挪一步",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: 3,
          cmd: "tap",
          shape: "round",
          cells: s.board.map((v, i): Cell => ({
            ...(v === 0 ? { k: "a" as const } : v === 1 ? { k: "b" as const } : {}),
            ...(i === s.sel || s.win?.includes(i) ? { hl: 1 as const } : {}),
            ...(legal.includes(i) || (can && s.sel >= 0 && v === seat && i !== s.sel && acLegal({ ...s, sel: -1 }, seat).includes(i))
              ? { on: 1 as const }
              : {}),
          })),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || acOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, 9);
    if (acPlacing(s, seat)) {
      if (s.board[i] !== -1) bad();
      s.board[i] = seat;
      s.placed[seat]++;
    } else if (s.board[i] === seat) {
      if (!acLegal({ ...s, sel: -1 }, seat).includes(i)) bad();
      s.sel = i;
      return;
    } else {
      if (s.sel < 0 || !acLegal(s, seat).includes(i)) bad();
      s.board[i] = seat;
      s.board[s.sel] = -1;
      s.sel = -1;
      s.moves++;
    }
    s.win = ACHI_LINES.find((l) => l.every((x) => s.board[x] === seat)) || null;
    s.turn = other(seat);
    // With eight stones on nine points someone always has a move, but
    // check anyway so a blocked player never freezes the game.
    if (!s.win && !acLegal(s, s.turn).length) s.win = [];
  },
  end: (s) =>
    acOver(s) ? winner("走三棋", s.win?.length ? (s.board[s.win[0]] as Seat) : s.win ? other(s.turn) : null, null) : null,
  bot: (s, seat) => (acOver(s) || s.turn !== seat ? null : ["tap", { i: pick(s, acLegal(s, seat)) }]),
};

// ---------- 冲锋棋 (Breakthrough) ----------
const BN = 6;
interface BT extends MiniState {
  board: number[];
  turn: Seat;
  sel: number;
  win: Seat | null;
}
function btTargets(b: number[], from: number): number[] {
  const seat = b[from];
  if (seat < 0) return [];
  const [r, c] = rc(from, BN),
    dr = seat === 0 ? -1 : 1,
    rr = r + dr,
    out: number[] = [];
  if (rr < 0 || rr >= BN) return out;
  for (const dc of [-1, 0, 1]) {
    const cc = c + dc;
    if (cc < 0 || cc >= BN) continue;
    const to = rr * BN + cc;
    if (b[to] === -1 || (dc !== 0 && b[to] === 1 - seat)) out.push(to);
  }
  return out;
}
const btMovers = (b: number[], seat: Seat) =>
  b.map((v, i) => (v === seat && btTargets(b, i).length ? i : -1)).filter((i) => i >= 0);
export const breakthrough: MiniDef<BT> = {
  id: "m-breakthrough",
  init: (seed) => ({
    r: seed,
    board: Array.from({ length: BN * BN }, (_, i) => (i < BN * 2 ? 1 : i >= BN * (BN - 2) ? 0 : -1)),
    turn: (seed % 2) as Seat,
    sel: -1,
    win: null,
  }),
  view(s, seat) {
    const over = s.win !== null,
      can = !over && s.turn === seat,
      movers = can ? btMovers(s.board, seat) : [],
      targets = can && s.sel >= 0 ? btTargets(s.board, s.sel) : [];
    return {
      status: over ? "这一盘结束了" : can ? (s.sel >= 0 ? "往前或斜前走一格" : "选一个小兵") : "等 TA 走",
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.board.filter((v) => v === q).length) as [number, number],
      scoreLabel: "小兵",
      blocks: [
        {
          b: "grid",
          cols: BN,
          cmd: "tap",
          shape: "round",
          cells: s.board.map((v, i): Cell => ({
            ...(v === 0 ? { k: "a" as const, t: "🐰" } : v === 1 ? { k: "b" as const, t: "🐻" } : {}),
            ...(i === s.sel || targets.includes(i) ? { hl: 1 as const } : {}),
            ...(movers.includes(i) || targets.includes(i) ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "只能往前，斜前方可以吃子。先冲到对面底线的人赢", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, BN * BN);
    if (s.board[i] === seat) {
      if (!btTargets(s.board, i).length) bad();
      s.sel = i;
      return;
    }
    if (s.sel < 0 || !btTargets(s.board, s.sel).includes(i)) bad();
    s.board[i] = seat;
    s.board[s.sel] = -1;
    s.sel = -1;
    const row = Math.floor(i / BN),
      foe = other(seat);
    if ((seat === 0 && row === 0) || (seat === 1 && row === BN - 1) || !btMovers(s.board, foe).length) s.win = seat;
    s.turn = foe;
  },
  end: (s) => (s.win === null ? null : winner("冲锋棋", s.win, null)),
  bot(s, seat) {
    if (s.win !== null || s.turn !== seat) return null;
    if (s.sel >= 0) return ["tap", { i: pick(s, btTargets(s.board, s.sel)) }];
    return ["tap", { i: pick(s, btMovers(s.board, seat)) }];
  },
};

// ---------- 孤岛跳跳 (Isolation) ----------
const IN = 6;
interface IS extends MiniState {
  sunk: number[];
  pos: [number, number];
  turn: Seat;
  win: Seat | null;
}
function isReach(s: IS, seat: Seat): number[] {
  const [r, c] = rc(s.pos[seat], IN),
    out: number[] = [],
    blocked = new Set([...s.sunk, s.pos[0], s.pos[1]]);
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])
    for (let k = 1; ; k++) {
      const rr = r + dr * k,
        cc = c + dc * k;
      if (rr < 0 || rr >= IN || cc < 0 || cc >= IN || blocked.has(rr * IN + cc)) break;
      out.push(rr * IN + cc);
    }
  return out;
}
export const isolation: MiniDef<IS> = {
  id: "m-isolation",
  init: (seed) => ({ r: seed, sunk: [], pos: [IN * IN - 1 - 2, 2], turn: (seed % 2) as Seat, win: null }),
  view(s, seat) {
    const over = s.win !== null,
      can = !over && s.turn === seat,
      reach = can ? isReach(s, seat) : [];
    return {
      status: over ? "这一盘结束了" : can ? "跳到一块浮冰上，脚下这块会沉下去" : "等 TA 跳",
      turn: over ? null : s.turn,
      score: [isReach(s, 0).length, isReach(s, 1).length],
      scoreLabel: "能跳到的浮冰",
      blocks: [
        {
          b: "grid",
          cols: IN,
          cmd: "jump",
          cells: Array.from({ length: IN * IN }, (_, i): Cell => ({
            bg: s.sunk.includes(i) ? "#6fa8c8" : "#eef7fb",
            ...(i === s.pos[0] ? { k: "a" as const, t: "🐧" } : i === s.pos[1] ? { k: "b" as const, t: "🐻‍❄️" } : {}),
            ...(s.sunk.includes(i) ? { dim: 1 as const, t: "🌊" } : {}),
            ...(reach.includes(i) ? { on: 1 as const, hl: 1 as const } : {}),
          })),
        },
        { b: "text", text: "像皇后一样直着或斜着跳，不能越过沉掉的冰和对方。轮到谁没地方跳谁就输", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "jump" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, IN * IN);
    if (!isReach(s, seat).includes(i)) bad();
    s.sunk.push(s.pos[seat]);
    s.pos[seat] = i;
    s.turn = other(seat);
    if (!isReach(s, s.turn).length) s.win = seat;
  },
  end: (s) => (s.win === null ? null : winner("孤岛跳跳", s.win, null)),
  bot: (s, seat) => (s.win !== null || s.turn !== seat ? null : ["jump", { i: pick(s, isReach(s, seat)) }]),
};

// ---------- 四相棋 (Quarto) ----------
// A piece is a 4-bit number: bit0 pink/blue, bit1 round/square,
// bit2 filled/hollow, bit3 star or none.
const QUARTO_LINES = [...lines(4, 4, 4)];
const qText = (n: number) => ((n & 2) ? ((n & 4) ? "□" : "■") : (n & 4) ? "○" : "●") + ((n & 8) ? "⭐" : "");
const qCell = (n: number): Cell => ({ k: n & 1 ? "b" : "a", t: qText(n) });
interface QU extends MiniState {
  board: number[];
  pool: number[];
  hand: number; // piece the mover must place, -1 while it is being chosen
  turn: Seat; // seat placing (when hand >= 0) or choosing (when hand < 0)
  win: number[] | null;
  winner: Seat | null;
}
const quFull = (s: QU) => s.board.every((v) => v >= 0);
const quOver = (s: QU) => !!s.win || (quFull(s) && s.hand < 0);
export const quarto: MiniDef<QU> = {
  id: "m-quarto",
  init: (seed) => ({
    r: seed,
    board: Array(16).fill(-1),
    pool: Array.from({ length: 16 }, (_, i) => i),
    hand: -1,
    turn: (seed % 2) as Seat,
    win: null,
    winner: null,
  }),
  view(s, seat) {
    const over = quOver(s),
      can = !over && s.turn === seat,
      placing = s.hand >= 0;
    return {
      status: over
        ? "这一盘结束了"
        : can
          ? placing
            ? "把 TA 挑给你的子放到棋盘上"
            : "挑一颗子给 TA 下（别给 TA 能连成的）"
          : placing
            ? "TA 正在放你挑的子"
            : "TA 正在帮你挑子",
      turn: over ? null : s.turn,
      blocks: [
        ...(placing ? [{ b: "pair" as const, title: "这一步要放的子", names: ["样子", "颜色"] as [string, string], left: qText(s.hand), right: s.hand & 1 ? "蓝" : "粉" }] : []),
        {
          b: "grid",
          cols: 4,
          cmd: "place",
          title: "棋盘",
          cells: s.board.map((v, i): Cell => ({
            ...(v >= 0 ? qCell(v) : {}),
            ...(s.win?.includes(i) ? { hl: 1 as const } : {}),
            ...(can && placing && v < 0 ? { on: 1 as const } : {}),
          })),
        },
        {
          b: "grid",
          cols: 8,
          cmd: "give",
          title: "还没下的子",
          cells: Array.from({ length: 16 }, (_, n): Cell =>
            s.pool.includes(n) ? { ...qCell(n), ...(can && !placing ? { on: 1 as const } : {}) } : { dim: 1 },
          ),
        },
        { b: "text", text: "一排、一列或斜线上四颗子有一样共同点（颜色、形状、空心实心、有没有星星），放下的人就赢", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (quOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "give") {
      const n = idx(p?.i, 16);
      if (s.hand >= 0 || !s.pool.includes(n)) bad();
      s.pool = s.pool.filter((x) => x !== n);
      s.hand = n;
      s.turn = other(seat);
      return;
    }
    if (cmd !== "place" || s.hand < 0) bad();
    const i = idx(p?.i, 16);
    if (s.board[i] >= 0) bad();
    s.board[i] = s.hand;
    s.hand = -1;
    s.win =
      QUARTO_LINES.find((l) => {
        if (l.some((x) => s.board[x] < 0)) return false;
        const and = l.reduce((a, x) => a & s.board[x], 15),
          or = l.reduce((a, x) => a | s.board[x], 0);
        return and !== 0 || or !== 15;
      }) || null;
    if (s.win) s.winner = seat;
  },
  end: (s) => (quOver(s) ? winner("四相棋", s.winner, null) : null),
  bot(s, seat) {
    if (quOver(s) || s.turn !== seat) return null;
    if (s.hand >= 0) return ["place", { i: pick(s, s.board.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0)) }];
    return ["give", { i: pick(s, s.pool) }];
  },
};
