import {animals} from "../album";
// Batch 9: the last nine, a mix of everything.
import type { Seat } from "../../protocol";
import {
  bad,
  bare,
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
const lead = (score: number[]) => (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;

// ---------- 照描小画 ----------
const PICS: [string, string][] = [
  ["爱心", "0101011111111110111000100"],
  ["笑脸", "0101001010000001000101110"],
  ["星星", "0010001110111110111001010"],
  ["小房子", "0010001110111110101001110"],
  ["箭头", "0010001110101010010000100"],
  ["小树", "0010001110111110010000100"],
  ["月亮", "0111011000100001100001110"],
  ["钻石", "0010001010100010101000100"],
  ["小船", "0010000110001111111101110"],
  ["蝴蝶", "1000111011011101101110001"],
  ["雨伞", "0010001110111110010001100"],
  ["钥匙", "0111010001011100010000110"],
  ["相机", "0110011111101011000111111"],
  ["音符", "0011100101001010111101100"],
];
interface PX extends MiniState {
  stripe:number;
  round:number;
  pages:number[];
  marks:number[];
  errors:number;
  pic: number;
  paint: boolean[];
  checks: number;
  done: boolean;
}
const PX_CHECKS = 3;
const pxRaw=(s:PX)=>[...PICS[s.pic][1]].map(c=>c==="1");
const pxGuide=(s:PX)=>s.round===2?1:0;
const pxTarget=(s:PX)=>{
  const t=pxRaw(s);
  return t.map((_,i)=>t[s.round===1?i:s.round===2?i+4-2*(i%5):(4-i%5)*5+Math.floor(i/5)]);
};
const pxOver = (s: PX) => s.done || s.checks >= PX_CHECKS;
export const pixeltrace: MiniDef<PX> = {
  id: "m-pixeltrace",
  init(seed) {
    const s: PX = { stripe:-1,r: seed,round:1,pages:[],marks:[],errors:0,pic: 0, paint: Array(25).fill(false), checks: 0, done: false };
    s.pages=shuffle(s,[...PICS.keys()]).slice(0,3);
    // Leave the transformations visible even for symmetric designs.
    if(pxRaw({...s,pic:s.pages[1]}).every((v,i)=>v===pxTarget({...s,pic:s.pages[1],round:2})[i]))
       s.pages[1]=pick(s,[...PICS.keys()].filter(p=>!s.pages.includes(p)&&[...PICS[p][1]].some((v,i)=>v!==PICS[p][1][i+4-2*(i%5)])));
    s.pic=s.pages[0];
    return s;
  },
  view(s, seat) {
    const over = pxOver(s),
      guide = seat === pxGuide(s),
      target = pxRaw(s);
    const blocks: Block[] = [];
    if (guide || over)
      blocks.push({ b: "grid", cols: 5, cmd: "none", title: `要画的：${PICS[s.pic][0]}`, cells: target.map((v): Cell => (v ? { k: "a" } : {})) });
    blocks.push({
      b: "grid",
      cols: 5,
      cmd: "paint",
      title: guide ? "TA 正在画的" : "你的画布",
      cells: s.paint.map((v): Cell => ({ ...(v ? { k: "b" as const } : {}), ...(!over && !guide ? { on: 1 as const } : {}) })),
    });
    blocks.push({ b: "buttons", items: [{ t: `画好了，对一下（还剩 ${PX_CHECKS - s.checks} 次）`, cmd: "check", on: !over && guide }] });
    return {
      round:s.round,
      mosaic:{stripe:s.stripe,lights:s.stripe<0?[]:pxTarget(s).slice(s.stripe*5,s.stripe*5+5),phase:s.round,guide:pxGuide(s),marks:s.marks,left:3-s.marks.length},
      status: over
        ? s.done
          ? "一模一样！"
          : "三次都没对上"
        : guide
          ? "你来描述 · 点下方画布给 TA 圈出位置"
          : "看不到原图，听 TA 描述来涂格子",
      turn: null,
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (pxOver(s)) bad();
    if(cmd==="stripe"){
      if(seat!==pxGuide(s)||s.stripe!==-1)bad();
      s.stripe=idx(p?.i,5);return;
    }
    if (cmd === "paint") {
      if (seat === pxGuide(s)) bad("NOT_YOUR_TURN");
      const i = idx(p?.i, 25);
      s.paint[i] = !s.paint[i];
    }else if(cmd==="mark"){
      if(seat!==pxGuide(s))bad();
      const i=idx(p?.i,25);
      if(s.marks.includes(i))s.marks=s.marks.filter(j=>j!==i);
      else if(s.marks.length<3)s.marks.push(i);else bad();
    } else if (cmd === "check") {
      if (seat !== pxGuide(s)) bad("NOT_YOUR_TURN");
      s.checks++;
      const match=pxTarget(s).every((v,i)=>v===s.paint[i]);
      if(!match)s.errors++;
      else if(s.round===3)s.done=true;
      else{
        s.pic=s.pages[s.round++];s.stripe=-1;s.paint.fill(false);s.marks=[];s.checks=0;
      }
    } else bad();
  },
  end: (s) =>
    pxOver(s) ? together("照描小画", s.done ? `画出了${PICS[s.pic][0]}` : "差一点点", [`第 ${s.round} 幅 · 核对失误 ${s.errors} 次`], { done: s.done ? 1 : 0 }) : null,
  bot(s, seat) {
    if (pxOver(s)) return null;
    const t = pxTarget(s),
      wrong = s.paint.map((v, i) => (v !== t[i] ? i : -1)).filter((i) => i >= 0);
    if (seat === pxGuide(s)) return !wrong.length || rand(s) < 0.05 ? ["check", {}] : null;
    return wrong.length ? ["paint", { i: rand(s) < 0.9 ? pick(s, wrong) : Math.floor(rand(s) * 25) }] : null;
  },
};

// ---------- 传炸弹 ----------
const TOPICS = ["冰箱里的东西","周末活动","国内地名","可以折叠的东西","红色的东西","圆形的物品","海洋生物","随身带的东西","出行工具","水果", "动物", "城市", "颜色", "零食", "电影", "运动", "乐器", "花", "早餐", "厨房用品", "会飞的东西"];
interface HP extends MiniState {
  dare:[boolean,boolean];length?:number;
  swaps:[boolean,boolean];
  next:number;
  topic: number;
  said: string[];
  turn: Seat;
  fuse: number | null;
  boom: Seat | null;
  /** Calls of "doesn't count" each player has left. */
  fouls: [number, number];
  /** The last word is still open to a foul call. */
  fresh: boolean;
}
const hpFuse = (s: HP, now: number) => now + 15000 + Math.floor(rand(s) * 25000);
export const hotpotato: MiniDef<HP> = {
  id: "m-hotpotato",
  clock: ["fuse"],
  init(seed) {
    const s: HP = {dare:[true,true],next:0,swaps:[true,true], r: seed, topic: 0, said: [], turn: (seed % 2) as Seat, fuse: null, boom: null, fouls: [2, 2], fresh: false };
    s.topic = Math.floor(rand(s) * TOPICS.length);
    s.next=(s.topic+1+Math.floor(rand(s)*(TOPICS.length-1)))%TOPICS.length;
    return s;
  },
  view(s, seat) {
    const over = s.boom !== null,
      can = !over && s.turn === seat;
    return {
      fuseGame:{dare:s.dare[seat],length:s.length??0,level:s.said.length<4?1:s.said.length<8?2:3,topic:TOPICS[s.topic],passed:s.said.length,switches:Number(s.swaps[seat]),next:TOPICS[s.next]},
      status: over
        ? s.boom === seat
          ? "💥 炸在你手上了"
          : "💥 炸在 TA 手上了"
        : can
          ? `在你手上！快说一个「${TOPICS[s.topic]}」传给 TA`
          : `在 TA 手上，主题是「${TOPICS[s.topic]}」`,
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: over ? "💥" : "💣", size: "big" },
        ...(can
          ? [
              { b: "input" as const, cmd: "say", hint: TOPICS[s.topic], max: 10 },
              {
                b: "buttons" as const,
                items: [
                  { t: `TA 上一个不算！退回去（还能喊 ${s.fouls[seat]} 次）`, cmd: "foul", on: s.fresh && s.fouls[seat] > 0 },
                ],
              },
            ]
          : []),
        { b: "log", title: "已经说过的", lines: s.said.slice(-8).reverse() },
        { b: "text", text: "炸弹随时会炸，说过的不能再说。TA 乱说的话，可以喊不算把炸弹退回去", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (s.boom !== null) bad();
    if (s.fuse === null) s.fuse = hpFuse(s, now);
    if (now >= s.fuse) {
      s.boom = s.turn;
      return;
    }
    if(cmd==="dare"){
      if(seat===s.turn||s.said.length<4||!s.dare[seat]||s.length||![2,3].includes(p?.length))bad();
      s.dare[seat]=false;s.length=p.length;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "foul") {
      if (!s.fresh || s.fouls[seat] <= 0) bad();
      s.fouls[seat]--;
      s.length=undefined;
      s.said.pop();
      s.fresh = false;
      s.turn = other(seat);
      return;
    }
    if(cmd==="switch"){
      if(!s.swaps[seat])bad();
      s.swaps[seat]=false;[s.topic,s.next]=[s.next,s.topic];s.fresh=false;
      return;
    }
    if (cmd !== "say") bad();
    const t = bare(words(p?.text, 12));
    if (!t || [...t].length > 10 || s.said.includes(t)) bad();
    if(s.said.length>=4&&[...t].length<2)bad();
    if(s.said.length>=8&&[...t].length>3)bad();
    if(s.length&&[...t].length!==s.length)bad();
    s.length=undefined;
    s.said.push(t);
    s.fresh = true;
    s.turn = other(seat);
  },
  tick(s, now) {
    if (s.boom !== null) return false;
    if (s.fuse === null) {
      s.fuse = hpFuse(s, now);
      return false;
    }
    if (now < s.fuse) return false;
    s.boom = s.turn;
    return true;
  },
  end: (s) =>
    s.boom === null
      ? null
      : winner("传炸弹", other(s.boom), null, [`炸在${who(s.boom)}手上`, `一共接了 ${s.said.length} 个词`]),
  bot: (s, seat) => (s.boom !== null || s.turn !== seat ? null : ["say", { text: s.length ? String(s.said.length+1).padStart(s.length,"0").slice(-s.length) : `词${s.said.length+1}`.slice(-3) }]),
};

// ---------- 九子直棋 (nine men's morris) ----------
const MP = [0, 3, 6, 8, 10, 12, 16, 17, 18, 21, 22, 23, 25, 26, 27, 30, 31, 32, 36, 38, 40, 42, 45, 48];
const MILLS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [12, 13, 14],
  [15, 16, 17],
  [18, 19, 20],
  [21, 22, 23],
  [0, 9, 21],
  [3, 10, 18],
  [6, 11, 15],
  [1, 4, 7],
  [16, 19, 22],
  [8, 12, 17],
  [5, 13, 20],
  [2, 14, 23],
];
const MADJ: number[][] = MP.map(() => []);
for (const m of MILLS)
  for (let k = 0; k < 2; k++) {
    MADJ[m[k]].push(m[k + 1]);
    MADJ[m[k + 1]].push(m[k]);
  }
interface MO extends MiniState {
  bridge: [boolean, boolean];
  last: number;
  crossed: boolean;
  b: (Seat | null)[];
  hand: [number, number];
  turn: Seat;
  removing: boolean;
  sel: number | null;
  quiet: number;
  win: Seat | null;
  draw: boolean;
}
const moCount = (s: MO, seat: Seat) => s.b.filter((v) => v === seat).length;
const moFly = (s: MO, seat: Seat) => s.hand[seat] === 0 && moCount(s, seat) === 3;
const moInMill = (s: MO, p: number) => MILLS.some((m) => m.includes(p) && m.every((q) => s.b[q] === s.b[p]));
const DIAGONALS = [
  [0, 3, 6],
  [2, 5, 8],
  [21, 18, 15],
  [23, 20, 17],
];
function bridges(s: MO, p: number) {
  const seat = s.b[p];
  if (seat === null || s.hand[seat] || !s.bridge[seat] || moFly(s, seat)) return [];
  return DIAGONALS.flatMap((line) =>
    line.includes(p)
      ? line.filter((q) => Math.abs(line.indexOf(p) - line.indexOf(q)) === 1 && s.b[q] === null)
      : [],
  );
}
function moTargets(s: MO, p: number) {
  const seat = s.b[p] as Seat;
  return moFly(s, seat)
    ? s.b.map((v, q) => (v === null ? q : -1)).filter((q) => q >= 0)
    : [...MADJ[p].filter((q) => s.b[q] === null), ...bridges(s, p)];
}
function moRemovable(s: MO, seat: Seat) {
  const theirs = s.b.map((v, p) => (v === other(seat) ? p : -1)).filter((p) => p >= 0);
  const free = theirs.filter((p) => !moInMill(s, p));
  return free.length ? free : theirs;
}
const moOver = (s: MO) => s.win !== null || s.draw;
function moPass(s: MO) {
  s.turn = other(s.turn);
  s.sel = null;
  const t = s.turn;
  if (moCount(s, t) + s.hand[t] < 3) s.win = other(t);
  else if (s.hand[t] === 0 && !s.b.some((v, p) => v === t && moTargets(s, p).length)) s.win = other(t);
  else if (s.quiet >= 50) s.draw = true;
}
export const morris: MiniDef<MO> = {
  id: "m-morris",
  init(seed) {
    return {
      r: seed,
      last: -1,
      crossed: false,
      bridge: [false, false],
      b: Array(24).fill(null),
      hand: [9, 9],
      turn: (seed % 2) as Seat,
      removing: false,
      sel: null,
      quiet: 0,
      win: null,
      draw: false,
    };
  },
  view(s, seat) {
    const over = moOver(s),
      mine = !over && s.turn === seat;
    const live = new Set<number>();
    if (mine) {
      if (s.removing) moRemovable(s, seat).forEach((p) => live.add(p));
      else if (s.hand[seat] > 0) s.b.forEach((v, p) => v === null && live.add(p));
      else {
        s.b.forEach((v, p) => v === seat && moTargets(s, p).length && live.add(p));
        if (s.sel !== null) moTargets(s, s.sel).forEach((p) => live.add(p));
      }
    }
    const cells: Cell[] = Array.from({ length: 49 }, (_, i): Cell => {
      const p = MP.indexOf(i);
      if (p < 0) return { s: "dot", dim: 1 };
      const v = s.b[p];
      return {
        ...(v === 0 ? { k: "a" as const } : v === 1 ? { k: "b" as const } : {}),
        ...(live.has(p) ? { on: 1 as const } : {}),
        ...(s.sel === p ? { hl: 1 as const } : {}),
      };
    });
    const hint = s.removing
      ? "连成一线了！点 TA 的一颗子拿掉"
      : s.hand[seat] > 0
        ? `放一颗子（手里还有 ${s.hand[seat]} 颗）`
        : s.sel === null
          ? "选一颗自己的子"
          : moFly(s, seat)
            ? "点任意空位飞子"
            : "点亮起的空位移防";
    return {
      status: over ? (s.draw ? "和棋" : s.win === seat ? "你赢了" : "TA 赢了") : mine ? hint : "等 TA 走棋…",
      turn: over ? null : s.turn,
      score: [moCount(s, 0) + s.hand[0], moCount(s, 1) + s.hand[1]],
      scoreLabel: "剩余棋子",
      keep: {
        hand: s.hand,
        bridge: s.bridge,
        quiet: s.quiet,
        last: s.last,
        crossed: s.crossed,
        taking: s.removing,
        diagonals: DIAGONALS.map((l) => l.map((j) => MP[j])),
        paths: MILLS.map((l) => l.map((j) => MP[j])),
        fly: moFly(s, s.turn),
        jump: s.sel === null ? [] : bridges(s, s.sel).map((j) => MP[j]),
      },
      blocks: [{ b: "grid", cols: 7, cmd: "tap", shape: "round", cells }],
    };
  },
  act(s, seat, cmd, p) {
    if (moOver(s) || cmd !== "tap") bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const at = MP.indexOf(idx(p?.i, 49));
    if (at < 0) bad();
    if (s.removing) {
      if (!moRemovable(s, seat).includes(at)) bad();
      s.b[at] = null;
      if (!s.hand[other(seat)] && moCount(s, other(seat)) === 4) s.bridge[other(seat)] = true;
      s.removing = false;
      s.quiet = 0;
      return moPass(s);
    }
    if (s.hand[seat] > 0) {
      if (s.b[at] !== null) bad();
      s.b[at] = seat;
      s.hand[seat]--;
      s.crossed = false;
      if (!s.hand[seat]) s.bridge[seat] = true;
    } else if (s.b[at] === seat) {
      if (!moTargets(s, at).length) bad();
      s.sel = at;
      return;
    } else {
      const from = s.sel;
      if (from === null || !moTargets(s, from).includes(at)) return bad();
      s.crossed = bridges(s, from).includes(at);
      if (s.crossed) s.bridge[seat] = false;
      s.b[at] = seat;
      s.b[from] = null;
      s.sel = null;
      s.quiet++;
    }
    s.last = MP[at];
    if (moInMill(s, at)) s.removing = true;
    else moPass(s);
  },
  end: (s) => (moOver(s) ? winner("九子直棋", s.draw ? null : s.win, null) : null),
  bot(s, seat) {
    if (moOver(s) || s.turn !== seat) return null;
    const tap = (p: number) => ["tap", { i: MP[p] }] as [string, any];
    if (s.removing) return tap(pick(s, moRemovable(s, seat)));
    if (s.hand[seat] > 0) {
      const empty = s.b.map((v, p) => (v === null ? p : -1)).filter((p) => p >= 0);
      const mill = empty.find((p) =>
        MILLS.some((m) => m.includes(p) && m.every((q) => q === p || s.b[q] === seat)),
      );
      const block = empty.find((p) =>
        MILLS.some((m) => m.includes(p) && m.every((q) => q === p || s.b[q] === other(seat))),
      );
      return tap(mill ?? block ?? pick(s, empty));
    }
    const moves = s.b.flatMap((v, p) =>
      v === seat && (s.sel === null || s.sel === p) ? moTargets(s, p).map((to) => ({ p, to })) : [],
    );
    const best =
      moves.find(({ p, to }) =>
        MILLS.some((m) => m.includes(to) && !m.includes(p) && m.every((q) => q === to || s.b[q] === seat)),
      ) ?? pick(s, moves);
    return tap(s.sel === null ? best.p : best.to);
  },
};

// ---------- 围住小猫 ----------
const CN = 9;
interface CT extends MiniState {
  fish: number[];
  distracted: boolean;
  pairs: number;
  leaps: number;
  last: number[];
  trail: number[];
  round: number;
  cat: Seat;
  pos: number;
  wall: boolean[];
  turn: Seat;
  score: [number, number];
  log: string[];
  done: boolean;
}
const ctEdge = (i: number) => {
  const r = Math.floor(i / CN),
    c = i % CN;
  return r === 0 || c === 0 || r === CN - 1 || c === CN - 1;
};
const ctNear = (i: number) => {
  const r = Math.floor(i / CN),
    c = i % CN,
    out: number[] = [];
  if (r > 0) out.push(i - CN);
  if (r < CN - 1) out.push(i + CN);
  if (c > 0) out.push(i - 1);
  if (c < CN - 1) out.push(i + 1);
  return out;
};
const ctSteps = (s: CT, i: number) => ctNear(i).filter((j) => !s.wall[j]);
function ctOptions(s: CT, pos: number, leaps: number) {
  const next = ctSteps(s, pos);
  if (!leaps) return next;
  // A diagonal requires a clear way around one of its two corners.
  const diagonal = next
    .flatMap((i) => ctSteps(s, i))
    .filter(
      (j) =>
        Math.abs((j % CN) - (pos % CN)) === 1 && Math.abs(Math.floor(j / CN) - Math.floor(pos / CN)) === 1,
    );
  return [...new Set([...next, ...diagonal])];
}
const ctMoves = (s: CT) => ctOptions(s, s.pos, s.leaps);
/** Search both position and remaining leaps. Reaching a tile with a saved leap
 * can yield a shorter route than reaching the same tile with none left. */
function ctRoute(s: CT) {
  const start = { pos: s.pos, leaps: s.leaps, path: [] as number[] };
  const q = [start];
  const visited = new Set([s.pos + CN * CN * s.leaps]);
  for (const { pos, leaps, path } of q) {
    if (ctEdge(pos)) return path;
    for (const j of ctOptions(s, pos, leaps)) {
      const remaining = leaps - (ctNear(pos).includes(j) ? 0 : 1);
      const key = j + CN * CN * remaining;
      if (visited.has(key)) continue;
      visited.add(key);
      q.push({ pos: j, leaps: remaining, path: [...path, j] });
    }
  }
  return [];
}
function ctSetup(s: CT) {
  s.pos = (CN * CN - 1) / 2;
  s.wall = Array(CN * CN).fill(false);
  s.last = [];
  s.trail = [];
  s.leaps = s.pairs = s.round;
  s.distracted = false;
  const food = ctNear(s.pos);
  const first = s.r >>> 0;
  s.fish = [food[first % 4]];
  if (s.round === 2) s.fish.push(food[(first % 4) ^ 1]);
  const ground = [...s.wall.keys()].filter((i) => i !== s.pos && !ctNear(s.pos).includes(i));
  for (const i of shuffle(s, ground).slice(0, s.round === 1 ? 10 : 14)) s.wall[i] = true;
  s.turn = other(s.cat);
}
function ctRound(s: CT, w: Seat, how: string) {
  s.score[w]++;
  s.log.push(`第 ${s.round} 局：${how}，${who(w)}得分`);
  if (s.round >= 2) {
    s.done = true;
    return;
  }
  s.round++;
  s.cat = other(s.cat);
  ctSetup(s);
}
export const cattrap: MiniDef<CT> = {
  id: "m-cattrap",
  init(seed) {
    const s: CT = {
      fish: [],
      distracted: false,
      r: seed,
      pairs: 0,
      leaps: 0,
      last: [],
      trail: [],
      round: 1,
      cat: (seed % 2) as Seat,
      pos: 0,
      wall: [],
      turn: 0,
      score: [0, 0],
      log: [],
      done: false,
    };
    ctSetup(s);
    return s;
  },
  view(s, seat) {
    const mine = !s.done && s.turn === seat,
      amCat = s.cat === seat,
      moves = ctMoves(s);
    const cells = s.wall.map((w, i): Cell => {
      if (i === s.pos) return { t: "🐱", hl: 1 };
      if (w) return { t: "🪴" };
      const live = mine && (amCat ? moves.includes(i) : true);
      return { ...(ctEdge(i) ? { dim: 1 as const } : {}), ...(live ? { on: 1 as const } : {}) };
    });
    return {
      status: s.done
        ? "两局都打完了"
        : `第 ${s.round} / 2 局 · ${amCat ? "你是小猫，跑到边上就逃掉了" : "你来放花盆，围住小猫"} · ${mine ? "轮到你" : "等 TA…"}`,
      turn: s.done ? null : s.turn,
      score: s.score,
      round: s.round,
      yard: {
        fish: s.fish,
        distracted: s.distracted,
        cat: s.cat,
        last: s.last,
        trail: s.trail,
        pos: s.pos,
        moves,
        leaps: s.leaps,
        pairs: s.pairs,
        route: ctRoute(s),
      },
      blocks: [
        { b: "grid", cols: CN, cmd: "tap", shape: "square", cells },
        { b: "log", lines: s.log },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done || cmd !== "tap") bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, CN * CN);
    if (seat === s.cat) {
      if (!ctMoves(s).includes(i) || p?.pair !== undefined) bad();
      if (!ctNear(s.pos).includes(i)) s.leaps--;
      s.distracted = s.fish.includes(i);
      if (s.distracted) s.fish = s.fish.filter((j) => j !== i);
      s.trail = [...s.trail, s.pos].slice(-4);
      s.pos = i;
      if (ctEdge(i)) return ctRound(s, seat, "小猫逃出去了");
    } else {
      if (s.wall[i] || i === s.pos) bad();
      const set = [i];
      if (p?.pair !== undefined) {
        const next = idx(p.pair, CN * CN);
        if (s.distracted || !s.pairs || !ctNear(i).includes(next) || s.wall[next] || next === s.pos) bad();
        set.push(next);
        s.pairs--;
      }
      s.last = set;
      s.distracted = false;
      s.fish = s.fish.filter((j) => !set.includes(j));
      for (const j of set) s.wall[j] = true;
      if (!ctMoves(s).length) return ctRound(s, seat, "小猫被围住了");
    }
    s.turn = other(seat);
  },
  end: (s) =>
    s.done
      ? winner("围住小猫", s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1, s.score, s.log)
      : null,
  bot(s, seat) {
    if (s.done || s.turn !== seat) return null;
    const way = ctRoute(s)[0] ?? null;
    if (seat === s.cat) return ["tap", { i: way ?? pick(s, ctMoves(s)) }];
    const free = s.wall.map((w, i) => (!w && i !== s.pos ? i : -1)).filter((i) => i >= 0);
    const i = way !== null && rand(s) < 0.7 ? way : pick(s, free);
    const pair = !s.distracted && s.pairs ? ctSteps(s, i).find((j) => j !== s.pos && ctMoves(s).includes(j)) : undefined;
    return ["tap", pair !== undefined ? { i, pair } : { i }];
  },
};

// ---------- 数字炸弹 ----------
interface NB extends MiniState {
  split:[boolean,boolean];
  double:[boolean,boolean];
  attempts:number;
  round: number;
  bomb: number;
  lo: number;
  hi: number;
  turn: Seat;
  score: [number, number];
  log: string[];
}
const nbOver = (s: NB) => Math.max(...s.score) >= 2;
function nbSetup(s: NB) {
  s.lo = 0;
  s.hi = [0,101,151,201][s.round];
  s.bomb=1+Math.floor(rand(s)*(s.hi-1));s.double=[true,true];s.split=[true,true];s.attempts=0;
}
export const numbomb: MiniDef<NB> = {
  id: "m-numbomb",
  init(seed) {
    const s: NB = {split:[true,true],double:[true,true],attempts:0,r: seed, round: 1, bomb: 0, lo: 0, hi: 101, turn: (seed % 2) as Seat, score: [0, 0], log: [] };
    nbSetup(s);
    return s;
  },
  view(s, seat) {
    const over = nbOver(s),
      mine = !over && s.turn === seat;
    return {
      charge:{split:s.split[seat],cap:s.round*50+50,double:s.double[seat],otherDouble:s.double[other(seat)],attempts:s.attempts},
      status: over ? "比完了" : mine ? `报一个 ${s.lo + 1} 到 ${s.hi - 1} 之间的数，别踩到炸弹` : "等 TA 报数…",
      turn: over ? null : s.turn,
      score: s.score,
      round: s.round,
      blocks: [
        { b: "text", text: over ? "💥" : `${s.lo + 1} ～ ${s.hi - 1}`, size: "big" },
        ...(mine ? [{ b: "input" as const, cmd: "say", hint: `${s.lo + 1} 到 ${s.hi - 1}`, max: 3, num: true }] : []),
        { b: "log", title: "先赢两局的人获胜", lines: s.log.slice(-6).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (nbOver(s) || (cmd !== "say"&&cmd!=="duo"&&cmd!=="fork")) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const n = Number(words(p?.text, 3));
    if (!Number.isInteger(n) || n <= s.lo || n >= s.hi) bad();
    const high=cmd==="duo"?n+1:cmd==="fork"?s.lo+s.hi-n:n;
    if(cmd==="fork"){
      if(!s.split[seat]||high<=n+1)bad();
      s.split[seat]=false;
    }
    if(cmd==="duo"){
      if(!s.double[seat]||high>=s.hi)bad();
      s.double[seat]=false;
    }
    s.attempts++;
    const guess=n===high?String(n):n+" 和 "+high;
    if (n === s.bomb||high===s.bomb) {
      s.log.push(`第 ${s.round} 局：${who(seat)}报了 ${guess}，踩中 ${s.bomb}`);
      s.score[other(seat)]++;
      if (!nbOver(s)) {
        s.round++;
        nbSetup(s);
      }
    } else {
      if(n<s.bomb&&s.bomb<high){s.lo=n;s.hi=high;}
      else if (high < s.bomb) s.lo = high;
      else s.hi = n;
      s.log.push(`${who(seat)}报了 ${guess}`);
    }
    s.turn = other(seat);
  },
  end: (s) => (nbOver(s) ? winner("数字炸弹", s.score[0] > s.score[1] ? 0 : 1, s.score) : null),
  bot: (s, seat) =>
    nbOver(s) || s.turn !== seat ? null : ["say", { text: String(s.lo + 1 + Math.floor(rand(s) * (s.hi - s.lo - 1))) }],
};

// ---------- 消失井字棋 ----------
const TTT = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
interface FT extends MiniState {
  sand: [boolean, boolean];
  last: number;
  gone: number;
  saved: boolean;
  marks: [number[], number[]];
  turn: Seat;
  moves: number;
  win: Seat | null;
}
const ftOwner = (s: FT, i: number) => (s.marks[0].includes(i) ? 0 : s.marks[1].includes(i) ? 1 : null);
const ftLine = (cells: number[]) => TTT.some((l) => l.every((i) => cells.includes(i)));
// A sandglass leaves a one-turn seal on the displaced ghost's pedestal.
const ftSealed = (s: FT, i: number) => s.saved && s.gone === i;
const ftOver = (s: FT) => s.win !== null || s.moves >= 30;
/** The marks a seat would have after playing at i. */
const ftAfter = (s: FT, seat: Seat, i: number, retire = s.marks[seat][0]) => [
  ...(s.marks[seat].length >= 3 ? s.marks[seat].filter((j) => j !== retire) : s.marks[seat]),
  i,
];
export const fadettt: MiniDef<FT> = {
  id: "m-fadettt",
  init(seed) {
    return {
      r: seed,
      sand: [true, true],
      last: -1,
      gone: -1,
      saved: false,
      marks: [[], []],
      turn: (seed % 2) as Seat,
      moves: 0,
      win: null,
    };
  },
  view(s, seat) {
    const over = ftOver(s),
      mine = !over && s.turn === seat;
    const cells = Array.from({ length: 9 }, (_, i): Cell => {
      const o = ftOwner(s, i);
      if (o === null) return mine && !ftSealed(s, i) ? { on: 1 } : {};
      const fading = s.marks[o].length >= 3 && s.marks[o][0] === i && s.turn === o && !over;
      return { k: o === 0 ? "a" : "b", ...(fading ? { dim: 1 as const } : {}) };
    });
    return {
      status: over
        ? s.win === null
          ? "下满 30 步，和棋"
          : s.win === seat
            ? "你连成三个了！"
            : "TA 连成三个了"
        : mine
          ? s.marks[seat].length === 3
            ? "轮到你，变淡的那颗下完就会消失"
            : "轮到你，先把三颗幽灵连成线"
          : "等 TA 落子…",
      turn: over ? null : s.turn,
      sands: { queue: s.marks, sand: s.sand, moves: s.moves, last: s.last, gone: s.gone, saved: s.saved },
      blocks: [
        { b: "grid", cols: 3, cmd: "tap", shape: "round", cells },
        { b: "text", text: "每人最多三颗子，放第四颗时最早那颗会消失", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (ftOver(s) || cmd !== "tap") bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, 9);
    if (ftOwner(s, i) !== null || ftSealed(s, i)) bad();
    const retire = p?.retire === undefined ? s.marks[seat][0] : idx(p.retire, 9);
    if (p?.retire !== undefined && (s.marks[seat].length < 3 || !s.marks[seat].includes(retire))) bad();
    const saved = retire !== s.marks[seat][0];
    if (saved && !s.sand[seat]) bad();
    if (saved) s.sand[seat] = false;
    s.gone = s.marks[seat].length === 3 ? retire : -1;
    s.saved = saved;
    s.last = i;
    s.marks[seat] = ftAfter(s, seat, i, retire);
    s.moves++;
    if (s.moves === 14 || s.moves === 22) s.sand = [true, true];
    if (ftLine(s.marks[seat])) s.win = seat;
    s.turn = other(seat);
  },
  end: (s) => (ftOver(s) ? winner("消失井字棋", s.win, null, [`一共下了 ${s.moves} 步`]) : null),
  bot(s, seat) {
    if (ftOver(s) || s.turn !== seat) return null;
    const empty = [...Array(9).keys()].filter((i) => ftOwner(s, i) === null && !ftSealed(s, i));
    const win = empty.find((i) => ftLine(ftAfter(s, seat, i)));
    if (win === undefined && s.sand[seat] && s.marks[seat].length === 3)
      for (const retire of s.marks[seat].slice(1)) {
        const i = empty.find((j) => ftLine(ftAfter(s, seat, j, retire)));
        if (i !== undefined) return ["tap", { i, retire }];
      }
    const block = empty.find((i) => ftLine(ftAfter(s, other(seat), i)));
    return ["tap", { i: win ?? (rand(s) < 0.7 ? block : undefined) ?? pick(s, empty) }];
  },
};

// ---------- 找假币 ----------
const COINS = 9;
interface FC extends MiniState {
  votes?:[number,number];
  heavy:boolean;
  tilt:number;
  marks:[number[],number[]];
  round: number;
  fake: number;
  pan: number[];
  weighs: number;
  log: string[];
  /** Coins still possibly fake, kept for the helper bot only. */
  cand: boolean[];
  solved: number;
  results: string[];
  done: boolean;
}
function fcSetup(s: FC) {
  s.fake = Math.floor(rand(s) * COINS);
  s.heavy=s.round===1||(s.round===3&&rand(s)<.5);
  s.votes=[-1,-1];s.tilt=0;s.marks=[[],[]];
  s.pan = Array(COINS).fill(0);
  s.weighs = 0;
  s.log = [];
  s.cand = Array(COINS).fill(true);
}
const fcSide = (s: FC, side: number) => s.pan.map((v, i) => (v === side ? i : -1)).filter((i) => i >= 0);
export const coins: MiniDef<FC> = {
  id: "m-coins",
  init(seed) {
    const s: FC = {heavy:true,tilt:0,marks:[[],[]],r: seed, round: 1, fake: 0, pan: [], weighs: 0, log: [], cand: [], solved: 0, results: [], done: false };
    fcSetup(s);
    return s;
  },
  view(s,seat) {
    const live = !s.done,
      L = fcSide(s, 1),
      R = fcSide(s, 2);
    const cells = s.pan.map((v, i): Cell => ({
      t: `🪙${i + 1}`,
      ...(v === 1 ? { k: "a" as const } : v === 2 ? { k: "b" as const } : {}),
      ...(live && s.weighs < 2 ? { on: 1 as const } : {}),
    }));
    return {
      mint:{vote:s.votes![seat],peer:s.votes![other(seat)],heavy:s.heavy,tilt:s.tilt,marks:s.marks[seat],mate:s.marks[other(seat)],canGroup:s.weighs===0},
      status: s.done ? `三道题解开了 ${s.solved} 道` : `第 ${s.round} / 3 题 · 九枚硬币里有一枚偏${s.heavy?"重":"轻"}，只能称两次`,
      turn: null,
      score: [s.solved, s.solved],
      scoreLabel: "一起解开",
      round: s.round,
      blocks: [
        { b: "grid", cols: 9, cmd: "pan", shape: "round", title: "点硬币换位置：不放 → 左盘 → 右盘", cells },
        { b: "pair", title: "天平", names: ["左盘", "右盘"], left: L.length ? L.map((i) => i + 1).join(" ") : "左盘空", right: R.length ? R.map((i) => i + 1).join(" ") : "右盘空" },
        { b: "buttons", items: [{ t: `称一下（还剩 ${2 - s.weighs} 次）`, cmd: "weigh", on: live && s.weighs < 2 && L.length > 0 && L.length === R.length }] },
        { b: "log", title: "称过的结果", lines: s.log },
        ...(live ? [{ b: "choices" as const, cmd: "guess", title: "想好了？点出假币", items: s.pan.map((_, i) => ({ t: `${i + 1}`, v: i })) }] : []),
        ...(s.results.length ? [{ b: "log" as const, title: "每题答案", lines: s.results }] : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done) bad();
    if(cmd==="vote"){
      const i=idx(p?.i,COINS);
      s.votes![seat]=i;
      return;
    }
    if(cmd==="exclude"){
      const i=idx(p?.i,COINS),m=s.marks[seat];
      s.marks[seat]=m.includes(i)?m.filter(v=>v!==i):[...m,i];
      return;
    }
    if(cmd==="group"){
      if(s.weighs||s.round===3)bad();
      s.pan=[1,1,1,2,2,2,0,0,0];s.tilt=0;return;
    }
    if(cmd==="place"){
      const i=idx(p?.i,COINS);
      if(s.weighs>=2 || (p?.pan!==1&&p?.pan!==2))bad();
      s.pan[i]=p.pan;s.tilt=0;return;
    }
    if (cmd === "pan") {
      if (s.weighs >= 2) bad();
      const i = idx(p?.i, COINS);
      s.pan[i] = (s.pan[i] + 1) % 3;s.tilt=0;
    } else if (cmd === "weigh") {
      const L = fcSide(s, 1),
        R = fcSide(s, 2);
      if (s.weighs >= 2 || !L.length || L.length !== R.length) bad();
      s.weighs++;
      const res = L.includes(s.fake) ? 1 : R.includes(s.fake) ? 2 : 0;
      const down=!res||s.heavy?res:3-res;
      s.tilt=down===1?-1:down===2?1:0;
      s.log.push(`${L.map((i) => i + 1).join(" ")} 对 ${R.map((i) => i + 1).join(" ")}：${["一样重", "左边重", "右边重"][down]}`);
      s.cand = s.cand.map((c, i) => c && (res === 0 ? s.pan[i] === 0 : s.pan[i] === res));
    } else if (cmd === "guess") {
      const g = idx(p?.v, COINS),
        ok = g === s.fake;
      if (p?.joint && s.votes![other(seat)]!==g)bad();
      if (ok) s.solved++;
      s.results.push(`第 ${s.round} 题：猜 ${g + 1}，${ok ? "答对了" : `其实是 ${s.fake + 1}`}`);
      if (s.round >= 3) s.done = true;
      else {
        s.round++;
        fcSetup(s);
      }
    } else bad();
  },
  end: (s) => (s.done ? together("找假币", `解开 ${s.solved} / 3`, s.results, { solved: s.solved }) : null),
  bot(s) {
    if (s.done) return null;
    const cand = s.cand.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
    if (s.weighs >= 2 || cand.length === 1) return ["guess", { v: pick(s, cand) }];
    const third = Math.ceil(cand.length / 3),
      want = Array(COINS).fill(0);
    cand.slice(0, third).forEach((i) => (want[i] = 1));
    cand.slice(third, third * 2).forEach((i) => (want[i] = 2));
    const off = want.findIndex((v, i) => v !== s.pan[i]);
    return off >= 0 ? ["pan", { i: off }] : ["weigh", {}];
  },
};

// ---------- 一眼找同 ----------
const SYMS = Object.keys(animals);
const SPOT_WIN = 5;
interface SP extends MiniState {
  album:string[];streak:[number,number];
  focus:[number,number];
  masked:[number[],number[]];
  used:[boolean,boolean];
  round: number;
  top: string[];
  bottom: string[];
  same: string;
  locked: [boolean, boolean];
  score: [number, number];
  last: string;
}
function spDeal(s: SP) {
  const pool = shuffle(s, SYMS);s.masked=[[],[]];s.used=[false,false];
  s.same = pool[0];
  const n = s.round<=2?4:s.round<=5?6:9;
  s.top = shuffle(s, [pool[0], ...pool.slice(1, n)]);
  s.bottom = shuffle(s, [pool[0], ...pool.slice(n, n*2-1)]);
  s.locked = [false, false];
}
const spOver = (s: SP) => Math.max(...s.score) >= SPOT_WIN || s.round > 9;
export const spot: MiniDef<SP> = {
  id: "m-spot",
  init(seed) {
    const s: SP = {album:[],streak:[0,0],focus:[1,1],masked:[[],[]],used:[false,false], r: seed, round: 1, top: [], bottom: [], same: "", locked: [false, false], score: [0, 0], last: "" };
    spDeal(s);
    return s;
  },
  view(s, seat) {
    const over = spOver(s),
      live = !over && !s.locked[seat];
    return {
      safari:{album:s.album,streak:s.streak[seat],focus:s.focus[seat],masked:s.masked[seat],rivalUsed:s.used[other(seat)],used:s.used[seat]},
      status: over ? "比完了" : s.locked[seat] ? "点错了，这一轮等 TA" : "下排点同款 · 聚焦帮自己也会帮 TA",
      turn: null,
      score: s.score,
      round: s.round,
      blocks: [
        { b: "grid", cols: 3, cmd: "none", shape: "card", cells: s.top.map((t) => ({ t })) },
        { b: "grid", cols: 3, cmd: "tap", shape: "card", cells: s.bottom.map((t) => ({ t, ...(live ? { on: 1 as const } : {}) })) },
        ...(s.last ? [{ b: "text" as const, text: s.last, size: "small" as const }] : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (spOver(s) || s.locked[seat]) bad();
    if(cmd==="focus"){
      if(!s.focus[seat]||s.used[seat])bad();
      s.focus[seat]--;s.used[seat]=true;
      for(const q of [seat,other(seat)]){
        const options=s.bottom.flatMap((k,i)=>k!==s.same&&!s.masked[q].includes(i)?[i]:[]);
        s.masked[q].push(...shuffle(s,options).slice(0,q===seat?Math.ceil(s.bottom.length/3):1));
      }
      return;
    }
    if(cmd!=="tap")bad();
    if (s.locked[seat]) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, s.bottom.length);
    if(s.masked[seat].includes(i))bad();
    if (s.bottom[i] === s.same) {
      s.album.push(s.same);
      s.streak[other(seat)]=0;
      if(++s.streak[seat]%2===0)s.focus[seat]=1;
      s.score[seat]++;
      s.last = `上一轮 ${who(seat)} 先找到了 ${s.same}`;
    } else {
      s.locked[seat] = true;
      if (!s.locked[other(seat)]) return;
      s.streak=[0,0];
      s.last = `上一轮两人都点错了，答案是 ${s.same}`;
    }
    s.round++;
    if (!spOver(s)){if(s.round===6)s.focus=[1,1];spDeal(s);}
  },
  end: (s) => (spOver(s) ? winner("一眼找同", lead(s.score), s.score) : null),
  bot(s, seat) {
    if (spOver(s) || s.locked[seat]) return null;
    const right = s.bottom.indexOf(s.same);
    return ["tap", { i: rand(s) < 0.8 ? right : pick(s,s.bottom.map((_,i)=>i).filter(i=>!s.masked[seat].includes(i))) }];
  },
};

// ---------- 接水管 ----------
const PN = 5;
const PIPE: Record<number, string> = { 10: "━", 5: "┃", 3: "┗", 6: "┏", 12: "┓", 9: "┛" };
const DIRS = [
  [1, -PN],
  [2, 1],
  [4, PN],
  [8, -1],
] as const;
const rot = (t: number) => ((t << 1) | (t >> 3)) & 15;
const opp = (d: number) => ((d << 2) | (d >> 2)) & 15;
interface PI extends MiniState {
  link:number;joined:boolean;
  round:number;
  helpers:[number,number];
  used:boolean;
  stop:number;

  synced:number;
  tile: number[];
  sol: (number | null)[];
  taps: number;
}
const PI_TAPS = 80;
/** Cells that water reaches from the left of the middle row. */
function piFlow(s: PI) {
  const start = 2 * PN,
    seen = new Set<number>();
  if (!(s.tile[start] & 8)) return seen;
  const q = [start];
  seen.add(start);
  while (q.length) {
    const i = q.shift() as number;
    for (const [d, step] of DIRS) {
      if (!(s.tile[i] & d)) continue;
      const j = i + step,
        c = i % PN;
      if (j < 0 || j >= PN * PN || (d === 2 && c === PN - 1) || (d === 8 && c === 0)) continue;
      if (seen.has(j) || !(s.tile[j] & opp(d))) continue;
      seen.add(j);
      q.push(j);
    }
  }
  return seen;
}
const piDone = (s: PI) => [...piFlow(s)].some((i) => i % PN === PN - 1 && s.tile[i] & 2);
const piOver = (s: PI) => (s.round===3&&piDone(s)) || s.taps >= PI_TAPS;
function piBuild(s:PI){
    s.round++;
    s.sol=Array(25).fill(null);
    s.link=-1;s.joined=false;s.helpers=[-1,-1];s.used=false;
    // Build a continuous line through the five columns with progressively
    // deeper switchbacks. The final valve is always on the east edge.
    const plans=[
      [[2,1,1,2],[1,1,2,2],[2,3,3,3]],
      [[1,3,1,2],[0,2,2,4],[2,0,3,2]],
      [[0,4,0,3],[4,0,3,0],[1,4,0,4]]
    ];
    let row=2;
    const turns=pick(s,plans[s.round-1]),flip=rand(s)<.5;
    const path:number[]=[];
    for(let c=0;c<4;c++){
      const next=flip?4-turns[c]:turns[c];
      path.push(row*PN+c);
      while(row!==next){row+=Math.sign(next-row);path.push(row*PN+c)}
    }
    path.push(row*PN+4);
    s.stop=path[Math.floor(path.length/2)];

    path.forEach((i, k) => {
      const dirOf = (a: number, b: number) => DIRS.find(([, step]) => a + step === b)?.[0] as number;
      const inn = k === 0 ? 8 : dirOf(i, path[k - 1]),
        out = k === path.length - 1 ? 2 : dirOf(i, path[k + 1]);
      s.sol[i] = inn | out;
    });
    s.tile = s.sol.map((t) => {
      let v = t ?? pick(s, [10, 3]);
      for (let k = Math.floor(rand(s) * 4); k > 0; k--) v = rot(v);
      return v;
    });
    // Start with a real valve problem, not a pre-aligned assist.
    if(s.tile[s.stop]===s.sol[s.stop])s.tile[s.stop]=rot(s.tile[s.stop]);
    if (piDone(s)) s.tile[2 * PN] = rot(s.tile[2 * PN]);
 }
export const pipes:MiniDef<PI>={
  id:"m-pipes",
  init(seed){
    const s:PI={link:-1,joined:false,r:seed,round:0,helpers:[-1,-1],used:false,stop:-1,synced:0,tile:[],sol:[],taps:0};
    piBuild(s);return s;
  },
  view(s) {
    const over = piOver(s),
      wet = piFlow(s);
    return {
      round:s.round,
      works:{link:s.link,joined:s.joined,stage:s.round,helpers:s.helpers,used:s.used,need:s.stop,done:s.synced},
      status: over ? (piDone(s) ? "水流过去了 🌷" : "水管没接上") : "把水从水车引到下方任意花盆",
      turn: null,
      scoreLabel: `已转 ${s.taps} / ${PI_TAPS} 次`,
      blocks: [
        { b: "text", text: "从顶部水车接到下方任意一盆花", size: "small" },
        {
          b: "grid",
          cols: PN,
          cmd: "turn",
          shape: "square",
          cells: s.tile.map((t, i) => ({ t: PIPE[t], ...(wet.has(i) ? { hl: 1 as const } : {}), ...(over ? {} : { on: 1 as const }) })),
        },
      ],
    };
  },
  act(s,seat,cmd,p){
    if(piOver(s))bad();
    if(cmd==="link"){
      if(s.joined)bad();
      const i=idx(p?.i,25);
      s.link=s.link===i*2+seat?-1:i*2+seat;
      return;
    }
    if(cmd==="align"){
      if(s.used)bad();
      s.helpers[seat]=s.helpers[seat]===s.stop?-1:s.stop;
      if(!s.helpers.every(i=>i===s.stop))return;
      s.tile[s.stop]=s.sol[s.stop]!;
      s.helpers=[-1,-1];s.used=true;s.synced++;
    }else{
      if(cmd!=="turn")bad();
      const i=idx(p?.i,25);
      const j=Math.floor(s.link/2);
      if(cmd==="turn" && p?.joint!==undefined){
        if(s.joined||s.link<0||s.link%2===seat||p.joint!==s.link||Math.abs(Math.floor(i/5)-Math.floor(j/5))+Math.abs(i%5-j%5)!==1)bad();
        s.tile[j]=p.ccw===true?rot(s.tile[j]):rot(rot(rot(s.tile[j])));
        s.joined=true;s.link=-1;
      }
      s.tile[i]=p?.ccw===true?rot(rot(rot(s.tile[i]))):rot(s.tile[i]);
    }
    s.taps++;
    if(piDone(s)&&s.round<3)piBuild(s);
  },
  end: (s) => (piOver(s) ? together("接水管", piDone(s) ? `转了 ${s.taps} 次接通` : "没接上", [`完成 ${s.round-Number(!piDone(s))} 站 · 合力校正 ${s.synced} 次`], { done: piDone(s) ? 1 : 0 }) : null),
  bot(s) {
    if (piOver(s)) return null;
    const off = s.sol.map((t, i) => (t !== null && t !== s.tile[i] ? i : -1)).filter((i) => i >= 0);
    const i=off[0];
    return ["turn",{i,ccw:rot(s.sol[i]!)===s.tile[i]}];
  },
};
