import type { Seat } from "../../protocol";
import {
  bad,
  idx,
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

// ---------- 翻牌配对 ----------
const FACES = ["🍓", "🌙", "🧸", "🎈", "🍰", "🌷", "🐱", "☕", "🎵", "⭐", "🍑", "🐶"];
interface MM extends MiniState {
  cards: string[];
  owner: number[];
  open: number[];
  turn: Seat;
  combo: number;
}
const mmScore = (s: MM) =>
  [0, 1].map((p) => s.owner.filter((v) => v === p).length / 2) as [number, number];
const mmDone = (s: MM) => s.owner.every((v) => v >= 0);
export const memory: MiniDef<MM> = {
  id: "m-memory",
  init(seed) {
    const s: MM = { r: seed, cards: [], owner: [], open: [], turn: 0, combo: 0 };
    const faces = shuffle(s, FACES).slice(0, 10);
    s.cards = shuffle(s, [...faces, ...faces]);
    s.owner = Array(20).fill(-1);
    s.turn = (seed % 2) as Seat;
    return s;
  },
  view(s, seat) {
    const can = !mmDone(s) && s.turn === seat;
    const pending = s.open.length === 2;
    return {
      status: mmDone(s)
        ? "全部配对完成"
        : pending
          ? s.turn === seat
            ? "没配上，记住它们，点任意一张继续"
            : "没配上，等 TA 继续"
          : turnText(seat, s.turn),
      turn: mmDone(s) ? null : s.turn,
      score: mmScore(s),
      scoreLabel: "配对",
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "flip",
          shape: "card",
          cells: s.cards.map((face, i): Cell => {
            const shown = s.owner[i] >= 0 || s.open.includes(i);
            return {
              ...(shown ? { t: face } : { t: "?", k: "w" }),
              ...(s.owner[i] === 0
                ? { k: "a" }
                : s.owner[i] === 1
                  ? { k: "b" }
                  : {}),
              ...(s.open.includes(i) ? { hl: 1 as const } : {}),
              ...(can && s.owner[i] < 0 && (pending || !s.open.includes(i))
                ? { on: 1 as const }
                : {}),
            };
          }),
        },
        {
          b: "text",
          text: "每次翻两张，一样就归你并再翻一次；不一样就换 TA",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "flip" || mmDone(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, 20);
    if (s.owner[i] >= 0) bad();
    if (s.open.length === 2) s.open = [];
    if (s.open.includes(i)) bad();
    s.open.push(i);
    if (s.open.length < 2) return;
    const [a, b] = s.open;
    if (s.cards[a] === s.cards[b]) {
      s.owner[a] = s.owner[b] = seat;
      s.open = [];
      s.combo++;
    } else {
      // The mismatched pair stays face up until the next flip.
      s.turn = other(seat);
      s.combo = 0;
    }
  },
  end(s) {
    if (!mmDone(s)) return null;
    const [a, b] = mmScore(s);
    return winner("翻牌配对", a === b ? null : a > b ? 0 : 1, [a, b]);
  },
  bot(s, seat) {
    if (mmDone(s) || s.turn !== seat) return null;
    const free = s.owner
      .map((v, i) => (v < 0 && (s.open.length === 2 || !s.open.includes(i)) ? i : -1))
      .filter((i) => i >= 0);
    return ["flip", { i: pick(s, free) }];
  },
};

// ---------- 播种棋 (Kalah) ----------
interface KL extends MiniState {
  pits: number[]; // 0-5 seat0, 6 store0, 7-12 seat1, 13 store1
  turn: Seat;
  over: boolean;
  note: string;
}
const STORE = [6, 13];
// grid 8 x 2: top row store1 + pits 12..7, bottom row pits 0..5 + store0
const KL_MAP = [13, 12, 11, 10, 9, 8, 7, -1, -1, 0, 1, 2, 3, 4, 5, 6];
const pitsOf = (seat: Seat) => (seat === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);
export const kalah: MiniDef<KL> = {
  id: "m-kalah",
  init: (seed) => ({
    r: seed,
    pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
    turn: (seed % 2) as Seat,
    over: false,
    note: "",
  }),
  view(s, seat) {
    const can = !s.over && s.turn === seat;
    return {
      status: s.over ? "种子都收进仓里了" : turnText(seat, s.turn),
      turn: s.over ? null : s.turn,
      score: [s.pits[6], s.pits[13]],
      scoreLabel: "仓里的种子",
      blocks: [
        ...(s.note ? [{ b: "text" as const, text: s.note, size: "small" as const }] : []),
        {
          b: "grid",
          cols: 8,
          cmd: "sow",
          shape: "round",
          cells: KL_MAP.map((pit): Cell => {
            if (pit < 0) return {};
            const n = s.pits[pit],
              owner: Seat = pit < 7 ? 0 : 1;
            return {
              t: String(n),
              k: STORE.includes(pit) ? (owner === 0 ? "a" : "b") : "w",
              ...(pitsOf(seat).includes(pit) ? { bg: seat === 0 ? "#ffe3ea" : "#e2efff" } : {}),
              ...(can && pitsOf(seat).includes(pit) && n > 0 ? { on: 1 as const } : {}),
            };
          }),
        },
        {
          b: "text",
          text: "上排是玩家 2 的坑，下排是玩家 1 的坑；逆时针播种，最后一颗落进自己仓里再走一次",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "sow" || s.over) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const pit = KL_MAP[idx(p?.i, 16)];
    if (!pitsOf(seat).includes(pit) || !s.pits[pit]) bad();
    let n = s.pits[pit],
      at = pit;
    s.pits[pit] = 0;
    while (n) {
      at = (at + 1) % 14;
      if (at === STORE[other(seat)]) continue;
      s.pits[at]++;
      n--;
    }
    s.note = "";
    const mine = pitsOf(seat);
    if (mine.includes(at) && s.pits[at] === 1 && s.pits[12 - at] > 0) {
      s.pits[STORE[seat]] += s.pits[12 - at] + 1;
      s.note = `玩家 ${seat + 1} 吃掉了对面 ${s.pits[12 - at]} 颗种子`;
      s.pits[12 - at] = 0;
      s.pits[at] = 0;
    }
    const empty = (q: Seat) => pitsOf(q).every((i) => s.pits[i] === 0);
    if (empty(0) || empty(1)) {
      for (const q of [0, 1] as Seat[])
        for (const i of pitsOf(q)) {
          s.pits[STORE[q]] += s.pits[i];
          s.pits[i] = 0;
        }
      s.over = true;
      return;
    }
    if (at === STORE[seat]) s.note = `玩家 ${seat + 1} 落进自己仓里，再走一次`;
    else s.turn = other(seat);
  },
  end(s) {
    if (!s.over) return null;
    const a = s.pits[6],
      b = s.pits[13];
    return winner("播种棋", a === b ? null : a > b ? 0 : 1, [a, b]);
  },
  bot(s, seat) {
    if (s.over || s.turn !== seat) return null;
    const ok = KL_MAP.map((pit, i) =>
      pit >= 0 && pitsOf(seat).includes(pit) && s.pits[pit] > 0 ? i : -1,
    ).filter((i) => i >= 0);
    return ["sow", { i: pick(s, ok) }];
  },
};

// ---------- 抢数字 ----------
interface TH extends MiniState {
  count: number;
  goal: number;
  step: number;
  turn: Seat;
  said: string[];
  last: Seat | null;
}
export const race: MiniDef<TH> = {
  id: "m-race",
  init(seed) {
    const s: TH = { r: seed, count: 0, goal: 30, step: 3, turn: 0, said: [], last: null };
    s.goal = 20 + Math.floor(rand(s) * 12);
    s.step = 2 + Math.floor(rand(s) * 3);
    s.turn = (seed % 2) as Seat;
    return s;
  },
  view(s, seat) {
    const over = s.count >= s.goal,
      can = !over && s.turn === seat;
    return {
      status: over ? `${s.goal} 被抢到了` : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "text",
          text: `从 1 开始轮流报数，每次报 1 到 ${s.step} 个，谁报出 ${s.goal} 谁赢`,
        },
        { b: "text", text: `现在：${s.count}`, size: "big" },
        {
          b: "choices",
          cmd: "say",
          items: [...Array(s.step).keys()].map((k) => ({
            t: [...Array(k + 1).keys()].map((j) => s.count + j + 1).filter((n) => n <= s.goal).join("、"),
            v: k + 1,
            on: can && s.count + k + 1 <= s.goal,
          })),
        },
        { b: "log", lines: s.said.slice(-6) },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "say" || s.count >= s.goal) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const k = idx(Number(p?.v) - 1, s.step) + 1;
    if (s.count + k > s.goal) bad();
    const nums = [...Array(k).keys()].map((j) => s.count + j + 1);
    s.count += k;
    s.said.push(`玩家 ${seat + 1}：${nums.join("、")}`);
    s.last = seat;
    s.turn = other(seat);
  },
  end: (s) =>
    s.count >= s.goal && s.last !== null
      ? winner("抢数字", s.last, null, [`这一盘的目标是 ${s.goal}，每次最多 ${s.step} 个`])
      : null,
  bot: (s, seat) =>
    s.count >= s.goal || s.turn !== seat
      ? null
      : ["say", { v: 1 + Math.floor(rand(s) * Math.min(s.step, s.goal - s.count)) }],
};

// ---------- 海底寻宝 (battleship) ----------
const SEA = 6;
interface BS extends MiniState {
  ships: [number[][], number[][]];
  shots: [number[], number[]]; // shots fired by each seat at the other sea
  ready: [boolean, boolean];
  turn: Seat;
  note: string;
}
function layout(s: { r: number }) {
  for (;;) {
    const used = new Set<number>(),
      out: number[][] = [];
    let ok = true;
    for (const len of [3, 2, 2, 1]) {
      let placed = false;
      for (let tries = 0; tries < 50 && !placed; tries++) {
        const across = rand(s) < 0.5,
          r = Math.floor(rand(s) * (across ? SEA : SEA - len + 1)),
          c = Math.floor(rand(s) * (across ? SEA - len + 1 : SEA)),
          cells = [...Array(len).keys()].map((k) =>
            across ? r * SEA + c + k : (r + k) * SEA + c,
          );
        if (cells.some((x) => used.has(x))) continue;
        cells.forEach((x) => used.add(x));
        out.push(cells);
        placed = true;
      }
      if (!placed) ok = false;
    }
    if (ok) return out;
  }
}
const sunk = (ship: number[], shots: number[]) => ship.every((x) => shots.includes(x));
const bsWinner = (s: BS) =>
  ([0, 1] as Seat[]).find((p) => s.ships[other(p)].every((sh) => sunk(sh, s.shots[p])));
export const treasure: MiniDef<BS> = {
  id: "m-treasure",
  init(seed) {
    const s: BS = {
      r: seed,
      ships: [[], []],
      shots: [[], []],
      ready: [false, false],
      turn: (seed % 2) as Seat,
      note: "",
    };
    s.ships = [layout(s), layout(s)];
    return s;
  },
  view(s, seat) {
    const won = bsWinner(s),
      setup = !s.ready.every(Boolean),
      mine = s.ships[seat].flat(),
      theirs = s.ships[other(seat)],
      can = !setup && won === undefined && s.turn === seat;
    const sea = (shots: number[], ships: number[][], showShips: boolean, click: boolean): Cell[] =>
      [...Array(SEA * SEA).keys()].map((i) => {
        const hit = ships.flat().includes(i),
          shot = shots.includes(i),
          gone = ships.find((sh) => sh.includes(i) && sunk(sh, shots));
        return {
          bg: "#d8ecf7",
          ...(shot ? (hit ? { t: gone ? "💎" : "✨", k: "c" as const } : { t: "·" }) : {}),
          ...(!shot && showShips && hit ? { k: "w" as const, t: "📦" } : {}),
          ...(click && !shot ? { on: 1 as const } : {}),
        };
      });
    return {
      status: setup
        ? s.ready[seat]
          ? "等 TA 摆好宝箱"
          : "看看你的宝箱位置，可以重新摆，满意了就点准备好了"
        : won !== undefined
          ? "宝箱都找到了"
          : turnText(seat, s.turn),
      turn: setup || won !== undefined ? null : s.turn,
      score: [0, 1].map((p) => s.ships[other(p as Seat)].filter((sh) => sunk(sh, s.shots[p])).length) as [number, number],
      scoreLabel: "挖到的宝箱",
      blocks: [
        ...(setup && !s.ready[seat]
          ? [
              {
                b: "buttons" as const,
                items: [
                  { t: "换一种摆法", cmd: "shuffle" },
                  { t: "准备好了", cmd: "ready" },
                ],
              },
            ]
          : []),
        ...(s.note ? [{ b: "text" as const, text: s.note, size: "small" as const }] : []),
        ...(!setup
          ? [
              {
                b: "grid" as const,
                title: "TA 的海底：点一格去挖",
                cols: SEA,
                cmd: "dig",
                cells: sea(s.shots[seat], theirs, won !== undefined, can),
              },
            ]
          : []),
        {
          b: "grid",
          title: "你的海底",
          cols: SEA,
          cmd: "none",
          cells: sea(s.shots[other(seat)], s.ships[seat], true, false).map((c, i) =>
            mine.includes(i) && !c.t ? { ...c, t: "📦", k: "w" } : c,
          ),
        },
        {
          b: "text",
          text: "四个宝箱分别占 3、2、2、1 格。挖中了可以接着挖，挖空就换 TA",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    const setup = !s.ready.every(Boolean);
    if (cmd === "shuffle") {
      if (!setup || s.ready[seat]) bad();
      s.ships[seat] = layout(s);
      return;
    }
    if (cmd === "ready") {
      if (!setup || s.ready[seat]) bad();
      s.ready[seat] = true;
      return;
    }
    if (cmd !== "dig" || setup || bsWinner(s) !== undefined) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, SEA * SEA);
    if (s.shots[seat].includes(i)) bad();
    s.shots[seat].push(i);
    const ship = s.ships[other(seat)].find((sh) => sh.includes(i));
    if (!ship) {
      s.note = `玩家 ${seat + 1} 挖空了`;
      s.turn = other(seat);
    } else
      s.note = sunk(ship, s.shots[seat])
        ? `玩家 ${seat + 1} 挖出了一整个宝箱！`
        : `玩家 ${seat + 1} 挖到了宝箱的一角`;
  },
  end(s) {
    const w = bsWinner(s);
    if (w === undefined) return null;
    return winner("海底寻宝", w, null, [`玩家 ${w + 1} 一共挖了 ${s.shots[w].length} 次`]);
  },
  bot(s, seat) {
    if (!s.ready[seat]) return [rand(s) < 0.2 ? "shuffle" : "ready", {}];
    if (!s.ready.every(Boolean) || bsWinner(s) !== undefined || s.turn !== seat) return null;
    const free = [...Array(SEA * SEA).keys()].filter((i) => !s.shots[seat].includes(i));
    return ["dig", { i: pick(s, free) }];
  },
};
