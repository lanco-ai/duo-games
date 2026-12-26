// Batch 7: quick hands and quick heads. These read the server clock, so
// they suit two phones in the same room better than a slow connection.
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
  type Cell,
  type MiniDef,
  type MiniState,
} from "../kit";

const lead = (score: number[]) =>
  (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const who = (seat: Seat) => (seat === 0 ? "玩家 1" : "玩家 2");

export type ReflexData = {
  brace?: boolean;
  rivalBrace?:boolean;
  blocksLeft?:number;
  rivalUsed?:number;
  rivalBeat?:number;
  resource?: boolean;
  beacon?: number;
  chain?: number[];
  shown?: boolean;
  star?: boolean;
  start?: number | null;
  target?: number;
  stop?: number | null;
  deadline?: number | null;
  used?: number;
  beat?: number;
  drag?: number;
  last?: number;
  reverse?: boolean;
  readWord?: boolean;
  lastError?: number;
  roundMs?: number;
  retry?: boolean;
  blocked?: boolean;
  mole?: number;
  until?: number;
  padWait?: number;
  lane?: number;
  canFeint?: boolean;
  fooled?: boolean;
  resonance?: boolean;
  errors?: [number, number];
  staked?: boolean;
  sequence?: number[];
  length?: number;
  pos?: number;
  shield?: boolean;
  faded?: number;
  holder?: Seat | null;
  haul?: string;
  order?: number[];
  tide?: number;
  flags?: (Seat | null)[];
  clean?: boolean;
  cap?: number;
  layers?: number[];
  step?: number;
  rivalStep?: number;
  inverse?: boolean;
  course?: string;
  rebound?: boolean;
  follow?: boolean;
};
export const TUG_BEAT=1250;
export const TUG_TIME=20000;
export const tugPhase=(deadline:number,now:number)=>{
 const t=Math.max(0,now-deadline+TUG_TIME), beat=Math.floor(t/TUG_BEAT);
 const phase=(t%TUG_BEAT)/TUG_BEAT;
 return {beat,phase,gold:phase>=.33 && phase<=.67};
};

// ---------- 快手抢答 ----------
interface QD extends MiniState {
  round: number;
  at: number | null;
  shown: boolean;
  star: boolean;
  decoyOffset: number;
  lane: number;
  bells: [boolean, boolean];
  flash: [number, number];
  score: [number, number];
  log: string[];
}
const qdLanes = (round: number) => round < 2 ? 1 : round === 2 ? 2 : 3;
const QD_WIN = 3;
const qdOver = (s: QD) => Math.max(...s.score) >= QD_WIN;
function qdNext(s: QD, w: Seat, why: string) {
  s.score[w]++;
  s.log.push(`第 ${s.round + 1} 回：${who(w)}${why}`);
  s.round++;
  s.at = null;
  s.shown = false;
  s.star = false;
  s.flash = [0, 0];
}
export const quickdraw: MiniDef<QD> = {
  id: "m-quickdraw",
  clock: ["at", "flash"],
  init: (seed) => ({
    r: seed,
    round: 0,
    at: null,
    shown: false,
    star: false,
    decoyOffset: 0,
    lane: 0,
    bells: [true, true],
    flash: [0, 0],
    score: [0, 0],
    log: [],
  }),
  view(s, seat) {
    const over = qdOver(s);
    const flower = s.round >= 2 && s.round % 2 === 0;
    const double = s.round >= 2;
    return {
      reflex: {
        shown: s.shown,
        star: s.star,
        lane: s.shown ? s.lane : undefined,
        canFeint: s.bells[seat] && !over && !s.shown,
        fooled: !!s.flash[seat],
      },
      status: over
        ? "决出胜负了"
        : (double ? (s.round > 2 ? "三灯择一 · " : "双灯择一 · ") : "") +
          (flower ? "只拍花朵，别碰爱心" : "只拍爱心，别碰星星"),
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `先赢 ${QD_WIN} 回`,
      blocks: [
        { b: "text", text: over ? "🏆" : s.shown ? "💖" : "…", size: "big" },
        {
          b: "buttons",
          items: Array.from({ length: qdLanes(s.round) }, (_, i) => ({
            t: ["左灯","中灯","右灯"].filter((_,j)=>qdLanes(s.round)===3 || (double ? j!==1 : j===1))[i],
            cmd: "tap",
            p: { i },
            on: !over,
          })),
        },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (qdOver(s)) bad();
    if (cmd === "feint") {
      if (!s.bells[seat] || s.shown) bad();
      s.bells[seat] = false;
      s.flash[other(seat)] = now + 420;
      return;
    }
    if (cmd !== "tap") bad();
    const lane = s.round < 2 ? 0 : idx(p?.i, qdLanes(s.round));
    if (s.shown && lane !== s.lane) qdNext(s, other(seat), "赢了，TA 拍错灯了");
    else if (s.shown)
      qdNext(s, seat, `先拍中，用时 ${Math.max(0, now - s.at!)} ms`);
    else qdNext(s, other(seat), "赢了，TA 按早了");
  },
  tick(s, now) {
    if (qdOver(s) || s.shown) return false;
    let changed = false;
    for (const k of [0, 1])
      if (s.flash[k] && now >= s.flash[k]) {
        s.flash[k] = 0;
        changed = true;
      }
    if (s.at === null) {
      s.lane = s.round < 2 ? 0 : Math.floor(rand(s) * qdLanes(s.round));
      s.at = now + 1800 + Math.floor(rand(s) * 2700);
      s.decoyOffset = 650 + Math.floor(rand(s) * 850);
      return changed;
    }
    if (now < s.at) {
      const star =
        s.at - now < s.decoyOffset && s.at - now > s.decoyOffset - 400;
      if (star === s.star) return changed;
      s.star = star;
      return true;
    }
    s.star = false;
    s.flash = [0, 0];
    s.at = now;
    s.shown = true;
    return true;
  },
  end: (s) => (qdOver(s) ? winner("快手抢答", lead(s.score), s.score) : null),
  bot: (s) => (qdOver(s) || !s.shown ? null : ["tap", { i: s.lane }]),
};

// ---------- 掐秒表 ----------
interface SW extends MiniState {
  exact: [boolean,boolean];
  round: number;
  target: number;
  start: number | null;
  stops: [number | null, number | null];
  errors?: [number, number];
  resonance: [boolean, boolean];
  bets: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const SW_N = 5;
function swTarget(s: SW) {
  s.target =
    3 + Math.floor(rand(s) * (s.round < 2 ? 4 : 6)) + (s.round >= 3 ? 0.5 : 0);
}
export const stopwatch: MiniDef<SW> = {
  id: "m-stopwatch",
  clock: ["start"],
  init(seed) {
    const s: SW = {
      r: seed,
      round: 0,
      exact: [false,false],
      target: 5,
      start: null,
      stops: [null, null],
      resonance: [true, true],
      bets: [false, false],
      score: [0, 0],
      log: [],
    };
    swTarget(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= SW_N;
    return {
      reflex: {
        target: s.target,
        start: s.start,
        stop: s.stops[seat],
        lastError: s.errors?.[seat],
        errors: s.errors,
        resonance: s.resonance[seat],
        staked: s.bets[seat],
      },
      status: over
        ? "五回都掐完了"
        : s.start === null
          ? "准备…"
          : s.stops[seat] !== null
            ? "等 TA 按"
            : `心里默数 ${s.target} 秒，到了就按`,
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `共振赛 · ${SW_N} 回`,
      blocks: [
        { b: "text", text: over ? "⏱️" : `目标 ${s.target} 秒`, size: "big" },
        {
          b: "buttons",
          items: [
            {
              t: "停！",
              cmd: "stop",
              on: !over && s.start !== null && s.stops[seat] === null,
            },
          ],
        },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (
      cmd !== "stop" ||
      s.round >= SW_N ||
      s.start === null ||
      s.stops[seat] !== null
    )
      bad();
    if (now < s.start!) bad();
    if(p?.exact === true && (p?.sync === true || s.round<1)) bad();
    s.exact[seat]=p?.exact===true;
    if (p?.sync === true) {
      if (!s.resonance[seat]) bad();
      s.bets[seat] = true;
    }
    s.stops[seat] = now - s.start!;
    if (s.stops[0] === null || s.stops[1] === null) return;
    const goal = s.target * 1000,
      [a, b] = s.stops.map((x) => Math.abs((x as number) - goal)),
      fmt = (x: number) => ((x as number) / 1000).toFixed(2);
    s.errors = [s.stops[0] - goal, s.stops[1] - goal];
    // A resonance stop replaces an individual guess. No trace of it is
    // exposed to the other seat until both players have stopped.
    const close =
      Math.max(a, b) <= 400 && Math.abs(s.stops[0] - s.stops[1]) <= 250;
    for (const k of [0, 1]) {
      if (s.exact[k]) {
        if(Math.abs(s.errors[k]) <= 150) s.score[k]+=2;
      } else if (s.bets[k]) {
        s.resonance[k] = false;
        if (close) s.score[k] += 2;
      } else if (k === 0 ? a < b : b < a) s.score[k]++;
    }
    const sync = s.bets.some(Boolean)
      ? " · 共振" + (close ? "成功" : "落空")
      : "";
    s.log.push(
      `目标 ${s.target} 秒 · ${fmt(s.stops[0])} / ${fmt(s.stops[1])} 秒` + sync + s.exact.map((x,i)=>x?" · "+who(i as Seat)+"手刹"+(Math.abs(s.errors![i])<=150?"成功":"落空"):"").join(""),
    );
    s.bets = [false, false];
    s.round++;
    s.start = null;
    s.stops = [null, null];
    swTarget(s);
  },
  tick(s, now) {
    if (s.round >= SW_N || s.start !== null) return false;
    s.start = now + 900;
    return true;
  },
  end: (s) =>
    s.round >= SW_N ? winner("掐秒表", lead(s.score), s.score) : null,
  bot: (s, seat) =>
    s.round >= SW_N || s.start === null || s.stops[seat] !== null
      ? null
      : ["stop", {}],
};

// ---------- 拔河 ----------
const TUG_END = 12;
interface TG extends MiniState {
  brace:[boolean,boolean];
  blocksLeft:[number,number];
  rope: number; // negative toward seat 0
  deadline: number | null;
  timeUp: boolean;
  beat:[number,number];
  used:[number,number];
  last:[number,number];
}
const tgOver = (s: TG) => Math.abs(s.rope) >= TUG_END || s.timeUp;
export const tug: MiniDef<TG> = {
  id: "m-tug",
  clock: ["deadline"],
  init: (seed) => ({ r: seed, brace:[false,false],blocksLeft:[2,2], rope: 0, deadline: null, timeUp: false, beat:[-1,-1],used:[0,0],last:[0,0] }),
  view(s, seat) {
    const over = tgOver(s),
      mine = seat === 0 ? -s.rope : s.rope;
    // Your side is always on the left: in your coordinates the bow sits
    // at -mine, and both ends are drawn in each player's colour.
    const you = seat === 0 ? "a" : "b",
      them = seat === 0 ? "b" : "a";
    const cells: Cell[] = Array.from({ length: TUG_END * 2 + 1 }, (_, i) => {
      const pos = i - TUG_END;
      return pos === -mine ? { t: "🎀", k: "x" } : { k: pos < 0 ? you : them, dim: 1 };
    });
    return {
      reflex:{brace:s.brace[seat],rivalBrace:s.brace[1-seat],rivalBeat:s.beat[1-seat],rivalUsed:s.used[1-seat],blocksLeft:s.blocksLeft[seat],deadline:s.deadline,beat:s.beat[seat],used:s.used[seat],drag:mine/TUG_END,last:s.last[seat]},
      status: over ? "拔河结束" : s.deadline === null ? "准备…" : mine > 0 ? "你占上风，继续拉！" : mine < 0 ? "快拉！要被拉过去了" : "使劲拉！",
      turn: null,
      blocks: [
        { b: "grid", cols: cells.length, cmd: "none", cells },
        { b: "buttons", items: [{ t: "拉！💪", cmd: "pull", on: !over && s.deadline !== null }] },
        { b: "text", text: "每拍可拉两次，第一下在金区拉三格。二十秒看谁领先。", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, _p, now) {
    if ((cmd !== "pull" && cmd !== "brace") || tgOver(s) || s.deadline === null) bad();
    if (now >= (s.deadline as number)) {
      s.timeUp = true;
      return;
    }
    const {beat,gold}=tugPhase(s.deadline!,now);
    if(s.beat[seat]!==beat){s.beat[seat]=beat;s.used[seat]=0;}
    if(s.used[seat]>=2) return;
    if(cmd==="brace"){
      if(s.brace[seat] || s.blocksLeft[seat]<=0)bad();
      s.brace[seat]=true;
      s.blocksLeft[seat]--;
      s.last[seat]=0;
      s.used[seat]++;
      return;
    }
    const target=1-seat;
    const power = s.brace[target]?0:gold && s.used[seat]===0?3:1;
    s.brace[target]=false;
    s.last[seat]=power;
    s.used[seat]++;
    s.rope = Math.max(-TUG_END,Math.min(TUG_END,s.rope+(seat===0?-power:power)));
  },
  tick(s, now) {
    if (tgOver(s)) return false;
    if (s.deadline === null) {
      s.deadline = now + TUG_TIME;
      return true;
    }
    if (now < s.deadline) return false;
    s.timeUp = true;
    return true;
  },
  end: (s) =>
    tgOver(s) ? winner("拔河", s.rope === 0 ? null : s.rope < 0 ? 0 : 1, null, [`蝴蝶结停在离中间 ${Math.abs(s.rope)} 格的地方`]) : null,
  bot: (s) => (tgOver(s) || s.deadline === null || rand(s) < 0.5 ? null : ["pull", {}]),
};

// ---------- 记忆闪灯 ----------
const PADS = ["❤️", "💙", "💛", "💚"];
interface SM extends MiniState {
  beacon?:number;
  seq: number[];
  round: number;
  shield: boolean;
  faded: number;
  turn: Seat;
  hidden: boolean;
  pos: number;
  failed: boolean;
}
const backwards = (s: SM) => s.seq.length % 3 === 0;
const sequenceAt = (s: SM) =>
  s.seq[backwards(s) ? s.seq.length - 1 - s.pos : s.pos];
const smOver = (s: SM) => s.failed || s.seq.length > 20;
export const simon: MiniDef<SM> = {
  id: "m-simon",
  init(seed) {
    const s: SM = {
      r: seed,
      seq: [],
      round: 0,
      shield: false,
      faded: -1,
      turn: (seed % 2) as Seat,
      hidden: false,
      pos: 0,
      failed: false,
    };
    s.seq.push(Math.floor(rand(s) * 4));
    return s;
  },
  view(s, seat) {
    const over = smOver(s),
      can = !over && s.turn === seat;
    return {
      round: s.round,
      reflex: {
        reverse: backwards(s),
        beacon:s.beacon,
        length: s.seq.length,
        pos: s.pos,
        shield: s.shield,
        faded: s.faded,
        sequence: s.hidden || over ? undefined : s.seq.slice(),
      },
      status: over
        ? "灯灭了"
        : !s.hidden
          ? can
            ? s.seq.length >= 3
              ? "一起记，开始后轮流点一盏"
              : `记住这 ${s.seq.length} 盏灯，准备好就开始`
            : "一起记，等会儿轮到 TA 按"
          : can
            ? `${backwards(s) ? "倒序" : "顺序"}点出来（第 ${s.pos + 1}/${s.seq.length} 个）`
            : s.seq.length >= 3
              ? "TA 正在接灯，下一盏交给你"
              : "TA 正在凭记忆点灯",
      turn: over ? null : s.turn,
      score: [s.seq.length - 1, s.seq.length - 1],
      scoreLabel: "一起记住的长度",
      blocks: [
        ...(!s.hidden && !over
          ? [
              {
                b: "text" as const,
                text: s.seq.map((p) => PADS[p]).join(" "),
                size: "big" as const,
              },
            ]
          : []),
        {
          b: "grid",
          cols: 2,
          cmd: "pad",
          cells: PADS.map(
            (t): Cell => ({
              t,
              k: "w",
              ...(can && s.hidden ? { on: 1 as const } : {}),
            }),
          ),
        },
        {
          b: "buttons",
          items: [{ t: "记住了，开始", cmd: "go", on: can && !s.hidden }],
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (smOver(s)) bad();
    if(cmd==="guide"){
      if(!s.hidden || !s.shield || seat===s.turn) bad();
      s.shield=false;
      s.beacon=sequenceAt(s);
      s.round++;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "go") {
      if (s.hidden) bad();
      s.hidden = true;
      s.round++;
      s.faded = -1;
      s.pos = 0;
      return;
    }
    if (cmd !== "pad" || !s.hidden) bad();
    const v = idx(p?.i, 4);
    s.beacon=undefined;
    s.round++;
    s.faded = -1;
    if (v !== sequenceAt(s)) {
      if (s.shield) {
        s.shield = false;
        s.faded = v;
        return;
      }
      s.failed = true;
      return;
    }
    s.pos++;
    if (s.pos === s.seq.length) {
      if (s.seq.length % 3 === 0) s.shield = true;
      s.seq.push(Math.floor(rand(s) * 4));
      s.hidden = false;
      s.pos = 0;
      s.turn = other(seat);
    } else if (s.seq.length >= 3) s.turn = other(seat);
  },
  end: (s) =>
    smOver(s)
      ? together("记忆闪灯", `一起记住了 ${s.seq.length - 1} 个`, [], {
          length: s.seq.length - 1,
        })
      : null,
  bot(s, seat) {
    if (smOver(s) || s.turn !== seat) return null;
    if (!s.hidden) return ["go", {}];
    return [
      "pad",
      { i: rand(s) < 0.92 ? sequenceAt(s) : (sequenceAt(s) + 1) % 4 },
    ];
  },
};

// ---------- 打地鼠 ----------
const WH_TOTAL = 20;
interface WH extends MiniState {
  chain:[number,number];
  /** Counts moles, so a late tap on the last one can't hit the next. */
  round: number;
  mole: number;
  until: number;
  next: number;
  spawned: number;
  trap: number;
  thorn: number;
  nut: number;
  holder: Seat | null;
  haul: string;
  missed: [boolean, boolean];
  score: [number, number];
}
function whGone(s: WH, now: number) {
  s.mole = -1;
  s.holder = null;
  s.chain=[0,0];
  s.haul = "地鼠溜走了";
  s.next = now + 400;
}
const whOver = (s: WH) => s.spawned >= WH_TOTAL && s.mole < 0;
export const whack: MiniDef<WH> = {
  id: "m-whack",
  clock: ["until", "next"],
  init: (seed) => ({
    r: seed,
    round: 0,
    mole: -1,
    until: 0,
    next: 0,
    spawned: 0,
    chain:[0,0],
    trap: -1,
    thorn: -1,
    nut: -1,
    holder: null,
    haul: "",
    missed: [false, false],
    score: [0, 0],
  }),
  view(s, seat) {
    const over = whOver(s);
    const live = s.mole >= 0 && !s.missed[seat];
    return {
      round: s.round,
      reflex: { chain:s.chain.slice(), mole: s.mole, until: s.until, holder: s.holder, haul: s.haul },
      status: over
        ? "地鼠都跑光了"
        : s.mole >= 0 && s.missed[seat]
          ? "敲到刺球，等下一只"
          : s.mole >= 0
            ? s.spawned % 5 === 0
              ? "黄金鼠！抢 3 分"
              : "快敲！"
            : `准备…（还有 ${WH_TOTAL - s.spawned} 只）`,
      turn: null,
      score: s.score,
      scoreLabel: "黄金鼠 ×3",
      blocks: [
        {
          b: "grid",
          cols: 3,
          cmd: "whack",
          cells: Array.from(
            { length: 9 },
            (_, i): Cell =>
              s.mole >= 0 && [s.mole, s.trap, s.thorn, s.nut].includes(i)
                ? {
                    t: i === s.mole ? "🐹" : i === s.nut ? "果" : "刺",
                    k: i === s.mole ? "y" : "z",
                    on: live ? 1 : undefined,
                  }
                : { t: "🕳️", k: "z" },
          ),
        },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (cmd !== "whack" || whOver(s)) bad();
    if (s.mole < 0 || s.missed[seat]) bad();
    const i = idx(p?.i, 9);
    if (now >= s.until) {
      whGone(s, now);
      return;
    }
    if (i === s.trap || i === s.thorn) {
      s.missed[seat] = true;
      return;
    }
    if (i === s.nut) {
      s.holder = seat;
      s.nut = -1;
      return;
    }
    if (i !== s.mole) bad();
    const bonus =
      s.holder === seat ? 2 : s.holder !== null && s.spawned >= 11 ? 1 : 0;
    const steal = s.chain[other(seat)]>=2;
    s.chain[seat]++;
    s.chain[other(seat)]=0;
    const points = (s.spawned % 5 === 0 ? 3 : 1) + bonus + (steal || s.chain[seat]%3===0 ? 1 : 0);
    s.score[seat] += points;
    s.haul =
      who(seat) +
      (steal ? "断连" : s.chain[seat]%3===0 ? "三连" : bonus === 2 ? "连击" : bonus === 1 ? "截胡" : "命中") +
      " +" +
      points;
    s.holder = null;
    s.mole = -1;
    s.next = now + 430 - 10 * s.spawned;
  },
  tick(s, now) {
    if (whOver(s)) return false;
    if (s.mole >= 0) {
      if (now < s.until) return false;
      whGone(s, now);
      return true;
    }
    if (s.spawned >= WH_TOTAL || now < s.next) return false;
    s.mole = Math.floor(rand(s) * 9);
    s.spawned++;
    const holes = shuffle(
      s,
      [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => i !== s.mole),
    );
    s.trap = s.spawned > 5 ? holes[0] : -1;
    s.nut = s.spawned > 5 ? holes[1] : -1;
    s.thorn = s.spawned > 15 ? holes[2] : -1;
    s.missed = [false, false];
    s.round = s.spawned;
    s.until = now + 1300 - 35 * (s.spawned - 1);
    return true;
  },
  end: (s) => (whOver(s) ? winner("打地鼠", lead(s.score), s.score) : null),
  bot: (s) =>
    whOver(s) || s.mole < 0 || rand(s) < 0.3 ? null : ["whack", { i: s.mole }],
};

// ---------- 数字快找 ----------
interface SC extends MiniState {
  anchors:[boolean,boolean];
  board: number[];
  flags: (Seat | null)[];
  tide: [number, number];
  clean: [boolean, boolean];
  next: [number, number];
  slips: [number, number];
  /** After a wrong tap, taps before this time are ignored. */
  wait: [number, number];
  win: Seat | null;
}
// The two phones can be swept by different tides, but the cell id stays
// constant. Rotate at the two headlands, drift alternating rows/columns
// at each opponent capture. Every transform is a permutation.
function schulteOrder(n: number, tide: number) {
  return Array.from({ length: 25 }, (_, i) => {
    let x = i % 5,
      y = Math.floor(i / 5);
    for (let t = 0; t < tide; t++) {
      if (t % 2) y = (y + (x % 2 ? 4 : 1)) % 5;
      else x = (x + (y % 2 ? 4 : 1)) % 5;
    }
    if (n > 20) return 24 - (y * 5 + x);
    if (n > 10) return x * 5 + 4 - y;
    return y * 5 + x;
  });
}
export const schulte: MiniDef<SC> = {
  id: "m-schulte",
  clock: ["wait"],
  init(seed) {
    const s: SC = {
      r: seed,
      board: [],
      flags: [null, null, null, null, null],
      anchors:[true,true],
      tide: [0, 0],
      clean: [true, true],
      next: [1, 1],
      slips: [0, 0],
      wait: [0, 0],
      win: null,
    };
    s.board = shuffle(
      s,
      Array.from({ length: 25 }, (_, i) => i + 1),
    );
    return s;
  },
  view(s, seat) {
    const over = s.win !== null,
      n = s.next[seat];
    return {
      reflex: {
        resource:s.anchors[seat],
        padWait: s.wait[seat],
        flags: s.flags.slice(),
        tide: s.tide[seat],
        clean: s.clean[seat],
        order: schulteOrder(n, s.tide[seat]),
      },
      status: over ? "有人找完了" : `找 ${n}（按 1 到 25 的顺序点）`,
      turn: null,
      score: [s.next[0] - 1, s.next[1] - 1],
      scoreLabel: "找到第几个了",
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "find",
          cells: s.board.map(
            (v): Cell => ({
              t: String(v),
              k: v < n ? (seat === 0 ? "a" : "b") : "w",
              ...(v < n ? { dim: 1 as const } : over ? {} : { on: 1 as const }),
            }),
          ),
        },
        {
          b: "text",
          text: `点错一次停半拍。你点错了 ${s.slips[seat]} 次`,
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if(cmd==="anchor") {
      if(s.win!==null || !s.anchors[seat] || s.tide[seat]===0)bad();
      s.tide[seat]=0;
      s.anchors[seat]=false;
      return;
    }
    if (cmd !== "find" || s.win !== null) bad();
    if (p?.tide !== undefined && p.tide !== s.tide[seat]) bad("STALE");
    const v = s.board[idx(p?.i, 25)];
    if (v < s.next[seat]) bad();
    if (now < s.wait[seat]) return;
    if (v !== s.next[seat]) {
      s.slips[seat]++;
      s.clean[seat] = false;
      s.wait[seat] = now + 600;
      return;
    }
    if (v % 5 === 0) {
      const island = v / 5 - 1;
      if (s.flags[island] === null && s.clean[seat]) {
        s.flags[island] = seat;
        if (v < 25) s.tide[other(seat)]++;
      }
      s.clean[seat] = true;
    }
    s.next[seat]++;
    if (s.next[seat] > 25) s.win = seat;
  },
  end: (s) =>
    s.win === null
      ? null
      : winner("数字快找", s.win, null, [
          `点错：玩家 1 ${s.slips[0]} 次，玩家 2 ${s.slips[1]} 次`,
        ]),
  bot(s, seat) {
    if (s.win !== null) return null;
    if (rand(s) < 0.4) return null;
    return ["find", { i: s.board.indexOf(s.next[seat]) }];
  },
};

// ---------- 颜色陷阱 ----------
const INKS: [string, string][] = [
  ["红", "#ff8a8a"],
  ["蓝", "#7fb8ff"],
  ["绿", "#86d39a"],
  ["黄", "#ffd66b"],
  ["紫", "#c4a0f0"],
];
interface CW extends MiniState {
  rinses:[boolean,boolean];
  round: number;
  word: number;
  ink: number;
  cap: number;
  steps: [number, number];
  locked: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const CW_N = 10;
// 0 = glass, 1 = label, 2 = wax seal. From the seventh bottle each
// player must mix the same pair of colours in the opposite order.
function cwLayers(s: CW, seat: Seat) {
  const order = [
    [0],
    [0],
    [0],
    [1],
    [2],
    [1],
    [0, 1],
    [2, 0],
    [1, 2],
    [2, 1, 0],
  ][s.round] ?? [0];
  return seat ? [...order].reverse() : order.slice();
}
function cwGoal(s: CW, seat: Seat) {
  return [s.ink, s.word, s.cap][cwLayers(s, seat)[s.steps[seat]]];
}
function cwDeal(s: CW) {
  s.word = Math.floor(rand(s) * INKS.length);
  s.ink = (s.word + 1 + Math.floor(rand(s) * (INKS.length - 1))) % INKS.length;
  s.cap = pick(
    s,
    [0, 1, 2, 3, 4].filter((i) => i !== s.word && i !== s.ink),
  );
  s.steps = [0, 0];
  s.locked = [false, false];
}
export const stroop: MiniDef<CW> = {
  id: "m-stroop",
  init(seed) {
    const s: CW = {
      r: seed,
      round: 0,
      rinses:[true,true],
      word: 0,
      ink: 1,
      cap: 2,
      steps: [0, 0],
      locked: [false, false],
      score: [0, 0],
      log: [],
    };
    cwDeal(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= CW_N;
    const layers = cwLayers(s, seat),
      layer = layers[s.steps[seat]];
    return {
      reflex: {
        resource:s.rinses[seat] && s.locked[seat],
        readWord: layer === 1,
        cap: s.cap,
        layers,
        step: s.steps[seat],
        rivalStep: s.steps[other(seat)],
        blocked: s.locked[other(seat)],
      },
      status: over
        ? "十题都抢完了"
        : s.locked[seat]
          ? "你答错了，这题等 TA"
          : ["选冰淇淋颜色", "读标签上的字", "选顶部糖球颜色"][layer],
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `抢到的题（共 ${CW_N} 题）`,
      blocks: [
        ...(over
          ? []
          : [
              {
                b: "grid" as const,
                cols: 1,
                cmd: "none",
                cells: [{ t: INKS[s.word][0], bg: INKS[s.ink][1] }],
              },
            ]),
        {
          b: "choices",
          cmd: "ink",
          items: INKS.map(([t], v) => ({ t, v, on: !over && !s.locked[seat] })),
        },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if(cmd==="rinse"){
      if(s.round>=CW_N || !s.rinses[seat] || !s.locked[seat])bad();
      s.rinses[seat]=false;
      s.locked[seat]=false;
      s.steps[seat]=0;
      return;
    }
    if (cmd !== "ink" || s.round >= CW_N || s.locked[seat]) bad();
    const v = idx(p?.v, INKS.length);
    if (p?.step !== undefined && p.step !== s.steps[seat]) bad("STALE");
    if (v === cwGoal(s, seat)) {
      s.steps[seat]++;
      if (s.steps[seat] < cwLayers(s, seat).length) return;
      s.score[seat]++;
      s.log.push(`第 ${s.round + 1} 杯 · ${who(seat)}调配成功`);
    } else {
      s.locked[seat] = true;
      if (!s.locked[other(seat)]) return;
      s.log.push(`第 ${s.round + 1} 杯 · 两人都调错了`);
    }
    s.round++;
    if (s.round < CW_N) cwDeal(s);
  },
  end: (s) =>
    s.round >= CW_N ? winner("颜色陷阱", lead(s.score), s.score) : null,
  bot: (s, seat) =>
    s.round >= CW_N || s.locked[seat]
      ? null
      : [
          "ink",
          {
            v:
              rand(s) < 0.7
                ? cwGoal(s, seat)
                : (cwGoal(s, seat) + 1) % INKS.length,
          },
        ],
};

// ---------- 口算抢答 ----------
interface MR extends MiniState {
  round: number;
  a: number;
  b: number;
  op: "+" | "−" | "×" | "÷";
  extra: number;
  pilot: Seat | null;
  course: "×" | "÷" | null;
  rescue: [boolean, boolean];
  locked: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const MR_N = 10;
const mrAnswer = (s: MR) =>
  (s.op === "+"
    ? s.a + s.b
    : s.op === "−"
      ? s.a - s.b
      : s.op === "×"
        ? s.a * s.b
        : s.a / s.b) + s.extra;
const mrExpression = (s: MR) =>
  `${s.a} ${s.op} ${s.b}` +
  (s.extra ? ` ${s.extra > 0 ? "+" : "−"} ${Math.abs(s.extra)}` : "");
// Generate the inverse puzzle from the same positive, integral solution.
// The previous winner faces the inverse, the other player gets a direct shot.
function mrInverse(s: MR, seat: Seat) {
  return s.round >= 3 && (s.pilot === seat || s.round === 9);
}
function mrPuzzle(s: MR, seat: Seat) {
  if (!mrInverse(s, seat)) return mrExpression(s) + " = ?";
  const left = s.extra
    ? "(□ " + (s.extra > 0 ? "−" : "+") + " " + Math.abs(s.extra) + ")"
    : "□";
  return left + " " + (s.op === "×" ? "÷" : "×") + " " + s.b + " = " + s.a;
}
function mrDeal(s: MR) {
  s.extra = 0;
  if (s.round < 3) {
    s.op = pick(s, ["+", "−"] as const);
    s.a = 20 + Math.floor(rand(s) * 40);
    s.b = 3 + Math.floor(rand(s) * 17);
  } else {
    s.op = s.course ?? (s.round % 2 === 1 ? "×" : "÷");
    s.b = 3 + Math.floor(rand(s) * 7);
    s.a = 4 + Math.floor(rand(s) * (s.round < 6 ? 7 : 12));
    if (s.op === "÷") s.a *= s.b;
    if (s.round >= 6) {
      const n = 2 + Math.floor(rand(s) * 19);
      s.extra = mrAnswer(s) > n && rand(s) < 0.5 ? -n : n;
    }
  }
  s.locked = [false, false];
}
export const mathrace: MiniDef<MR> = {
  id: "m-mathrace",
  init(seed) {
    const s: MR = {
      r: seed,
      round: 0,
      a: 1,
      b: 1,
      extra: 0,
      pilot: null,
      course: null,
      rescue: [true, true],
      op: "+",
      locked: [false, false],
      score: [0, 0],
      log: [],
    };
    mrDeal(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= MR_N;
    return {
      reflex: {
        retry: s.rescue[seat],
        blocked: s.locked[seat],
        inverse: mrInverse(s, seat),
        course: s.op,
      },
      status: over
        ? "十题都抢完了"
        : s.locked[seat]
          ? s.rescue[seat]
            ? "答错了，还能抢救一次"
            : "这题等 TA"
          : mrInverse(s, seat)
            ? "逆推航线 · 填出方框里的数"
            : s.round >= 3
              ? "直飞航线 · 抢答算式结果"
              : "先答对得 1 分，整局可改答一次",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `抢到的题（共 ${MR_N} 题）`,
      blocks: [
        ...(over
          ? []
          : [
              {
                b: "text" as const,
                text: mrPuzzle(s, seat),
                size: "big" as const,
              },
              ...(!s.locked[seat]
                ? [
                    {
                      b: "input" as const,
                      cmd: "answer",
                      hint: "答案",
                      max: 5,
                      num: true,
                    },
                  ]
                : []),
            ]),
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd === "retry" && s.round < MR_N && s.locked[seat] && s.rescue[seat]) {
      s.rescue[seat] = false;
      s.locked[seat] = false;
      return;
    }
    if (cmd !== "answer" || s.round >= MR_N || s.locked[seat]) bad();
    const value = words(p?.text, 5);
    if (!/^\d+$/.test(value)) bad();
    const n = Number(value);
    if (!Number.isFinite(n)) bad();
    const q = `${mrExpression(s)} = ${mrAnswer(s)}`;
    if (n === mrAnswer(s)) {
      s.pilot = seat;
      s.course =
        s.round >= 2 &&
        s.round < MR_N - 1 &&
        (p.course === "×" || p.course === "÷")
          ? p.course
          : null;
      s.score[seat]++;
      s.log.push(`${q}，${who(seat)}抢到了`);
    } else {
      s.locked[seat] = true;
      if (!s.locked[other(seat)]) return;
      s.pilot = null;
      s.course = null;
      s.log.push(`${q}，两人都没答对`);
    }
    s.round++;
    if (s.round < MR_N) mrDeal(s);
  },
  end: (s) =>
    s.round >= MR_N ? winner("口算抢答", lead(s.score), s.score) : null,
  bot: (s, seat) =>
    s.round >= MR_N || s.locked[seat]
      ? null
      : ["answer", { text: String(mrAnswer(s) + (rand(s) < 0.7 ? 0 : 1)) }],
};

// ---------- 拍七 ----------
const p7Limit = (n: number) => (n < 30 ? 6000 : n < 60 ? 4500 : 3000);
interface P7 extends MiniState {
  swap:[boolean,boolean];
  n: number;
  round: number;
  rebound: boolean;
  follow: boolean;
  turn: Seat;
  deadline: number | null;
  loser: Seat | null;
  why: string;
}
const p7Beat = (n: number) =>
  n >= 60 && n % 7 === 0 ? 2 : n % 7 === 0 || String(n).includes("7") ? 1 : 0;
const p7Over = (s: P7) => s.loser !== null || s.n > 99;
function p7Expired(s: P7, now: number) {
  if (s.deadline === null || now < s.deadline) return false;
  s.loser = s.turn;
  s.why = `${who(s.turn)}没来得及报 ${s.n}`;
  return true;
}
export const pat7: MiniDef<P7> = {
  id: "m-pat7",
  clock: ["deadline"],
  init: (seed) => ({
    r: seed,
    swap:[true,true],
    n: 1,
    round: 0,
    rebound: false,
    follow: false,
    turn: (seed % 2) as Seat,
    deadline: null,
    loser: null,
    why: "",
  }),
  view(s, seat) {
    const over = p7Over(s),
      can = !over && s.turn === seat;
    return {
      round: s.round,
      reflex: {
        deadline: s.deadline,
        roundMs: p7Limit(s.n),
        resource:s.swap[seat] && !s.follow && s.n>=7,
        rebound: s.rebound,
        follow: s.follow,
      },
      status: over
        ? s.loser === null
          ? "一口气数到了 99"
          : s.why
        : s.follow
          ? can
            ? "双拍 · 再击一次！"
            : "TA 还要补一拍"
          : can
            ? s.rebound
              ? "节拍弹回来了，还是你！"
              : "轮到你 · 报数或敲鼓"
            : s.rebound
              ? "弹回给了 TA，等一拍"
              : "TA 在报数",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "text",
          text: over ? "👏" : `上一个是 ${s.n - 1 || "开始"}`,
          size: "big",
        },
        {
          b: "buttons",
          items: [
            { t: String(s.n), cmd: "say", p: { v: 0 }, on: can },
            { t: s.follow ? "补拍" : "拍手", cmd: "say", p: { v: 1 }, on: can },
          ],
        },
        {
          b: "text",
          text: `每次 ${p7Limit(s.n) / 1000} 秒，慢了也算输`,
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if ((cmd !== "say" && cmd!=="pass") || p7Over(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (p7Expired(s, now)) return;
    if(cmd==="pass"){
      if(!s.swap[seat] || s.follow || s.n<7)bad();
      s.swap[seat]=false;
      s.turn=other(seat);
      s.rebound=false;
      s.round++;
      s.deadline=now+p7Limit(s.n);
      return;
    }
    const beat = idx(p?.v, 2);
    if (beat === 1 && p7Beat(s.n) === 2 && !s.follow) {
      s.follow = true;
      s.round++;
      return;
    }
    if (beat !== Number(p7Beat(s.n) > 0)) {
      s.loser = seat;
      s.why = `${s.n} ${["该报数", "该拍手", "该双拍"][p7Beat(s.n)]}，${who(seat)}输了`;
      return;
    }
    s.follow = false;
    s.rebound = s.n >= 30 && s.n % 7 === 0;
    s.n++;
    s.round++;
    if (!s.rebound) s.turn = other(seat);
    s.deadline = now + p7Limit(s.n);
  },
  tick(s, now) {
    if (p7Over(s)) return false;
    if (s.deadline === null) {
      s.deadline = now + p7Limit(s.n);
      return true;
    }
    return p7Expired(s, now);
  },
  end: (s) =>
    p7Over(s)
      ? s.loser === null
        ? together("拍七", "一起数到了 99", [], { n: 99 })
        : winner("拍七", other(s.loser), null, [s.why, `数到了 ${s.n}`])
      : null,
  bot: (s, seat) =>
    p7Over(s) || s.turn !== seat
      ? null
      : [
          "say",
          {
            v: rand(s) < 0.97 ? Number(p7Beat(s.n) > 0) : Number(!p7Beat(s.n)),
          },
        ],
};
