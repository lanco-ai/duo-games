// Batch 4a: classic boards with pieces that move.
import type { Expedition } from "../expedition";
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

// A slide is one atomic tap carrying a source. Never trust the client's
// arrows: recheck ownership and all forced-jump restrictions on the server.
function origin(
  p: any,
  selected: number,
  owns: (i: number) => boolean,
): number {
  if (p?.from === undefined) return selected;
  if (!Number.isInteger(p.from) || !owns(p.from)) bad();
  return p.from;
}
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
const ALTARS = [28, 31, 34];
interface JG extends MiniState {
  vines?: boolean[];
  ply: number;
  claim: Seat | null;
  trail: number[];
  held: boolean;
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
  for (const [dr, dc] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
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
  b.flatMap((p, i) =>
    p && p.s === seat ? jgTargets(b, i).map((t) => [i, t]) : [],
  );
// A vine can swing one diagonal onto empty ground. Never bypass a den
// or a river crossing, or use this for a capture.
function jgVines(s: JG, from: number) {
  const p = s.board[from];
  if (
    !p ||
    s.vines?.[p.s] === false ||
    RIVER.has(from) ||
    !jgTargets(s.board, from).length
  )
    return [];
  return [-8, -6, 6, 8]
    .map((d) => d + from)
    .filter(
      (i) =>
        i >= 0 &&
        i < 63 &&
        Math.abs((i % 7) - (from % 7)) === 1 &&
        !s.board[i] &&
        !RIVER.has(i) &&
        !DEN.includes(i),
    );
}
function jgPower(s: JG, seat: Seat) {
  return ALTARS.reduce(
    (n, i) =>
      n + (s.board[i]?.s === seat ? (s.ply >= 24 && i === 31 ? 2 : 1) : 0),
    0,
  );
}
function jgScene(s: JG, seat: Seat): Expedition {
  return {
    stage:
      s.ply >= 24
        ? 2
        : s.claim !== null || ALTARS.some((i) => s.board[i])
          ? 1
          : 0,
    title:
      s.ply >= 24 ? "日落神坛" : s.claim !== null ? "守坛决胜" : "双坛争夺",
    rule:
      s.ply >= 24 ? "中央抵两座，守住一轮即胜" : "占两座金坛，守过对方一步就赢",
    event:
      s.claim !== null
        ? s.claim === seat
          ? "守住金坛，等待对方反击"
          : "这一步要夺回金坛，或直取兽穴！"
        : "你占 " +
          jgPower(s, seat) +
          " · 对方 " +
          jgPower(s, other(seat)) +
          "   /   " +
          (s.ply >= 24 ? "中央双倍" : 24 - s.ply + " 步后日落"),
    marks: ALTARS,
    secondary: s.ply >= 24 ? [31] : [],
    last: s.trail,
  };
}
export const jungle: MiniDef<JG> = {
  id: "m-jungle",
  init(seed) {
    const b: JP[] = Array(JW * JH).fill(null);
    const top: [number, number][] = [
      [0, 7],
      [6, 6],
      [8, 3],
      [12, 2],
      [14, 1],
      [16, 5],
      [18, 4],
      [20, 8],
    ];
    for (const [i, k] of top) {
      b[i] = { s: 1, k };
      b[JW * JH - 1 - i] = { s: 0, k };
    }
    return {
      r: seed,
      ply: 0,
      claim: null,
      trail: [],
      held: false,
      board: b,
      turn: (seed % 2) as Seat,
      sel: -1,
      quiet: 0,
      win: null,
    };
  },
  view(s, seat) {
    const b = s.board,
      over = s.win !== null,
      can = !over && s.turn === seat,
      targets = can && s.sel >= 0 ? jgTargets(b, s.sel) : [];
    return {
      maneuvers: can
        ? Object.fromEntries(
            b.flatMap((p, i) => (p?.s === seat ? [[i, jgVines(s, i)]] : [])),
          )
        : {},
      expedition: {
        ...jgScene(s, seat),
        routes: can
          ? Object.fromEntries(
              b.flatMap((p, i) =>
                p?.s === seat ? [[i, jgTargets(b, i)]] : [],
              ),
            )
          : {},
        source: s.sel,
      },
      status: over
        ? "这一盘结束了"
        : can
          ? s.sel >= 0
            ? "走到哪？再点自己的子可以换一个"
            : "点一个你的动物"
          : "等 TA 走",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: JW,
          cmd: "tap",
          cells: b.map(
            (p, i): Cell => ({
              bg: RIVER.has(i)
                ? "#bfe3f5"
                : DEN.includes(i)
                  ? "#f7d58b"
                  : TRAPS[0].includes(i) || TRAPS[1].includes(i)
                    ? "#e9c9a8"
                    : "#e8f3dc",
              t: p
                ? ANIMALS[p.k]
                : DEN.includes(i)
                  ? "🏠"
                  : TRAPS[0].includes(i) || TRAPS[1].includes(i)
                    ? "🕳️"
                    : "",
              ...(p ? { k: p.s === 0 ? ("a" as const) : ("b" as const) } : {}),
              ...(i === s.sel ? { hl: 1 as const } : {}),
              ...(can &&
              ((p && p.s === seat && jgTargets(b, i).length) ||
                targets.includes(i))
                ? { on: 1 as const }
                : {}),
              ...(targets.includes(i) ? { hl: 1 as const } : {}),
            }),
          ),
        },
        {
          b: "text",
          text: "大吃小：象>狮>虎>豹>狼>狗>猫>鼠，但老鼠能吃大象。老鼠会游泳，狮虎能跳河。走进对方的兽穴就赢",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const b = s.board,
      i = idx(p?.i, JW * JH);
    const start = origin(p, s.sel, (x) => b[x]?.s === seat);
    if (p?.from === undefined && b[i]?.s === seat) {
      if (!jgTargets(b, i).length) bad();
      s.sel = i;
      return;
    }
    if (start < 0) bad();
    if (p?.maneuver === true) {
      if (!jgVines(s, start).includes(i)) bad();
      (s.vines ??= [true, true])[seat] = false;
    } else if (!jgTargets(b, start).includes(i)) bad();
    s.ply++;
    if (s.ply === 24) s.vines = [true, true];
    s.trail = [start, i];
    s.quiet = b[i] ? 0 : s.quiet + 1;
    b[i] = b[start];
    b[start] = null;
    s.sel = -1;
    const foe = other(seat);
    if (
      i === DEN[foe] ||
      !b.some((x) => x && x.s === foe) ||
      !jgMoves(b, foe).length
    )
      s.win = seat;
    else if (s.claim === foe && jgPower(s, foe) >= 2) {
      s.win = foe;
      s.held = true;
    } else if (s.quiet >= 60) s.win = -1;
    s.claim = s.win === null && jgPower(s, seat) >= 2 ? seat : null;
    s.turn = foe;
  },
  end: (s) =>
    s.win === null
      ? null
      : winner(
          "斗兽棋",
          s.win === -1 ? null : (s.win as Seat),
          null,
          s.held ? ["守住神坛"] : [],
        ),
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
const RANK: Record<string, number> = {
  将: 7,
  士: 6,
  象: 5,
  车: 4,
  马: 3,
  炮: 2,
  兵: 1,
};
const RED_NAME: Record<string, string> = {
  将: "帅",
  士: "仕",
  象: "相",
  车: "俥",
  马: "傌",
  炮: "炮",
  兵: "兵",
};
const BLACK_NAME: Record<string, string> = {
  将: "将",
  士: "士",
  象: "象",
  车: "车",
  马: "马",
  炮: "砲",
  兵: "卒",
};
type DP = { c: 0 | 1; n: string; up: boolean } | null; // c 0 red, 1 black
interface DC extends MiniState {
  mirrors:[boolean,boolean];
  lit: number[];
  covered: number[][];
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
  for (const [dr, dc] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const rr = r + dr,
      cc = c + dc;
    if (rr >= 0 && rr < DH && cc >= 0 && cc < DW) {
      const to = rr * DW + cc,
        t = b[to];
      if (!t) out.push(to);
      else if (p.n !== "炮" && t.up && t.c !== p.c) {
        const ok =
          p.n === "兵"
            ? t.n === "将" || t.n === "兵"
            : p.n === "将"
              ? t.n !== "兵"
              : RANK[p.n] >= RANK[t.n];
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
  s.board.some(
    (p, i) =>
      p && p.up && p.c === s.color[seat] && dcTargets(s.board, i).length,
  );
const dcHidden = (s: DC) => s.board.filter((p) => p && !p.up).length;
function dcLanterns(s: DC, i: number, hidden: number) {
  return [
    i,
    ...(hidden <= 28 ? [31 - i] : []),
    ...(hidden <= 12 ? [i ^ 7, i ^ 24] : []),
  ].filter((x) => s.board[x] && !s.board[x]!.up);
}
function dcScene(s: DC): Expedition {
  const n = dcHidden(s),
    links: Record<number, number[]> = {};
  s.board.forEach((p, i) => {
    if (p && !p.up) links[i] = dcLanterns(s, i, n);
  });
  return {
    stage: n > 28 ? 0 : n > 12 ? 1 : 2,
    title:
      n > 28 ? "点灯定色" : n > 12 ? "对称双灯" : n ? "四面灯阵" : "明棋决战",
    rule:
      n > 28
        ? "翻开四枚后解锁中心对称连翻"
        : n > 12
          ? "翻子时也点亮中心对称的暗子"
          : n
            ? "翻子也带开左右、上下和对角暗子"
            : "没有暗子了，先吃光或封死对方",
    event:
      "余 " +
      n +
      " 枚暗子" +
      (s.lit.length ? "  ·  刚翻出 " + s.lit.length + " 枚" : ""),
    marks: s.lit,
    // Only the starting allotment minus the public flips; no hidden positions.
    covered: s.covered,
    links,
  };
}
export const darkchess: MiniDef<DC> = {
  id: "m-darkchess",
  init(seed) {
    const set = [
      "将",
      "士",
      "士",
      "象",
      "象",
      "车",
      "车",
      "马",
      "马",
      "炮",
      "炮",
      "兵",
      "兵",
      "兵",
      "兵",
      "兵",
    ];
    const s: DC = {
      mirrors:[true,true],
      r: seed,
      lit: [],
      covered: [0, 1].map(() =>
        Object.keys(RANK).map((n) => set.filter((x) => x === n).length),
      ),
      board: [],
      color: [null, null],
      turn: (seed % 2) as Seat,
      sel: -1,
      quiet: 0,
      result: null,
    };
    s.board = shuffle(s, [
      ...set.map((n) => ({ c: 0 as const, n, up: false })),
      ...set.map((n) => ({ c: 1 as const, n, up: false })),
    ]);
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
        : (mine === null
            ? "先翻一张定颜色。"
            : `你执${mine === 0 ? "红" : "黑"}。`) +
          (can ? (s.sel >= 0 ? "走到哪？" : "翻一张，或者走一步") : "等 TA"),
      turn: over ? null : s.turn,
      score:
        mine === null
          ? undefined
          : ([0, 1].map(
              (q) => s.board.filter((p) => p && p.c === s.color[q]).length,
            ) as [number, number]),
      scoreLabel: mine === null ? "每方 16 子" : "剩下的子",
      lampSwap:s.mirrors[seat] && dcHidden(s)>12,
      faction: mine,
      expedition: {
        ...dcScene(s),
        routes: can
          ? Object.fromEntries(
              s.board.flatMap((p, i) =>
                p?.up && p.c === mine ? [[i, dcTargets(s.board, i)]] : [],
              ),
            )
          : {},
        source: s.sel,
      },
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
                (p &&
                  p.up &&
                  p.c === mine &&
                  dcTargets(s.board, i).length > 0) ||
                targets.includes(i));
            return {
              ...(p
                ? p.up
                  ? {
                      t: (p.c === 0 ? RED_NAME : BLACK_NAME)[p.n],
                      k: p.c === 0 ? ("a" as const) : ("z" as const),
                    }
                  : { t: "？", k: "c" as const }
                : {}),
              ...(i === s.sel || targets.includes(i) ? { hl: 1 as const } : {}),
              ...(legal ? { on: 1 as const } : {}),
            };
          }),
        },
        {
          b: "text",
          text: "大吃小：帅仕相俥傌，兵能吃帅；炮要隔一个子才能吃。吃光对方或让对方无路可走就赢",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.result !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, DW * DH),
      t = s.board[i];
    const start = origin(
      p,
      s.sel,
      (x) => !!s.board[x]?.up && s.board[x]?.c === s.color[seat],
    );
    const mirror = p?.mirror===true;
    if(mirror && (p?.from!==undefined || !t || t.up || start>=0 || dcHidden(s)<=12 || !s.mirrors[seat] || !s.board[i^7] || s.board[i^7]!.up))bad();
    if (p?.from === undefined && t && !t.up && start < 0) {
      s.lit = mirror ? [i,i^7] : dcLanterns(s, i, dcHidden(s));
      if(mirror)s.mirrors[seat]=false;
      for (const x of s.lit) {
        const tile = s.board[x]!;
        tile.up = true;
        s.covered[tile.c][Object.keys(RANK).indexOf(tile.n)]--;
      }
      if (s.color[seat] === null) {
        s.color[seat] = t.c;
        s.color[other(seat)] = (1 - t.c) as 0 | 1;
      }
      s.quiet = 0;
    } else if (p?.from === undefined && t && t.up && t.c === s.color[seat]) {
      if (!dcTargets(s.board, i).length) bad();
      s.sel = start === i ? -1 : i;
      return;
    } else {
      if (start < 0 || !dcTargets(s.board, start).includes(i)) bad();
      s.lit = [];
      s.quiet = t ? 0 : s.quiet + 1;
      s.board[i] = s.board[start];
      s.board[start] = null;
      s.sel = -1;
    }
    const foe = other(seat);
    if (
      s.color[foe] !== null &&
      !s.board.some((q) => q && q.c === s.color[foe])
    )
      s.result = seat;
    else if (!dcCanMove(s, foe)) s.result = seat;
    else if (s.quiet >= 60) s.result = -1;
    s.turn = foe;
  },
  end: (s) =>
    s.result === null
      ? null
      : winner("翻翻棋", s.result === -1 ? null : (s.result as Seat), null),
  bot(s, seat) {
    if (s.result !== null || s.turn !== seat) return null;
    if (s.sel >= 0) return ["tap", { i: pick(s, dcTargets(s.board, s.sel)) }];
    const flips = s.board
        .map((p, i) => (p && !p.up ? i : -1))
        .filter((i) => i >= 0),
      movers = s.board
        .map((p, i) =>
          p && p.up && p.c === s.color[seat] && dcTargets(s.board, i).length
            ? i
            : -1,
        )
        .filter((i) => i >= 0);
    const all = [...flips, ...movers];
    return ["tap", { i: pick(s, all) }];
  },
};

// ---------- 西洋跳棋 ----------
type CP = { s: Seat; king: boolean } | null;
interface CK extends MiniState {
  retreats?: boolean[];
  used: number[];
  trail: number[];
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
        if (r2 >= 0 && r2 <= 7 && c2 >= 0 && c2 <= 7 && !b[r2 * 8 + c2])
          jumps.push(r2 * 8 + c2);
      }
    }
  return { moves, jumps };
}
function ckLegal(s: CK, seat: Seat): Map<number, number[]> {
  const out = new Map<number, number[]>();
  const pieces =
    s.chain >= 0
      ? [s.chain]
      : s.board
          .map((p, i) => (p && p.s === seat ? i : -1))
          .filter((i) => i >= 0);
  const anyJump = pieces.some((i) => ckSteps(s.board, i, true).jumps.length);
  for (const i of pieces) {
    const { moves, jumps } = ckSteps(s.board, i, false);
    const list = anyJump ? jumps : moves;
    if (list.length) out.set(i, list);
  }
  return out;
}
// Neutral coronation squares are contested. Each square can crown one man.
function coronations(s: CK) {
  const lost = 24 - s.board.filter(Boolean).length;
  return [
    26,
    37,
    ...(lost >= 4 ? [28, 35] : []),
    ...(lost >= 10 ? [21, 42] : []),
  ].filter((i) => !s.used.includes(i));
}
// A single retreat is available only when an ordinary step is legal.
// Excluding home rank keeps promotion strictly on the opponent's rank.
function ckRetreat(s: CK, from: number, targets: number[]) {
  const p = s.board[from];
  if (
    !p ||
    p.king ||
    s.retreats?.[p.s] === false ||
    !targets.length ||
    s.chain >= 0 ||
    Math.abs(targets[0] - from) >= 14
  )
    return [];
  return [from + (p.s ? -8 : 8) - 1, from + (p.s ? -8 : 8) + 1].filter(
    (i) =>
      i >= 8 && i < 56 && !s.board[i] && Math.abs((from % 8) - (i % 8)) === 1,
  );
}
function ckScene(s: CK): Expedition {
  const lost = 24 - s.board.filter(Boolean).length;
  return {
    title: lost < 4 ? "争夺金冠" : lost < 10 ? "王庭开启" : "双翼加冕",
    stage: lost < 4 ? 0 : lost < 10 ? 1 : 2,
    rule: "普通子落在金冠格立即升王，抢完即止",
    event:
      "已跳吃 " +
      lost +
      " 枚 · " +
      (lost < 10
        ? (lost < 4 ? 4 : 10) + " 枚时新增两顶冠"
        : "全场还剩 " + coronations(s).length + " 顶冠"),
    marks: coronations(s),
    last: s.trail,
  };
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
    return {
      r: seed,
      used: [],
      trail: [],
      board,
      turn: 0,
      sel: -1,
      chain: -1,
      quiet: 0,
      result: null,
    };
  },
  view(s, seat) {
    const over = s.result !== null,
      can = !over && s.turn === seat,
      legal = can ? ckLegal(s, seat) : new Map(),
      targets = s.sel >= 0 ? legal.get(s.sel) || [] : [];
    return {
      status: over
        ? "这一盘结束了"
        : can
          ? s.chain >= 0
            ? "还能接着跳，继续"
            : [...legal].some(([from, to]) => Math.abs(from - to[0]) >= 14)
              ? "有子能吃，必须跳吃"
              : "斜走一步，到底线升王"
          : "等 TA 走",
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.board.filter((p) => p?.s === q).length) as [
        number,
        number,
      ],
      scoreLabel: "棋子",
      maneuvers: Object.fromEntries(
        [...legal].map(([i, list]) => [i, ckRetreat(s, i, list)]),
      ),
      expedition: {
        ...ckScene(s),
        routes: can ? Object.fromEntries(legal) : {},
        source: s.sel,
      },
      blocks: [
        {
          b: "grid",
          cols: 8,
          cmd: "tap",
          shape: "round",
          cells: s.board.map(
            (p, i): Cell => ({
              bg: (Math.floor(i / 8) + (i % 8)) % 2 ? "#b98a5e" : "#f4e2c4",
              ...(p
                ? {
                    k: p.s === 0 ? ("a" as const) : ("b" as const),
                    t: p.king ? "👑" : "",
                  }
                : {}),
              ...(i === s.sel || targets.includes(i) ? { hl: 1 as const } : {}),
              ...(legal.has(i) || targets.includes(i)
                ? { on: 1 as const }
                : {}),
            }),
          ),
        },
        {
          b: "text",
          text: "斜着走一格，能吃必须吃，连跳要跳完。走到对面底线升为王，王可以前后走",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.result !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, 64),
      legal = ckLegal(s, seat);
    const start = origin(p, s.sel, (x) => legal.has(x));
    if (p?.from === undefined && legal.has(i)) {
      s.sel = i;
      return;
    }
    if (start < 0) bad();
    if (p?.maneuver === true) {
      if (!ckRetreat(s, start, legal.get(start) || []).includes(i)) bad();
      (s.retreats ??= [true, true])[seat] = false;
    } else if (!(legal.get(start) || []).includes(i)) bad();
    const from = start,
      piece = s.board[from]!,
      [r0, c0] = rc(from, 8),
      [r1, c1] = rc(i, 8),
      jumped = Math.abs(r1 - r0) === 2;
    const gold = !piece.king && coronations(s).includes(i);
    if (gold) s.used.push(i);
    s.trail = s.chain < 0 ? [from, i] : [...s.trail, i];
    s.board[i] = piece;
    s.board[from] = null;
    if (jumped) s.board[((r0 + r1) / 2) * 8 + (c0 + c1) / 2] = null;
    if (jumped && [4, 10].includes(24 - s.board.filter(Boolean).length))
      s.retreats = [true, true];
    s.quiet = jumped ? 0 : s.quiet + 1;
    const crowned = !piece.king && (gold || r1 === 0 || r1 === 7);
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
  end: (s) =>
    s.result === null
      ? null
      : winner("西洋跳棋", s.result === -1 ? null : (s.result as Seat), null),
  bot(s, seat) {
    if (s.result !== null || s.turn !== seat) return null;
    const legal = ckLegal(s, seat);
    if (s.sel >= 0 && legal.has(s.sel))
      return ["tap", { i: pick(s, legal.get(s.sel)!) }];
    return ["tap", { i: pick(s, [...legal.keys()]) }];
  },
};

// ---------- 吃子棋 (capture go) ----------
const GN = 7,
  GOAL = 3;
interface GO extends MiniState {
  shell:[number,number];
  removed: number[];
  points: number;
  board: number[];
  prev: string;
  turn: Seat;
  caps: [number, number];
  last: number;
  stuck: boolean;
}
const gNbr = (i: number) => {
  const [r, c] = rc(i, GN);
  return [
    r > 0 && i - GN,
    r < GN - 1 && i + GN,
    c > 0 && i - 1,
    c < GN - 1 && i + 1,
  ].filter((x) => x !== false) as number[];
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
  for (const y of gNbr(at))
    if (b[y] === other(seat)) {
      const g = group(b, y);
      if (!g.libs) {
        for (const x of g.stones) b[x] = -1;
      }
    }
  if (!group(b, at).libs) return null; // no suicide
  return { b };
}
const goLegal = (s: GO, seat: Seat) =>
  s.board
    .map((_, i) => i)
    .filter((i) => {
      const r = goPlay(s.board, i, seat);
      return r && r.b.join() !== s.prev;
    });
const goOver = (s: GO) => Math.max(...s.caps) >= GOAL || s.stuck;
function goPearls(s: GO) {
  const top = Math.max(...s.caps);
  return [
    16,
    32,
    ...(top >= 1 ? [18, 30] : []),
    ...(top >= 2 ? [3, 21, 27, 45, 24] : []),
  ];
}
function goGain(s: GO, b: number[]) {
  const removed = s.board.flatMap((v, i) =>
    v !== -1 && b[i] === -1 ? [i] : [],
  );
  return {
    removed,
    gain:
      removed.length + goPearls(s).filter((i) => removed.includes(i) && !s.shell.includes(i)).length,
  };
}
function goScene(s: GO): Expedition {
  const top = Math.max(...s.caps);
  return {
    stage: top === 0 ? 0 : top === 1 ? 1 : 2,
    title: top === 0 ? "双珠开局" : top === 1 ? "四方采珠" : "潮汐决胜",
    rule: "吃掉金珠位的棋子得两分，三分胜",
    event: s.points
      ? "刚吃 " + s.removed.length + " 子，得 " + s.points + " 分"
      : "一分开四珠 · 两分再开四边与天元",
    marks: goPearls(s),
    last: s.removed,
  };
}
export const capturego: MiniDef<GO> = {
  id: "m-capturego",
  init: (seed) => ({
    r: seed,
    board: Array(GN * GN).fill(-1),
    shell:[-1,-1],
    prev: "",
    turn: 0,
    caps: [0, 0],
    removed: [],
    points: 0,
    last: -1,
    stuck: false,
  }),
  view(s, seat) {
    const over = goOver(s),
      can = !over && s.turn === seat,
      legal = can ? goLegal(s, seat) : [];
    return {
      status: over ? "这一盘结束了" : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      score: s.caps,
      scoreLabel: "得分 · 先到三分",
      pearlShell:s.shell,
      expedition: goScene(s),
      reading: Object.fromEntries(
        legal.map((i) => {
          const result = goPlay(s.board, i, seat)!;
          return [
            i,
            { ...goGain(s, result.b), liberties: group(result.b, i).libs },
          ];
        }),
      ),
      blocks: [
        {
          b: "grid",
          cols: GN,
          cmd: "place",
          shape: "round",
          cells: s.board.map(
            (v, i): Cell => ({
              bg: "#f1d9a6",
              ...(v === 0
                ? { k: "a" as const }
                : v === 1
                  ? { k: "b" as const }
                  : {}),
              ...(i === s.last ? { hl: 1 as const } : {}),
              ...(legal.includes(i) ? { on: 1 as const } : {}),
            }),
          ),
        },
        {
          b: "text",
          text: "堵住整块棋的气就能吃子。金珠位算两分，其他算一分。不能自杀或马上还原上一个局面。",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "place" || goOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, GN * GN),
      r = goPlay(s.board, i, seat);
    if (!r || r.b.join() === s.prev) bad();
    if(p?.shell===true){
      if(s.shell[seat]!==-1 || !goPearls(s).includes(i))bad();
      s.shell[seat]=i;
    }
    s.prev = s.board.join();
    const { removed, gain } = goGain(s, r!.b);
    if(removed.includes(s.shell[other(seat)]))s.shell[other(seat)]=-2;
    s.removed = removed;
    s.points = gain;
    s.board = r!.b;
    s.caps[seat] += gain;
    s.last = i;
    s.turn = other(seat);
    if (!goOver(s) && !goLegal(s, s.turn).length) s.stuck = true;
  },
  end: (s) =>
    goOver(s)
      ? winner(
          "吃子棋",
          s.caps[0] === s.caps[1] ? null : s.caps[0] > s.caps[1] ? 0 : 1,
          s.caps,
        )
      : null,
  bot: (s, seat) =>
    goOver(s) || s.turn !== seat
      ? null
      : ["place", { i: pick(s, goLegal(s, seat)) }],
};

// ---------- 六子棋 ----------
const SIX = 11;
const SIX_LINES = lines(SIX, SIX, 6);
interface C6 extends MiniState {
  cross?: boolean;
  nextCross?: boolean;
  prisms?: boolean[];
  played: number;
  link: number;
  pending: number;
  board: number[];
  turn: Seat;
  left: number;
  win: number[] | null;
  full: boolean;
  last: number[];
}
// A star placed in either half of the turn redirects only the opponent's
// first reply. A second star can redirect the beam. Never force a full ray.
function sixStars(s: C6) {
  return [
    36,
    40,
    80,
    84,
    ...(s.played >= 9 ? [16, 56, 64, 104] : []),
    ...(s.played >= 21 ? [24, 30, 90, 96, 60] : []),
  ].filter((i) => s.board[i] === -1);
}
function sixRay(s: C6, link: number) {
  if (link < 0) return [];
  const [r, c] = rc(link, SIX);
  return s.board.flatMap((v, i) =>
    v === -1 &&
    (s.cross
      ? Math.abs(Math.floor(i / SIX) - r) === Math.abs((i % SIX) - c)
      : Math.floor(i / SIX) === r || i % SIX === c)
      ? [i]
      : [],
  );
}
function sixScene(s: C6): Expedition {
  const ray = sixRay(s, s.link),
    stars = sixStars(s);
  return {
    stage: s.played < 9 ? 0 : s.played < 21 ? 1 : 2,
    title: s.played < 9 ? "四星列阵" : s.played < 21 ? "八星连锁" : "群星终局",
    rule: "抢星位，限对手首子走十字线",
    event: ray.length
      ? (s.cross ? "斜线" : "十字") + "牵制中 · 首子落在亮线上"
      : s.pending >= 0
        ? "已牵制 · 再占星位可换线"
        : "已落 " +
          s.played +
          " 颗 · " +
          (s.played < 21
            ? "第 " + (s.played < 9 ? 9 : 21) + " 颗后增星"
            : "星位全部开启"),
    marks: stars,
    secondary: ray,
    last: s.last,
  };
}
export const connect6: MiniDef<C6> = {
  id: "m-connect6",
  init: (seed) => ({
    r: seed,
    board: Array(SIX * SIX).fill(-1),
    played: 0,
    link: -1,
    pending: -1,
    turn: 0,
    left: 1,
    win: null,
    full: false,
    last: [],
  }),
  view(s, seat) {
    const over = !!s.win || s.full,
      can = !over && s.turn === seat,
      expedition = sixScene(s),
      ray = expedition.secondary!;
    return {
      prism: can && s.prisms?.[seat] !== false,
      expedition,
      status: over
        ? "这一盘结束了"
        : can
          ? `轮到你了，还能下 ${s.left} 颗`
          : "等 TA 下",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: SIX,
          cmd: "place",
          shape: "round",
          cells: s.board.map(
            (v, i): Cell => ({
              bg: "#f1d9a6",
              ...(v === 0
                ? { k: "a" as const }
                : v === 1
                  ? { k: "b" as const }
                  : {}),
              ...(s.win?.includes(i) || s.last.includes(i)
                ? { hl: 1 as const }
                : {}),
              ...(can && v === -1 && (!ray.length || ray.includes(i))
                ? { on: 1 as const }
                : {}),
            }),
          ),
        },
        {
          b: "text",
          text: "先手第一步下一颗，之后每人每次下两颗，先连成六颗的人赢",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "place" || s.win || s.full) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, SIX * SIX);
    const ray = sixRay(s, s.link);
    if (s.board[i] !== -1 || (ray.length && !ray.includes(i))) bad();
    const star = sixStars(s).includes(i);
    if (p?.cross === true && (!star || s.prisms?.[seat] === false)) bad();
    s.link = -1;
    s.cross = false;
    if (star) {
      s.pending = i;
      s.nextCross = p?.cross === true;
      if (s.nextCross) (s.prisms ??= [true, true])[seat] = false;
    }
    s.played++;
    if ([9, 21].includes(s.played)) s.prisms = [true, true];
    s.board[i] = seat;
    if (s.left === 2 || s.last.length === 2) s.last = [];
    s.last.push(i);
    s.win = SIX_LINES.find((l) => l.every((x) => s.board[x] === seat)) || null;
    s.full = s.board.every((v) => v !== -1);
    s.left--;
    if (!s.left) {
      s.link = s.pending;
      s.cross = s.nextCross;
      s.nextCross = false;
      s.pending = -1;
      s.turn = other(seat);
      s.left = 2;
    }
  },
  end: (s) =>
    s.win || s.full
      ? winner("六子棋", s.win ? (s.board[s.win[0]] as Seat) : null, null)
      : null,
  bot(s, seat) {
    if (s.win || s.full || s.turn !== seat) return null;
    const ray = sixRay(s, s.link);
    const free = ray.length
      ? ray
      : s.board.map((v, i) => (v === -1 ? i : -1)).filter((i) => i >= 0);
    return ["place", { i: pick(s, free) }];
  },
};

// ---------- 冲锋棋 (Breakthrough) ----------
const BN = 6;
interface BT extends MiniState {
  drift?: boolean[];
  advances: number;
  trail: number[];
  board: number[];
  turn: Seat;
  sel: number;
  win: Seat | null;
}
function btLanes(s: BT) {
  return [
    19,
    22,
    13,
    16,
    ...(s.advances >= 1 ? [20, 21, 14, 15] : []),
    ...(s.advances >= 2 ? [12, 17, 18, 23] : []),
  ];
}
function btScene(s: BT): Expedition {
  return {
    stage: s.advances < 1 ? 0 : s.advances < 2 ? 1 : 2,
    title:
      s.advances < 1 ? "风道起跑" : s.advances < 2 ? "中路加速" : "全线冲刺",
    rule: "风道直冲两格，前方必须全空",
    event: "前两次越过中线，每次各开两道",
    marks: btLanes(s),
    last: s.trail,
  };
}
function btTargets(s: BT, from: number) {
  const b = s.board;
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
  if (
    btLanes(s).includes(from) &&
    b[from + dr * BN] === -1 &&
    b[from + 2 * dr * BN] === -1
  )
    out.push(from + 2 * dr * BN);
  return out;
}
const btMovers = (s: BT, seat: Seat) =>
  s.board
    .map((v, i) => (v === seat && btTargets(s, i).length ? i : -1))
    .filter((i) => i >= 0);
function btDodge(s: BT, from: number) {
  const owner = s.board[from];
  if (owner < 0 || s.drift?.[owner] === false || !btTargets(s, from).length)
    return [];
  return [from - 1, from + 1].filter(
    (i) => Math.floor(from / 6) === Math.floor(i / 6) && s.board[i] === -1,
  );
}
export const breakthrough: MiniDef<BT> = {
  id: "m-breakthrough",
  init: (seed) => ({
    r: seed,
    advances: 0,
    trail: [],
    board: Array.from({ length: BN * BN }, (_, i) =>
      i < BN * 2 ? 1 : i >= BN * (BN - 2) ? 0 : -1,
    ),
    turn: (seed % 2) as Seat,
    sel: -1,
    win: null,
  }),
  view(s, seat) {
    const over = s.win !== null,
      can = !over && s.turn === seat,
      movers = can ? btMovers(s, seat) : [],
      targets = can && s.sel >= 0 ? btTargets(s, s.sel) : [];
    return {
      status: over
        ? "这一盘结束了"
        : can
          ? s.sel >= 0
            ? "选落点，双箭头可冲刺"
            : "选一个小兵"
          : "等 TA 走",
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.board.filter((v) => v === q).length) as [
        number,
        number,
      ],
      scoreLabel: "小兵",
      maneuvers: Object.fromEntries(movers.map((i) => [i, btDodge(s, i)])),
      expedition: {
        ...btScene(s),
        routes: can
          ? Object.fromEntries(movers.map((i) => [i, btTargets(s, i)]))
          : {},
        source: s.sel,
      },
      blocks: [
        {
          b: "grid",
          cols: BN,
          cmd: "tap",
          shape: "round",
          cells: s.board.map(
            (v, i): Cell => ({
              ...(v === 0
                ? { k: "a" as const, t: "🐰" }
                : v === 1
                  ? { k: "b" as const, t: "🐻" }
                  : {}),
              ...(i === s.sel || targets.includes(i) ? { hl: 1 as const } : {}),
              ...(movers.includes(i) || targets.includes(i)
                ? { on: 1 as const }
                : {}),
            }),
          ),
        },
        {
          b: "text",
          text: "只能往前，斜前方可以吃子。先冲到对面底线的人赢",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "tap" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, BN * BN);
    const start = origin(p, s.sel, (x) => s.board[x] === seat);
    if (p?.from === undefined && s.board[i] === seat) {
      if (!btTargets(s, i).length) bad();
      s.sel = i;
      return;
    }
    if (start < 0) bad();
    if (p?.maneuver === true) {
      if (!btDodge(s, start).includes(i)) bad();
      (s.drift ??= [true, true])[seat] = false;
    } else if (!btTargets(s, start).includes(i)) bad();
    if (start < 18 !== i < 18 && ++s.advances <= 2) s.drift = [true, true];
    s.trail = [start, i];
    s.board[i] = seat;
    s.board[start] = -1;
    s.sel = -1;
    const row = Math.floor(i / BN),
      foe = other(seat);
    if (
      (seat === 0 && row === 0) ||
      (seat === 1 && row === BN - 1) ||
      !btMovers(s, foe).length
    )
      s.win = seat;
    s.turn = foe;
  },
  end: (s) => (s.win === null ? null : winner("冲锋棋", s.win, null)),
  bot(s, seat) {
    if (s.win !== null || s.turn !== seat) return null;
    if (s.sel >= 0) return ["tap", { i: pick(s, btTargets(s, s.sel)) }];
    return ["tap", { i: pick(s, btMovers(s, seat)) }];
  },
};

// ---------- 孤岛跳跳 (Isolation) ----------
const IN = 6;
interface IS extends MiniState {
  anchor?: boolean[];
  ice: number[];
  jumps: number;
  trail: number[];
  sunk: number[];
  pos: [number, number];
  turn: Seat;
  win: Seat | null;
}
function isReach(s: IS, seat: Seat): number[] {
  const [r, c] = rc(s.pos[seat], IN),
    out: number[] = [],
    blocked = new Set([...s.sunk, s.pos[0], s.pos[1]]);
  for (const [dr, dc] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    for (let k = 1; ; k++) {
      const rr = r + dr * k,
        cc = c + dc * k;
      if (rr < 0 || rr >= IN || cc < 0 || cc >= IN || blocked.has(rr * IN + cc))
        break;
      out.push(rr * IN + cc);
    }
  return out;
}
// Mark the next pair before anyone moves. A player landing there saves that
// floe, but cannot prevent the opposite floe from breaking.
function tides(s: IS) {
  return s.ice
    .filter((i) => !s.sunk.includes(i) && !s.pos.includes(i))
    .slice(0, 2);
}
function isDelay(s: IS) {
  if (s.jumps >= 12) return 1;
  if (s.jumps >= 6) return 2 - (s.jumps % 2);
  return 3 - (s.jumps % 3);
}
function isAdvance(s: IS, seat: Seat, i: number, anchor = false) {
  const ice = isDelay(s) === 1 ? tides(s) : [];
  s.trail = [s.pos[seat], i];
  s.jumps++;
  if (anchor) {
    s.anchor = [...(s.anchor ?? [true, true])];
    s.anchor[seat] = false;
  } else s.sunk.push(s.pos[seat]);
  if ([6, 12].includes(s.jumps)) s.anchor = [true, true];
  s.sunk.push(...ice.filter((k) => k !== i));
  s.pos[seat] = i;
  s.turn = other(seat);
}
function isScene(s: IS): Expedition {
  return {
    stage: s.jumps < 6 ? 0 : s.jumps < 12 ? 1 : 2,
    title: s.jumps < 6 ? "浮冰启航" : s.jumps < 12 ? "裂隙加速" : "风暴突围",
    rule: "裂冰会沉，落在裂缝上能护住这一块",
    event:
      isDelay(s) +
      " 步后崩裂 · 每 " +
      (s.jumps < 6 ? 3 : s.jumps < 12 ? 2 : 1) +
      " 步一轮",
    marks: tides(s),
    last: s.trail,
  };
}
export const isolation: MiniDef<IS> = {
  id: "m-isolation",
  init: (seed) => {
    const r = { r: seed };
    const ice = shuffle(
      r,
      Array.from({ length: 18 }, (_, i) => i),
    ).flatMap((i) => [i, 35 - i]);
    return {
      r: r.r,
      ice,
      jumps: 0,
      trail: [],
      sunk: [],
      pos: [33, 2],
      turn: (seed % 2) as Seat,
      win: null,
    };
  },
  view(s, seat) {
    const over = s.win !== null,
      can = !over && s.turn === seat,
      reach = can ? isReach(s, seat) : [];
    const anchored = can && s.anchor?.[seat] !== false;
    return {
      status: over
        ? "这一盘结束了"
        : can
          ? "跳到一块浮冰上，脚下这块会沉下去"
          : "等 TA 跳",
      turn: over ? null : s.turn,
      score: [isReach(s, 0).length, isReach(s, 1).length],
      scoreLabel: "能跳到的浮冰",
      anchors: anchored
        ? Object.fromEntries(
            reach.map((i) => {
              const trial = {
                ...s,
                pos: [...s.pos] as [number, number],
                sunk: [...s.sunk],
              };
              isAdvance(trial, seat, i, true);
              return [
                i,
                [
                  isReach(trial, seat).length,
                  isReach(trial, other(seat)).length,
                ],
              ];
            }),
          )
        : undefined,
      expedition: isScene(s),
      floes: Object.fromEntries(
        reach.map((i) => {
          const trial = {
            ...s,
            pos: [...s.pos] as [number, number],
            sunk: [...s.sunk],
          };
          isAdvance(trial, seat, i);
          return [
            i,
            [isReach(trial, seat).length, isReach(trial, other(seat)).length],
          ];
        }),
      ),
      blocks: [
        {
          b: "grid",
          cols: IN,
          cmd: "jump",
          cells: Array.from(
            { length: IN * IN },
            (_, i): Cell => ({
              bg: s.sunk.includes(i) ? "#6fa8c8" : "#eef7fb",
              ...(i === s.pos[0]
                ? { k: "a" as const, t: "🐧" }
                : i === s.pos[1]
                  ? { k: "b" as const, t: "🐻‍❄️" }
                  : {}),
              ...(s.sunk.includes(i) ? { dim: 1 as const, t: "🌊" } : {}),
              ...(reach.includes(i) ? { on: 1 as const, hl: 1 as const } : {}),
            }),
          ),
        },
        {
          b: "text",
          text: "像皇后一样直着或斜着跳，不能越过沉掉的冰和对方。轮到谁没地方跳谁就输",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "jump" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, IN * IN);
    if (!isReach(s, seat).includes(i)) bad();
    if (p?.anchor === true && s.anchor?.[seat] === false) bad();
    isAdvance(s, seat, i, p?.anchor === true);
    if (!isReach(s, s.turn).length) s.win = seat;
  },
  end: (s) => (s.win === null ? null : winner("孤岛跳跳", s.win, null)),
  bot: (s, seat) =>
    s.win !== null || s.turn !== seat
      ? null
      : ["jump", { i: pick(s, isReach(s, seat)) }],
};

// ---------- 四相棋 (Quarto) ----------
// A piece is a 4-bit number: bit0 pink/blue, bit1 round/square,
// bit2 filled/hollow, bit3 star or none.
const QUARTO_LINES = [...lines(4, 4, 4)];
const qText = (n: number) =>
  (n & 2 ? (n & 4 ? "□" : "■") : n & 4 ? "○" : "●") + (n & 8 ? "⭐" : "");
const qCell = (n: number): Cell => ({ k: n & 1 ? "b" : "a", t: qText(n) });
interface QU extends MiniState {
  cuts?: boolean[];
  ban: number[];
  last: number;
  board: number[];
  pool: number[];
  hand: number; // piece the mover must place, -1 while it is being chosen
  turn: Seat; // seat placing (when hand >= 0) or choosing (when hand < 0)
  win: number[] | null;
  winner: Seat | null;
}
const quFull = (s: QU) => s.board.every((v) => v >= 0);
const quOver = (s: QU) => !!s.win || (quFull(s) && s.hand < 0);
function quFree(s: QU) {
  return s.board.flatMap((v, i) => (v < 0 ? [i] : []));
}
function quSeals(s: QU) {
  const open = quFree(s),
    seals: Record<number, number[]> = {};
  if (open.length >= 2 && open.length <= 13) {
    for (const i of open) {
      const row = open.filter((x) => Math.floor(x / 4) === Math.floor(i / 4));
      seals[i] = open.length <= 8 && row.length < open.length ? row : [i];
    }
  }
  return seals;
}
function quScene(s: QU): Expedition {
  const left = quFree(s).length,
    placing = s.hand >= 0;
  return {
    stage: left > 13 ? 0 : left > 8 ? 1 : 2,
    title: left > 13 ? "琉璃开盘" : left > 8 ? "封印一格" : "封锁横排",
    rule:
      left <= 1
        ? "最后一格不能再封印"
        : left > 13
          ? "放好三颗后，送子方可同时封一格"
          : left > 8
            ? "送子时可在棋盘上点一格，封住对方"
            : "封整排，若只剩一排则封一格",
    event: placing
      ? s.ban.length
        ? "本手禁放 " + s.ban.length + " 格"
        : "可自由落子"
      : "还剩 " + s.pool.length + " 颗可送",
    marks: s.ban,
    seals: placing ? undefined : quSeals(s),
    hand: s.hand,
    last: [s.last],
  };
}
export const quarto: MiniDef<QU> = {
  id: "m-quarto",
  init: (seed) => ({
    r: seed,
    board: Array(16).fill(-1),
    ban: [],
    last: -1,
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
      cuts:
        can && placing && s.cuts?.[seat] !== false
          ? [1, 2, 4, 8]
              .map((bit) => s.hand ^ bit)
              .filter((n) => s.pool.includes(n))
          : [],
      expedition: quScene(s),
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
        ...(placing
          ? [
              {
                b: "pair" as const,
                title: "这一步要放的子",
                names: ["样子", "颜色"] as [string, string],
                left: qText(s.hand),
                right: s.hand & 1 ? "蓝" : "粉",
              },
            ]
          : []),
        {
          b: "grid",
          cols: 4,
          cmd: "place",
          title: "棋盘",
          cells: s.board.map(
            (v, i): Cell => ({
              ...(v >= 0 ? qCell(v) : {}),
              ...(s.win?.includes(i) ? { hl: 1 as const } : {}),
              ...(can && placing && v < 0 && !s.ban.includes(i)
                ? { on: 1 as const }
                : {}),
            }),
          ),
        },
        {
          b: "grid",
          cols: 8,
          cmd: "give",
          title: "还没下的子",
          cells: Array.from(
            { length: 16 },
            (_, n): Cell =>
              s.pool.includes(n)
                ? {
                    ...qCell(n),
                    ...(can && !placing ? { on: 1 as const } : {}),
                  }
                : { dim: 1 },
          ),
        },
        {
          b: "text",
          text: "一排、一列或斜线上四颗子有一样共同点（颜色、形状、空心实心、有没有星星），放下的人就赢",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (quOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "give") {
      const n = idx(p?.i, 16);
      if (s.hand >= 0 || !s.pool.includes(n)) bad();
      if (p?.seal !== undefined && !Number.isInteger(p.seal)) bad();
      const ban = p?.seal === undefined ? [] : quSeals(s)[idx(p.seal, 16)];
      if (!ban) bad();
      s.ban = ban;
      s.pool = s.pool.filter((x) => x !== n);
      s.hand = n;
      s.turn = other(seat);
      return;
    }
    if (cmd !== "place" || s.hand < 0) bad();
    const i = idx(p?.i, 16);
    if (s.board[i] >= 0 || s.ban.includes(i)) bad();
    if (p?.cut !== undefined) {
      if (!Number.isInteger(p.cut)) bad();
      const n = idx(p.cut, 16);
      if (
        s.cuts?.[seat] === false ||
        ![1, 2, 4, 8].includes(s.hand ^ n) ||
        !s.pool.includes(n)
      )
        bad();
      s.pool[s.pool.indexOf(n)] = s.hand;
      s.hand = n;
      (s.cuts ??= [true, true])[seat] = false;
    }
    s.ban = [];
    s.last = i;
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
    if (s.hand >= 0)
      return [
        "place",
        {
          i: pick(
            s,
            quFree(s).filter((i) => !s.ban.includes(i)),
          ),
        },
      ];
    const seals = Object.keys(quSeals(s)).map(Number);
    return [
      "give",
      { i: pick(s, s.pool), seal: seals.length ? pick(s, seals) : undefined },
    ];
  },
};
