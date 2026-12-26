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
const DECKS = [
  { name: "野餐日", faces: ["🍓", "🥐", "🥝", "🍕", "🍰", "🍒", "🥨", "☕", "🍇", "🍉", "🍑", "🥥"] },
  { name: "海底漫游", faces: ["🐬", "🐳", "🦀", "🐙", "🐠", "🦈", "🐟", "🐚", "🦐", "🐡", "🐢", "🪸"] },
  {
    name: "森林来信",
    faces: ["棕熊", "大熊猫", "白兔", "赤狐", "松鼠", "考拉", "蜜蜂", "青蛙", "蝴蝶", "瓢虫", "大象", "老虎"],
  },
];
interface MM extends MiniState {
  swaps?: boolean[];
  swapped?: number[];
  lens: [boolean, boolean];
  peek: number;
  history: number[];
  theme: string;
  cards: string[];
  owner: number[];
  open: number[];
  turn: Seat;
  combo: number;
  turns: number;
}
const mmScore = (s: MM) => [0, 1].map((p) => s.owner.filter((v) => v === p).length / 2) as [number, number];
const mmDone = (s: MM) => s.owner.every((v) => v >= 0);
export const memory: MiniDef<MM> = {
  id: "m-memory",
  init(seed) {
    const deck = DECKS[seed % DECKS.length];
    const s: MM = {
      r: seed,
      lens: [true, true],
      peek: -1,
      history: [],
      theme: deck.name,
      cards: [],
      owner: [],
      open: [],
      turn: 0,
      combo: 0,
      turns: 0,
    };
    const faces = shuffle(s, deck.faces).slice(0, 10);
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
      scoreLabel: s.theme,
      memory: {
        swaps: s.swaps ?? [true, true],
        swapped: s.swapped ?? [],
        combo: s.combo,
        turns: s.turns,
        lens: s.lens,
        glimpse: can && s.peek >= 0 ? { i: s.peek, value: s.cards[s.peek] } : null,
      },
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
              ...(s.owner[i] === 0 ? { k: "a" } : s.owner[i] === 1 ? { k: "b" } : {}),
              ...(s.open.includes(i) ? { hl: 1 as const } : {}),
              ...(can && s.owner[i] < 0 && (pending || !s.open.includes(i)) ? { on: 1 as const } : {}),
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
    if ((cmd !== "flip" && cmd !== "peek" && cmd !== "swap") || mmDone(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, 20);
    if (s.owner[i] >= 0) bad();
    if (cmd === "swap") {
      if (!Number.isInteger(p?.i) || !Number.isInteger(p?.j)) bad();
      const j = idx(p?.j, 20);
      if (i === j || s.open.includes(i) || s.open.includes(j) || s.owner[j] >= 0 || s.swaps?.[seat] === false)
        bad();
      (s.swaps ??= [true, true])[seat] = false;
      [s.cards[i], s.cards[j]] = [s.cards[j], s.cards[i]];
      // Public card positions move. Preserve private glimpses without exposing either face.
      const move = (k: number) => (k === i ? j : k === j ? i : k);
      s.history = s.history.map(move);
      s.peek = move(s.peek);
      s.swapped = [i, j];
      return;
    }
    if (cmd === "peek") {
      if (!s.lens[seat] || s.open.includes(i)) bad();
      s.lens[seat] = false;
      s.peek = i;
      return;
    }
    if (s.open.length === 2) s.open = [];
    if (s.open.includes(i)) bad();
    s.open.push(i);
    s.history = [...s.history.filter((j) => j !== i), i].slice(-8);
    if (s.open.length < 2) return;
    s.turns++;
    s.peek = -1;
    const [a, b] = s.open;
    if (s.cards[a] === s.cards[b]) {
      s.owner[a] = s.owner[b] = seat;
      s.open = [];
      s.combo++;
      if ([8, 16].includes(s.owner.filter((v) => v >= 0).length)) {
        s.lens = [true, true];
        s.swaps = [true, true];
      }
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
    // Remember the last eight public flips. No unseen cards are read.
    const seen = s.history.filter((i) => free.includes(i));
    const pair = seen.find((i) =>
      s.open.length === 1
        ? s.cards[i] === s.cards[s.open[0]]
        : seen.some((j) => i !== j && s.cards[i] === s.cards[j]),
    );
    const unknown = free.filter((i) => !seen.includes(i));
    return ["flip", { i: pair ?? pick(s, unknown.length ? unknown : free) }];
  },
};

// ---------- 播种棋 (Kalah) ----------
interface KL extends MiniState {
  roots?: boolean[];
  winds: [boolean, boolean];
  path: number[];
  home: number;
  pits: number[]; // 0-5 seat0, 6 store0, 7-12 seat1, 13 store1
  turn: Seat;
  over: boolean;
  note: string;
}
const STORE = [6, 13];
// grid 8 x 2: top row store1 + pits 12..7, bottom row pits 0..5 + store0
const KL_MAP = [13, 12, 11, 10, 9, 8, 7, -1, -1, 0, 1, 2, 3, 4, 5, 6];
const pitsOf = (seat: Seat) => (seat === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);
// Preview and commit intentionally use the same sow, steal and end-game sweep.
function sow(s: KL, seat: Seat, pit: number, reverse = false, retain = false) {
  const before = s.pits[6] + s.pits[13];
  const path: number[] = [];
  s.path = path;
  s.home = KL_MAP.indexOf(pit);
  s.winds = [...s.winds];
  if (reverse) s.winds[seat] = false;
  let n = s.pits[pit],
    at = pit;
  s.pits[pit] = retain ? 1 : 0;
  if (retain) {
    s.roots = [...(s.roots ?? [true, true])];
    s.roots[seat] = false;
    n--;
  }
  while (n) {
    at = (at + (reverse ? 13 : 1)) % 14;
    if (at === STORE[other(seat)]) continue;
    path.push(KL_MAP.indexOf(at));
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
  if ([16, 32].some((stage) => before < stage && s.pits[6] + s.pits[13] >= stage)) {
    s.winds = [true, true];
    s.roots = [true, true];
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
}
export const kalah: MiniDef<KL> = {
  id: "m-kalah",
  init: (seed) => ({
    r: seed,
    pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
    winds: [true, true],
    path: [],
    home: -1,
    turn: (seed % 2) as Seat,
    over: false,
    note: "",
  }),
  view(s, seat) {
    const can = !s.over && s.turn === seat;
    const trials = (reverse: boolean, retain = false) =>
      can
        ? KL_MAP.map((pit) => {
            if (!pitsOf(seat).includes(pit) || s.pits[pit] <= (retain ? 1 : 0)) return null;
            const trial = { ...s, pits: [...s.pits] };
            sow(trial, seat, pit, reverse, retain);
            return {
              path: trial.path,
              counts: KL_MAP.map((p) => trial.pits[p] ?? 0),
              gain: trial.pits[STORE[seat]] - s.pits[STORE[seat]],
              again: !trial.over && trial.turn === seat,
              final: trial.over,
            };
          })
        : [];
    const forward = trials(false);
    return {
      status: s.over ? "种子都收进仓里了" : turnText(seat, s.turn),
      turn: s.over ? null : s.turn,
      score: [s.pits[6], s.pits[13]],
      scoreLabel: "仓里的种子",
      sowing: forward.map((x) => x && { counts: x.counts, gain: x.gain, again: x.again, final: x.final }),
      grove: {
        forward,
        roots: s.roots ?? [true, true],
        retain: s.roots?.[seat] === false ? [] : trials(false, true),
        winds: s.winds,
        back: s.winds[seat] ? trials(true) : [],
        path: s.path,
        home: s.home,
        note: s.note,
      },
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
    const reverse = p?.reverse === true;
    if (reverse && !s.winds[seat]) bad();
    const retain = p?.retain === true;
    if (retain && (reverse || s.pits[pit] < 2 || s.roots?.[seat] === false)) bad();
    sow(s, seat, pit, reverse, retain);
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
    const choices = ok.flatMap((i) =>
      (s.winds[seat] ? [false, true] : [false]).map((reverse) => {
        const trial = { ...s, pits: [...s.pits] };
        sow(trial, seat, KL_MAP[i], reverse);
        const score =
          trial.pits[STORE[seat]] -
          s.pits[STORE[seat]] +
          (!trial.over && trial.turn === seat ? 2 : 0) -
          (reverse ? 1.5 : 0);
        return { i, reverse, score };
      }),
    );
    const { i, reverse } = shuffle(s, choices).sort((a, b) => b.score - a.score)[0];
    return ["sow", { i, reverse }];
  },
};

// ---------- 海底寻宝 (battleship) ----------
const SEA = 6;
interface BS extends MiniState {
  probes?: boolean[];
  planted: [number, number];
  sweep: [number[], number[]];
  charge: [number, number];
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
          cells = [...Array(len).keys()].map((k) => (across ? r * SEA + c + k : (r + k) * SEA + c));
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
function scanArea(i: number, narrow: boolean) {
  return Array.from({ length: 36 }, (_, j) => j).filter((j) => {
    const dy = Math.abs(Math.floor(i / 6) - Math.floor(j / 6)),
      dx = Math.abs((i % 6) - (j % 6));
    return narrow ? dx + dy <= 1 : Math.max(dx, dy) <= 1;
  });
}
function deepDive(s: BS, seat: Seat) {
  const foe = other(seat),
    shots = s.shots[seat],
    scan = s.sweep[seat],
    found = s.ships[foe].filter((ship) => sunk(ship, shots)).length;
  const signals = [...s.ships[foe].flat(), s.planted[foe]];
  return {
    probes: s.probes?.[seat] !== false,
    decoy: s.planted[seat],
    found,
    narrow: found >= 2,
    charges: s.charge[seat],
    scan,
    count: scan.filter((i) => !shots.includes(i) && signals.includes(i)).length,
    busted: shots.includes(s.planted[foe]) ? s.planted[foe] : -1,
  };
}
export const treasure: MiniDef<BS> = {
  id: "m-treasure",
  init(seed) {
    const s: BS = {
      r: seed,
      ships: [[], []],
      planted: [-1, -1],
      sweep: [[], []],
      charge: [3, 3],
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
      treasureTrip: deepDive(s, seat),
      status: setup
        ? s.ready[seat]
          ? "等 TA 摆好宝箱"
          : "藏好宝箱，也能在空位放一枚假信标"
        : won !== undefined
          ? "宝箱都找到了"
          : turnText(seat, s.turn),
      turn: setup || won !== undefined ? null : s.turn,
      score: [0, 1].map((p) => s.ships[other(p as Seat)].filter((sh) => sunk(sh, s.shots[p])).length) as [
        number,
        number,
      ],
      scoreLabel: "挖到的宝箱",
      // Only the owner gets their original layout, and only during setup.
      layout: setup && !s.ready[seat] ? s.ships[seat].map((ship) => ship.slice()) : undefined,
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
    if (cmd === "arrange") {
      if (
        !setup ||
        s.ready[seat] ||
        typeof p?.down !== "boolean" ||
        !Number.isInteger(p.ship) ||
        !Number.isInteger(p.i)
      )
        bad();
      const fleet = s.ships[seat],
        ship = idx(p.ship, fleet.length),
        i = idx(p.i, SEA * SEA);
      const next = fleet[ship].map((_, k) => i + k * (p.down ? SEA : 1));
      if (
        next.some(
          (j) =>
            j >= SEA * SEA ||
            (!p.down && Math.floor(j / SEA) !== Math.floor(i / SEA)) ||
            fleet.some((cells, n) => n !== ship && cells.includes(j)),
        )
      )
        bad();
      fleet[ship] = next;
      if (next.includes(s.planted[seat])) s.planted[seat] = -1;
      return;
    }
    if (cmd === "shuffle") {
      if (!setup || s.ready[seat]) bad();
      s.ships[seat] = layout(s);
      s.planted[seat] = -1;
      return;
    }
    if (cmd === "ready") {
      if (!setup || s.ready[seat]) bad();
      s.ready[seat] = true;
      return;
    }
    if (cmd === "decoy") {
      if (!setup || s.ready[seat] || !Number.isInteger(p?.i)) bad();
      const i = idx(p.i, 36);
      if (s.ships[seat].flat().includes(i)) bad();
      s.planted[seat] = s.planted[seat] === i ? -1 : i;
      return;
    }
    if (cmd === "sonar") {
      if (setup || bsWinner(s) !== undefined || !Number.isInteger(p?.i) || s.charge[seat] < 3) bad();
      if (seat !== s.turn) bad("NOT_YOUR_TURN");
      const i = idx(p.i, 36);
      if (s.shots[seat].includes(i)) bad();
      const narrow = s.ships[other(seat)].filter((ship) => sunk(ship, s.shots[seat])).length >= 2;
      s.sweep[seat] = scanArea(i, narrow);
      s.charge[seat] = 0;
      return;
    }
    if (cmd !== "dig" || setup || bsWinner(s) !== undefined) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, SEA * SEA);
    if (s.shots[seat].includes(i)) bad();
    if (p?.extra !== undefined) {
      if (!Number.isInteger(p.i) || !Number.isInteger(p.extra)) bad();
      const j = idx(p.extra, 36);
      if (
        s.probes?.[seat] === false ||
        s.shots[seat].includes(j) ||
        Math.abs((j % 6) - (i % 6)) + Math.abs(Math.floor(j / 6) - Math.floor(i / 6)) !== 1
      )
        bad();
      (s.probes ??= [true, true])[seat] = false;
      const hits = [i, j].filter((k) => s.ships[other(seat)].flat().includes(k)).length;
      s.shots[seat].push(i, j);
      s.note = "玩家 " + (seat + 1) + " 双钩命中 " + hits + " 格" + (hits === 2 ? "，继续挖" : "，换手");
      if (hits < 2) {
        s.charge[seat] = Math.min(3, s.charge[seat] + 2 - hits);
        s.turn = other(seat);
      }
      return;
    }
    s.shots[seat].push(i);
    const ship = s.ships[other(seat)].find((sh) => sh.includes(i));
    if (!ship) {
      s.charge[seat] = Math.min(3, s.charge[seat] + 1);
      s.note = i === s.planted[other(seat)] ? `玩家 ${seat + 1} 碰到假信标` : `玩家 ${seat + 1} 挖空了`;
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
