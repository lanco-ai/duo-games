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
  cables:[boolean,boolean];
  beacon: "ready" | "lit" | "miss";
  links: number;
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
// Both the pilot's sight and the server use the same continuous track.
// The offset vanishes at every quarter period, even on the gusty route.
export function stTrack(n:number,t:number) {
  const phase = t / stPeriod(n) * 2 * Math.PI;
  const sway = n < 5 ? 0 : (n < 9 ? 11 : 15) * Math.sin(phase * 2);
  const offset = stOffset(n,t) + sway;
  return n >= 9 && n%3 === 0 ? -offset : offset;
}
export const stWindow = (n:number) => n<5?32:n<9?24:18;
const stOver = (s: ST) => s.loser !== null || s.slabs.length > ST_MAX;
export const stack: MiniDef<ST> = {
  id: "m-stack",
  clock: ["since"],
  init(seed) {
    return {
      r: seed,
      cables:[true,true], beacon:"ready", links:0,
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
        : s.beacon==="lit" ? "航标已亮 · 本层有磁吸保护，接住双方得分"
        : mine ? "指针进中心放下，每 4 层扩建一次"
        : s.beacon==="ready" ? "指针进金区时点亮航标，帮 TA 稳落" : "偏离航线，下一层再试",
      turn: over ? null : s.turn,
      score: s.score,
      scoreLabel: "叠上的层数（对齐 +2）",
      blocks: [
        {
          b: "arena",
          kind: "stack",
          cmds: ["drop","signal","brace"],
          data: {
            cable:s.cables[seat], n: s.slabs.length, beacon:s.beacon, links:s.links, assist:s.assists[seat],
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
    if (stOver(s) || s.since === null || (p?.level !== undefined && p.level!==s.slabs.length)) bad();
    const es = now - (s.since as number);
    if (es < -300) bad();
    // The screen says how long it watched the slab move; trust it within
    // the time a message takes to arrive.
    const t = Math.max(0, clamp(Number(p?.t) || 0, es - 700, es + 100));
    const n = s.slabs.length;
    if(cmd==="brace"){
      if(seat===s.turn||p?.level!==n || s.beacon!=="miss" || !s.cables[seat])bad();
      s.cables[seat]=false;
      s.beacon="ready";
      return;
    }
    if(cmd==="signal"){
      if (seat===s.turn || s.beacon!=="ready" || p?.level!==n) bad();
      s.beacon=Math.abs(stTrack(n,t))<=stWindow(n)?"lit":"miss";
      return;
    }
    if(cmd!=="drop")bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const top = s.slabs[n - 1],
      ax = n % 2,
      raw = stTrack(n, t),
      off=raw*(p?.steady===true?.45:1)*(s.beacon==="lit"?.55:1),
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
    if(s.beacon==="lit"){
      s.links++;
      s.score[other(seat)]++;
      s.last += " · 领航 +1";
    }
    s.beacon="ready";
    if(n%4===0){
      // Rebuild around the actual cut centre so the next drop stays aligned.
      const dw=Math.min(14,ST_BASE-slab.w),dd=Math.min(14,ST_BASE-slab.d);
      slab={...slab,w:slab.w+dw,d:slab.d+dd,x:slab.x-dw/2,z:slab.z-dd/2};
      s.last="扩建平台 · 两侧加宽，进入下一航段";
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
      ? winner("叠叠高", s.loser === null ? lead(s.score) : other(s.loser), s.score, [`塔高 ${s.slabs.length - 1} 层 · 成功领航 ${s.links} 次`])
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
  shields:[number,number];orders:[number,number];
  ready: boolean;
  start: number | null;
  score: [number, number];
  junk: [number, number];
  top: [number, number];
  charge: [number, number];
  mergeSeq: [number, number];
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
  init: (seed) => ({ r: seed, shields:[0,0],orders:[0,0],ready: false, start: null, score: [0, 0], junk: [0, 0], top: [0, 0],
    charge: [BLADE_COST, BLADE_COST], mergeSeq: [0, 0], cuts: [0, 0], best: [0, 0], out: null, done: false, last: "" }),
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
          cmds: ["merge", "slice", "over","guard"],
          data: { shield:s.shields[seat],enemy:s.shields[other(seat)],order:s.orders[seat],seed: s.r, charge: s.charge[seat], cuts: s.cuts[seat],
            mergeSeq: s.mergeSeq[seat], start: s.start, live: !over && s.ready, junk: s.junk[seat], top: s.top[other(seat)], dur: MELON_TIME, over },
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
    if(cmd==="guard"){
      if(s.shields[seat]||s.charge[seat]<BLADE_COST)bad();
      s.charge[seat]-=BLADE_COST;
      s.shields[seat]=2;
      s.last=who(seat)+"架起果篮，可挡两个水果";
      return;
    }
    const deliver=(n:number)=>{
      const to=other(seat), blocked=Math.min(s.shields[to],n);
      s.shields[to]-=blocked;
      s.junk[to]+=n-blocked;
      return blocked;
    };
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
      const blocked=deliver(attack);
      s.last = `${who(seat)}一刀切了 ${count} 个，+${points} 分` + (attack ? `，送出 ${attack} 个水果` : "")+(blocked?"，拦下 "+blocked+" 个":"");
      return;
    }
    if (cmd !== "merge" || p?.seq !== s.mergeSeq[seat] || !Array.isArray(p?.lvs) || !p.lvs.length || p.lvs.length > 40) bad();
    // Validate the full batch before mutating any game state.
    if (p.lvs.some((v: unknown) => typeof v !== "number" || !Number.isInteger(v) || v < 1 || v >= MELON_POINTS.length)) bad();
    s.mergeSeq[seat]++;
    s.charge[seat] = Math.min(2 * BLADE_COST, s.charge[seat] + p.lvs.length);
    let sent = 0;
    for (const lv of p.lvs) {
      s.score[seat] += MELON_POINTS[lv];
      if(lv===[2,3,5][s.orders[seat]]){
        s.orders[seat]++;
        s.charge[seat]=Math.min(BLADE_COST*2,s.charge[seat]+BLADE_COST);
      }
      s.top[seat] = Math.max(s.top[seat], Math.min(lv, 10));
      if (lv >= 5) sent += lv - 4;
    }
    if (sent) {
      deliver(sent);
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
          s.out !== null
            ? `${who(s.out)}的果罐先满，提前判负`
            : "时间到，按总分判胜",
          `最大的水果：${FRUITS[s.top[0]]} / ${FRUITS[s.top[1]]}`,
          `单刀最多切中：${s.best[0]} / ${s.best[1]} 个`,
        ])
      : null,
  bot(s, seat) {
    if (mlOver(s) || !s.ready || rand(s) < 0.6) return null;
    return ["merge", { seq: s.mergeSeq[seat], lvs: [1 + Math.floor(rand(s) * 6)] }];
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
  order:number;
  copies:[boolean,boolean];
  deliveries:[number,number];
  hooks:[number,number];
  mix:[boolean,boolean];
  faces: [number[],number[]];
  tiles: Tile[];
  gone: [boolean[], boolean[]];
  tray: [number[], number[]];
  undo: [boolean, boolean];
  lost: Seat | null;
}
export function tlLayout(s: MiniState, path?:number[]): Tile[] {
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
  // Deal in a legal uncovering order. The first dock intertwines two
  // triples, then three. At most six slots fill before the next clear.
  const deck=used.map(t=>({...t,k:-1}));
  const groups=shuffle(s,TILE_KINDS.flatMap((_,k)=>[k,k]));
  for (const width of [2,2,3,3,3,3]) {
    const batch=groups.splice(0,width);
    const cards=shuffle(s,batch.flatMap(k=>[k,k,k]));
    for (const k of cards) {
      const free=deck.filter(t=>t.k<0&&!deck.some(b=>b.k<0&&tlCovers(t,b)));
      const tile=pick(s,free); tile.k=k; path?.push(deck.indexOf(tile));
    }
  }
  return deck;
}
const tlFree = (s: TL, seat: Seat, i: number) =>
  !s.gone[seat][i] && !s.tiles.some((b, j) => !s.gone[seat][j] && tlCovers(s.tiles[i], b));
const tlLeft = (s: TL, seat: Seat) => s.gone[seat].filter((g) => !g).length + s.tray[seat].length;
const tlWon = (s: TL): Seat | null => ([0, 1] as Seat[]).find((q) => tlLeft(s, q) === 0) ?? null;
const tlOver = (s: TL) => s.lost !== null || tlWon(s) !== null;
const tlStage=(s:TL,q:Seat)=>tlLeft(s,q)>36?1:tlLeft(s,q)>18?2:3;
function tlHook(s:TL,q:Seat,i:number) {
  const k=s.faces[q][i];
  return s.hooks[q]>0 && !s.gone[q][i] && s.tray[q].filter(j=>s.faces[q][j]===k).length >= (tlStage(s,q)===3?1:2);
}
export const tiles: MiniDef<TL> = {
  id: "m-tiles",
  init(seed) {
    const s = { r: seed } as TL;
    s.tiles = tlLayout(s);
    s.faces=[s.tiles.map(t=>t.k),s.tiles.map(t=>t.k)];
    s.order=s.tiles.at(-1)!.k;
    s.hooks=[1,1];s.deliveries=[0,0];
    s.copies=[true,true];s.mix=[true,true];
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
        : `凑三张消除 · 抢到订单补一钩 · TA 剩 ${left} 张`,
      turn: null,
      score: [s.tiles.length - tlLeft(s, 0), s.tiles.length - tlLeft(s, 1)],
      scoreLabel: `消掉的牌（共 ${s.tiles.length} 张）`,
      blocks: [
        {
          b: "arena",
          kind: "tiles",
          cmds: ["pick", "undo","mix","hook","copy"],
          data: {
            copy:s.copies[seat],
            rival:s.tray[other(seat)].map(i=>s.faces[other(seat)][i]),
            tiles: s.tiles.map((t, i) => ({
              ...t,
              k:s.faces[seat][i],
              gone: s.gone[seat][i],
              free: !over && tlFree(s, seat, i),
              hook: !over && tlHook(s,seat,i),
            })),
            kinds: TILE_KINDS,
            stage:tlStage(s,seat), order:s.order, hooks:s.hooks[seat],
            orders:[s.deliveries[seat],s.deliveries[other(seat)]],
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
    if (cmd !== "pick" && cmd!=="hook" && cmd!=="copy") bad();
    const i = idx(p?.i, s.tiles.length);
    if (tray.length >= TRAY)bad();
    // Mirror a rival tray face once, taking the matching tile from our own board.
    if(cmd==="copy"){
      const q=other(seat),k=s.faces[seat][i];
      if(!s.copies[seat] || s.gone[seat][i] || !s.tray[q].some(j=>s.faces[q][j]===k)) bad();
      s.copies[seat]=false;
    }else if(cmd==="hook"?!tlHook(s,seat,i):!tlFree(s,seat,i)) bad();
    if(cmd==="hook")s.hooks[seat]--;
    const stage=tlStage(s,seat);
    s.gone[seat][i] = true;
    tray.push(i);
    const k = s.faces[seat][i],
      same = tray.filter((j) => s.faces[seat][j] === k);
    if (same.length >= 3) {
      s.tray[seat] = tray.filter((j) => s.faces[seat][j] !== k);
      if (stage!==tlStage(s,seat))s.hooks[seat]++;
      if(k===s.order) {
        s.deliveries[seat]++;
        s.hooks[seat]++;
        const available=(q:Seat)=>new Set(s.faces[q].filter((_,j)=>!s.gone[q][j]));
        const a=available(0),b=available(1);
        const options=[...a].filter(x=>x!==k&&b.has(x));
        const any=[...new Set([...a,...b])];
        if(any.length)s.order=pick(s,options.length?options:any);
      }
    }
    else if (tray.length >= TRAY) s.lost = seat;
  },
  end(s) {
    if (!tlOver(s)) return null;
    const w = s.lost !== null ? other(s.lost) : tlWon(s)!;
    return winner("叠了个叠", w, null, [
      s.lost !== null
        ? `${who(s.lost)}的收纳槽已满`
        : `${who(w)}先清空了全部牌`,
      `剩下 ${tlLeft(s, 0)} / ${tlLeft(s, 1)} 张`,
      `交单 ${s.deliveries.join(" / ")} 次`,
    ]);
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

