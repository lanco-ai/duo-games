// Batch 11: games with a canvas or layered board of their own ("arena"
// blocks). The rules here stay the referee; the screen draws the motion.
import type { Seat } from "../../protocol";
import { bad, idx, other, pick, rand, shuffle, winner, type MiniDef, type MiniState } from "../kit";

const who = (seat: Seat) => (seat === 0 ? "玩家 1" : "玩家 2");
const lead = (score: number[]) => (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ---------- 叠叠高 ----------
// A shared tower seen from above at an angle. Each new slab slides back
// and forth along one axis; whoever drops it so it misses the tower loses.
export const ST_BASE = 100,
  ST_RANGE = 130,
  ST_PERFECT = 3,
  ST_MAX = 60;
export interface Slab {
  x: number;
  z: number;
  w: number;
  d: number;
  by: number;
}
interface ST extends MiniState {
  assists: [boolean,boolean];
  slabs: Slab[];
  turn: Seat;
  since: number | null;
  fresh: boolean;
  loser: Seat | null;
  score: [number, number];
  last: string;
}
export const stPeriod = (n: number) => Math.max(1000, 2200 - 30 * n);
/** Where the sliding slab is, t ms after it started, relative to the top. */
export function stOffset(n: number, t: number) {
  const per = stPeriod(n),
    ph = (((t % per) + per) % per) / per;
  return ph < 0.5 ? -ST_RANGE + 4 * ST_RANGE * ph : 3 * ST_RANGE - 4 * ST_RANGE * ph;
}
const stOver = (s: ST) => s.loser !== null || s.slabs.length > ST_MAX;
export const stack: MiniDef<ST> = {
  id: "m-stack",
  clock: ["since"],
  init(seed) {
    return {
      r: seed,
      assists: [true,true],
      slabs: [{ x: 0, z: 0, w: ST_BASE, d: ST_BASE, by: -1 }],
      turn: (seed % 2) as Seat,
      since: null,
      fresh: true,
      loser: null,
      score: [0, 0],
      last: "",
    };
  },
  view(s, seat) {
    const over = stOver(s),
      mine = !over && s.turn === seat;
    return {
      status: over
        ? s.loser === null
          ? "塔叠到顶了！"
          : s.loser === seat
            ? "你这块没叠上…"
            : "TA 这块没叠上！"
        : mine
          ? "看准了点「放下」，和下面那层对得越齐越好"
          : "TA 在放，看着它…",
      turn: over ? null : s.turn,
      score: s.score,
      scoreLabel: "叠上的层数（对齐 +2）",
      blocks: [
        {
          b: "arena",
          kind: "stack",
          cmds: ["drop"],
          data: {
            n: s.slabs.length, assist:s.assists[seat],
            slabs: s.slabs.slice(-16),
            turn: s.turn,
            since: s.since,
            live: !over && s.since !== null,
            mine,
            over,
          },
        },
        ...(s.last ? [{ b: "text" as const, text: s.last, size: "small" as const }] : []),
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (stOver(s) || cmd !== "drop" || s.since === null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const es = now - (s.since as number);
    if (es < -300) bad();
    // The screen says how long it watched the slab move; trust it within
    // the time a message takes to arrive.
    const t = Math.max(0, clamp(Number(p?.t) || 0, es - 700, es + 100));
    const n = s.slabs.length,
      top = s.slabs[n - 1],
      ax = n % 2,
      raw = stOffset(n, t),
      off=p?.steady===true&&s.assists[seat]?raw*.45:raw,
      size = ax === 0 ? top.w : top.d;
    if(p?.steady===true){
      if(!s.assists[seat]) bad();
      s.assists[seat]=false;
    }
    let slab: Slab;
    if (Math.abs(off) <= ST_PERFECT) {
      const grow = Math.min(ST_BASE, size + 4);
      slab = ax === 0 ? { ...top, w: grow, by: seat } : { ...top, d: grow, by: seat };
      s.score[seat] += 2;
      s.last = `${who(seat)}对得正好！`;
    } else if (Math.abs(off) >= size) {
      s.loser = seat;
      s.last = `${who(seat)}放偏了，塔停在 ${n - 1} 层`;
      return;
    } else {
      const left = Math.abs(off),
        cut = size - left;
      slab =
        ax === 0
          ? { ...top, x: top.x + Math.max(0, off), w: cut, by: seat }
          : { ...top, z: top.z + Math.max(0, off), d: cut, by: seat };
      s.score[seat]++;
      s.last = `${who(seat)}切掉了 ${Math.round(left)}，还剩 ${Math.round(cut)}`;
    }
    s.slabs.push(slab);
    s.turn = other(seat);
    s.since = now;
    s.fresh = true;
  },
  tick(s, now) {
    if (stOver(s)) return false;
    if (s.since === null) {
      s.since = now;
      return true;
    }
    if (s.fresh && now - s.since >= 500) {
      s.fresh = false;
      return true;
    }
    return false;
  },
  end: (s) =>
    stOver(s)
      ? winner("叠叠高", s.loser === null ? lead(s.score) : other(s.loser), s.score, [`塔高 ${s.slabs.length - 1} 层`])
      : null,
  bot(s, seat) {
    if (stOver(s) || s.fresh || s.since === null || s.turn !== seat) return null;
    const per = stPeriod(s.slabs.length);
    return ["drop", { t: per / 4 + (rand(s) - 0.5) * per * 0.3 }];
  },
};

// ---------- 合成大西瓜·对战 ----------
// Each phone runs its own jar of fruit with real physics; the rules keep
// the score and pass fruit across when someone makes a big one.
export const MELON_TIME = 120_000;
export const FRUITS = ["🍒", "🍓", "🍇", "🍊", "🥝", "🍅", "🍑", "🍍", "🥥", "🍈", "🍉"];
export const BLADE_COST = 5;
export const MAX_CUT = 4;
export const cutReward = (hits: number) => ({ points: hits * (hits + 1) / 2, attack: Math.max(0, hits - 2) });
export const MELON_POINTS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 100];
interface ML extends MiniState {
  ready: boolean;
  start: number | null;
  score: [number, number];
  junk: [number, number];
  top: [number, number];
  charge: [number, number];
  cuts: [number, number];
  best: [number, number];
  out: Seat | null;
  done: boolean;
  last: string;
}
const mlOver = (s: ML) => s.out !== null || s.done;
export const melon: MiniDef<ML> = {
  id: "m-melon",
  clock: ["start"],
  init: (seed) => ({ r: seed, ready: false, start: null, score: [0, 0], junk: [0, 0], top: [0, 0],
    charge: [BLADE_COST, BLADE_COST], cuts: [0, 0], best: [0, 0], out: null, done: false, last: "" }),
  view(s, seat) {
    const over = mlOver(s);
    return {
      status: over
        ? s.out !== null
          ? s.out === seat
            ? "你的罐子满出来了"
            : "TA 的罐子满出来了！"
          : "时间到"
        : !s.ready
          ? "准备…"
          : "同类合成 · 连切 3 个送果给 TA",
      turn: null,
      score: s.score,
      scoreLabel: "两分钟比分数",
      blocks: [
        {
          b: "arena",
          kind: "melon",
          cmds: ["merge", "slice", "over"],
          data: { seed: s.r, charge: s.charge[seat], cuts: s.cuts[seat],
            start: s.start, live: !over && s.ready, junk: s.junk[seat], top: s.top[other(seat)], dur: MELON_TIME, over },
        },
        ...(s.last ? [{ b: "text" as const, text: s.last, size: "small" as const }] : []),
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (mlOver(s) || s.start === null || now < s.start) bad();
    if (now >= (s.start as number) + MELON_TIME) {
      s.done = true;
      return;
    }
    if (cmd === "over") {
      s.out = seat;
      s.last = `${who(seat)}的罐子满了`;
      return;
    }
    // As with merges, hit detection runs on the local jar. Energy, chain
    // cap, attack strength and one-use sequence numbers belong to the room.
    if (cmd === "slice") {
      const count = p?.count;
      if (!Number.isInteger(count) || count < 1 || count > MAX_CUT ||
          p.seq !== s.cuts[seat] || s.charge[seat] < BLADE_COST) bad();
      const { points, attack } = cutReward(count);
      s.charge[seat] -= BLADE_COST;
      s.cuts[seat]++;
      s.best[seat] = Math.max(s.best[seat], count);
      s.score[seat] += points;
      s.junk[other(seat)] += attack;
      s.last = `${who(seat)}一刀切了 ${count} 个，+${points} 分` + (attack ? `，送给 TA ${attack} 个水果` : "");
      return;
    }
    if (cmd !== "merge" || !Array.isArray(p?.lvs) || !p.lvs.length || p.lvs.length > 40) bad();
    // Validate the full batch before mutating any game state.
    if (p.lvs.some((v: unknown) => typeof v !== "number" || !Number.isInteger(v) || v < 1 || v >= MELON_POINTS.length)) bad();
    s.charge[seat] = Math.min(2 * BLADE_COST, s.charge[seat] + p.lvs.length);
    let sent = 0;
    for (const lv of p.lvs) {
      s.score[seat] += MELON_POINTS[lv];
      s.top[seat] = Math.max(s.top[seat], Math.min(lv, 10));
      if (lv >= 5) sent += lv - 4;
    }
    if (sent) {
      s.junk[other(seat)] += sent;
      s.last = `${who(seat)}合出了${FRUITS[Math.min(10, Math.max(...p.lvs.map(Number)))]}，送了 TA ${sent} 个水果`;
    }
  },
  tick(s, now) {
    if (mlOver(s)) return false;
    if (s.start === null) {
      s.start = now + 1500;
      return true;
    }
    if (now >= s.start + MELON_TIME) {
      s.done = true;
      return true;
    }
    if (!s.ready && now >= s.start) {
      s.ready = true;
      return true;
    }
    return false;
  },
  end: (s) =>
    mlOver(s)
      ? winner("合成大西瓜", s.out !== null ? other(s.out) : lead(s.score), s.score, [
          `最大的水果：${FRUITS[s.top[0]]} / ${FRUITS[s.top[1]]}`,
          `单刀最多切中：${s.best[0]} / ${s.best[1]} 个`,
        ])
      : null,
  bot(s) {
    if (mlOver(s) || !s.ready || rand(s) < 0.6) return null;
    return ["merge", { lvs: [1 + Math.floor(rand(s) * 6)] }];
  },
};

// ---------- 叠了个叠·对战 ----------
// Both get the same pile of layered tiles. Tap uncovered tiles into a tray
// of seven; three alike vanish. First to clear wins, a full tray loses.
export const TILE_KINDS = ["🐑", "🥕", "🌽", "🍄", "🔔", "🧤", "🌸", "🧶"];
export const TRAY = 7;
export interface Tile {
  x: number;
  y: number;
  z: number;
  k: number;
}
/** Tiles are 2 units wide; one on a higher layer that overlaps covers it. */
export const tlCovers = (a: Tile, b: Tile) => b.z > a.z && Math.abs(b.x - a.x) < 2 && Math.abs(b.y - a.y) < 2;
interface TL extends MiniState {
  mix:[boolean,boolean];
  faces: [number[],number[]];
  tiles: Tile[];
  gone: [boolean[], boolean[]];
  tray: [number[], number[]];
  undo: [boolean, boolean];
  lost: Seat | null;
}
export function tlLayout(s: MiniState): Tile[] {
  const spots: Omit<Tile, "k">[] = [];
  const layer = (n: number, off: number, z: number) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) spots.push({ x: off + 2 * j, y: off + 2 * i, z });
  };
  layer(5, 0, 0);
  layer(4, 1, 1);
  layer(3, 2, 2);
  layer(2, 3, 3);
  // 54 spots; keep 48 so every kind comes in two triples.
  const keep = shuffle(s, spots.slice(0, 25).map((_, i) => i)).slice(0, 19);
  const used = [...keep.map((i) => spots[i]), ...spots.slice(25)];
  const kinds = shuffle(
    s,
    TILE_KINDS.flatMap((_, k) => Array(6).fill(k) as number[]),
  );
  return used.map((t, i) => ({ ...t, k: kinds[i] }));
}
const tlFree = (s: TL, seat: Seat, i: number) =>
  !s.gone[seat][i] && !s.tiles.some((b, j) => !s.gone[seat][j] && tlCovers(s.tiles[i], b));
const tlLeft = (s: TL, seat: Seat) => s.gone[seat].filter((g) => !g).length + s.tray[seat].length;
const tlWon = (s: TL): Seat | null => ([0, 1] as Seat[]).find((q) => tlLeft(s, q) === 0) ?? null;
const tlOver = (s: TL) => s.lost !== null || tlWon(s) !== null;
export const tiles: MiniDef<TL> = {
  id: "m-tiles",
  init(seed) {
    const s = { r: seed } as TL;
    s.tiles = tlLayout(s);
    s.faces=[s.tiles.map(t=>t.k),s.tiles.map(t=>t.k)];
    s.mix=[true,true];
    s.gone = [s.tiles.map(() => false), s.tiles.map(() => false)];
    s.tray = [[], []];
    s.undo = [true, true];
    s.lost = null;
    return s;
  },
  view(s, seat) {
    const over = tlOver(s),
      left = tlLeft(s, other(seat));
    return {
      status: over
        ? s.lost !== null
          ? s.lost === seat
            ? "你的槽满了"
            : "TA 的槽满了！"
          : tlWon(s) === seat
            ? "你先清空了！"
            : "TA 先清空了"
        : `点没被压住的牌放进下面的槽，三个一样就消掉。TA 还剩 ${left} 张`,
      turn: null,
      score: [s.tiles.length - tlLeft(s, 0), s.tiles.length - tlLeft(s, 1)],
      scoreLabel: `消掉的牌（共 ${s.tiles.length} 张）`,
      blocks: [
        {
          b: "arena",
          kind: "tiles",
          cmds: ["pick", "undo","mix"],
          data: {
            tiles: s.tiles.map((t, i) => ({
              ...t,
              k:s.faces[seat][i],
              gone: s.gone[seat][i],
              free: !over && tlFree(s, seat, i),
            })),
            kinds: TILE_KINDS,
            mix:s.mix[seat],
            tray: s.tray[seat].map((i) => s.faces[seat][i]),
            size: TRAY,
            undo: !over && s.undo[seat] && s.tray[seat].length > 0,
            over,
          },
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (tlOver(s)) bad();
    const tray = s.tray[seat];
    if(cmd==="mix"){
      if(!s.mix[seat])bad();
      const left=s.faces[seat].filter((_,i)=>!s.gone[seat][i]);
      if(left.length<2)bad();
      const shuffled=shuffle(s,left);
      s.faces[seat]=s.faces[seat].map((k,i)=>s.gone[seat][i]?k:shuffled.pop()!);
      s.mix[seat]=false;
      return;
    }
    if (cmd === "undo") {
      if (!s.undo[seat] || !tray.length) bad();
      s.gone[seat][tray.pop()!] = false;
      s.undo[seat] = false;
      return;
    }
    if (cmd !== "pick") bad();
    const i = idx(p?.i, s.tiles.length);
    if (!tlFree(s, seat, i) || tray.length >= TRAY) bad();
    s.gone[seat][i] = true;
    tray.push(i);
    const k = s.faces[seat][i],
      same = tray.filter((j) => s.faces[seat][j] === k);
    if (same.length >= 3) s.tray[seat] = tray.filter((j) => s.faces[seat][j] !== k);
    else if (tray.length >= TRAY) s.lost = seat;
  },
  end(s) {
    if (!tlOver(s)) return null;
    const w = s.lost !== null ? other(s.lost) : tlWon(s)!;
    return winner("叠了个叠", w, null, [`剩下 ${tlLeft(s, 0)} / ${tlLeft(s, 1)} 张`]);
  },
  bot(s, seat) {
    if (tlOver(s)) return null;
    const free = s.tiles.map((_, i) => i).filter((i) => tlFree(s, seat, i));
    if (!free.length) return null;
    const inTray = (k: number) => s.tray[seat].filter((j) => s.faces[seat][j] === k).length;
    const best = Math.max(...free.map((i) => inTray(s.faces[seat][i])));
    return ["pick", { i: pick(s, free.filter((i) => inTray(s.faces[seat][i]) === best)) }];
  },
};

