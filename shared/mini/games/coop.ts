import {landscapes} from "../album";
// Batch 3: puzzles the two of you solve together (and one race).
import type { Seat } from "../../protocol";
import {
  bad,
  idx,
  other,
  pick,
  rand,
  shuffle,
  turnText,
  together,
  winner,
  words,
  type Cell,
  type MiniDef,
  type MiniState,
} from "../kit";

const nbr4 = (i: number, w: number, h: number) => {
  const r = Math.floor(i / w),
    c = i % w,
    out: number[] = [];
  if (r > 0) out.push(i - w);
  if (r < h - 1) out.push(i + w);
  if (c > 0) out.push(i - 1);
  if (c < w - 1) out.push(i + 1);
  return out;
};
const nbr8 = (i: number, w: number, h: number) => {
  const r = Math.floor(i / w),
    c = i % w,
    out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr,
        cc = c + dc;
      if (rr >= 0 && rr < h && cc >= 0 && cc < w) out.push(rr * w + cc);
    }
  return out;
};
const coopEnd = (name: string, won: boolean, line: string, stats: Record<string, number> = {}) =>
  together(name, won ? "一起过关" : "差一点点", [line], { won: won ? 1 : 0, ...stats });

// ---------- 合作扫雷 ----------
const SW = 8,
  MINES = 10;
interface SWS extends MiniState {
  rescue?:number;
  scans:number;
  area:number[];
  count:number;
  mines: number[];
  open: number[];
  flags: number[];
  flagMode: [boolean, boolean];
  turn: Seat;
  boom: number;
}
const depthOf=(s:SWS)=>s.open.length>=36?3:s.open.length>=18?2:1;
const swCount = (s: SWS, i: number) => nbr8(i, SW, SW).filter((j) => s.mines.includes(j)).length;
const swWon = (s: SWS) => s.mines.length > 0 && s.open.length === SW * SW - MINES;
const swOver = (s: SWS) => s.boom >= 0 || swWon(s);
export const sweeper: MiniDef<SWS> = {
  id: "m-sweeper",
  init: (seed) => ({ r: seed,scans:1,area:[],count:0, mines: [], open: [], flags: [], flagMode: [false, false], turn: (seed % 2) as Seat, boom: -1 }),
  view(s, seat) {
    const over = swOver(s),
      can = !over && s.turn === seat;
    return {
      dive:{rescue:s.rescue??0,depth:depthOf(s),scans:s.scans,area:s.area,count:s.count,ping:!over&&!can&&!!s.mines.length&&s.scans>0},
      status: over ? (s.boom >= 0 ? "踩到雷了" : "雷全找出来了") : can ? s.mines.length?"轮到你潜水 · 数字表示周围雷数":"挖开第一格，周围一圈也安全":s.mines.length&&s.scans?"你来声呐定位，TA 负责挖开":"等 TA 潜水，留意相邻雷数",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: SW,
          cmd: "dig",
          cells: [...Array(SW * SW).keys()].map((i): Cell => {
            const isMine = s.mines.includes(i);
            if (s.open.includes(i)) {
              const n = swCount(s, i);
              const ns=nbr8(i,SW,SW);
              const sweep=can&&!s.flagMode[seat]&&n>0&&ns.filter(j=>s.flags.includes(j)).length===n&&
                 ns.some(j=>!s.open.includes(j)&&!s.flags.includes(j));
              return { k: "w", t: n ? String(n) : "", ...(sweep?{on:1 as const}:{}) };
            }
            if (over && isMine) return { t: i === s.boom ? "💥" : "💣", k: i === s.boom ? "a" : undefined };
            return {
              t: s.flags.includes(i) ? "🚩" : "",
              bg: "#d9c7a6",
              ...(can && (s.flagMode[seat] || !s.flags.includes(i)) ? { on: 1 as const } : {}),
            };
          }),
        },
        {
          b: "buttons",
          items: [{ t: s.flagMode[seat] ? "现在：插旗（点这里改回挖开）" : "现在：挖开（点这里改成插旗）", cmd: "mode", on: !over }],
        },
        { b: "text", text: `一共 ${MINES} 颗雷，轮流挖；插旗不算一步。第一下一定安全`, size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (swOver(s)) bad();
    if (cmd === "mode") {
      s.flagMode[seat] = !s.flagMode[seat];
      return;
    }
    if(cmd==="guard"){
      if(seat===s.turn||s.rescue||depthOf(s)<2||!s.scans)bad();
      s.rescue=1;s.scans--;return;
    }
    if(cmd==="ping"){
      if(seat===s.turn||!s.mines.length||!s.scans)bad();
      const i=idx(p?.i,SW*SW);
      const depth=depthOf(s);
      s.area=depth===1?Array.from({length:SW},(_,j)=>Math.floor(i/SW)*SW+j):depth===2?[i,...nbr8(i,SW,SW)]:[i];
      s.count=s.area.filter(j=>s.mines.includes(j)).length;
      s.scans--;return;
    }
    if (cmd !== "dig") bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, SW * SW);
    const protect=(target:number)=>{
      if(s.rescue!==1){s.boom=target;return;}
      s.rescue=2;
      s.flags.push(target);
      s.turn=other(seat);
    };
    const sweep=s.open.includes(i);
    let stack=[i];
    if(sweep) {
      const ns=nbr8(i,SW,SW), need=swCount(s,i);
      stack=ns.filter(j=>!s.open.includes(j)&&!s.flags.includes(j));
      if(s.flagMode[seat]||!stack.length||!need||ns.filter(j=>s.flags.includes(j)).length!==need) bad();
      const danger=stack.find(j=>s.mines.includes(j));
      if(danger!==undefined) {protect(danger); return}
    }
    if (s.flagMode[seat]) {
      s.flags = s.flags.includes(i) ? s.flags.filter((x) => x !== i) : [...s.flags, i];
      return;
    }
    if (s.flags.includes(i)) bad();
    if (!s.mines.length) {
      const safe = [i, ...nbr8(i, SW, SW)];
      s.mines = shuffle(s, [...Array(SW * SW).keys()].filter((x) => !safe.includes(x))).slice(0, MINES);
    }
    if (s.mines.includes(i)) {
      protect(i);
      return;
    }
    const before=depthOf(s);
    while (stack.length) {
      const x = stack.pop()!;
      if (s.open.includes(x) || s.mines.includes(x)) continue;
      s.open.push(x);
      s.flags = s.flags.filter((f) => f !== x);
      if (!swCount(s, x)) stack.push(...nbr8(x, SW, SW));
    }
    s.scans+=depthOf(s)-before;
    s.turn = other(seat);
  },
  end: (s) =>
    swOver(s)
      ? coopEnd("合作扫雷", swWon(s), swWon(s) ? "两个人一起排完了所有的雷" : `已经挖开了 ${s.open.length} 格`, { opened: s.open.length })
      : null,
  bot(s, seat) {
    if (swOver(s) || s.turn !== seat) return null;
    if (s.flagMode[seat]) return ["mode", {}];
    const safe = [...Array(SW * SW).keys()].filter((i) => !s.open.includes(i) && !s.flags.includes(i));
    const good = safe.filter((i) => !s.mines.includes(i));
    // Mostly careful so some test games are won.
    return ["dig", { i: rand(s) < 0.97 && good.length ? pick(s, good) : pick(s, safe) }];
  },
};

// ---------- 双人关灯 ----------
interface LO extends MiniState {
  prev?:number; rolled?:boolean;
  stage:number;
  path:number[];
  hint:number;
  spent:number;
  on: boolean[];
  turn: Seat;
  moves: number;
  limit: number;
}
const LS = 5;
const owns = (seat: Seat, i: number) => (Math.floor(i / LS) + (i % LS)) % 2 === seat;
const lanternMode=(stage:number,seat:Seat)=>stage===1?0:stage===2?1:seat;
function press(s:LO, i:number,seat:Seat){
  const near=lanternMode(s.stage,seat)===0?nbr4(i,LS,LS):nbr8(i,LS,LS).filter(j=>j%LS!==i%LS&&Math.floor(j/LS)!==Math.floor(i/LS));
  for(const j of [i,...near])s.on[j]=!s.on[j];
  if(s.path.includes(i))s.path=s.path.filter(k=>k!==i);else s.path.push(i);
}
function dealLantern(s:LO){
  s.stage++;s.prev=undefined;s.rolled=false; s.hint=-1;s.spent=0;
  const count=1+s.stage*2;
  s.limit=s.moves+count*2+6;
  do {
    s.on.fill(false);s.path=[];
    const order=shuffle(s,Array.from({length:25},(_,i)=>i));
    for(let n=0;n<count;n++){
      const seat=n%2?other(s.turn):s.turn;
      press(s,order.find(i=>owns(seat,i)&&!s.path.includes(i))!,seat);
    }
  }while(s.on.every(x=>!x));
}
export const lights: MiniDef<LO> = {
  id: "m-lights",
  init(seed) {
    const s: LO = { r: seed, stage:0,hint:-1,spent:0,path:[],on: Array(LS * LS).fill(false), turn: (seed % 2) as Seat, moves: 0, limit: 0 };
    dealLantern(s);
    return s;
  },
  view(s, seat) {
    const done = s.on.every((x) => !x),
      over = done || s.moves >= s.limit,
      can = !over && s.turn === seat;
    return {
      lantern:{undo:can && s.prev!==undefined && !s.rolled,stage:s.stage,mode:lanternMode(s.stage,s.turn),hint:s.hint,spent:s.spent,total:s.moves,invite:!can&&!over&&s.hint===-1&&s.spent<2&&s.path.some(i=>owns(s.turn,i))},
      status: done ? "灯全关了，晚安" : over ? "步数用完了" : turnText(seat, s.turn)+" · "+(lanternMode(s.stage,s.turn)?"斜角联动":"十字联动"),
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: `还可按 ${s.limit-s.moves} 次` },
        {
          b: "grid",
          cols: LS,
          cmd: "press",
          cells: s.on.map((lit, i): Cell => ({
            t: lit ? "💡" : "",
            bg: lit ? "#fff1a8" : owns(seat, i) ? "#6b5a7a" : "#8a7a96",
            ...(owns(seat, i) ? { hl: 1 as const } : {}),
            ...(can && owns(seat, i) ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "按自己负责的灯，依当前图案联动邻灯。每关有两次搭档引路。", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.on.every((x) => !x) || s.moves >= s.limit) bad();
    if(cmd==="rewind"){
      if(seat!==s.turn||s.prev===undefined||s.rolled)bad();
      s.rolled=true;s.hint=-1;
      s.turn=other(seat);
      press(s,s.prev!,s.turn);
      s.moves--;
      return;
    }
    if (cmd==="guide"){
      const i=s.path.find(j=>owns(s.turn,j));
      if(seat===s.turn||s.hint!==-1||s.spent>=2||i===undefined)bad();
      s.hint=i!;s.spent++;return;
    }
    if (cmd !== "press")bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, LS * LS);
    if (!owns(seat, i)) bad();
    s.prev=i;press(s, i,seat);
    s.hint=-1;
    s.moves++;
    s.turn = other(seat);
    if(s.on.every(x=>!x)&&s.stage<3)dealLantern(s);
  },
  end(s) {
    const done = s.on.every((x) => !x);
    if (!done && s.moves < s.limit) return null;
    return coopEnd("双人关灯", done, done ? `用了 ${s.moves} 步关掉所有灯` : `还剩 ${s.on.filter(Boolean).length} 盏灯亮着`, { moves: s.moves });
  },
  bot(s, seat) {
    if (s.on.every((x) => !x) || s.moves >= s.limit || s.turn !== seat) return null;
    const mine = [...Array(LS * LS).keys()].filter((i) => owns(seat, i));
    return ["press",{i:s.path.find(i=>owns(seat,i))??pick(s,mine)}];
  },
};

// ---------- 算 24 点 ----------
type Q = [number, number];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const fr = (n: number, d = 1): Q => {
  if (d < 0) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1;
  return [n / g, d / g];
};
function solve24(nums: Q[], names: string[]): string | null {
  if (nums.length === 1) return nums[0][0] === 24 * nums[0][1] && nums[0][1] !== 0 ? names[0] : null;
  for (let i = 0; i < nums.length; i++)
    for (let j = 0; j < nums.length; j++) {
      if (i === j) continue;
      const rest = nums.filter((_, k) => k !== i && k !== j),
        rn = names.filter((_, k) => k !== i && k !== j),
        [a, b] = [nums[i], nums[j]],
        [x, y] = [names[i], names[j]];
      const opts: [Q, string][] = [
        [fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), `(${x}+${y})`],
        [fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), `(${x}-${y})`],
        [fr(a[0] * b[0], a[1] * b[1]), `(${x}×${y})`],
      ];
      if (b[0]) opts.push([fr(a[0] * b[1], a[1] * b[0]), `(${x}÷${y})`]);
      for (const [v, n] of opts) {
        const got = solve24([...rest, v], [...rn, n]);
        if (got) return got;
      }
    }
  return null;
}
/** Evaluates + - * / and brackets exactly; returns used numbers too. */
export function evaluate(expr: string): { value: Q; used: number[] } {
  const src = expr.replace(/[×xX]/g, "*").replace(/÷/g, "/").replace(/（/g, "(").replace(/）/g, ")").replace(/\s/g, "");
  if (!/^[\d+\-*/()]+$/.test(src)) bad();
  let at = 0;
  const used: number[] = [];
  const peek = () => src[at];
  function factor(): Q {
    if (peek() === "(") {
      at++;
      const v = sum();
      if (peek() !== ")") bad();
      at++;
      return v;
    }
    const m = /^\d+/.exec(src.slice(at));
    if (!m) bad();
    at += m![0].length;
    used.push(Number(m![0]));
    return fr(Number(m![0]));
  }
  function product(): Q {
    let v = factor();
    while (peek() === "*" || peek() === "/") {
      const op = src[at++],
        w = factor();
      if (op === "*") v = fr(v[0] * w[0], v[1] * w[1]);
      else {
        if (!w[0]) bad();
        v = fr(v[0] * w[1], v[1] * w[0]);
      }
    }
    return v;
  }
  function sum(): Q {
    let v = product();
    while (peek() === "+" || peek() === "-") {
      const op = src[at++],
        w = product();
      v = fr(op === "+" ? v[0] * w[1] + w[0] * v[1] : v[0] * w[1] - w[0] * v[1], v[1] * w[1]);
    }
    return v;
  }
  const value = sum();
  if (at !== src.length) bad();
  return { value, used };
}
interface T24 extends MiniState {
  offer:[string,string];
  combos:number;
  round: number;
  hand: number[];
  score: [number, number];
  skip: [boolean, boolean];
  log: string[];
  wrong: [number, number];
}
function deal24(s: T24) {
  s.offer=["",""];
  // The final hands allow fractional intermediate results.
  if(s.round===4){s.hand=shuffle(s,pick(s,[[3,3,8,8],[1,5,5,5],[4,4,7,7],[3,3,7,7]]));return}
  for (;;) {
    const hand = [0, 0, 0, 0].map(() => 1 + Math.floor(rand(s) * 13));
    if (s.round>=2)hand[3]=hand[1];
    if (solve24(hand.map((n) => fr(n)), hand.map(String))) {
      s.hand = hand;
      return;
    }
  }
}
const sameNums = (a: number[], b: number[]) => [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
export const twentyfour: MiniDef<T24> = {
  id: "m-24",
  init(seed) {
    const s: T24 = {offer:["",""],combos:0, r: seed, round: 0, hand: [], score: [0, 0], skip: [false, false], log: [], wrong: [0, 0] };
    deal24(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= 5;
    return {
      workbench:{given:s.offer[other(seat)],sent:s.offer[seat],band:s.round<2?1:s.round<4?2:3,last:s.combos},
      status: over ? "五题算完了" : "先算出 24 得分 · 也可传半式一起得分",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "算出的题",
      blocks: [
        ...(over
          ? []
          : [
              { b: "text" as const, text: s.hand.join("  "), size: "big" as const },
              { b: "input" as const, cmd: "answer", hint: "比如 (8-2)×4×1，可以用 * 和 /", max: 40 },
              {
                b: "buttons" as const,
                items: [{ t: s.skip[seat] ? "你想跳过，等 TA 也同意" : "这题跳过", cmd: "skip", on: !s.skip[seat] }],
              },
            ]),
        { b: "text", text: "四个数都要用，而且只能用一次；可以用加减乘除和括号", size: "small" },
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.round >= 5) bad();
    if (cmd === "skip") {
      s.skip[seat] = true;
      if (s.skip.every(Boolean)) {
        s.log.push(`${s.hand.join(" ")} 跳过了，一种算法：${solve24(s.hand.map((n) => fr(n)), s.hand.map(String))}`);
        s.round++;
        s.skip = [false, false];
        if (s.round < 5) deal24(s);
      }
      return;
    }
    if (cmd==="offer"){
      if(s.offer[seat])bad();
      const text=words(p?.text,16);
      const pair=evaluate(text);
      if(pair.used.length!==2)bad();
      const cards=s.hand.slice();
      for(const num of pair.used){
        const index=cards.indexOf(num);
        if(index<0)bad();
        cards.splice(index,1);
      }
      s.offer[seat]=text;
      return;
    }
    if (cmd !== "answer") bad();
    const text = words(p?.text, 40);
    let ok = false;
    try {
      const { value, used } = evaluate(text);
      ok = sameNums(used, s.hand) && value[0] === 24 && value[1] === 1;
    } catch {
      ok = false;
    }
    if (!ok) {
      s.wrong[seat]++;
      s.log.push(`玩家 ${seat + 1} 试了 ${text}，不对`);
      return;
    }
    const assist=s.offer[other(seat)];
    if(assist&&text.includes("("+assist+")")){
      s.score[other(seat)]++;
      s.combos++;
      s.log.push("接力成功，双方各得一分");
    }
    s.score[seat]++;
    s.log.push(`玩家 ${seat + 1} 算出：${text} = 24`);
    s.round++;
    s.skip = [false, false];
    if (s.round < 5) deal24(s);
  },
  end: (s) =>
    s.round >= 5
      ? winner("算 24 点", s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1, s.score)
      : null,
  bot(s, seat) {
    if (s.round >= 5) return null;
    if (rand(s) < 0.5) return ["answer", { text: solve24(s.hand.map((n) => fr(n)), s.hand.map(String))! }];
    if (!s.skip[seat] && rand(s) < 0.3) return ["skip", {}];
    return ["answer", { text: "1+1" }];
  },
};

// Extra drawing data is seat-specific. Keep the ordinary blocks as the
// command contract for clients that do not draw the custom boards.
export type PuzzleDisplay =
  | { kind: "lock"; lens:boolean; linked:number; draft: number[]; history: { colors: number[]; hits: number; both?:number[] }[] }
  | { kind: "sudoku"; scans:number; notes: number[]; watching: number; mistakes: number }
  | { kind: "hanoi"; lifts:number; passed:boolean; pegs: number[][]; held: number; n: number; moves: number }
  | { kind: "onestroke"; matched:number; bridge:number; path: number[]; gates: number[]; goal: number; mark: number; undo: number; restart: boolean; level: number; total: number };

// ---------- 合作密码锁 (split-clue mastermind) ----------
const PEGS = ["🔴", "🟡", "🟢", "🔵", "🟣", "🟠"];
interface MMS extends MiniState {
  linked:number; lenses:[boolean,boolean];
  code: number[];
  turn: Seat;
  draft: number[];
  tries: { guess: number[]; exact: number; near: number; shared?: boolean }[];
}
function score(code: number[], guess: number[]) {
  let exact = 0;
  const a: number[] = [],
    b: number[] = [];
  guess.forEach((g, i) => (g === code[i] ? exact++ : (a.push(g), b.push(code[i]))));
  let near = 0;
  for (const g of a) {
    const k = b.indexOf(g);
    if (k >= 0) {
      near++;
      b.splice(k, 1);
    }
  }
  return { exact, near };
}
const lockWon = (s: MMS) => s.tries.some((t) => t.exact === 4);
const lockOver = (s: MMS) => lockWon(s) || s.tries.length >= 10;
export const lock: MiniDef<MMS> = {
  id: "m-lock",
  init(seed) {
    const s: MMS = { linked:-1,lenses:[true,true],r: seed, code: [], turn: (seed % 2) as Seat, draft: [], tries: [] };
    s.code = [0, 0, 0, 0].map(() => Math.floor(rand(s) * 6));
    return s;
  },
  view(s, seat) {
    const over = lockOver(s),
      can = !over && s.turn === seat;
    // Seat 0 only sees how many are exactly right; seat 1 only sees how
    // many colours are right but misplaced. Talk it through together.
    const line = (t: MMS["tries"][number]) =>
      t.guess.map((g) => PEGS[g]).join("") + "  " + (seat === 0 ? `位置颜色都对 ${t.exact}` : `颜色对位置错 ${t.near}`);
    return {
      puzzle: { kind: "lock",lens:s.lenses[seat],linked:s.linked,draft: s.draft, history: s.tries.map(t => ({ colors: t.guess, hits: seat === 0 ? t.exact : t.near, ...(t.shared?{both:[t.exact,t.near]}:{}) })) } satisfies PuzzleDisplay,
      status: over ? (lockWon(s) ? "锁打开了" : "十次机会用完了") : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: `第 ${Math.min(10, s.tries.length + 1)}/10 次：${s.draft.map((g) => PEGS[g]).join("") || "（选四个颜色）"}`, size: "big" },
        {
          b: "choices",
          cmd: "add",
          items: PEGS.map((t, v) => ({ t, v, on: can && s.draft.length < 4 })),
        },
        {
          b: "buttons",
          items: [
            { t: "退一格", cmd: "undo", on: can && s.draft.length > 0 },
            { t: "试试这把锁", cmd: "try", on: can && s.draft.length === 4 },
          ],
        },
        { b: "log", title: seat === 0 ? "你只看得到「位置颜色都对」的个数" : "你只看得到「颜色对位置错」的个数", lines: s.tries.map(line).reverse() },
        { b: "text", text: "两个人看到的提示不一样，把你看到的告诉 TA。颜色可以重复", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (lockOver(s)) bad();
    if(cmd==="lens"){
      const n=s.tries.length;
      if(!n || n!==p?.n || seat===s.turn || !s.lenses[seat] || s.linked===n)bad();
      s.lenses[seat]=false;
      s.linked=n;
      s.tries[n-1].shared=true;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "add") {
      if (s.draft.length >= 4) bad();
      s.draft.push(idx(p?.v, 6));
    } else if (cmd === "undo") {
      if (!s.draft.length) bad();
      s.draft.pop();
    } else if (cmd === "try") {
      if (s.draft.length !== 4) bad();
      s.tries.push({ guess: s.draft, ...score(s.code, s.draft) });
      s.draft = [];
      s.turn = other(s.turn);
    } else bad();
  },
  end: (s) =>
    lockOver(s)
      ? coopEnd("合作密码锁", lockWon(s), `密码是 ${s.code.map((g) => PEGS[g]).join("")}，用了 ${s.tries.length} 次`, { tries: s.tries.length })
      : null,
  bot(s, seat) {
    if (lockOver(s) || s.turn !== seat) return null;
    if (s.draft.length < 4)
      return ["add", { v: rand(s) < 0.6 ? s.code[s.draft.length] : Math.floor(rand(s) * 6) }];
    return ["try", {}];
  },
};

// ---------- 双人数独 (6x6) ----------
interface SD extends MiniState {
  scans:[number,number];
  solution: number[];
  board: number[];
  given: boolean[];
  sel: [number, number];
  mistakes: number;
  notes: number[];
}
const SD_N = 6;
function sdBase() {
  // A valid 6x6 grid with 2x3 boxes.
  const out: number[] = [];
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++) out.push(((r % 2) * 3 + Math.floor(r / 2) + c) % 6 + 1);
  return out;
}
function fits(b: number[], i: number, v: number) {
  const r = Math.floor(i / 6),
    c = i % 6;
  for (let j = 0; j < 36; j++) {
    if (b[j] !== v) continue;
    const rr = Math.floor(j / 6),
      cc = j % 6;
    if (rr === r || cc === c || (Math.floor(rr / 2) === Math.floor(r / 2) && Math.floor(cc / 3) === Math.floor(c / 3)))
      return false;
  }
  return true;
}
export function countSolutions(b: number[], limit: number): number {
  const i = b.indexOf(0);
  if (i < 0) return 1;
  let n = 0;
  for (let v = 1; v <= 6 && n < limit; v++)
    if (fits(b, i, v)) {
      b[i] = v;
      n += countSolutions(b, limit - n);
      b[i] = 0;
    }
  return n;
}
const sdOwner = (i: number): Seat => (Math.floor(i / SD_N) < 3 ? 0 : 1);
const sdDone = (s: SD) => s.board.every((v, i) => v === s.solution[i]);
const sdOver = (s: SD) => sdDone(s) || s.mistakes >= 5;
export const sudoku: MiniDef<SD> = {
  id: "m-sudoku",
  init(seed) {
    const s: SD = { scans:[2,2],r: seed, solution: [], board: [], given: [], sel: [-1, -1], mistakes: 0, notes: Array(36).fill(0) };
    const digits = shuffle(s, [1, 2, 3, 4, 5, 6]),
      bands = shuffle(s, [0, 1, 2]),
      stacks = shuffle(s, [0, 1]);
    const rows = bands.flatMap((b) => shuffle(s, [0, 1]).map((k) => b * 2 + k)),
      cols = stacks.flatMap((b) => shuffle(s, [0, 1, 2]).map((k) => b * 3 + k)),
      base = sdBase();
    s.solution = rows.flatMap((r) => cols.map((c) => digits[base[r * 6 + c] - 1]));
    // Take numbers away one by one while the answer stays unique.
    const board = [...s.solution];
    for (const i of shuffle(s, [...Array(36).keys()])) {
      const keep = board[i];
      board[i] = 0;
      if (countSolutions(board, 2) !== 1) board[i] = keep;
      if (board.filter(Boolean).length <= 14) break;
    }
    s.given = board.map(Boolean);
    s.board = board;
    return s;
  },
  view(s, seat) {
    const over = sdOver(s),
      sel = s.sel[seat];
    const conflict = (i: number) => {
      const v = s.board[i];
      if (!v) return false;
      const r = Math.floor(i / 6),
        c = i % 6;
      return s.board.some((w, j) => {
        if (j === i || w !== v) return false;
        const rr = Math.floor(j / 6),
          cc = j % 6;
        return rr === r || cc === c || (Math.floor(rr / 2) === Math.floor(r / 2) && Math.floor(cc / 3) === Math.floor(c / 3));
      });
    };
    return {
      puzzle: { kind: "sudoku", scans:s.scans[seat], notes: s.notes, watching: s.sel[other(seat)], mistakes: s.mistakes } satisfies PuzzleDisplay,
      status: over ? (sdDone(s) ? "填满了" : "错了五次") : "你负责" + (seat === 0 ? "上面三行" : "下面三行") + "，点一格再选数字",
      turn: null,
      blocks: [
        { b: "text", text: `填错 ${s.mistakes}/5`, size: "small" },
        {
          b: "grid",
          cols: 6,
          cmd: "select",
          cells: s.board.map((v, i): Cell => ({
            t: v ? String(v) : "",
            k: s.given[i] ? "w" : v ? (sdOwner(i) === 0 ? "a" : "b") : undefined,
            bg: (Math.floor(Math.floor(i / 6) / 2) + Math.floor((i % 6) / 3)) % 2 ? "#fff3dd" : "#fffaf0",
            ...(i === sel ? { hl: 1 as const } : {}),
            ...(conflict(i) ? { dim: 1 as const } : {}),
            ...(!over && !s.given[i] && !v && sdOwner(i) === seat ? { on: 1 as const } : {}),
          })),
        },
        {
          b: "choices",
          cmd: "fill",
          title: sel >= 0 ? "填哪个数？" : "先点一个你负责的空格",
          items: [1, 2, 3, 4, 5, 6].map((v) => ({ t: String(v), v, on: !over && sel >= 0 })),
        },
        { b: "choices", cmd: "note", title: "铅笔标记", items: [1, 2, 3, 4, 5, 6].map(v => ({t: String(v),v,on: !over && sel >= 0 && fits(s.board,sel,v)})) },
        { b: "text", text: "每行、每列、每个 2×3 的小块里 1 到 6 各一个。TA 的行你填不了，可以出主意", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (sdOver(s)) bad();
    if(cmd==="scan"){
      const i=idx(p?.i,36);
      if(!s.scans[seat]||i!==s.sel[other(seat)]||s.board[i])bad();
      s.scans[seat]--;
      s.notes[i]=[1,2,3,4,5,6].reduce((mask,d)=>fits(s.board,i,d)?mask|(1<<d):mask,0);
      return;
    }
    if (cmd === "select") {
      const i = idx(p?.i, 36);
      if (s.given[i] || s.board[i] || sdOwner(i) !== seat) bad();
      s.sel[seat] = i;
    } else if (cmd === "fill" || cmd === "note") {
      const i = s.sel[seat],
        v = idx(Number(p?.v) - 1, 6) + 1;
      if (i < 0 || s.board[i]) bad();
      if (cmd === "note") {
        if (!fits(s.board, i, v)) bad();
        s.notes[i] ^= 1 << v;
        return;
      }
      if (s.solution[i] === v) {
        s.board[i] = v;
        s.notes[i] = 0;
        // A newly placed digit also rules it out in the partner's notes.
        s.notes.forEach((mask, j) => {
          if ((mask & (1 << v)) && !fits(s.board, j, v)) s.notes[j] &= ~(1 << v);
        });
      } else {
        s.mistakes++;
        s.notes[i] &= ~(1 << v);
      }
      s.sel[seat] = -1;
    } else bad();
  },
  end: (s) => (sdOver(s) ? coopEnd("双人数独", sdDone(s), `填错了 ${s.mistakes} 次`, { mistakes: s.mistakes }) : null),
  bot(s, seat) {
    if (sdOver(s)) return null;
    if (s.sel[seat] >= 0) return ["fill", { v: rand(s) < 0.85 ? s.solution[s.sel[seat]] : 1 + Math.floor(rand(s) * 6) }];
    const open = s.board.map((v, i) => (!v && !s.given[i] && sdOwner(i) === seat ? i : -1)).filter((i) => i >= 0);
    return open.length ? ["select", { i: pick(s, open) }] : null;
  },
};

// ---------- 一起 2048 ----------
interface TW extends MiniState {
  wishes:[number,number]; target:number;
  board: number[];
  turn: Seat;
  goal: number;
  points: number;
}
function slide(board: number[], dir: number) {
  // dir 0 up, 1 down, 2 left, 3 right
  const out = [...board];
  let gained = 0,
    moved = false;
  for (let k = 0; k < 4; k++) {
    const idxs = [0, 1, 2, 3].map((j) =>
      dir === 0 ? j * 4 + k : dir === 1 ? (3 - j) * 4 + k : dir === 2 ? k * 4 + j : k * 4 + 3 - j,
    );
    const vals = idxs.map((i) => board[i]).filter(Boolean),
      merged: number[] = [];
    for (let j = 0; j < vals.length; j++)
      if (vals[j] === vals[j + 1]) {
        merged.push(vals[j] * 2);
        gained += vals[j] * 2;
        j++;
      } else merged.push(vals[j]);
    idxs.forEach((i, j) => {
      const v = merged[j] || 0;
      if (out[i] !== v) moved = true;
      out[i] = v;
    });
  }
  return { out, gained, moved };
}
const twLevel=(s:TW)=>Math.max(...s.board)>=64?2:Math.max(...s.board)>=16?1:0;
function spawn(s: TW) {
  const free = s.board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if(free.includes(s.target)){
    s.board[s.target]=2;
    s.wishes[other(s.turn)]--;
  }else if (free.length) s.board[pick(s, free)] = rand(s) < 0.9 ? 2 : 4;
  s.target=-1;
}
const twStuck = (s: TW) => [0, 1, 2, 3].every((d) => !slide(s.board, d).moved);
const twWon = (s: TW) => s.board.some((v) => v >= s.goal);
const DIR_NAMES = ["⬆️ 上", "⬇️ 下", "⬅️ 左", "➡️ 右"];
export const twenty48: MiniDef<TW> = {
  id: "m-2048",
  init(seed) {
    const s: TW = { wishes:[1,1],target:-1,r: seed, board: Array(16).fill(0), turn: (seed % 2) as Seat, goal: 256, points: 0 };
    spawn(s);
    spawn(s);
    return s;
  },
  view(s, seat) {
    const over = twWon(s) || twStuck(s),
      can = !over && s.turn === seat;
    return {
      festival:{level:twLevel(s),wishes:s.wishes,target:s.target,points:s.points,landings:[0,1,2,3].map(d=>slide(s.board,d).out)},
      status: twWon(s) ? `拼出 ${s.goal} 了` : over ? "没地方可以滑了" : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: `一起拼出 ${s.goal}，得分 ${s.points}` },
        {
          b: "grid",
          cols: 4,
          cmd: "none",
          cells: s.board.map((v): Cell => ({ t: v ? String(v) : "", k: v >= 64 ? "a" : v >= 16 ? "c" : v ? "w" : undefined })),
        },
        {
          b: "choices",
          cmd: "move",
          items: DIR_NAMES.map((t, v) => ({ t, v, on: can && slide(s.board, v).moved })),
        },
        { b: "text", text: "两人轮流滑一步，一样的数字撞在一起会合成", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (twWon(s) || twStuck(s)) bad();
    if(cmd==="wish"){
      const i=idx(p?.i,16);
      if(seat===s.turn||s.board[i]||!s.wishes[seat])bad();
      s.target=s.target===i?-1:i;
      return;
    }
    if(cmd!=="move")bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const r = slide(s.board, idx(p?.v, 4));
    if (!r.moved) bad();
    const stage=twLevel(s);
    s.board = r.out;
    s.points += r.gained;
    spawn(s);
    if(twLevel(s)>stage)s.wishes=[1,1];
    s.turn = other(seat);
  },
  end: (s) =>
    twWon(s) || twStuck(s)
      ? coopEnd("一起 2048", twWon(s), `最大的块是 ${Math.max(...s.board)}，得分 ${s.points}`, { points: s.points })
      : null,
  bot(s, seat) {
    if (twWon(s) || twStuck(s) || s.turn !== seat) return null;
    const ok = [0, 1, 2, 3].filter((d) => slide(s.board, d).moved);
    return ["move", { v: pick(s, ok) }];
  },
};

// ---------- 双人汉诺塔 ----------
interface HN extends MiniState {
  lifts:[number,number]; passed:boolean;
  pegs: number[][];
  n: number;
  turn: Seat;
  held: number;
  moves: number;
}
const hnWon = (s: HN) => s.pegs[2].length === s.n;
const hnBest = (n: number) => 2 ** n - 1;
export const hanoi: MiniDef<HN> = {
  id: "m-hanoi",
  init(seed) {
    const n = 4 + (seed % 2);
    return { lifts:[2,2],passed:false,r: seed, pegs: [[...Array(n).keys()].map((k) => n - k), [], []], n, turn: (seed % 2) as Seat, held: -1, moves: 0 };
  },
  view(s, seat) {
    const won = hnWon(s),
      over = won || s.moves >= hnBest(s.n) * 3,
      can = !over && s.turn === seat;
    const cells: Cell[] = [];
    const disk = s.held >= 0 ? s.pegs[s.held].at(-1)! : 0;
    const okPeg = (p: number) =>
      s.held < 0 ? s.pegs[p].length > 0 : p === s.held || (s.pegs[p].at(-1) ?? 99) > disk;
    const colors: Cell["k"][] = ["a", "b", "c", "d", "x"];
    for (let row = s.n - 1; row >= 0; row--)
      for (let p = 0; p < 3; p++) {
        const d = s.pegs[p][row];
        cells.push({
          ...(d ? { t: "▬".repeat(Math.min(d, 3)) + String(d), k: colors[(d - 1) % 5] } : { t: "│" }),
          ...(can && okPeg(p) ? { on: 1 as const } : {}),
          ...(s.held === p && row === s.pegs[p].length - 1 ? { hl: 1 as const } : {}),
        });
      }
    return {
      puzzle: {kind: "hanoi", lifts:s.lifts[seat],passed:s.passed,pegs: s.pegs, held: s.held, n: s.n, moves: s.moves} satisfies PuzzleDisplay,
      status: won ? "全部搬到最右边了" : over ? "步数太多了" : s.held >= 0 ? (can ? "放到哪根柱子上？" : "TA 拿起了一块") : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: `已走 ${s.moves} 步，最少要 ${hnBest(s.n)} 步` },
        { b: "grid", cols: 3, cmd: "peg", shape: "card", cells },
        { b: "text", text: "两人轮流搬一块。大的不能压在小的上面，把整座塔搬到最右边", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (hnWon(s) || s.moves >= hnBest(s.n) * 3) bad();
    if(cmd==="lift"){
      if(seat===s.turn||s.passed||s.held<0||!s.lifts[seat]||p?.from!==s.held||p?.step!==s.moves)bad();
      s.lifts[seat]--;
      s.passed=true;
      s.turn=seat;
      return;
    }
    if(cmd!=="peg")bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const peg = idx(p?.i, s.n * 3) % 3;
    if (s.held < 0) {
      if (!s.pegs[peg].length) bad();
      s.held = peg;
      return;
    }
    if (peg === s.held) {
      if(s.passed)s.turn=other(seat);
      s.passed=false;
      s.held = -1;
      return;
    }
    const disk = s.pegs[s.held].at(-1)!,
      top = s.pegs[peg].at(-1);
    if (top !== undefined && top < disk) bad();
    s.pegs[s.held].pop();
    s.pegs[peg].push(disk);
    s.passed=false;
    s.held = -1;
    s.moves++;
    s.turn = other(seat);
  },
  end: (s) =>
    hnWon(s) || s.moves >= hnBest(s.n) * 3
      ? coopEnd("双人汉诺塔", hnWon(s), hnWon(s) ? `${s.moves} 步完成，最少是 ${hnBest(s.n)} 步` : "下次少绕点路", { moves: s.moves })
      : null,
  bot(s, seat) {
    if (hnWon(s) || s.moves >= hnBest(s.n) * 3 || s.turn !== seat) return null;
    if (s.held < 0) {
      const from = [0, 1, 2].filter((p) => s.pegs[p].length);
      return ["peg", { i: pick(s, from) }];
    }
    const disk = s.pegs[s.held].at(-1)!,
      to = [0, 1, 2].filter((p) => p !== s.held && (s.pegs[p].at(-1) ?? 99) > disk);
    return ["peg", { i: to.length ? pick(s, to) : s.held }];
  },
};

// ---------- 双人拼图滑块 (8-puzzle) ----------
interface SL extends MiniState {
  undo:boolean; prior:number[];
  stage:number;
  route:number[];
  offer:number;
  boost:number;
  scene: number;
  tiles: number[]; // 0 = blank
  turn: Seat;
  moves: number;
}
const slWon = (s: SL) => s.tiles.every((t, i) => t === (i + 1) % 9);
const SL_LIMIT = 80;
const slPair=(i:number,j:number)=>Math.abs(i-j)===6||(Math.floor(i/3)===Math.floor(j/3)&&Math.abs(i-j)===2);
function dealSlide(s:SL){
  s.undo=true;s.prior=[];
  s.stage++;s.scene=s.route[s.stage-1];s.offer=-1;s.boost=2;
  // A self-avoiding walk from the solved photo provides a legal inverse.
  const len=[0,4,8,14][s.stage];
  for(;;){
    s.tiles=[1,2,3,4,5,6,7,8,0];
    const seen=new Set([s.tiles.join("")]);
    for(let n=0;n<len;n++){
      const b=s.tiles.indexOf(0);
      const legal=nbr4(b,3,3).filter(i=>{
        const t=s.tiles.slice();t[b]=t[i];t[i]=0;return !seen.has(t.join(""));
      });
      if(!legal.length)break;
      const i=pick(s,legal);
      s.tiles[b]=s.tiles[i];s.tiles[i]=0;seen.add(s.tiles.join(""));
    }
    if(seen.size===len+1) return;
  }
}
export const slider: MiniDef<SL> = {
  id: "m-slider",
  init(seed) {
    const size=Object.keys(landscapes).length;
    const s:SL={undo:true,prior:[],r:seed,stage:0,scene:seed%size,tiles:[],route:[],offer:-1,boost:2,turn:(seed%2) as Seat,moves:0};
    s.route=[s.scene,...shuffle(s,Array.from({length:size},(_,i)=>i).filter(i=>i!==s.scene)).slice(0,2)];
    dealSlide(s);
    return s;
  },
  view(s, seat) {
    const over = slWon(s) || s.moves >= SL_LIMIT,
      can = !over && s.turn === seat,
      blank = s.tiles.indexOf(0);
    return {
      voyage:{step:s.moves,undo:s.undo,last:s.prior.indexOf(0),stage:s.stage,route:s.route,boost:s.boost,offer:s.offer},
      scene: s.scene,
      status: slWon(s) ? "拼好了" : over ? "步数用完了" : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      blocks: [
        { b: "text", text: `已走 ${s.moves}/${SL_LIMIT} 步` },
        {
          b: "grid",
          cols: 3,
          cmd: "slide",
          cells: s.tiles.map((t, i): Cell => ({
            ...(!over&&s.boost&&slPair(i,blank)&&(!can||s.offer===i)?{hl:1 as const}:{}),
            ...(t ? { t: String(t), k: "w" as const } : {}),
            ...(can && t && nbr4(i, 3, 3).includes(blank) ? { on: 1 as const } : {}),
          })),
        },
        { b: "text", text: "轮流挪一块，把 1 到 8 按顺序排好，空格留在右下角", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (slWon(s) || s.moves >= SL_LIMIT) bad();
    if(cmd==="rewind"){
      if(seat!==s.turn||!s.undo||!s.prior.length||p?.step!==s.moves)bad();
      s.undo=false;s.tiles=s.prior;s.prior=[];s.offer=-1;s.turn=other(seat);return;
    }
    if(cmd==="tow"){
      const i=idx(p?.i,9);
      if(seat===s.turn||!s.boost||!slPair(i,s.tiles.indexOf(0)))bad();
      s.offer=s.offer===i?-1:i;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "scene") {
      const next=idx(p?.i,Object.keys(landscapes).length);
      const swap=s.route.indexOf(next);
      if(swap>=s.stage)s.route[swap]=s.scene;
      s.scene = s.route[s.stage-1]=next;
      return;
    }
    if (cmd !== "slide"&&cmd!=="ride") bad();
    const i = idx(p?.i, 9),
      blank = s.tiles.indexOf(0);
    if(cmd==="ride"){
      if(!s.boost||i!==s.offer||!slPair(i,blank))bad();
      s.prior=s.tiles.slice();
      const mid=(i+blank)/2;
      s.tiles[blank]=s.tiles[mid];s.tiles[mid]=s.tiles[i];s.tiles[i]=0;s.boost--;
    }else{
      if (!nbr4(i, 3, 3).includes(blank)) bad();
      s.prior=s.tiles.slice();
      [s.tiles[i], s.tiles[blank]] = [s.tiles[blank], s.tiles[i]];
    }
    s.offer=-1;s.moves++;
    s.turn = other(seat);
    if(slWon(s)&&s.stage<3)dealSlide(s);
  },
  end: (s) =>
    slWon(s) || s.moves >= SL_LIMIT ? coopEnd("双人滑块", slWon(s), `一共走了 ${s.moves} 步`, { moves: s.moves, scene: s.scene }) : null,
  bot(s, seat) {
    if (slWon(s) || s.moves >= SL_LIMIT || s.turn !== seat) return null;
    const blank = s.tiles.indexOf(0);
    return ["slide", { i: pick(s, nbr4(blank, 3, 3)) }];
  },
};

// ---------- 一笔画 · 灯塔接力 ----------
interface PT extends MiniState {
  matched:number; bridge:number;
  open: boolean[];
  path: number[];
  turn: Seat;
  undo: number;
  restart: boolean;
  gates: number[];
  goal: number;
  mark: number;
  round: number;
}
const targets = [19, 28, 39];
const ptWidth = (s: PT) => 5 + s.round;
function prepareTrail(s: PT) {
  const w = ptWidth(s);
  // Randomise a serpentine route by folding its tail back onto a neighbour.
  // This preserves a simple continuous path. Cut out one stretch, place the
  // gates along it, then discard the route itself. No unbounded search.
  const route = Array.from({length:w*w}, (_, i) =>
    Math.floor(i / w) % 2 ? i + w - 1 - 2 * (i % w) : i);
  for (let k = 0; k < w*w*3; k++) {
    if (rand(s) < .5) route.reverse();
    const near = nbr4(route.at(-1)!, w, w).filter(i => i !== route.at(-2));
    const suffix = route.splice(route.indexOf(pick(s, near)) + 1);
    route.push(...suffix.reverse());
  }
  const size = targets[s.round];
  const at = Math.floor(rand(s) * (route.length - size + 1));
  const trail = route.slice(at, at + size);
  s.open = Array.from({length:w*w}, (_, i) => trail.includes(i));
  s.path = [trail[0]];
  s.gates = Array.from({length:2 + s.round}, (_, k) =>
    trail[Math.floor((k+1)*size/(3 + s.round))]);
  s.goal = trail.at(-1)!;
  s.matched=0;s.bridge=0;
  s.undo = 5;
  s.restart = true;
  s.mark = -1;
}
const ptWon = (s: PT) => s.path.at(-1) === s.goal;
function ptNext(s: PT) {
  const w = ptWidth(s), need = s.gates.find(g => !s.path.includes(g));
  return nbr4(s.path.at(-1)!, w, w).filter(i =>
    s.open[i] && !s.path.includes(i) &&
    (!s.gates.includes(i) || i === need) &&
    (i !== s.goal || s.path.length === targets[s.round] - 1));
}
function checkpointIndex(s: PT) {
  if (s.bridge !== 1) return -1;
  const last = Math.max(...s.gates.map(i => s.path.indexOf(i)));
  return last < s.path.length - 1 ? last : -1;
}
const ptOut = (s: PT) => !s.restart && s.undo === 0 && !ptNext(s).length && checkpointIndex(s) < 0;
export const onestroke: MiniDef<PT> = {
  id: "m-onestroke",
  init(seed) {
    const s: PT = {matched:0,bridge:0,r: seed, open: [], path: [], turn: (seed % 2) as Seat, undo: 0, restart: false, gates: [], goal: -1, mark: -1, round: 0};
    prepareTrail(s);
    return s;
  },
  view(s, seat) {
    const won = ptWon(s), next = ptNext(s), done = won || ptOut(s),
      can = !done && s.turn === seat, head = s.path.at(-1)!;
    const grid = (hint: boolean) => ({
      b: "grid" as const,
      cols: ptWidth(s),
      cmd: hint ? "suggest" : "step",
      cells: s.open.map((o, i): Cell => {
        if (!o) return {dim:1};
        const k = s.path.indexOf(i), gate = s.gates.indexOf(i);
        return {
          t: i === head ? "●" : gate >= 0 ? String(gate + 1) : i === s.goal ? "⚑" : k >= 0 ? "·" : "",
          ...(i === head ? {hl:1 as const} : {}),
          ...(!done && next.includes(i) ? {on:1 as const} : {})
        };
      })
    });
    return {
      round:s.round,
      puzzle: {kind:"onestroke", matched:s.matched,bridge:s.bridge,path:s.path, gates:s.gates, goal:s.goal, mark:s.mark, undo:s.undo, restart:s.restart, level:s.round+1,total:targets[s.round]} satisfies PuzzleDisplay,
      status: won ? "三座岛都点亮了" : done ? "被困在岛上了" : !next.length ? (can ? (checkpointIndex(s)>=0 ? "无路可走，可以回上盏灯" : "无路可走，撤回或重走") : "无路可走，等 TA 回退") : can ? "轮到你了，走到相邻的亮点" : "轮到 TA，点亮点给 TA 指路",
      turn: done ? null : s.turn,
      blocks: [
        grid(!can),
        {b:"buttons",items:[
          {t:"撤回一步",cmd:"undo",on:can && s.undo>0 && s.path.length>1},
          {t:"回上盏灯",cmd:"checkpoint",p:{len:s.path.length},on:can && checkpointIndex(s)>=0},
          {t:"重走本关",cmd:"restart",on:can && s.restart && s.path.length>1}
        ]},
        {b:"text",text:"按顺序点灯，走遍所有空格再到终点。等待时可以标记建议。",size:"small"}
      ]
    };
  },
  act(s, seat, cmd, p) {
    if (ptWon(s) || ptOut(s)) bad();
    if (cmd === "suggest" && seat !== s.turn) {
      const i = idx(p?.i, s.open.length);
      if (!ptNext(s).includes(i)) bad();
      s.mark = s.mark === i ? -1 : i;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if(cmd==="checkpoint"){
      const cut = checkpointIndex(s);
      if (p?.len !== s.path.length || cut < 0) bad();
      s.path.length=cut+1;
      s.bridge=2;
    } else if (cmd === "undo") {
      if (s.undo < 1 || s.path.length < 2) bad();
      s.path.pop();
      s.undo--;
    } else if (cmd === "restart") {
      if (!s.restart || s.path.length < 2) bad();
      s.restart = false;
      s.path.length = 1;
    } else {
      const i = idx(p?.i,s.open.length);
      if (cmd !== "step" || !ptNext(s).includes(i)) bad();
      if(s.mark===i && !s.bridge && ++s.matched===2)s.bridge=1;
      s.path.push(i);
      if (ptWon(s) && s.round < targets.length - 1) {
        s.round++;
        prepareTrail(s);
      }
    }
    s.mark = -1;
    s.turn = other(seat);
  },
  end(s) {
    if (ptWon(s)) return coopEnd("一笔画", true, "点亮三座岛，共走过 86 格", {levels:3, undo:s.undo});
    if (ptOut(s)) return coopEnd("一笔画", false, `第 ${s.round+1} 关走到了 ${s.path.length} 格`, {levels:s.round});
    return null;
  },
  bot(s, seat) {
    if (ptWon(s) || s.turn !== seat) return null;
    const next = ptNext(s);
    if (next.length) return ["step", {i:pick(s,next)}];
    if (s.undo && s.path.length > 1) return ["undo", {}];
    if (checkpointIndex(s) >= 0) return ["checkpoint", {len:s.path.length}];
    return s.restart && s.path.length > 1 ? ["restart", {}] : null;
  }
};
