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
    turn: (seed % 2) as Seat,
    win: null,
    over: false,
  }),
  view(s, seat) {
    const can = !s.over && s.turn === seat;
    return {
      status: s.over ? "这一盘结束了" : turnText(seat, s.turn),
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
            ...(s.win?.includes(i) ? { hl: 1 as const } : {}),
          })),
        },
        { b: "text", text: "点任意一列，棋子会落到最底下", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "drop" || s.over) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const col = idx(p?.i, 42) % 7;
    let row = -1;
    for (let r = 5; r >= 0; r--)
      if (s.board[r * 7 + col] === -1) {
        row = r;
        break;
      }
    if (row < 0) bad();
    s.board[row * 7 + col] = seat;
    s.win = C4_LINES.find((l) => l.every((i) => s.board[i] === seat)) || null;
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
  cells: number[];
  small: number[]; // -1 open, 0/1 won, 2 full
  forced: number;
  turn: Seat;
  winner: number; // -1 none, 0/1, 2 draw
}
const T3 = lines(3, 3, 3);
const boardOf = (g: number) =>
  Math.floor(Math.floor(g / 9) / 3) * 3 + Math.floor((g % 9) / 3);
const posOf = (g: number) => (Math.floor(g / 9) % 3) * 3 + ((g % 9) % 3);
const gridOf = (b: number, c: number) =>
  (Math.floor(b / 3) * 3 + Math.floor(c / 3)) * 9 + (b % 3) * 3 + (c % 3);
function utLegal(s: UT, g: number) {
  const b = boardOf(g);
  return (
    s.winner < 0 &&
    s.cells[g] === -1 &&
    s.small[b] === -1 &&
    (s.forced < 0 || s.forced === b)
  );
}
export const ultimate: MiniDef<UT> = {
  id: "m-ultimate",
  init: (seed) => ({
    r: seed,
    cells: Array(81).fill(-1),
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
          : turnText(seat, s.turn) +
            (s.forced >= 0 ? `，要下在第 ${s.forced + 1} 个小格` : "，哪个小格都行"),
      turn: s.winner >= 0 ? null : s.turn,
      score: [0, 1].map((p) => s.small.filter((v) => v === p).length) as [
        number,
        number,
      ],
      scoreLabel: "赢下的小格",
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
              ...(won === 0 || won === 1 ? { dim: 1 as const } : {}),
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
    const next = posOf(g);
    s.forced = s.small[next] === -1 ? next : -1;
    s.turn = other(seat);
  },
  end: (s) =>
    s.winner < 0
      ? null
      : winner(
          "九宫井字棋",
          s.winner === 2 ? null : (s.winner as Seat),
          [0, 1].map((p) => s.small.filter((v) => v === p).length) as [
            number,
            number,
          ],
        ),
  bot: (s, seat) => {
    if (s.winner >= 0 || s.turn !== seat) return null;
    const legal = s.cells.map((_, g) => g).filter((g) => utLegal(s, g));
    return legal.length ? ["play", { i: pick(s, legal) }] : null;
  },
};

// ---------- 黑白棋 ----------
interface RV extends MiniState {
  board: number[];
  turn: Seat;
  over: boolean;
  passed: string;
}
const DIRS = [-9, -8, -7, -1, 1, 7, 8, 9];
function flips(board: number[], at: number, seat: Seat) {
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
      run.push(i);
    }
    out.push(...run);
  }
  return out;
}
const rvMoves = (b: number[], seat: Seat) =>
  b.map((_, i) => i).filter((i) => flips(b, i, seat).length > 0);
const rvScore = (b: number[]) =>
  [0, 1].map((p) => b.filter((v) => v === p).length) as [number, number];
export const reversi: MiniDef<RV> = {
  id: "m-reversi",
  init(seed) {
    const board = Array(64).fill(-1);
    board[27] = board[36] = 1;
    board[28] = board[35] = 0;
    return { r: seed, board, turn: 0, over: false, passed: "" };
  },
  view(s, seat) {
    const moves = !s.over && s.turn === seat ? rvMoves(s.board, seat) : [];
    return {
      status: s.over ? "棋盘下满了" : turnText(seat, s.turn),
      turn: s.over ? null : s.turn,
      score: rvScore(s.board),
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
            ...(moves.includes(i) ? { on: 1 as const, hl: 1 as const } : {}),
          })),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "play" || s.over) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const at = idx(p?.i, 64),
      f = flips(s.board, at, seat);
    if (!f.length) bad();
    s.board[at] = seat;
    for (const i of f) s.board[i] = seat;
    s.passed = "";
    const next = other(seat);
    if (rvMoves(s.board, next).length) s.turn = next;
    else if (rvMoves(s.board, seat).length)
      s.passed = `玩家 ${next + 1} 没有地方可下，跳过一手`;
    else s.over = true;
  },
  end(s) {
    if (!s.over) return null;
    const [a, b] = rvScore(s.board);
    return winner("黑白棋", a === b ? null : a > b ? 0 : 1, [a, b]);
  },
  bot: (s, seat) =>
    s.over || s.turn !== seat
      ? null
      : ["play", { i: pick(s, rvMoves(s.board, seat)) }],
};

// ---------- 点格棋 ----------
const N = 4,
  W = 2 * N + 1;
interface DB extends MiniState {
  owner: number[]; // per grid cell: -1 / seat for drawn edges and boxes
  turn: Seat;
  last: number;
}
const isEdge = (i: number) => (Math.floor(i / W) + (i % W)) % 2 === 1;
const isBox = (i: number) => Math.floor(i / W) % 2 === 1 && (i % W) % 2 === 1;
const boxScore = (s: DB) =>
  [0, 1].map(
    (p) => s.owner.filter((v, i) => isBox(i) && v === p).length,
  ) as [number, number];
const dbDone = (s: DB) =>
  s.owner.every((v, i) => !isBox(i) || v !== -1);
export const boxes: MiniDef<DB> = {
  id: "m-boxes",
  init: (seed) => ({
    r: seed,
    owner: Array(W * W).fill(-1),
    turn: (seed % 2) as Seat,
    last: -1,
  }),
  view(s, seat) {
    const can = !dbDone(s) && s.turn === seat;
    return {
      status: dbDone(s) ? "格子都围好了" : turnText(seat, s.turn),
      turn: dbDone(s) ? null : s.turn,
      score: boxScore(s),
      scoreLabel: "围到的格子",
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
    s.owner[i] = seat;
    s.last = i;
    const r = Math.floor(i / W);
    const near =
      r % 2 === 0
        ? [i - W, i + W]
        : [i - 1, i + 1];
    let closed = false;
    for (const b of near) {
      if (b < 0 || b >= W * W || !isBox(b) || s.owner[b] !== -1) continue;
      if (r % 2 === 1 && Math.floor(b / W) !== r) continue;
      if ([b - W, b + W, b - 1, b + 1].every((e) => s.owner[e] !== -1)) {
        s.owner[b] = seat;
        closed = true;
      }
    }
    if (!closed) s.turn = other(seat);
  },
  end(s) {
    if (!dbDone(s)) return null;
    const [a, b] = boxScore(s);
    return winner("点格棋", a === b ? null : a > b ? 0 : 1, [a, b]);
  },
  bot(s, seat) {
    if (dbDone(s) || s.turn !== seat) return null;
    const free = s.owner
      .map((v, i) => (isEdge(i) && v === -1 ? i : -1))
      .filter((i) => i >= 0);
    return ["line", { i: pick(s, free) }];
  },
};

// ---------- 取石子 ----------
interface NM extends MiniState {
  piles: number[];
  turn: Seat;
  last: Seat | null;
  misere: boolean;
}
export const nim: MiniDef<NM> = {
  id: "m-nim",
  init(seed) {
    const s: NM = { r: seed, piles: [], turn: 0, last: null, misere: false };
    s.piles = shuffle(s, [1, 2, 3, 4, 5, 6, 7]).slice(0, 4).sort((a, b) => a - b);
    s.misere = rand(s) < 0.5;
    s.turn = (seed % 2) as Seat;
    return s;
  },
  view(s, seat) {
    const over = s.piles.every((n) => n === 0),
      can = !over && s.turn === seat;
    return {
      status: over ? "石子拿光了" : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "text",
          text: s.misere
            ? "这一盘：拿走最后一颗的人输"
            : "这一盘：拿走最后一颗的人赢",
        },
        {
          b: "grid",
          cols: 7,
          cmd: "take",
          shape: "round",
          cells: s.piles.flatMap((n) =>
            [...Array(7).keys()].map((c): Cell =>
              c < n ? { t: "🪨", ...(can ? { on: 1 as const } : {}) } : {},
            ),
          ),
        },
        {
          b: "text",
          text: "每次只能从一行里拿，点哪颗就拿走它和它右边的所有石子",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "take" || s.piles.every((n) => n === 0)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, s.piles.length * 7),
      row = Math.floor(i / 7),
      col = i % 7;
    if (col >= s.piles[row]) bad();
    s.piles[row] = col;
    s.last = seat;
    s.turn = other(seat);
  },
  end(s) {
    if (s.piles.some((n) => n > 0) || s.last === null) return null;
    return winner("取石子", s.misere ? other(s.last) : s.last, null, [
      s.misere ? "拿到最后一颗的人输掉了这一盘" : "拿到最后一颗的人赢了",
    ]);
  },
  bot(s, seat) {
    if (s.turn !== seat || s.piles.every((n) => n === 0)) return null;
    const rows = s.piles.map((n, r) => (n ? r : -1)).filter((r) => r >= 0),
      row = pick(s, rows);
    return ["take", { i: row * 7 + Math.floor(rand(s) * s.piles[row]) }];
  },
};
