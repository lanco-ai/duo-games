// Batch 8: couple-sized co-op puzzles and small strategy games.
import type { Seat } from "../../protocol";
import {
  bad,
  idx,
  other,
  pick,
  rand,
  shuffle,
  together,
  winner,
  words,
  type Block,
  type Cell,
  type MiniDef,
  type MiniState,
} from "../kit";

const who = (seat: Seat) => (seat === 0 ? "玩家 1" : "玩家 2");

// ---------- 约会排除法 ----------
const DATES = [
  "🎡 游乐园", "🍲 火锅", "🎬 电影", "🏖️ 海边散步", "🎳 保龄球", "🖼️ 看展", "🧺 公园野餐", "🎤 唱 K",
  "🍳 在家做饭", "🚲 骑车兜风", "🛍️ 逛夜市", "♨️ 泡温泉", "🎮 宅家打游戏", "🌌 看星星", "🍰 探店甜品", "🧗 攀岩",
  "🐼 动物园", "📚 书店", "🎨 手作课", "⛺ 露营",
];
interface DV extends MiniState {
  ideas: number[];
  gone: number[];
  turn: Seat;
  log: string[];
}
const dvOver = (s: DV) => s.gone.length >= s.ideas.length - 1;
export const dateveto: MiniDef<DV> = {
  id: "m-dateveto",
  init(seed) {
    const s: DV = { r: seed, ideas: [], gone: [], turn: (seed % 2) as Seat, log: [] };
    s.ideas = shuffle(s, [...DATES.keys()]).slice(0, 8);
    return s;
  },
  view(s, seat) {
    const over = dvOver(s),
      can = !over && s.turn === seat;
    return {
      status: over ? "下次约会就是它了" : can ? "划掉一个你这次不想去的" : "TA 正在划",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: 2,
          cmd: "veto",
          cells: s.ideas.map((k): Cell => {
            const out = s.gone.includes(k);
            return { t: DATES[k], k: out ? "z" : "w", ...(out ? { dim: 1 as const } : {}), ...(over && !out ? { hl: 1 as const } : {}), ...(can && !out ? { on: 1 as const } : {}) };
          }),
        },
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "veto" || dvOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const k = s.ideas[idx(p?.i, s.ideas.length)];
    if (s.gone.includes(k)) bad();
    s.gone.push(k);
    s.log.push(`${who(seat)}划掉了 ${DATES[k]}`);
    s.turn = other(seat);
  },
  end(s) {
    if (!dvOver(s)) return null;
    const left = s.ideas.find((k) => !s.gone.includes(k))!;
    return together("约会排除法", DATES[left], ["记得把它写进日历"], { idea: left });
  },
  bot: (s, seat) =>
    dvOver(s) || s.turn !== seat ? null : ["veto", { i: pick(s, s.ideas.map((k, i) => (s.gone.includes(k) ? -1 : i)).filter((i) => i >= 0)) }],
};

// ---------- 打包行李 ----------
const ITEMS: [string, number, number][] = [
  ["📷 相机", 3, 7], ["👙 泳衣", 1, 4], ["🧴 防晒", 1, 3], ["🎸 吉他", 6, 8], ["📚 小说", 2, 3],
  ["🧸 抱枕", 4, 5], ["🎲 桌游", 3, 6], ["🥾 登山鞋", 4, 4], ["🍫 零食", 2, 6], ["🔌 充电宝", 1, 5],
  ["🧥 外套", 3, 3], ["🎧 耳机", 1, 4], ["⛱️ 遮阳伞", 5, 5], ["🍷 红酒", 3, 6], ["🎈 气球", 1, 2],
];
const PK_CAP = 15,
  PK_MAX = 60;
interface PK extends MiniState {
  items: number[];
  bag: number[];
  ok: [boolean, boolean];
  moves: number;
  best: number;
}
const pkWeight = (s: PK, bag = s.bag) => bag.reduce((a, k) => a + ITEMS[k][1], 0);
const pkJoy = (s: PK, bag = s.bag) => bag.reduce((a, k) => a + ITEMS[k][2], 0);
const pkOver = (s: PK) => (s.ok[0] && s.ok[1]) || s.moves >= PK_MAX;
function pkBest(items: number[]) {
  const dp = Array(PK_CAP + 1).fill(0);
  for (const k of items) for (let w = PK_CAP; w >= ITEMS[k][1]; w--) dp[w] = Math.max(dp[w], dp[w - ITEMS[k][1]] + ITEMS[k][2]);
  return dp[PK_CAP];
}
export const packing: MiniDef<PK> = {
  id: "m-packing",
  init(seed) {
    const s: PK = { r: seed, items: [], bag: [], ok: [false, false], moves: 0, best: 0 };
    s.items = shuffle(s, [...ITEMS.keys()]).slice(0, 10);
    s.best = pkBest(s.items);
    return s;
  },
  view(s, seat) {
    const over = pkOver(s),
      w = pkWeight(s);
    return {
      status: over
        ? "行李打包好了"
        : s.ok[seat]
          ? "你说可以了，等 TA 点头（谁再改一下就要重新确认）"
          : "一起往箱子里放东西，别超重",
      turn: null,
      score: [w, pkJoy(s)],
      scoreLabel: `重量 / 开心值（箱子最多装 ${PK_CAP} 斤）`,
      blocks: [
        {
          b: "grid",
          cols: 2,
          cmd: "toggle",
          cells: s.items.map((k): Cell => {
            const inBag = s.bag.includes(k),
              fits = w + ITEMS[k][1] <= PK_CAP;
            return {
              t: `${ITEMS[k][0]} ${ITEMS[k][1]}斤 ❤️${ITEMS[k][2]}`,
              k: inBag ? "d" : "w",
              ...(inBag ? { hl: 1 as const } : fits ? {} : { dim: 1 as const }),
              ...(!over && (inBag || fits) ? { on: 1 as const } : {}),
            };
          }),
        },
        { b: "buttons", items: [{ t: "我觉得可以了", cmd: "ok", on: !over && !s.ok[seat] }] },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (pkOver(s)) bad();
    if (cmd === "ok") {
      if (s.ok[seat]) bad();
      s.ok[seat] = true;
      return;
    }
    if (cmd !== "toggle") bad();
    const k = s.items[idx(p?.i, s.items.length)];
    if (s.bag.includes(k)) s.bag = s.bag.filter((x) => x !== k);
    else if (pkWeight(s) + ITEMS[k][1] <= PK_CAP) s.bag.push(k);
    else bad();
    s.ok = [false, false];
    s.moves++;
  },
  end: (s) =>
    pkOver(s)
      ? together("打包行李", pkJoy(s) === s.best ? `满分 ${s.best} 开心值` : `${pkJoy(s)} / ${s.best} 开心值`, [
          pkJoy(s) === s.best ? "这箱子装得刚刚好" : `最多能装出 ${s.best} 开心值`,
        ], { joy: pkJoy(s), best: s.best })
      : null,
  bot(s, seat) {
    if (pkOver(s) || s.ok[seat]) return null;
    const room = PK_CAP - pkWeight(s),
      fit = s.items.map((k, i) => (!s.bag.includes(k) && ITEMS[k][1] <= room ? i : -1)).filter((i) => i >= 0);
    return fit.length && rand(s) < 0.8 ? ["toggle", { i: pick(s, fit) }] : ["ok", {}];
  },
};

// ---------- 双人迷宫 ----------
const MZ = 5,
  MW = MZ * 2 + 1;
interface MZS extends MiniState {
  walls: boolean[];
  pos: number;
  seen: number[];
  hint: string;
  steps: number;
  bumps: number;
}
const MZ_STEPS = 80,
  MZ_BUMPS = 6;
const mzExit = MW * (MW - 2) + MW - 2;
function mzBuild(s: MZS) {
  s.walls = Array(MW * MW).fill(true);
  const at = (r: number, c: number) => (2 * r + 1) * MW + 2 * c + 1,
    seen = new Set([0]),
    stack = [0];
  s.walls[at(0, 0)] = false;
  while (stack.length) {
    const cur = stack[stack.length - 1],
      r = Math.floor(cur / MZ),
      c = cur % MZ;
    const next = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(
      ([rr, cc]) => rr >= 0 && rr < MZ && cc >= 0 && cc < MZ && !seen.has(rr * MZ + cc),
    );
    if (!next.length) {
      stack.pop();
      continue;
    }
    const [rr, cc] = pick(s, next);
    seen.add(rr * MZ + cc);
    stack.push(rr * MZ + cc);
    s.walls[at(rr, cc)] = false;
    s.walls[(2 * r + 1 + rr - r) * MW + 2 * c + 1 + cc - c] = false;
  }
}
const mzNbrs = (i: number) => {
  const r = Math.floor(i / MW),
    c = i % MW;
  return [r > 0 && i - MW, r < MW - 1 && i + MW, c > 0 && i - 1, c < MW - 1 && i + 1].filter((x) => x !== false) as number[];
};
const mzOver = (s: MZS) => s.pos === mzExit || s.steps >= MZ_STEPS || s.bumps >= MZ_BUMPS;
function mzPath(s: MZS) {
  const prev = new Map<number, number>([[s.pos, -1]]),
    q = [s.pos];
  while (q.length) {
    const x = q.shift()!;
    if (x === mzExit) break;
    for (const y of mzNbrs(x)) if (!s.walls[y] && !prev.has(y)) (prev.set(y, x), q.push(y));
  }
  let x = mzExit;
  while (prev.get(x) !== s.pos && prev.get(x) !== -1) x = prev.get(x)!;
  return x;
}
const ARROWS = ["⬆️ 上", "⬇️ 下", "⬅️ 左", "➡️ 右"];
export const mazeduo: MiniDef<MZS> = {
  id: "m-mazeduo",
  init(seed) {
    const s: MZS = { r: seed, walls: [], pos: MW + 1, seen: [MW + 1], hint: "", steps: 0, bumps: 0 };
    mzBuild(s);
    return s;
  },
  view(s, seat) {
    const over = mzOver(s),
      guide = seat === 0,
      moves = !over && !guide ? mzNbrs(s.pos).filter((i) => !(s.walls[i] && s.seen.includes(i))) : [];
    return {
      status: over
        ? s.pos === mzExit
          ? "走出来了！"
          : "迷路了"
        : guide
          ? "你能看到整张地图，用箭头或者直接说话给 TA 指路"
          : `你只看得到走过的路。${s.hint ? `TA 说：${s.hint}` : "听 TA 指挥"}`,
      turn: null,
      score: [s.steps, s.bumps],
      scoreLabel: `步数 / 撞墙（最多 ${MZ_STEPS} 步、撞 ${MZ_BUMPS} 次）`,
      blocks: [
        {
          b: "grid",
          cols: MW,
          cmd: "step",
          cells: s.walls.map((wall, i): Cell => {
            const known = guide || s.seen.includes(i);
            return {
              ...(i === s.pos ? { t: "🐥", k: "c" as const } : i === mzExit ? { t: "🏁" } : {}),
              bg: !known ? "#d9d4ea" : wall ? "#7a5c48" : "#fff8ec",
              ...(moves.includes(i) ? { on: 1 as const } : {}),
            };
          }),
        },
        ...(guide && !over
          ? [{ b: "buttons" as const, items: ARROWS.map((t, v) => ({ t, cmd: "hint", p: { v } })) }]
          : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (mzOver(s)) bad();
    if (cmd === "hint") {
      if (seat !== 0) bad("NOT_YOUR_TURN");
      s.hint = ARROWS[idx(p?.v, 4)];
      return;
    }
    if (cmd !== "step" || seat !== 1) bad(seat !== 1 ? "NOT_YOUR_TURN" : "INVALID");
    const i = idx(p?.i, MW * MW);
    if (!mzNbrs(s.pos).includes(i) || (s.walls[i] && s.seen.includes(i))) bad();
    if (!s.seen.includes(i)) s.seen.push(i);
    if (s.walls[i]) s.bumps++;
    else {
      s.pos = i;
      s.steps++;
    }
    s.hint = "";
  },
  end: (s) =>
    mzOver(s)
      ? together("双人迷宫", s.pos === mzExit ? `${s.steps} 步走出迷宫` : "这次没走出来", [`撞墙 ${s.bumps} 次`], {
          out: s.pos === mzExit ? 1 : 0,
          steps: s.steps,
        })
      : null,
  bot(s, seat) {
    if (mzOver(s)) return null;
    if (seat === 0) return rand(s) < 0.2 ? ["hint", { v: Math.floor(rand(s) * 4) }] : null;
    const opts = mzNbrs(s.pos).filter((i) => !(s.walls[i] && s.seen.includes(i)));
    return ["step", { i: rand(s) < 0.85 ? mzPath(s) : pick(s, opts) }];
  },
};

// ---------- 数字靠拢 ----------
interface ML extends MiniState {
  round: number;
  picks: [number | null, number | null];
  history: [number, number][];
  met: boolean;
}
const ML_N = 10;
const mlOver = (s: ML) => s.met || s.round >= ML_N;
export const meld: MiniDef<ML> = {
  id: "m-meld",
  init: (seed) => ({ r: seed, round: 0, picks: [null, null], history: [], met: false }),
  view(s, seat) {
    const over = mlOver(s),
      last = s.history[s.history.length - 1];
    return {
      status: over
        ? s.met
          ? "你们想到同一个数了！"
          : "十次都没撞上"
        : s.picks[seat] !== null
          ? "等 TA 写"
          : last
            ? `上次是 ${last[0]} 和 ${last[1]}，这次想一个你觉得 TA 也会想的数`
            : "两人各想一个 1 到 100 的数",
      turn: null,
      round: s.round,
      blocks: [
        ...(!over && s.picks[seat] === null ? [{ b: "input" as const, cmd: "say", hint: "1 到 100", max: 3, num: true }] : []),
        { b: "log", title: "每一次", lines: s.history.map(([a, b], i) => `第 ${i + 1} 次：${a} 和 ${b}`).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "say" || mlOver(s) || s.picks[seat] !== null) bad();
    const n = Number(words(p?.text, 3));
    if (!Number.isInteger(n) || n < 1 || n > 100) bad();
    s.picks[seat] = n;
    if (s.picks[0] === null || s.picks[1] === null) return;
    s.history.push([s.picks[0], s.picks[1]]);
    s.met = s.picks[0] === s.picks[1];
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    mlOver(s)
      ? together("数字靠拢", s.met ? `第 ${s.round} 次就撞上了` : "下次再试试", [s.history.map(([a, b]) => `${a}/${b}`).join(" → ")], {
          met: s.met ? 1 : 0,
          rounds: s.round,
        })
      : null,
  bot(s, seat) {
    if (mlOver(s) || s.picks[seat] !== null) return null;
    const last = s.history[s.history.length - 1];
    const n = last ? Math.round((last[0] + last[1]) / 2) + (rand(s) < 0.5 ? 0 : 1) : 1 + Math.floor(rand(s) * 100);
    return ["say", { text: String(Math.min(100, Math.max(1, n))) }];
  },
};

// ---------- 横竖骨牌 ----------
const DN = 6;
interface DM extends MiniState {
  board: number[];
  turn: Seat;
  last: number[];
  win: Seat | null;
}
const dmPair = (i: number, seat: Seat) => (seat === 0 ? (i + DN < DN * DN ? i + DN : -1) : i % DN < DN - 1 ? i + 1 : -1);
const dmFree = (s: DM, seat: Seat) =>
  s.board.map((v, i) => (v < 0 && dmPair(i, seat) >= 0 && s.board[dmPair(i, seat)] < 0 ? i : -1)).filter((i) => i >= 0);
export const domino: MiniDef<DM> = {
  id: "m-domino",
  init: (seed) => ({ r: seed, board: Array(DN * DN).fill(-1), turn: (seed % 2) as Seat, last: [], win: null }),
  view(s, seat) {
    const over = s.win !== null,
      can = !over && s.turn === seat,
      free = can ? dmFree(s, seat) : [];
    return {
      status: over ? "有人放不下了" : can ? `放一块${seat === 0 ? "竖" : "横"}着的骨牌，点它的${seat === 0 ? "上" : "左"}半格` : "等 TA 放",
      turn: over ? null : s.turn,
      score: [dmFree(s, 0).length, dmFree(s, 1).length],
      scoreLabel: "还能放的位置（竖 / 横）",
      blocks: [
        {
          b: "grid",
          cols: DN,
          cmd: "place",
          cells: s.board.map((v, i): Cell => ({
            ...(v === 0 ? { k: "a" as const } : v === 1 ? { k: "b" as const } : {}),
            ...(s.last.includes(i) ? { hl: 1 as const } : {}),
            ...(free.includes(i) ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "玩家 1 只能竖着放，玩家 2 只能横着放。轮到谁放不下谁就输", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "place" || s.win !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, DN * DN);
    if (!dmFree(s, seat).includes(i)) bad();
    const j = dmPair(i, seat);
    s.board[i] = s.board[j] = seat;
    s.last = [i, j];
    s.turn = other(seat);
    if (!dmFree(s, s.turn).length) s.win = seat;
  },
  end: (s) => (s.win === null ? null : winner("横竖骨牌", s.win, null)),
  bot: (s, seat) => (s.win !== null || s.turn !== seat ? null : ["place", { i: pick(s, dmFree(s, seat)) }]),
};

// ---------- 别连三角 ----------
const PTS = "ABCDEF";
const EDGES: [number, number][] = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) EDGES.push([a, b]);
interface SI extends MiniState {
  owner: number[];
  turn: Seat;
  tri: number[] | null;
  loser: Seat | null;
}
function siTriangle(owner: number[], seat: Seat) {
  const has = (a: number, b: number) => owner[EDGES.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b))] === seat;
  for (let a = 0; a < 6; a++)
    for (let b = a + 1; b < 6; b++)
      for (let c = b + 1; c < 6; c++) if (has(a, b) && has(b, c) && has(a, c)) return [a, b, c];
  return null;
}
export const sim: MiniDef<SI> = {
  id: "m-sim",
  init: (seed) => ({ r: seed, owner: Array(EDGES.length).fill(-1), turn: (seed % 2) as Seat, tri: null, loser: null }),
  view(s, seat) {
    const over = s.loser !== null,
      can = !over && s.turn === seat;
    return {
      status: over ? "有人连出了三角形" : can ? "涂一条线，别让你的颜色连成三角形" : "等 TA 涂",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "edge",
          title: "六个点 A 到 F 两两之间的十五条线",
          cells: EDGES.map(([a, b], i): Cell => ({
            t: `${PTS[a]}—${PTS[b]}`,
            ...(s.owner[i] === 0 ? { k: "a" as const } : s.owner[i] === 1 ? { k: "b" as const } : {}),
            ...(s.tri && s.tri.includes(a) && s.tri.includes(b) && s.owner[i] === s.loser ? { hl: 1 as const } : {}),
            ...(can && s.owner[i] < 0 ? { on: 1 as const } : {}),
          })),
        },
        {
          b: "pair",
          title: "你的线 · TA 的线",
          left: EDGES.filter((_, i) => s.owner[i] === seat).map(([a, b]) => PTS[a] + PTS[b]).join(" ") || "还没有",
          right: EDGES.filter((_, i) => s.owner[i] === other(seat)).map(([a, b]) => PTS[a] + PTS[b]).join(" ") || "还没有",
        },
        { b: "text", text: "三条线首尾相连围成三角形（比如 AB、BC、AC）都是你的颜色，你就输了。十五条线涂完之前一定有人输", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "edge" || s.loser !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, EDGES.length);
    if (s.owner[i] >= 0) bad();
    s.owner[i] = seat;
    s.tri = siTriangle(s.owner, seat);
    if (s.tri) s.loser = seat;
    s.turn = other(seat);
  },
  end: (s) =>
    s.loser === null ? null : winner("别连三角", other(s.loser), null, [`三角形 ${s.tri!.map((x) => PTS[x]).join("")}`]),
  bot(s, seat) {
    if (s.loser !== null || s.turn !== seat) return null;
    const free = s.owner.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
    const safe = free.filter((i) => {
      const o = [...s.owner];
      o[i] = seat;
      return !siTriangle(o, seat);
    });
    return ["edge", { i: pick(s, safe.length ? safe : free) }];
  },
};

// ---------- 毒巧克力 ----------
const CH_R = 4,
  CH_C = 6;
interface CH extends MiniState {
  left: boolean[];
  turn: Seat;
  loser: Seat | null;
}
export const chomp: MiniDef<CH> = {
  id: "m-chomp",
  init: (seed) => ({ r: seed, left: Array(CH_R * CH_C).fill(true), turn: (seed % 2) as Seat, loser: null }),
  view(s, seat) {
    const over = s.loser !== null,
      can = !over && s.turn === seat;
    return {
      status: over ? "有人吃到了辣椒" : can ? "咬一口：点的那块和它右下方的全部吃掉" : "TA 在挑哪块下口",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: CH_C,
          cmd: "bite",
          cells: s.left.map((on, i): Cell =>
            on ? { t: i === 0 ? "🌶️" : "🍫", k: "z", ...(can ? { on: 1 as const } : {}) } : { dim: 1 },
          ),
        },
        { b: "text", text: "左上角那块藏着辣椒，谁最后不得不吃它谁就输", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "bite" || s.loser !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, CH_R * CH_C);
    if (!s.left[i]) bad();
    if (i === 0) {
      s.loser = seat;
      return;
    }
    const r0 = Math.floor(i / CH_C),
      c0 = i % CH_C;
    s.left = s.left.map((v, j) => v && !(Math.floor(j / CH_C) >= r0 && j % CH_C >= c0));
    s.turn = other(seat);
  },
  end: (s) => (s.loser === null ? null : winner("毒巧克力", other(s.loser), null, ["辣椒被吃掉了 🌶️"])),
  bot(s, seat) {
    if (s.loser !== null || s.turn !== seat) return null;
    const rest = s.left.map((v, i) => (v && i > 0 ? i : -1)).filter((i) => i >= 0);
    return ["bite", { i: rest.length ? pick(s, rest) : 0 }];
  },
};

// ---------- 合作数织 ----------
const NG = 5;
interface NGS extends MiniState {
  pic: boolean[];
  fill: boolean[];
  moves: number;
}
const runs = (line: boolean[]) => {
  const out: number[] = [];
  let n = 0;
  for (const v of [...line, false]) {
    if (v) n++;
    else if (n) (out.push(n), (n = 0));
  }
  return out.length ? out : [0];
};
const rowOf = (g: boolean[], r: number) => g.slice(r * NG, r * NG + NG);
const colOf = (g: boolean[], c: number) => Array.from({ length: NG }, (_, r) => g[r * NG + c]);
const ngSolved = (s: NGS) =>
  Array.from({ length: NG }, (_, k) => k).every(
    (k) => runs(rowOf(s.fill, k)).join() === runs(rowOf(s.pic, k)).join() && runs(colOf(s.fill, k)).join() === runs(colOf(s.pic, k)).join(),
  );
export const nonogram: MiniDef<NGS> = {
  id: "m-nonogram",
  init(seed) {
    const s: NGS = { r: seed, pic: [], fill: Array(NG * NG).fill(false), moves: 0 };
    do s.pic = Array.from({ length: NG * NG }, () => rand(s) < 0.55);
    while (s.pic.every((v) => !v));
    return s;
  },
  view(s) {
    const over = ngSolved(s),
      cells: Cell[] = [{}];
    for (let c = 0; c < NG; c++) cells.push({ t: runs(colOf(s.pic, c)).join(" "), bg: "#f6ecd9" });
    for (let r = 0; r < NG; r++) {
      cells.push({ t: runs(rowOf(s.pic, r)).join(" "), bg: "#f6ecd9" });
      for (let c = 0; c < NG; c++) {
        const f = s.fill[r * NG + c];
        cells.push({ ...(f ? { k: "x" as const } : {}), ...(over ? {} : { on: 1 as const }) });
      }
    }
    return {
      status: over ? "画出来了！" : "按数字提示一起涂格子：数字是这一行（列）里连着涂的格数",
      turn: null,
      blocks: [{ b: "grid", cols: NG + 1, cmd: "fill", cells }],
    };
  },
  act(s, _seat, cmd, p) {
    if (cmd !== "fill" || ngSolved(s)) bad();
    const i = idx(p?.i, (NG + 1) * (NG + 1)),
      r = Math.floor(i / (NG + 1)) - 1,
      c = (i % (NG + 1)) - 1;
    if (r < 0 || c < 0) bad();
    s.fill[r * NG + c] = !s.fill[r * NG + c];
    s.moves++;
  },
  end: (s) => (ngSolved(s) ? together("合作数织", `${s.moves} 笔画完`, ["图案是你们一起涂出来的"], { moves: s.moves }) : null),
  bot(s) {
    if (ngSolved(s)) return null;
    const wrong = s.fill.map((v, i) => (v !== s.pic[i] ? i : -1)).filter((i) => i >= 0),
      k = wrong.length && rand(s) < 0.85 ? pick(s, wrong) : Math.floor(rand(s) * NG * NG);
    return ["fill", { i: (Math.floor(k / NG) + 1) * (NG + 1) + (k % NG) + 1 }];
  },
};

// ---------- 拆弹专家 ----------
const WIRES: [string, string][] = [
  ["红", "#ff8a8a"],
  ["蓝", "#7fb8ff"],
  ["黄", "#ffd66b"],
  ["白", "#ffffff"],
  ["黑", "#9e9e9e"],
];
const [RED, BLUE, YELLOW, WHITE, BLACK] = [0, 1, 2, 3, 4];
const BOOK: Record<number, string[]> = {
  3: ["有黄线：剪第一根黄线", "第一根是黑线：剪第三根", "其他情况：剪中间那根"],
  4: ["蓝线有两根或更多：剪第一根蓝线", "没有白线：剪最后一根", "第二根是红线：剪第二根", "其他情况：剪第三根"],
  5: ["红线和蓝线一样多：剪第五根", "最后一根是白线：剪第一根", "有黑线：剪最后一根黑线", "其他情况：剪第二根"],
  6: ["没有红线：剪第四根", "黄线比白线多：剪最后一根黄线", "第一根和最后一根颜色一样：剪第一根", "其他情况：剪第六根"],
};
function answer(w: number[]) {
  const n = (c: number) => w.filter((x) => x === c).length,
    first = (c: number) => w.indexOf(c),
    last = (c: number) => w.lastIndexOf(c);
  switch (w.length) {
    case 3:
      return n(YELLOW) ? first(YELLOW) : w[0] === BLACK ? 2 : 1;
    case 4:
      return n(BLUE) >= 2 ? first(BLUE) : !n(WHITE) ? 3 : w[1] === RED ? 1 : 2;
    case 5:
      return n(RED) === n(BLUE) ? 4 : w[4] === WHITE ? 0 : n(BLACK) ? last(BLACK) : 1;
    default:
      return !n(RED) ? 3 : n(YELLOW) > n(WHITE) ? last(YELLOW) : w[0] === w[5] ? 0 : 5;
  }
}
interface BM extends MiniState {
  wires: number[];
  cut: number[];
  module: number;
  strikes: number;
  log: string[];
}
const BM_N = 3,
  BM_STRIKES = 3;
const bmOver = (s: BM) => s.module >= BM_N || s.strikes >= BM_STRIKES;
function bmDeal(s: BM) {
  const len = 3 + Math.floor(rand(s) * 4);
  s.wires = Array.from({ length: len }, () => Math.floor(rand(s) * WIRES.length));
  s.cut = [];
}
export const bomb: MiniDef<BM> = {
  id: "m-bomb",
  init(seed) {
    const s: BM = { r: seed, wires: [], cut: [], module: 0, strikes: 0, log: [] };
    bmDeal(s);
    return s;
  },
  view(s, seat) {
    const over = bmOver(s),
      defuser = seat === 0;
    const blocks: Block[] = [];
    if (!over && defuser)
      blocks.push({
        b: "grid",
        cols: 1,
        cmd: "cut",
        title: `第 ${s.module + 1}/${BM_N} 个炸弹，${s.wires.length} 根线（从上往下数）`,
        cells: s.wires.map((c, i): Cell => ({
          t: `${i + 1}. ${WIRES[c][0]}线${s.cut.includes(i) ? " ✂️" : ""}`,
          bg: WIRES[c][1],
          ...(s.cut.includes(i) ? { dim: 1 as const } : { on: 1 as const }),
        })),
      });
    if (!over && !defuser)
      for (const n of [3, 4, 5, 6]) blocks.push({ b: "log", title: `${n} 根线（从上往下，按顺序看，第一条符合的就照做）`, lines: BOOK[n] });
    blocks.push({ b: "log", lines: s.log.slice(-3).reverse() });
    return {
      status: over
        ? s.module >= BM_N
          ? "三个炸弹都拆掉了！"
          : "💥 炸了"
        : defuser
          ? "你看得到线，但不知道该剪哪根。把线的颜色告诉 TA"
          : "你手里有拆弹手册，但看不到炸弹。问清楚有几根线、什么颜色",
      turn: null,
      score: [s.module, s.strikes],
      scoreLabel: `拆掉的炸弹 / 剪错（剪错 ${BM_STRIKES} 次就炸）`,
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "cut" || bmOver(s)) bad();
    if (seat !== 0) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, s.wires.length);
    if (s.cut.includes(i)) bad();
    s.cut.push(i);
    if (i === answer(s.wires)) {
      s.log.push(`第 ${s.module + 1} 个炸弹拆掉了`);
      s.module++;
      if (s.module < BM_N) bmDeal(s);
    } else {
      s.strikes++;
      s.log.push(`剪错了第 ${i + 1} 根，滴滴滴…`);
    }
  },
  end: (s) =>
    bmOver(s)
      ? together("拆弹专家", s.module >= BM_N ? "成功拆弹" : `拆了 ${s.module} 个后爆炸`, [`剪错 ${s.strikes} 次`], {
          defused: s.module,
        })
      : null,
  bot(s, seat) {
    if (bmOver(s) || seat !== 0) return null;
    const right = answer(s.wires),
      wrong = s.wires.map((_, i) => i).filter((i) => i !== right && !s.cut.includes(i));
    return ["cut", { i: rand(s) < 0.75 || !wrong.length ? right : pick(s, wrong) }];
  },
};
export { answer as bombAnswer };
