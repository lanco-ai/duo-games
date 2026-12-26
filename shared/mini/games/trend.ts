// Batch 10: two-player takes on games that are popular on phones now.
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

// ---------- 汉字找茬 ----------
const LOOKALIKE: [string, string][] = [
  ["未", "末"], ["己", "已"], ["戊", "戌"], ["日", "曰"], ["人", "入"], ["土", "士"], ["天", "夭"],
  ["大", "太"], ["王", "玉"], ["田", "由"], ["木", "本"], ["刀", "力"], ["鸟", "乌"], ["贝", "见"],
  ["千", "干"], ["午", "牛"], ["白", "自"], ["今", "令"], ["免", "兔"], ["拔", "拨"], ["辩", "辨"],
  ["候", "侯"], ["析", "折"], ["壁", "璧"], ["密", "蜜"], ["青", "清"], ["崇", "祟"], ["孑", "子"],
];
const HZ_WIN = 5,
  HZ_ROUNDS = 9;
interface HZ extends MiniState {
  wash:[boolean,boolean];row:number;
  extras:number[];
  found:[number[],number[]];
  miss:[number,number];
  round: number;
  pair: number;
  odd: number;
  flip: boolean;
  locked: [boolean, boolean];
  score: [number, number];
  last: string;
}
const hzWidth = (round:number) => round<=2 ? 5 : round<=5 ? 6 : 7;
function hzDeal(s: HZ) {
  s.row=-1;
  s.pair = Math.floor(rand(s) * LOOKALIKE.length);
  s.odd = Math.floor(rand(s) * hzWidth(s.round)**2);
  s.flip = rand(s) < 0.5;
  s.found=[[],[]];s.miss=[-1,-1];
  s.extras=shuffle(s,Array.from({length:hzWidth(s.round)**2},(_,i)=>i).filter(i=>i!==s.odd)).slice(0,s.round<3?0:s.round<6?1:2);
  s.locked = [false, false];
}
const hzOver = (s: HZ) => Math.max(...s.score) >= HZ_WIN || s.round > HZ_ROUNDS;
export const hanzi: MiniDef<HZ> = {
  id: "m-hanzi",
  init(seed) {
    const s: HZ = {wash:[true,true],row:-1,extras:[],found:[[],[]],miss:[-1,-1], r: seed, round: 1, pair: 0, odd: 0, flip: false, locked: [false, false], score: [0, 0], last: "" };
    hzDeal(s);
    return s;
  },
  view(s, seat) {
    const over = hzOver(s),
      live = !over && !s.locked[seat],
      [a, b] = s.flip ? [LOOKALIKE[s.pair][1], LOOKALIKE[s.pair][0]] : LOOKALIKE[s.pair];
    return {
      ink:{wash:s.wash[seat],row:s.row,need:s.extras.length+1,found:s.found[seat],rival:s.found[other(seat)].length,miss:s.miss[other(seat)]},
      status: over ? "比完了" : s.locked[seat] ? "误盖了印，这一轮等 TA" : s.locked[other(seat)]?"TA 盖错了 · 慢慢找齐就得分":`找齐 ${s.extras.length+1} 个异字 · 误盖就让出本轮`,
      turn: null,
      score: s.score,
      scoreLabel: `先找到 ${HZ_WIN} 个`,
      round: s.round,
      blocks: [
        {
          b: "grid",
          cols: hzWidth(s.round),
          cmd: "tap",
          shape: "square",
          cells: Array.from({ length: hzWidth(s.round)**2 }, (_, i): Cell => ({ t: i === s.odd || s.extras.includes(i) ? b : a, ...(live&&!s.found[seat].includes(i) ? { on: 1 as const } : {}) })),
        },
        ...(s.last ? [{ b: "text" as const, text: s.last, size: "small" as const }] : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (hzOver(s)) bad();
    if(cmd==="wash"){
      if(s.locked[seat]||!s.wash[seat]||s.row!==-1)bad();
      const next=[s.odd,...s.extras].find(i=>!s.found[seat].includes(i));
      if(next===undefined) return bad();
      s.row=Math.floor(next/hzWidth(s.round));s.wash[seat]=false;
      return;
    }
    if(cmd!=="tap")bad();
    if (s.locked[seat]) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, hzWidth(s.round)**2),
      [a, b] = s.flip ? [LOOKALIKE[s.pair][1], LOOKALIKE[s.pair][0]] : LOOKALIKE[s.pair];
    if (i === s.odd||s.extras.includes(i)) {
      if(s.found[seat].includes(i))bad();
      s.found[seat].push(i);
      if(s.found[seat].length<=s.extras.length)return;
      s.score[seat]++;
      s.last = `上一轮 ${who(seat)} 先找到了：满屏「${a}」里的「${b}」`;
    } else {
      s.miss[seat]=i; s.locked[seat] = true;
      if (!s.locked[other(seat)]) return;
      s.last = `上一轮两人都点错了，藏着的是「${b}」`;
    }
    s.round++;
    if (!hzOver(s)) hzDeal(s);
  },
  end: (s) => (hzOver(s) ? winner("汉字找茬", lead(s.score), s.score) : null),
  bot(s, seat) {
    if (hzOver(s) || s.locked[seat]) return null;
    const remaining=[s.odd,...s.extras].filter(i=>!s.found[seat].includes(i));
    return ["tap",{i:rand(s)<.86?remaining[0]:pick(s,Array.from({length:hzWidth(s.round)**2},(_,i)=>i).filter(i=>!s.found[seat].includes(i)))}];
  },
};

// ---------- 方块消消·共盘 ----------
const BN = 8;
/** Pieces as [row, col] cells, with a short name. */
const PIECES: [string, number[][]][] = [
  ["单格", [[0, 0]]],
  ["横二", [[0, 0], [0, 1]]],
  ["竖二", [[0, 0], [1, 0]]],
  ["横三", [[0, 0], [0, 1], [0, 2]]],
  ["竖三", [[0, 0], [1, 0], [2, 0]]],
  ["横四", [[0, 0], [0, 1], [0, 2], [0, 3]]],
  ["竖四", [[0, 0], [1, 0], [2, 0], [3, 0]]],
  ["田字", [[0, 0], [0, 1], [1, 0], [1, 1]]],
  ["L 形", [[0, 0], [1, 0], [2, 0], [2, 1]]],
  ["反 L", [[0, 1], [1, 1], [2, 1], [2, 0]]],
  ["小拐角", [[0, 0], [1, 0], [1, 1]]],
  ["反拐角", [[0, 1], [1, 1], [1, 0]]],
  ["T 形", [[0, 0], [0, 1], [0, 2], [1, 1]]],
  ["Z 形", [[0, 0], [0, 1], [1, 1], [1, 2]]],
  ["S 形", [[0, 1], [0, 2], [1, 0], [1, 1]]],
  ["九宫", [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]]],
];
interface BB extends MiniState {
  bend:[boolean,boolean];
  cargoRound:number;
  stars:number[];
  loan:number;
  carry:number;
  pass:number;
  board: (Seat | null)[];
  offer: number[];
  sel: number;
  turn: Seat;
  score: [number, number];
  stuck: Seat | null;
  log: string[];
}
const bbFits = (s: BB, piece: number, at: number) => {
  const r0 = Math.floor(at / BN),
    c0 = at % BN;
  return PIECES[piece][1].every(([r, c]) => r0 + r < BN && c0 + c < BN && s.board[(r0 + r) * BN + c0 + c] === null);
};
const bbSpots = (s: BB, piece: number) => s.board.map((_, i) => (bbFits(s, piece, i) ? i : -1)).filter((i) => i >= 0);
const bbFlip = (k: number) => k % 2 ? k + 1 : k - 1;
const bbCanBend = (s: BB, k: number) =>
  s.bend[s.turn] && k >= 1 && k <= 6 && bbSpots(s, bbFlip(k)).length > 0;
const bbPlayable = (s: BB, k: number) => bbSpots(s, k).length > 0 || bbCanBend(s, k);
function bbDeal(s: BB) {
  s.offer = [0, 1, 2].map(() => Math.floor(rand(s) * PIECES.length));
  if(s.loan>=0)s.offer[2]=s.loan;
  s.sel = -1;
  s.carry=-1;
  // Bonus cells only move after both pilots have had a turn.
  if(s.cargoRound%2===1||!s.stars.length){
    const free=s.board.flatMap((v,i)=>v===null&&i>=8&&i<56?[i]:[]);
    s.stars=shuffle(s,free).slice(0,s.cargoRound<7?3:s.cargoRound<15?2:1);
  }
  if (!s.offer.some((k) => bbPlayable(s, k))) s.stuck = s.turn;
}
export const blockduo: MiniDef<BB> = {
  id: "m-blockduo",
  init(seed) {
    const s: BB = {bend:[true,true],cargoRound:1,stars:[],loan:-1,carry:-1,pass:0,r:seed, board: Array(BN * BN).fill(null), offer: [], sel: -1, turn: (seed % 2) as Seat, score: [0, 0], stuck: null, log: [] };
    bbDeal(s);
    return s;
  },
  view(s, seat) {
    const over = s.stuck !== null,
      mine = !over && s.turn === seat,
      spots = mine && s.sel >= 0 ? new Set(bbSpots(s, s.offer[s.sel])) : new Set<number>();
    const blocks: Block[] = [
      {
        b: "grid",
        cols: BN,
        cmd: "place",
        shape: "square",
        cells: s.board.map((v, i): Cell => ({
          ...(v === 0 ? { k: "a" as const } : v === 1 ? { k: "b" as const } : {}),
          ...(spots.has(i) ? { on: 1 as const } : {}),
        })),
      },
    ];
    if (!over)
      blocks.push({
        b: "choices",
        cmd: "pick",
        title: mine ? "选一块，再点棋盘放下（点的是它的左上角）" : "TA 手里的三块",
        items: s.offer.map((k, n) => ({ t: PIECES[k][0], v: n, on: mine && bbPlayable(s, k), hl: s.sel === n })),
      });
    if (!over && s.sel >= 0) {
      const cells = PIECES[s.offer[s.sel]][1],
        h = Math.max(...cells.map(([r]) => r)) + 1,
        w = Math.max(...cells.map(([, c]) => c)) + 1;
      blocks.push({
        b: "grid",
        cols: w,
        cmd: "none",
        title: "选中的这块",
        cells: Array.from({ length: h * w }, (_, i): Cell =>
          cells.some(([r, c]) => r * w + c === i) ? { k: s.turn === 0 ? "a" : "b" } : {},
        ),
      });
    }
    const bend = mine && s.sel >= 0 && bbCanBend(s, s.offer[s.sel]);
    if (bend) blocks.push({b:"buttons", items:[{t:"转向",cmd:"bend",on:true}]});
    blocks.push({ b: "log", lines: s.log.slice(-3).reverse() });
    return {
      cargo:{bend,round:s.cargoRound,stars:s.stars,loan:s.loan>=0,shapes:s.offer.map(k=>PIECES[k][1]),carry:s.carry},
      status: over ? (s.stuck === seat ? "你的三块都放不下了" : "TA 的三块都放不下了") : mine ? "轮到你放" : "等 TA 放…",
      turn: over ? null : s.turn,
      score: s.score,
      scoreLabel: "得分（放一格 1 分，消一行 10 分）",
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (s.stuck !== null) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if(cmd==="bend"){
      const piece = s.offer[s.sel];
      if (s.sel < 0 || !bbCanBend(s, piece)) bad();
      s.offer[s.sel] = bbFlip(piece);
      s.bend[seat] = false;
      return;
    }
    if(cmd==="pass"){
      const v=idx(p?.v,3);
      if(v===s.sel)bad();
      s.carry=v===s.carry?-1:v;
      return;
    }
    if (cmd === "pick") {
      const n = idx(p?.v, 3);
      if (!bbPlayable(s, s.offer[n])) bad();
      if(s.carry===n)s.carry=-1; s.sel = n;
      return;
    }
    if (cmd !== "place" || s.sel < 0) bad();
    const k = s.offer[s.sel],
      at = idx(p?.i, BN * BN);
    if (!bbFits(s, k, at)) bad();
    const r0 = Math.floor(at / BN),
      c0 = at % BN;
    const filled=PIECES[k][1].map(([r,c])=>(r0+r)*BN+c0+c);
    for(const i of filled)s.board[i]=seat;
    const gems=s.stars.filter(i=>filled.includes(i)).length;
    s.stars=s.stars.filter(i=>!filled.includes(i));
    const linked=s.sel===2&&s.loan>=0;
    if(linked){s.score[other(seat)]+=2;s.pass++}
    s.loan=s.carry<0?-1:s.offer[s.carry];
    const rows = [...Array(BN).keys()].filter((r) => [...Array(BN).keys()].every((c) => s.board[r * BN + c] !== null)),
      cols = [...Array(BN).keys()].filter((c) => [...Array(BN).keys()].every((r) => s.board[r * BN + c] !== null));
    for (const r of rows) for (let c = 0; c < BN; c++) s.board[r * BN + c] = null;
    for (const c of cols) for (let r = 0; r < BN; r++) s.board[r * BN + c] = null;
    const lines = rows.length + cols.length,
      got = PIECES[k][1].length + lines * 10 * lines+gems*(s.cargoRound<7?2:s.cargoRound<15?4:8)+(linked?3:0);
    s.score[seat] += got;
    s.cargoRound++;
    if(s.cargoRound===7||s.cargoRound===15)s.bend=[true,true];
    s.log.push(`${linked?"接力 +3 / +2 · ":""}${gems?"采到 "+gems+" 星 · ":""}${who(seat)}放了${PIECES[k][0]}${lines ? `，消了 ${lines} 行` : ""}，得 ${got} 分`);
    s.turn = other(seat);
    bbDeal(s);
  },
  end: (s) =>
    s.stuck === null
      ? null
      : winner("方块消消", lead(s.score), s.score, [`${who(s.stuck)}最后放不下了`,`双方接力 ${s.pass} 次`]),
  bot(s, seat) {
    if (s.stuck !== null || s.turn !== seat) return null;
    if (s.sel < 0) return ["pick", { v: s.offer.findIndex((k) => bbPlayable(s, k)) }];
    const spots = bbSpots(s, s.offer[s.sel]);
    return spots.length ? ["place", { i: pick(s, spots) }] : ["bend", {}];
  },
};

// ---------- 拔箭头 ----------
const AN = 6;
const ARW = ["⬆️", "➡️", "⬇️", "⬅️"];
const STEP = [-AN, 1, AN, -1];
interface AR extends MiniState {
  fuel?:boolean;
  wave:number;
  waiting:[number,number];
  chains:number;
  scan:[number,number];
  probe:[number,number];
  arrow: ({ d: number; s: Seat } | null)[];
  hits: number;
  gone: number;
  total: number;
  last: string;
}
const AR_HITS = 4;
function arPath(i: number, d: number) {
  const out: number[] = [];
  let j = i;
  for (;;) {
    const c = j % AN,
      n = j + STEP[d];
    if (n < 0 || n >= AN * AN || (d === 1 && c === AN - 1) || (d === 3 && c === 0)) return out;
    out.push(n);
    j = n;
  }
}
const arFree = (s: AR, i: number) => {
  const a = s.arrow[i];
  return !!a && arPath(i, a.d).every((j) => !s.arrow[j]);
};
function arWave(s:AR){
    s.wave++;
    s.scan=s.wave===3?[1,1]:[2,2];s.probe=[-1,-1];s.waiting=[-1,-1];
    // Each new arrow points along a clear line to the edge, so removing
    // them newest first always works: the board can always be cleared.
    for (const i of shuffle(s, [...s.arrow.keys()])) {
      if (s.total - s.gone >= [0,14,19,24][s.wave]) break;
      const ds = shuffle(s, [0, 1, 2, 3]).filter((d) => arPath(i, d).every((j) => !s.arrow[j]));
      if (!ds.length) continue;
      if(s.wave>1)ds.sort((a,b)=>arPath(i,b).length-arPath(i,a).length);
      s.arrow[i] = { d: ds[0], s: (s.total % 2) as Seat };
      s.total++;
    }
}
const arOver = (s: AR) => s.gone >= s.total || s.hits >= AR_HITS;
export const arrows: MiniDef<AR> = {
  id: "m-arrows",
  init(seed) {
    const s: AR = {wave:0,waiting:[-1,-1],chains:0, r: seed, scan:[2,2],probe:[-1,-1], arrow: Array(AN * AN).fill(null), hits: 0, gone: 0, total: 0, last: "" };
    arWave(s);
    return s;
  },
  view(s, seat) {
    const over = arOver(s);
    return {
      status: over
        ? s.gone >= s.total
          ? "箭头全都飞出去了！"
          : "撞了太多次"
        : "点自己的箭 · 被挡时可联飞待命",
      turn: null,
      round:s.wave,
      flock:{boost:!!s.fuel,wave:s.wave,waiting:s.waiting,chains:s.chains,remaining:s.total-s.gone},
      scan:s.scan[seat],probe:s.probe[seat],
      scoreLabel: `飞走 ${s.gone} 支 · 撞 ${s.hits} / ${AR_HITS}`,
      blocks: [
        {
          b: "grid",
          cols: AN,
          cmd: "pull",
          shape: "square",
          cells: s.arrow.map((a): Cell =>
            a ? { t: ARW[a.d], k: a.s === 0 ? "a" : "b", ...(!over && a.s === seat ? { on: 1 as const } : {}) } : {},
          ),
        },
        { b: "text", text: s.last || "两人商量好顺序：先拔外面没挡着的", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (arOver(s) || !["pull","scan","link","boost"].includes(cmd)) bad();
    const i = idx(p?.i, AN * AN),
      a = s.arrow[i];
    if (!a || a.s !== seat) bad();
    if(cmd==="scan"){
      if(!s.scan[seat]||i===s.probe[seat])bad();
      s.scan[seat]--;
      s.probe[seat]=i;
      return;
    }
    if(cmd==="link"){
      if(arFree(s,i))bad();
      s.waiting[seat]=s.waiting[seat]===i?-1:i;
      return;
    }
    if(cmd==="boost"){
      if(!s.fuel || arFree(s,i))bad();
      s.fuel=false;
    }
    s.probe[seat]=-1;
    if (cmd==="boost"||arFree(s, i)) {
      s.arrow[i] = null;
      s.gone++;
      if(s.waiting[seat]===i)s.waiting[seat]=-1;
      s.last = `${who(seat)}拔走了一个`;
      // A queued dart takes off only after its owner has explicitly armed it.
      let pilot=other(seat), removed=i;
      while(s.waiting[pilot]>=0&&arFree(s,s.waiting[pilot])){
        const next=s.waiting[pilot];
        if(!arPath(next,s.arrow[next]!.d).includes(removed))break;
        removed=next;
        s.arrow[s.waiting[pilot]]=null;
        s.waiting[pilot]=s.probe[pilot]=-1;
        s.gone++;s.chains++;s.fuel=true;
        s.last="双人连飞！";pilot=other(pilot);
      }
      // Clearing our own blocker frees the dart without a relay bonus.
      if(s.waiting[seat]>=0 && arFree(s,s.waiting[seat]))s.waiting[seat]=-1;
      if(s.gone===s.total&&s.wave<3)arWave(s);
    } else {
      s.hits++;
      s.last = `${who(seat)}的箭头撞上了，还能撞 ${AR_HITS - s.hits} 次`;
    }
  },
  end: (s) =>
    arOver(s)
      ? together("拔箭头", s.gone >= s.total ? "全部清空" : `清掉 ${s.gone} / ${s.total}`, [`第 ${s.wave} 关 · 连飞 ${s.chains} 次 · 撞了 ${s.hits} 次`], {
          done: s.gone >= s.total ? 1 : 0,
        })
      : null,
  bot(s, seat) {
    if (arOver(s)) return null;
    const mine = s.arrow.map((a, i) => (a && a.s === seat ? i : -1)).filter((i) => i >= 0);
    const free = mine.filter((i) => arFree(s, i));
    if (free.length) return ["pull", { i: pick(s, free) }];
    return mine.length && rand(s) < 0.05 ? ["pull", { i: pick(s, mine) }] : null;
  },
};

// ---------- 双人贪吃蛇 ----------
const SN = 12,
  SN_TIME = 90000;
interface SK extends MiniState {
  berries:[number,number];sun:number; wave:number; growth:[number,number];
  body: [number[], number[]];
  dir: [number, number];
  want: [number, number];
  food: number;
  len: [number, number];
  start: number | null;
  dead: [boolean, boolean];
  over: boolean;
  why: string;
}
const snWall = (from: number, d: number) => {
  const c = from % SN,
    n = from + [-SN, 1, SN, -1][d];
  return n < 0 || n >= SN * SN || (d === 1 && c === SN - 1) || (d === 3 && c === 0) ? -1 : n;
};
function snFood(s: SK, replace = true) {
  const free = [...Array(SN * SN).keys()].filter((i) => !s.body[0].includes(i) && !s.body[1].includes(i));
  if (replace) {
    const choices = free.filter(i => i !== s.sun);
    s.food = choices.length ? pick(s, choices) : (free[0] ?? -1);
  }
  const wave=s.len[0]+s.len[1]>=12?2:s.len[0]+s.len[1]>=9?1:0;
  if(wave!==s.wave){
    s.wave=wave;
    const corners=free.filter(i=>i!==s.food && i%SN>=2 && i%SN<10 && i>=SN*2 && i<SN*10);
    s.sun=corners.length?pick(s,corners):-1;
  }
  if(s.sun===s.food)s.sun=-1;
}
// Each 100 ms room tick resolves only the inputs received in that window.
// A resting snake keeps its entire body, including its tail.
function snStep(s: SK) {
  const moving = s.want.map(d=>d !== -1);
  const heads = s.body.map((body,q)=>moving[q]?snWall(body[0],s.want[q]):body[0]);
  const bodies = s.body.map((body,q)=>moving[q] && !s.growth[q] && heads[q]!==s.food && heads[q]!==s.sun ? body.slice(0,-1) : body);
  for (const q of [0,1] as const) {
    if (moving[q]) s.dir[q]=s.want[q];
    s.want[q]=-1;
    s.dead[q]=moving[q] && (heads[q]<0 || bodies.some(body=>body.includes(heads[q])) || heads[0]===heads[1]);
  }
  if (s.dead.some(Boolean)) {
    s.over=true;
    const loser=s.dead[0]?0:1;
    s.why=s.dead.every(Boolean)?"两条蛇同时撞了":who(loser)+(heads[loser]<0?"撞到了围栏":"撞到了蛇身");
    return;
  }
  for (const q of [0,1] as const) {
    if(moving[q]){
      s.body[q]=[heads[q],...bodies[q]];
      if(heads[q]===s.food)s.berries[q]++;
      if(heads[q]===s.sun){
        s.sun=-1;
        s.growth[q]++;
      }else if(s.growth[q]&&heads[q]!==s.food)s.growth[q]--;
    }
    s.len[q]=s.body[q].length;
  }
  if(!heads.includes(s.food) && s.wave<(s.len[0]+s.len[1]>=12?2:s.len[0]+s.len[1]>=9?1:0)){
    snFood(s, false);
  }
  if (heads.includes(s.food)) {
    snFood(s);
    if(s.food===-1){s.over=true;s.why="草地占满了";}
  }
}
export const snake: MiniDef<SK> = {
  id: "m-snake",
  clock: ["start"],
  init(seed) {
    const s: SK = {berries:[0,0],sun:-1,wave:-1,growth:[0,0],
      r: seed,
      body: [
        [3 * SN + 3, 3 * SN + 2, 3 * SN + 1],
        [8 * SN + 8, 8 * SN + 9, 8 * SN + 10],
      ],
      dir: [1, 3],
      want: [-1, -1],
      food: 0,
      len: [3, 3],
      start: null,
      dead: [false, false],
      over: false,
      why: "",
    };
    snFood(s);
    return s;
  },
  view(s, seat) {
    const opp=(s.dir[seat]+2)%4;
    return {
      status: s.over ? s.why : "点一下走一格 · 长按连走，松手停",
      snake:{wave:s.wave,sun:s.sun,growth:s.growth,size:SN,body:s.body,dir:s.dir,food:s.food,deadline:s.start===null?null:s.start+SN_TIME},
      turn:null,
      score:s.len,
      scoreLabel:"长度",
      blocks:[
        {
          b: "buttons",
          items: ["⬆️", "➡️", "⬇️", "⬅️"].map((t, d) => ({ t, cmd: "turn", p: { d }, on: !s.over && d !== opp })),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.over || cmd !== "turn") bad();
    if (!Number.isInteger(p?.d)) bad();
    const d = idx(p?.d, 4);
    if (d === (s.dir[seat] + 2) % 4) bad();
    s.want[seat] = d;
  },
  tick(s, now) {
    if (s.over) return false;
    if (s.start === null) {
      s.start = now;
      if(s.want.some(d=>d>=0)) snStep(s);
      return true;
    }
    if (now >= s.start + SN_TIME) {
      s.over = true;
      s.why = "时间到";
      return true;
    }
    if (s.want.every(d=>d<0)) return false;
    snStep(s);
    return true;
  },
  end(s) {
    if (!s.over) return null;
    const w: Seat | null =
      s.dead[0] !== s.dead[1] ? (s.dead[0] ? 1 : 0) : s.dead[0] ? null : lead(s.len);
    return winner("双人贪吃蛇", w, s.len, [s.why]);
  },
  bot(s, seat) {
    if (s.over || s.start === null || s.want[seat] !== -1) return null;
    const head = s.body[seat][0],
      opp = (s.dir[seat] + 2) % 4,
      busy = new Set([...s.body[0].slice(0, -1), ...s.body[1].slice(0, -1)]);
    const safe = [0, 1, 2, 3].filter((d) => d !== opp && snWall(head, d) >= 0 && !busy.has(snWall(head, d)));
    if (!safe.length) return null;
    const dist = (i: number) =>
      s.food < 0 ? 0 : Math.abs(Math.floor(i / SN) - Math.floor(s.food / SN)) + Math.abs((i % SN) - (s.food % SN));
    const best = safe.sort((a, b) => dist(snWall(head, a)) - dist(snWall(head, b)))[0];
    return ["turn", { d: best }];
  },
};

// ---------- 默契刻度 ----------
const SPECTRA: [string, string][] = [
  ["冷", "热"], ["难吃", "好吃"], ["无聊", "好玩"], ["便宜", "贵"], ["土", "时髦"], ["吓人", "可爱"],
  ["没用", "有用"], ["小众", "大众"], ["安静", "吵闹"], ["健康", "不健康"], ["简单", "困难"], ["老派", "新潮"],
  ["适合约会", "不适合约会"], ["软", "硬"], ["慢", "快"], ["普通", "浪漫"],
];
const WV_ROUNDS = 6;
interface WV extends MiniState {
  usedProbe:boolean[];
  probe:null|{index:number;side:number};
  echo:string|null;
  chances:number;
  round: number;
  spec: number[];
  target: number;
  clue: string | null;
  guess: number | null;
  points: number;
  log: string[];
}
const wvGiver = (s: WV) => ((s.round + 1) % 2) as Seat;
const wvPoints = (d: number) => (d <= 5 ? 4 : d <= 12 ? 3 : d <= 22 ? 2 : d <= 32 ? 1 : 0);
function wvSetup(s: WV) {
  s.target = Math.floor(rand(s) * 101);
  s.clue = null;
  s.guess = null; s.echo=null;
  s.probe=null;
}
const wvOver = (s: WV) => s.round > WV_ROUNDS;
export const wavelength: MiniDef<WV> = {
  id: "m-wavelength",
  init(seed) {
    const s: WV = {usedProbe:[false,false],probe:null,echo:null,chances:2,r: seed, round: 1, spec: [], target: 0, clue: null, guess: null, points: 0, log: [] };
    s.spec = shuffle(s, [...SPECTRA.keys()]).slice(0, WV_ROUNDS);
    wvSetup(s);
    return s;
  },
  view(s, seat) {
    const over = wvOver(s);
    if (over)
      return {
        status: `六轮一共 ${s.points} 分（满分 ${WV_ROUNDS * 4}）`,
        turn: null,
        blocks: [{ b: "log", title: "每一轮", lines: s.log }],
      };
    const giver = wvGiver(s),
      me = seat === giver,
      [l, r] = SPECTRA[s.spec[s.round - 1]];
    const bar: Cell[] = Array.from({ length: 11 }, (_, n): Cell => {
      const near = Math.round(s.target / 10) === n;
      return { t: String(n * 10), ...(me && near ? { k: "y" as const, hl: 1 as const } : {}) };
    });
    const blocks: Block[] = [
      { b: "pair", title: "这一轮的刻度", names: ["0", "100"], left: l, right: r },
      ...(me ? [{ b: "grid" as const, cols: 11, cmd: "none", title: `目标在 ${s.target}`, cells: bar }] : []),
    ];
    const needsEcho=s.guess!==null&&s.echo===null;
    const limit=s.round<=2?12:s.round<=4?6:3;
    if (me && s.clue === null) blocks.push({ b: "input", cmd: "clue", hint: "举一个例子，限"+limit+"字", max: limit });
    if(me&&needsEcho) blocks.push({b:"input",cmd:"echo",hint:"再举个不同的例子",max:limit});
    if (s.clue !== null) blocks.push({ b: "text", text: `「${s.clue}」`, size: "big" });
    if (!me && s.clue !== null&&!needsEcho)
      blocks.push({ b: "input", cmd: "guess", hint: `0（${l}）到 100（${r}）`, max: 3, num: true });
    blocks.push({ b: "log", lines: s.log.slice(-3).reverse() });
    return {
      radio:{trial:s.guess,canProbe:!me&&!s.usedProbe[seat]&&s.clue!==null&&!needsEcho,probe:s.probe,echo:s.echo,chances:s.chances,band:Math.ceil(s.round/2),limit},
      status: needsEcho?(me?"TA 试调到 "+s.guess+"，请再举一例":"等待 TA 的第二个例子"):me
        ? s.clue === null
          ? `你看得到目标。想一样东西，它在「${l}—${r}」上的位置正好在 ${s.target} 左右`
          : "等 TA 猜位置"
        : s.clue === null
          ? "等 TA 出题"
          : `这个东西在「${l}」到「${r}」之间的哪里？`,
      turn: s.clue === null||needsEcho ? giver : other(giver),
      round: s.round,
      score: [s.points, s.points],
      scoreLabel: "一起的分数",
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (wvOver(s)) bad();
    const giver = wvGiver(s);
    const limit=s.round<=2?12:s.round<=4?6:3;
    if(cmd==="probe"){
      if(seat===giver||s.usedProbe[seat]||s.clue===null||(s.guess!==null&&s.echo===null))bad();
      const index=idx(p?.v,5);
      const side=Math.sign(Math.min(4,Math.floor(s.target/20))-index);
      s.probe={index,side};
      s.usedProbe[seat]=true;
      return;
    }
    if(cmd==="echo"){
      if(seat!==giver||s.guess===null||s.echo!==null)bad();
      const clue=words(p?.text,limit);
      if(!bare(clue)||/[0-9]/.test(clue)||bare(clue)===bare(s.clue!))bad();
      s.echo=clue;return;
    }
    if (cmd === "clue") {
      if (seat !== giver) bad("NOT_YOUR_TURN");
      if (s.clue !== null) bad();
      const clue = words(p?.text, limit);
      if (!bare(clue) || /[0-9]/.test(clue)) bad();
      s.clue = clue;
      return;
    }
    if ((cmd !== "guess"&&cmd!=="tune")||(s.guess!==null&&s.echo===null)) bad();
    if (seat === giver) bad("NOT_YOUR_TURN");
    if (s.clue === null) bad();
    const digits=words(p?.text,3);
    if(!/^\d+$/.test(digits))bad();
    const g=Number(digits);
    if (!Number.isInteger(g) || g < 0 || g > 100) bad();
    if(cmd==="tune"){
      if(!s.chances||s.guess!==null)bad();
      s.chances--;s.guess=g;return;
    }
    const got = wvPoints(Math.abs(g - s.target));
    s.points += got;
    s.log.push(`「${s.clue}」：猜 ${g}，目标 ${s.target}，得 ${got} 分`);
    s.round++;
    if (!wvOver(s)) wvSetup(s);
  },
  end: (s) =>
    wvOver(s) ? together("默契刻度", `${s.points} / ${WV_ROUNDS * 4} 分`, s.log.slice(-3), { points: s.points }) : null,
  bot(s, seat) {
    if (wvOver(s)) return null;
    const giver = wvGiver(s);
    if (s.clue === null) return seat === giver ? ["clue", { text:s.target>50?"热汤":"雪糕" }] : null;
    if(s.guess!==null&&s.echo===null)return seat===giver?["echo",{text:"月亮"}]:null;
    return seat === giver ? null : ["guess", { text: String(Math.max(0, Math.min(100, s.target + Math.floor(rand(s) * 31) - 15))) }];
  },
};
