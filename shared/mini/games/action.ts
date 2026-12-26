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

const lead = (score: number[]) => (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const who = (seat: Seat) => (seat === 0 ? "玩家 1" : "玩家 2");

export type ReflexData = {
  shown?: boolean; star?: boolean; start?: number|null; target?: number; stop?: number|null;
  deadline?: number|null; used?: number; beat?: number; drag?: number; last?: number;
  reverse?: boolean; readWord?:boolean; lastError?:number; roundMs?: number;retry?:boolean; blocked?:boolean;
  mole?: number; until?: number; padWait?: number;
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
  star:boolean;
  decoyOffset:number;
  score: [number, number];
  log: string[];
}
const QD_WIN = 3;
const qdOver = (s: QD) => Math.max(...s.score) >= QD_WIN;
function qdNext(s: QD, w: Seat, why: string) {
  s.score[w]++;
  s.log.push(`第 ${s.round + 1} 回：${who(w)}${why}`);
  s.round++;
  s.at = null;
  s.shown = false;
  s.star=false;
}
export const quickdraw: MiniDef<QD> = {
  id: "m-quickdraw",
  clock: ["at"],
  init: (seed) => ({ r: seed, round: 0, at: null, shown: false, star:false, decoyOffset:0, score: [0, 0], log: [] }),
  view(s) {
    const over = qdOver(s);
    return {
      reflex:{shown:s.shown,star:s.star},
      status: over ? "决出胜负了" : s.shown ? "就是现在！快按！" : (s.round>=2 && s.round%2===0?"只拍花朵，爱心是干扰":"只拍爱心，星星出现别按"),
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `先赢 ${QD_WIN} 回`,
      blocks: [
        { b: "text", text: over ? "🏆" : s.shown ? "💖" : "…", size: "big" },
        { b: "buttons", items: [{ t: "按！", cmd: "tap", on: !over }] },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, _p, now) {
    if (cmd !== "tap" || qdOver(s)) bad();
    if (s.shown) qdNext(s, seat, `先拍中，用时 ${Math.max(0,now-s.at!)} ms`);
    else qdNext(s, other(seat), "赢了，TA 按早了");
  },
  tick(s, now) {
    if (qdOver(s) || s.shown) return false;
    if (s.at === null) {
      s.at = now + 1800 + Math.floor(rand(s) * 2700);
      s.decoyOffset=650+Math.floor(rand(s)*850);
      return false;
    }
    if (now < s.at) {
      const star=s.at-now<s.decoyOffset && s.at-now>s.decoyOffset-400;
      if(star===s.star)return false;
      s.star=star;
      return true;
    }
    s.star=false;
    s.at=now;
    s.shown = true;
    return true;
  },
  end: (s) => (qdOver(s) ? winner("快手抢答", lead(s.score), s.score) : null),
  bot: (s) => (qdOver(s) || !s.shown ? null : ["tap", {}]),
};

// ---------- 掐秒表 ----------
interface SW extends MiniState {
  round: number;
  target: number;
  start: number | null;
  stops: [number | null, number | null];
  errors?: [number,number];
  score: [number, number];
  log: string[];
}
const SW_N = 5;
function swTarget(s: SW) {
  s.target = 3 + Math.floor(rand(s) * (s.round<2?4:6)) + (s.round>=3 ? .5 : 0);
}
export const stopwatch: MiniDef<SW> = {
  id: "m-stopwatch",
  clock: ["start"],
  init(seed) {
    const s: SW = { r: seed, round: 0, target: 5, start: null, stops: [null, null], score: [0, 0], log: [] };
    swTarget(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= SW_N;
    return {
      reflex:{target:s.target,start:s.start,stop:s.stops[seat],lastError:s.errors?.[seat]},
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
      scoreLabel: `更准的回数（共 ${SW_N} 回）`,
      blocks: [
        { b: "text", text: over ? "⏱️" : `目标 ${s.target} 秒`, size: "big" },
        { b: "buttons", items: [{ t: "停！", cmd: "stop", on: !over && s.start !== null && s.stops[seat] === null }] },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, _p, now) {
    if (cmd !== "stop" || s.round >= SW_N || s.start === null || s.stops[seat] !== null) bad();
    if(now<s.start!)bad();
    s.stops[seat] = now - s.start!;
    if (s.stops[0] === null || s.stops[1] === null) return;
    const goal = s.target * 1000,
      [a, b] = s.stops.map((x) => Math.abs((x as number) - goal)),
      fmt = (x: number) => ((x as number) / 1000).toFixed(2);
    s.errors=[s.stops[0]-goal,s.stops[1]-goal];
    if (a < b) s.score[0]++;
    else if (b < a) s.score[1]++;
    s.log.push(`目标 ${s.target} 秒：${fmt(s.stops[0])} 秒 比 ${fmt(s.stops[1])} 秒`);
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
  end: (s) => (s.round >= SW_N ? winner("掐秒表", lead(s.score), s.score) : null),
  bot: (s, seat) => (s.round >= SW_N || s.start === null || s.stops[seat] !== null ? null : ["stop", {}]),
};

// ---------- 拔河 ----------
const TUG_END = 12;
interface TG extends MiniState {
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
  init: (seed) => ({ r: seed, rope: 0, deadline: null, timeUp: false, beat:[-1,-1],used:[0,0],last:[0,0] }),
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
      reflex:{deadline:s.deadline,beat:s.beat[seat],used:s.used[seat],drag:mine/TUG_END,last:s.last[seat]},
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
    if (cmd !== "pull" || tgOver(s) || s.deadline === null) bad();
    if (now >= (s.deadline as number)) {
      s.timeUp = true;
      return;
    }
    const {beat,gold}=tugPhase(s.deadline!,now);
    if(s.beat[seat]!==beat){s.beat[seat]=beat;s.used[seat]=0;}
    if(s.used[seat]>=2) return;
    const power = gold && s.used[seat]===0?3:1;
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
  seq: number[];
  turn: Seat;
  hidden: boolean;
  pos: number;
  failed: boolean;
}
const backwards = (s:SM)=>s.seq.length%3===0;
const sequenceAt = (s:SM)=>s.seq[backwards(s)?s.seq.length-1-s.pos:s.pos];
const smOver = (s: SM) => s.failed || s.seq.length > 20;
export const simon: MiniDef<SM> = {
  id: "m-simon",
  init(seed) {
    const s: SM = { r: seed, seq: [], turn: (seed % 2) as Seat, hidden: false, pos: 0, failed: false };
    s.seq.push(Math.floor(rand(s) * 4));
    return s;
  },
  view(s, seat) {
    const over = smOver(s),
      can = !over && s.turn === seat;
    return {
      reflex:{reverse:backwards(s)},
      status: over
        ? "灯灭了"
        : !s.hidden
          ? can
            ? `记住这 ${s.seq.length} 个颜色，准备好就按开始`
            : "一起记，等会儿轮到 TA 按"
          : can
            ? `${backwards(s)?"倒序":"顺序"}点出来（第 ${s.pos + 1}/${s.seq.length} 个）`
            : "TA 正在凭记忆点，别出声提示哦",
      turn: over ? null : s.turn,
      score: [s.seq.length - 1, s.seq.length - 1],
      scoreLabel: "一起记住的长度",
      blocks: [
        ...(!s.hidden && !over ? [{ b: "text" as const, text: s.seq.map((p) => PADS[p]).join(" "), size: "big" as const }] : []),
        {
          b: "grid",
          cols: 2,
          cmd: "pad",
          cells: PADS.map((t): Cell => ({ t, k: "w", ...(can && s.hidden ? { on: 1 as const } : {}) })),
        },
        { b: "buttons", items: [{ t: "记住了，开始", cmd: "go", on: can && !s.hidden }] },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (smOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "go") {
      if (s.hidden) bad();
      s.hidden = true;
      s.pos = 0;
      return;
    }
    if (cmd !== "pad" || !s.hidden) bad();
    const v = idx(p?.i, 4);
    if (v !== sequenceAt(s)) {
      s.failed = true;
      return;
    }
    s.pos++;
    if (s.pos === s.seq.length) {
      s.seq.push(Math.floor(rand(s) * 4));
      s.hidden = false;
      s.turn = other(seat);
    }
  },
  end: (s) => (smOver(s) ? together("记忆闪灯", `一起记住了 ${s.seq.length - 1} 个`, [], { length: s.seq.length - 1 }) : null),
  bot(s, seat) {
    if (smOver(s) || s.turn !== seat) return null;
    if (!s.hidden) return ["go", {}];
    return ["pad", { i: rand(s) < 0.92 ? sequenceAt(s) : (sequenceAt(s) + 1) % 4 }];
  },
};

// ---------- 打地鼠 ----------
const WH_TOTAL = 20;
interface WH extends MiniState {
  /** Counts moles, so a late tap on the last one can't hit the next. */
  round: number;
  mole: number;
  until: number;
  next: number;
  spawned: number;
  trap: number;
  missed: [boolean,boolean];
  score: [number, number];
}
const whOver = (s: WH) => s.spawned >= WH_TOTAL && s.mole < 0;
export const whack: MiniDef<WH> = {
  id: "m-whack",
  clock: ["until", "next"],
  init: (seed) => ({ r: seed, round: 0, mole: -1, until: 0, next: 0, spawned: 0, trap:-1, missed:[false,false], score: [0, 0] }),
  view(s,seat) {
    const over = whOver(s);
    const live=s.mole>=0&&!s.missed[seat];
    return {
      round: s.round,
      reflex:{mole:s.mole,until:s.until},
      status: over ? "地鼠都跑光了" : s.mole>=0 && s.missed[seat]?"敲到刺球，等下一只":s.mole >= 0 ? (s.spawned%5===0?"黄金鼠！抢 3 分":"快敲！") : `准备…（还有 ${WH_TOTAL - s.spawned} 只）`,
      turn: null,
      score: s.score,
      scoreLabel: "黄金鼠 ×3",
      blocks: [
        {
          b: "grid",
          cols: 3,
          cmd: "whack",
          cells: Array.from({ length: 9 }, (_, i): Cell => (i===s.mole || (s.mole>=0&&i===s.trap) ? {t:i===s.mole?"🐹":"刺",k:i===s.mole?"y":"z",on:live?1:undefined} : { t: "🕳️", k: "z" })),
        },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (cmd !== "whack" || whOver(s)) bad();
    if (s.mole<0 || s.missed[seat]) bad();
    const i=idx(p?.i,9);
    if(i===s.trap){s.missed[seat]=true;return}
    if (i !== s.mole) bad();
    if(now<s.until)s.score[seat]+=s.spawned%5===0?3:1;
    s.mole = -1;
    s.next = now + 430 - 10*s.spawned;
  },
  tick(s, now) {
    if (whOver(s)) return false;
    if (s.mole >= 0) {
      if (now < s.until) return false;
      s.mole = -1;
      s.next = now + 400;
      return true;
    }
    if (s.spawned >= WH_TOTAL || now < s.next) return false;
    s.mole = Math.floor(rand(s) * 9);
    s.spawned++;
    s.trap=s.spawned>5?(s.mole+1+Math.floor(rand(s)*8))%9:-1;
    s.missed=[false,false];
    s.round = s.spawned;
    s.until = now + 1300 - 35*(s.spawned-1);
    return true;
  },
  end: (s) => (whOver(s) ? winner("打地鼠", lead(s.score), s.score) : null),
  bot: (s) => (whOver(s) || s.mole < 0 || rand(s) < 0.3 ? null : ["whack", { i: s.mole }]),
};

// ---------- 数字快找 ----------
interface SC extends MiniState {
  board: number[];
  next: [number, number];
  slips: [number, number];
  /** After a wrong tap, taps before this time are ignored. */
  wait: [number, number];
  win: Seat | null;
}
export const schulte: MiniDef<SC> = {
  id: "m-schulte",
  clock: ["wait"],
  init(seed) {
    const s: SC = { r: seed, board: [], next: [1, 1], slips: [0, 0], wait: [0, 0], win: null };
    s.board = shuffle(s, Array.from({ length: 25 }, (_, i) => i + 1));
    return s;
  },
  view(s, seat) {
    const over = s.win !== null,
      n = s.next[seat];
    return {
      reflex:{padWait:s.wait[seat]},
      status: over ? "有人找完了" : `找 ${n}（按 1 到 25 的顺序点）`,
      turn: null,
      score: [s.next[0] - 1, s.next[1] - 1],
      scoreLabel: "找到第几个了",
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "find",
          cells: s.board.map((v): Cell => ({
            t: String(v),
            k: v < n ? (seat === 0 ? "a" : "b") : "w",
            ...(v < n ? { dim: 1 as const } : over ? {} : { on: 1 as const }),
          })),
        },
        { b: "text", text: `点错一次停半拍。你点错了 ${s.slips[seat]} 次`, size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (cmd !== "find" || s.win !== null) bad();
    const v = s.board[idx(p?.i, 25)];
    if (v < s.next[seat]) bad();
    if (now < s.wait[seat]) return;
    if (v !== s.next[seat]) {
      s.slips[seat]++;
      s.wait[seat] = now + 600;
      return;
    }
    s.next[seat]++;
    if (s.next[seat] > 25) s.win = seat;
  },
  end: (s) =>
    s.win === null ? null : winner("数字快找", s.win, null, [`点错：玩家 1 ${s.slips[0]} 次，玩家 2 ${s.slips[1]} 次`]),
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
  round: number;
  word: number;
  ink: number;
  locked: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const CW_N = 10;
const readWord=(s:CW)=>[3,5,6,9].includes(s.round);
function cwDeal(s: CW) {
  s.word = Math.floor(rand(s) * INKS.length);
  s.ink = (s.word + 1 + Math.floor(rand(s) * (INKS.length - 1))) % INKS.length;
  s.locked = [false, false];
}
export const stroop: MiniDef<CW> = {
  id: "m-stroop",
  init(seed) {
    const s: CW = { r: seed, round: 0, word: 0, ink: 1, locked: [false, false], score: [0, 0], log: [] };
    cwDeal(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= CW_N;
    return {
      reflex:{readWord:readWord(s)},
      status: over ? "十题都抢完了" : s.locked[seat] ? "你答错了，这题等 TA" : readWord(s)?"切换！这一题读文字":"这一题选底色",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `抢到的题（共 ${CW_N} 题）`,
      blocks: [
        ...(over ? [] : [{ b: "grid" as const, cols: 1, cmd: "none", cells: [{ t: INKS[s.word][0], bg: INKS[s.ink][1] }] }]),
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
    if (cmd !== "ink" || s.round >= CW_N || s.locked[seat]) bad();
    const v = idx(p?.v, INKS.length);
    if (v === (readWord(s)?s.word:s.ink)) {
      s.score[seat]++;
      s.log.push(`「${INKS[s.word][0]}」字是${INKS[s.ink][0]}底，${who(seat)}抢到了`);
    } else {
      s.locked[seat] = true;
      if (!s.locked[other(seat)]) return;
      s.log.push(`「${INKS[s.word][0]}」字是${INKS[s.ink][0]}底，两人都答错了`);
    }
    s.round++;
    if (s.round < CW_N) cwDeal(s);
  },
  end: (s) => (s.round >= CW_N ? winner("颜色陷阱", lead(s.score), s.score) : null),
  bot: (s, seat) =>
    s.round >= CW_N || s.locked[seat] ? null : ["ink", { v: rand(s) < 0.7 ? (readWord(s)?s.word:s.ink) : (readWord(s)?s.ink:s.word) }],
};

// ---------- 口算抢答 ----------
interface MR extends MiniState {
  round: number;
  a: number;
  b: number;
  op: "+" | "−" | "×" | "÷";
  extra:number;
  rescue:[boolean,boolean];
  locked: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const MR_N = 10;
const mrAnswer = (s: MR) => (s.op === "+" ? s.a + s.b : s.op === "−" ? s.a - s.b : s.op==="×"?s.a*s.b:s.a/s.b)+s.extra;
const mrExpression = (s:MR)=>`${s.a} ${s.op} ${s.b}`+(s.extra?` ${s.extra>0?"+":"−"} ${Math.abs(s.extra)}`:"");
function mrDeal(s: MR) {
  s.extra=0;
  if(s.round<3){
    s.op=pick(s,["+", "−"] as const);
    s.a=20+Math.floor(rand(s)*40);
    s.b=3+Math.floor(rand(s)*17);
  }else{
    s.op= s.round%2===1?"×":"÷";
    s.b=3+Math.floor(rand(s)*7);
    s.a=4+Math.floor(rand(s)*(s.round<6?7:12));
    if (s.op==="÷") s.a*=s.b;
    if (s.round>=6) {
      const n=2+Math.floor(rand(s)*19);
      s.extra=mrAnswer(s)>n && rand(s)<.5?-n:n;
    }
  }
  s.locked = [false, false];
}
export const mathrace: MiniDef<MR> = {
  id: "m-mathrace",
  init(seed) {
    const s: MR = { r: seed, round: 0, a: 1, b: 1, extra: 0, rescue:[true,true], op: "+", locked: [false, false], score: [0, 0], log: [] };
    mrDeal(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= MR_N;
    return {
      reflex:{retry:s.rescue[seat],blocked:s.locked[seat]},
      status: over ? "十题都抢完了" : s.locked[seat] ? (s.rescue[seat]?"答错了，还能抢救一次":"这题等 TA") : "抢答！每人全局有一次改答机会",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `抢到的题（共 ${MR_N} 题）`,
      blocks: [
        ...(over
          ? []
          : [
              { b: "text" as const, text: `${mrExpression(s)} = ?`, size: "big" as const },
              ...(!s.locked[seat] ? [{ b: "input" as const, cmd: "answer", hint: "答案", max: 5, num: true }] : []),
            ]),
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd==="retry"&&s.round<MR_N&&s.locked[seat]&&s.rescue[seat]){
      s.rescue[seat]=false;
      s.locked[seat]=false;
      return;
    }
    if (cmd !== "answer" || s.round >= MR_N || s.locked[seat]) bad();
    const value=words(p?.text,5);
    if(!/^\d+$/.test(value))bad();
    const n=Number(value);
    if (!Number.isFinite(n)) bad();
    const q = `${mrExpression(s)} = ${mrAnswer(s)}`;
    if (n === mrAnswer(s)) {
      s.score[seat]++;
      s.log.push(`${q}，${who(seat)}抢到了`);
    } else {
      s.locked[seat] = true;
      if (!s.locked[other(seat)]) return;
      s.log.push(`${q}，两人都没答对`);
    }
    s.round++;
    if (s.round < MR_N) mrDeal(s);
  },
  end: (s) => (s.round >= MR_N ? winner("口算抢答", lead(s.score), s.score) : null),
  bot: (s, seat) =>
    s.round >= MR_N || s.locked[seat] ? null : ["answer", { text: String(mrAnswer(s) + (rand(s) < 0.7 ? 0 : 1)) }],
};

// ---------- 拍七 ----------
const p7Limit = (n:number)=> n<30?6000:n<60?4500:3000;
interface P7 extends MiniState {
  n: number;
  turn: Seat;
  deadline: number | null;
  loser: Seat | null;
  why: string;
}
const p7Clap = (n: number) => n % 7 === 0 || String(n).includes("7");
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
  init: (seed) => ({ r: seed, n: 1, turn: (seed % 2) as Seat, deadline: null, loser: null, why: "" }),
  view(s, seat) {
    const over = p7Over(s),
      can = !over && s.turn === seat;
    return {
      reflex:{deadline:s.deadline,roundMs:p7Limit(s.n)},
      status: over ? (s.loser === null ? "一口气数到了 99" : s.why) : can ? "轮到你报数，带 7 或者是 7 的倍数要拍手！" : "TA 在报数",
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: over ? "👏" : `上一个是 ${s.n - 1 || "开始"}`, size: "big" },
        {
          b: "buttons",
          items: [
            { t: String(s.n), cmd: "say", p: { v: 0 }, on: can },
            { t: "👏 拍！", cmd: "say", p: { v: 1 }, on: can },
          ],
        },
        { b: "text", text: `每次 ${p7Limit(s.n) / 1000} 秒，慢了也算输`, size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p, now) {
    if (cmd !== "say" || p7Over(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (p7Expired(s, now)) return;
    const clap = idx(p?.v, 2) === 1;
    if (clap !== p7Clap(s.n)) {
      s.loser = seat;
      s.why = `${s.n} ${p7Clap(s.n) ? "该拍手" : "不该拍手"}，${who(seat)}输了`;
      return;
    }
    s.n++;
    s.turn = other(seat);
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
    p7Over(s) || s.turn !== seat ? null : ["say", { v: rand(s) < 0.97 ? Number(p7Clap(s.n)) : Number(!p7Clap(s.n)) }],
};
