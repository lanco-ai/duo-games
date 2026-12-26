import type { Seat } from "../../protocol";
import {
  bad,
  idx,
  lines,
  other,
  pick,
  rand,
  shuffle,
  turnText,
  winner,
  type Cell,
  type MiniDef,
  type MiniState,
} from "../kit";

const piece = (v: number): Cell =>
  v === 0 ? { k: "a" } : v === 1 ? { k: "b" } : {};

// ---------- 四子连珠 ----------
interface C4 extends MiniState {
  moves:number;
  pumps:[boolean,boolean];
  last: number;
  board: number[];
  turn: Seat;
  win: number[] | null;
  over: boolean;
}
const C4_LINES = lines(6, 7, 4);
export const connect4: MiniDef<C4> = {
  id: "m-connect4",
  init: (seed) => ({
    r: seed,
    board: Array(42).fill(-1),
    moves:0, pumps:[true,true],
    last: -1,
    turn: (seed % 2) as Seat,
    win: null,
    over: false,
  }),
  view(s, seat) {
    const can = !s.over && s.turn === seat;
    return {
      pier:{moves:s.moves,pumps:s.pumps},
      status: s.over ? "这一盘结束了" : can ? "横滑选列，松手落子" : "等 TA 落子",
      turn: s.over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: 7,
          cmd: "drop",
          shape: "round",
          cells: s.board.map((v, i) => ({
            ...piece(v),
            ...(can && s.board[i % 7] === -1 ? { on: 1 as const } : {}),
            ...(s.win?.includes(i) || s.last === i ? { hl: 1 as const } : {}),
          })),
        },
        { b: "text", text: "横滑选列，松手落子；也可点同一列两次", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if ((cmd !== "drop" && cmd !== "lift") || s.over) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const col = idx(p?.i, 42) % 7;
    if(cmd==="lift"){
      if(s.moves<6 || !s.pumps[seat] || s.board[35+col]!==seat) bad();
      for(let r=5;r>0;r--)s.board[r*7+col]=s.board[(r-1)*7+col];
      s.board[col]=-1;
      s.pumps[seat]=false;
      s.last=35+col;
    }else{
    let row = -1;
    for (let r = 5; r >= 0; r--)
      if (s.board[r * 7 + col] === -1) {
        row = r;
        break;
      }
    if (row < 0) bad();
    s.last = row * 7 + col;
    s.board[s.last] = seat;
    }
    s.moves++;
    if(s.moves===20)s.pumps=[true,true];
    const line=(player: Seat) => C4_LINES.find((l) => l.every((i) => s.board[i] === player));
    // Pulling the base can win for either side. Ties favour the mover.
    s.win = line(seat) || line(other(seat)) || null;
    s.over = !!s.win || s.board.every((v) => v !== -1);
    s.turn = other(seat);
  },
  end: (s) =>
    s.over
      ? winner("四子连珠", s.win ? (s.board[s.win[0]] as Seat) : null, null)
      : null,
  bot: (s, seat) => {
    if (s.over || s.turn !== seat) return null;
    const cols = [0, 1, 2, 3, 4, 5, 6].filter((c) => s.board[c] === -1);
    return ["drop", { i: pick(s, cols) }];
  },
};

// ---------- 九宫井字棋 (ultimate tic-tac-toe) ----------
interface UT extends MiniState {
  pivots?: boolean[];
  rotated?: boolean;
  mirrors: [boolean, boolean];
  last: number;
  reflected: boolean;
  cells: number[];
  small: number[]; // -1 open, 0/1 won, 2 full
  forced: number;
  turn: Seat;
  winner: number; // -1 none, 0/1, 2 draw
}
const T3 = lines(3, 3, 3);
const boardOf = (g: number) => Math.floor(Math.floor(g / 9) / 3) * 3 + Math.floor((g % 9) / 3);
const posOf = (g: number) => (Math.floor(g / 9) % 3) * 3 + ((g % 9) % 3);
const gridOf = (b: number, c: number) =>
  (Math.floor(b / 3) * 3 + Math.floor(c / 3)) * 9 + (b % 3) * 3 + (c % 3);
function utLegal(s: UT, g: number) {
  const b = boardOf(g);
  return s.winner < 0 && s.cells[g] === -1 && s.small[b] === -1 && (s.forced < 0 || s.forced === b);
}
export const ultimate: MiniDef<UT> = {
  id: "m-ultimate",
  init: (seed) => ({
    r: seed,
    cells: Array(81).fill(-1),
    mirrors: [true, true],
    last: -1,
    reflected: false,
    small: Array(9).fill(-1),
    forced: -1,
    turn: (seed % 2) as Seat,
    winner: -1,
  }),
  view(s, seat) {
    const can = s.winner < 0 && s.turn === seat;
    return {
      status:
        s.winner >= 0
          ? "这一盘结束了"
          : turnText(seat, s.turn) + (s.forced >= 0 ? `，要下在第 ${s.forced + 1} 个小格` : "，哪个小格都行"),
      turn: s.winner >= 0 ? null : s.turn,
      score: [0, 1].map((p) => s.small.filter((v) => v === p).length) as [number, number],
      scoreLabel: "赢下的小格",
      regions: s.small,
      orbit: {
        last: s.last,
        reflected: s.reflected,
        forced: s.forced,
        mirrors: s.mirrors,
        rotated: s.rotated,
        pivots: [0, 1].map((i) => s.cells.filter((x) => x >= 0).length >= 9 && !s.pivots?.[i]),
      },
      blocks: [
        {
          b: "grid",
          cols: 9,
          cmd: "play",
          shape: "square",
          cells: s.cells.map((v, g) => {
            const b = boardOf(g),
              won = s.small[b];
            return {
              ...piece(v),
              t: v === 0 ? "♥" : v === 1 ? "★" : undefined,
              bg: (Math.floor(b / 3) + (b % 3)) % 2 ? "#fff3dd" : "#fffaf0",
              ...(won >= 0 ? { dim: 1 as const } : {}),
              ...(can && utLegal(s, g) ? { on: 1 as const } : {}),
              ...(s.forced === b && s.winner < 0 ? { hl: 1 as const } : {}),
            };
          }),
        },
        {
          b: "text",
          text: "你下在小格的哪个位置，TA 下一步就要去大棋盘的那个小格",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "play") bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const g = idx(p?.i, 81);
    if (!utLegal(s, g)) bad();
    const target = posOf(g);
    const reflect = p?.reflect === true;
    if (reflect && (!s.mirrors[seat] || target === 4 || s.small[8 - target] !== -1)) bad();
    const rotate = p?.rotate === true;
    const clockwise = (target % 3) * 3 + 2 - Math.floor(target / 3);
    if (
      rotate &&
      (reflect ||
        s.pivots?.[seat] ||
        s.cells.filter((x) => x >= 0).length < 9 ||
        target === 4 ||
        s.small[clockwise] !== -1)
    )
      bad();
    if (rotate) (s.pivots ??= [false, false])[seat] = true;
    s.rotated = rotate;
    s.last = g;
    s.reflected = reflect;
    if (reflect) s.mirrors[seat] = false;
    s.cells[g] = seat;
    const b = boardOf(g),
      mine = (c: number) => s.cells[gridOf(b, c)];
    if (T3.some((l) => l.every((c) => mine(c) === seat))) s.small[b] = seat;
    else if ([...Array(9).keys()].every((c) => mine(c) !== -1)) s.small[b] = 2;
    if (T3.some((l) => l.every((x) => s.small[x] === seat))) s.winner = seat;
    else if (s.small.every((v) => v !== -1)) {
      const a = s.small.filter((v) => v === 0).length,
        c = s.small.filter((v) => v === 1).length;
      s.winner = a === c ? 2 : a > c ? 0 : 1;
    }
    if (s.small[b] >= 0 && [3, 6].includes(s.small.filter((v) => v >= 0).length)) s.mirrors = [true, true];
    const next = rotate ? clockwise : reflect ? 8 - target : target;
    s.forced = s.small[next] === -1 ? next : -1;
    s.turn = other(seat);
  },
  end: (s) =>
    s.winner < 0
      ? null
      : winner(
          "九宫井字棋",
          s.winner === 2 ? null : (s.winner as Seat),
          [0, 1].map((p) => s.small.filter((v) => v === p).length) as [number, number],
        ),
  bot: (s, seat) => {
    if (s.winner >= 0 || s.turn !== seat) return null;
    const legal = s.cells.map((_, g) => g).filter((g) => utLegal(s, g));
    const pair = (b: number, k: Seat, c = -1) =>
      T3.some((line) => line.includes(c) && line.every((j) => j === c || s.cells[gridOf(b, j)] === k));
    const risk = (b: number) =>
      s.small[b] !== -1 ||
      Array.from({ length: 9 }, (_, i) => i).some(
        (i) => s.cells[gridOf(b, i)] === -1 && pair(b, other(seat), i),
      );
    const i =
      legal.find((g) => pair(boardOf(g), seat, posOf(g))) ??
      legal.find((g) => pair(boardOf(g), other(seat), posOf(g))) ??
      legal.find((g) => !risk(posOf(g))) ??
      pick(s, legal);
    const dest = posOf(i);
    return ["play", { i, reflect: s.mirrors[seat] && risk(dest) && !risk(8 - dest) }];
  },
};

// ---------- 黑白棋 ----------
interface RV extends MiniState {
  shield: number;
  charge: [boolean, boolean];
  last: number;
  change: number[];
  board: number[];
  turn: Seat;
  over: boolean;
  passed: string;
}
const DIRS = [-9, -8, -7, -1, 1, 7, 8, 9];
function flips(board: number[], at: number, seat: Seat, shield = -1) {
  if (board[at] !== -1) return [];
  const out: number[] = [];
  for (const d of DIRS) {
    const run: number[] = [];
    let i = at;
    for (;;) {
      const c = i % 8;
      i += d;
      if (i < 0 || i >= 64 || Math.abs((i % 8) - c) > 1) {
        run.length = 0;
        break;
      }
      if (board[i] === -1) {
        run.length = 0;
        break;
      }
      if (board[i] === seat) break;
      if (i === shield) {
        run.length = 0;
        break;
      }
      run.push(i);
    }
    out.push(...run);
  }
  return out;
}
const rvMoves = (b: number[], seat: Seat, shield = -1) =>
  b.map((_, i) => i).filter((i) => flips(b, i, seat, shield).length > 0);
const rvScore = (b: number[]) => [0, 1].map((p) => b.filter((v) => v === p).length) as [number, number];
export const reversi: MiniDef<RV> = {
  id: "m-reversi",
  init(seed) {
    const board = Array(64).fill(-1);
    board[27] = board[36] = 1;
    board[28] = board[35] = 0;
    return {
      r: seed,
      board,
      turn: 0,
      over: false,
      passed: "",
      shield: -1,
      charge: [true, true],
      last: -1,
      change: [],
    };
  },
  view(s, seat) {
    const moves = !s.over && s.turn === seat ? s.board.map((_, i) => flips(s.board, i, seat, s.shield)) : [];
    return {
      status: s.over ? "双方都无法落子" : turnText(seat, s.turn),
      turn: s.over ? null : s.turn,
      score: rvScore(s.board),
      flips: moves,
      lagoon: { shield: s.shield, charge: s.charge, last: s.last, change: s.change, pass: s.passed },
      scoreLabel: "棋子",
      blocks: [
        ...(s.passed ? [{ b: "text" as const, text: s.passed, size: "small" as const }] : []),
        {
          b: "grid",
          cols: 8,
          cmd: "play",
          shape: "round",
          cells: s.board.map((v, i) => ({
            ...piece(v),
            bg: "#e8f3dc",
            ...(moves[i]?.length ? { on: 1 as const, hl: 1 as const, t: String(moves[i].length) } : {}),
          })),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "play" || s.over) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const at = idx(p?.i, 64),
      f = flips(s.board, at, seat, s.shield);
    const shield = p?.shield === true;
    if (!f.length || (shield && !s.charge[seat])) bad();
    s.last = at;
    s.change = f;
    s.shield = -1;
    if (shield) s.charge[seat] = false;
    s.board[at] = seat;
    for (const i of f) s.board[i] = seat;
    s.passed = "";
    const next = other(seat);
    if ([24, 46].includes(s.board.filter((v) => v >= 0).length)) s.charge = [true, true];
    if (rvMoves(s.board, next).length) {
      s.turn = next;
      // A shell protects a single reply. It must never force a pass.
      if (shield) {
        if (rvMoves(s.board, next, at).length) s.shield = at;
        else {
          s.charge[seat] = true;
          s.passed = "仅剩破盾着法，退还护盾";
        }
      }
    } else if (rvMoves(s.board, seat).length) s.passed = `玩家 ${next + 1} 没有地方可下，跳过一手`;
    else s.over = true;
  },
  end(s) {
    if (!s.over) return null;
    const [a, b] = rvScore(s.board);
    return winner("黑白棋", a === b ? null : a > b ? 0 : 1, [a, b]);
  },
  bot(s, seat) {
    if (s.over || s.turn !== seat) return null;
    const options = rvMoves(s.board, seat, s.shield);
    const value = (i: number) =>
      flips(s.board, i, seat, s.shield).length +
      ([0, 7, 56, 63].includes(i) ? 90 : [9, 14, 49, 54].includes(i) ? -10 : 0);
    const i = options.sort((a, b) => value(b) - value(a))[0];
    return ["play", { i, shield: s.charge[seat] && (value(i) >= 3 || rand(s) < 0.14) }];
  },
};

// ---------- 点格棋 ----------
const N = 4,
  W = 2 * N + 1;
interface DB extends MiniState {
  bends?: boolean[];
  elbow?: number;
  bonus: number[];
  chain: number;
  owner: number[]; // per grid cell: -1 / seat for drawn edges and boxes
  turn: Seat;
  last: number;
}
const isEdge = (i: number) => (Math.floor(i / W) + (i % W)) % 2 === 1;
const isBox = (i: number) => Math.floor(i / W) % 2 === 1 && (i % W) % 2 === 1;
const boxScore = (s: DB) =>
  [0, 1].map((p) => s.owner.reduce((n, v, i) => n + (isBox(i) && v === p ? 1 + s.bonus[i] : 0), 0)) as [
    number,
    number,
  ];
const dbDone = (s: DB) => s.owner.every((v, i) => !isBox(i) || v !== -1);
function scatter(s: DB, stage: number) {
  const free = s.owner.map((v, i) => i).filter((i) => isBox(i) && s.owner[i] < 0);
  const spots = shuffle(s, free).sort((a, b) => s.bonus[a] - s.bonus[b]);
  for (const i of spots.slice(0, 2)) s.bonus[i] += stage;
}
function adjoining(i: number) {
  const d = Math.floor(i / W) % 2 ? 1 : W;
  return [i - d, i + d].filter(
    (b) => b >= 0 && b < W * W && isBox(b) && (d !== 1 || Math.floor(b / W) === Math.floor(i / W)),
  );
}
export const boxes: MiniDef<DB> = {
  id: "m-boxes",
  init(seed) {
    const s: DB = {
      r: seed,
      owner: Array(W * W).fill(-1),
      bonus: Array(W * W).fill(0),
      chain: 0,
      turn: (seed % 2) as Seat,
      last: -1,
    };
    scatter(s, 1);
    return s;
  },
  view(s, seat) {
    const can = !dbDone(s) && s.turn === seat;
    return {
      status: dbDone(s) ? "格子都围好了" : turnText(seat, s.turn),
      turn: dbDone(s) ? null : s.turn,
      score: boxScore(s),
      scoreLabel: "收获",
      orchard: { bonus: s.bonus, chain: s.chain, bends: s.bends || [true, true], elbow: s.elbow },
      blocks: [
        {
          b: "grid",
          cols: W,
          cmd: "line",
          tpl: `repeat(${N}, 14px 1fr) 14px`,
          cells: s.owner.map((v, i): Cell => {
            const r = Math.floor(i / W),
              c = i % W;
            if (r % 2 === 0 && c % 2 === 0) return { s: "dot" };
            if (isBox(i)) return v < 0 ? {} : { ...piece(v), t: "♥" };
            return {
              s: r % 2 === 0 ? "h" : "v",
              ...piece(v),
              ...(v < 0 && can ? { on: 1 as const } : {}),
              ...(i === s.last ? { hl: 1 as const } : {}),
            };
          }),
        },
        { b: "text", text: "围成一个格子就归你，还能再画一笔", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "line" || dbDone(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, W * W);
    if (!isEdge(i) || s.owner[i] !== -1) bad();
    // One corner per season. The two segments must share a post inside one field.
    if (p?.elbow !== undefined && !Number.isInteger(p.elbow)) bad();
    const elbow = p?.elbow === undefined ? -1 : idx(p.elbow, W * W);
    if (elbow >= 0) {
      if (
        s.bends?.[seat] === false ||
        s.owner[elbow] !== -1 ||
        !isEdge(elbow) ||
        Math.abs(Math.floor(elbow / W) - Math.floor(i / W)) !== 1 ||
        Math.abs((elbow % W) - (i % W)) !== 1
      )
        bad();
      (s.bends ??= [true, true])[seat] = false;
      s.owner[elbow] = seat;
    }
    s.elbow = elbow;
    s.owner[i] = seat;
    s.last = i;
    let total = s.owner.filter((v, i) => isBox(i) && v >= 0).length;
    const before = total;
    for (const b of new Set([...adjoining(i), ...(elbow >= 0 ? adjoining(elbow) : [])])) {
      if ([b - W, b + W, b - 1, b + 1].every((e) => s.owner[e] !== -1)) {
        s.owner[b] = seat;
        total++;
      }
    }
    if (total === before) {
      s.turn = other(seat);
      s.chain = 0;
    } else {
      s.chain += total - before;
      if ([5, 11].some((k) => before < k && total >= k)) s.bends = [true, true];
      if (before < 5 && total >= 5) scatter(s, 2);
      if (before < 11 && total >= 11) scatter(s, 3);
    }
  },
  end(s) {
    if (!dbDone(s)) return null;
    const [a, b] = boxScore(s);
    const result = winner("点格棋", a === b ? null : a > b ? 0 : 1, [a, b]);
    result.stats.boxes = Math.min(...[0, 1].map(q => s.owner.filter((p, i) => isBox(i) && p === q).length));
    return result;
  },
  bot(s, seat) {
    if (dbDone(s) || s.turn !== seat) return null;
    const free = s.owner.map((v, i) => (isEdge(i) && v === -1 ? i : -1)).filter((i) => i >= 0);
    const value = (i: number) =>
      adjoining(i).reduce((n, b) => {
        const sides = [b - W, b + W, b - 1, b + 1].filter((e) => s.owner[e] >= 0).length;
        return n + (sides === 3 ? 12 : sides === 2 ? -1 : 0) * (1 + s.bonus[b]);
      }, 0);
    return ["line", { i: shuffle(s, free).sort((a, b) => value(b) - value(a))[0] }];
  },
};
