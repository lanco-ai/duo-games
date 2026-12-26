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

export type TripTable =
  | {
      kind: "dateveto";
      surprise:string;
      pin: number;
      available: boolean;
      revive: boolean;
      live: number;
      reward: boolean;
      pair: number;
    }
  | {
      kind: "packing";
      pass:boolean;
      items: [string, number, number][];
      capacity: number;
      weight: number;
      joy: number;
      target: number;
      moves: number;
      ok: boolean[];
      owners: number[];
      pairs: number[][];
      bonus: number;
    }
  | {
      kind: "meld";
      pearls:number;
      reefs:number[];
      history: [number, number][];
      mine: number | null;
      low: number;
      high: number;
      parity: number;
      mayGuide:boolean;
      guide:number;
    };

// ---------- 约会排除法 ----------
const DATES = [
  "🎡 游乐园",
  "🍲 火锅",
  "🎬 电影",
  "🏖️ 海边散步",
  "🎳 保龄球",
  "🖼️ 看展",
  "🧺 公园野餐",
  "🎤 唱 K",
  "🍳 在家做饭",
  "🚲 骑车兜风",
  "🛍️ 逛夜市",
  "♨️ 泡温泉",
  "🎮 宅家打游戏",
  "🌌 看星星",
  "🍰 探店甜品",
  "🧗 攀岩",
  "🐼 动物园",
  "📚 书店",
  "🎨 手作课",
  "⛺ 露营",
];
interface DV extends MiniState {
  surprises:number[];
  revival: [boolean, boolean];
  pair: number;
  round: number;
  ideas: number[];
  pin: number;
  hearts: [boolean, boolean];
  gone: number[];
  turn: Seat;
  log: string[];
}
const dvOver = (s: DV) => s.gone.length >= s.ideas.length - 1;
export const dateveto: MiniDef<DV> = {
  id: "m-dateveto",
  init(seed) {
    const s: DV = {
      r: seed,
      round: 0,
      revival: [true, true], surprises:[],
      pair: -1,
      ideas: [],
      pin: -1,
      hearts: [true, true],
      gone: [],
      turn: (seed % 2) as Seat,
      log: [],
    };
    const deck = shuffle(s, [...DATES.keys()]); s.ideas=deck.slice(0,8);s.surprises=deck.slice(8,10);
    return s;
  },
  view(s, seat) {
    const over = dvOver(s),
      can = !over && s.turn === seat;
    return {
      social: {
        kind: "dateveto",
        surprise: can && s.gone.length<3 && s.surprises[seat]>=0 ? DATES[s.surprises[seat]]:"",
        pin: s.pin,
        revive:
          can && s.revival[seat] && s.gone.length >= 3 && s.gone.length < 6,
        live: s.ideas.length - s.gone.length,
        reward: can && s.gone.length === 6,
        pair: s.pair,
        available: can && s.hearts[seat] && s.ideas.length - s.gone.length >= 3,
      } satisfies TripTable,
      round: s.round,
      status: over
        ? "下次约会就是它了"
        : can
          ? "划掉一个你这次不想去的"
          : "TA 正在划",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "grid",
          cols: 2,
          cmd: "veto",
          cells: s.ideas.map((k, i): Cell => {
            const out = s.gone.includes(k);
            return {
              t: DATES[k],
              k: out ? "z" : "w",
              ...(out ? { dim: 1 as const } : {}),
              ...(over && !out ? { hl: 1 as const } : {}),
              ...(can && !out && i !== s.pin ? { on: 1 as const } : {}),
            };
          }),
        },
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "veto" || dvOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const i = idx(p?.i, s.ideas.length),
      k = s.ideas[i];
    if (s.gone.includes(k) || i === s.pin) bad();
    if (p?.reroute===true){
      if(s.surprises[seat]<0||s.gone.length>=3||p.pin!==undefined||p.revive!==undefined||p.pair!==undefined)bad();
      s.ideas[i]=s.surprises[seat];
      s.surprises[seat]=-1;
      s.pin=-1;
      s.log.push(who(seat)+"将"+DATES[k]+"改签为"+DATES[s.ideas[i]]);
      s.turn=other(seat);
      s.round++;
      return;
    }
    if (p?.revive !== undefined) {
      const j = idx(p.revive, s.ideas.length),
        target = s.ideas[j];
      if (
        !s.revival[seat] ||
        s.gone.length < 3 ||
        s.gone.length >= 6 ||
        !s.gone.includes(target) ||
        p.pin !== undefined ||
        p.pair !== undefined
      )
        bad();
      s.gone.splice(s.gone.indexOf(target), 1, k);
      s.revival[seat] = false;
      s.pin = -1;
      s.log.push(who(seat) + "把" + DATES[k] + "换成了" + DATES[target]);
      s.turn = other(seat);
      s.round++;
      return;
    }
    if (p?.pair !== undefined) {
      const j = idx(p.pair, s.ideas.length);
      if (
        s.gone.length !== 6 ||
        p.pin !== undefined ||
        !s.gone.includes(s.ideas[j])
      )
        bad();
      s.pair = s.ideas[j];
    }
    let pin = -1;
    if (p?.pin !== undefined) {
      pin = idx(p.pin, s.ideas.length);
      if (
        pin === i ||
        s.gone.includes(s.ideas[pin]) ||
        !s.hearts[seat] ||
        s.ideas.length - s.gone.length < 3
      )
        bad();
      s.hearts[seat] = false;
    }
    s.pin = pin;
    s.round++;
    s.gone.push(k);
    s.log.push(`${who(seat)}划掉了 ${DATES[k]}`);
    s.turn = other(seat);
  },
  end(s) {
    if (!dvOver(s)) return null;
    const left = s.ideas.find((k) => !s.gone.includes(k))!;
    return together(
      "约会排除法",
      DATES[left],
      [s.pair < 0 ? "记得把它写进日历" : "第二站 · " + DATES[s.pair]],
      { idea: left, second: s.pair },
    );
  },
  bot: (s, seat) =>
    dvOver(s) || s.turn !== seat
      ? null
      : [
          "veto",
          {
            i: pick(
              s,
              s.ideas
                .map((k, i) => (s.gone.includes(k) || i === s.pin ? -1 : i))
                .filter((i) => i >= 0),
            ),
          },
        ],
};

// ---------- 打包行李 ----------
const ITEMS: [string, number, number][] = [
  ["📷 相机", 3, 7],
  ["👙 泳衣", 1, 4],
  ["🧴 防晒", 1, 3],
  ["🎸 吉他", 6, 8],
  ["📚 小说", 2, 3],
  ["🧸 抱枕", 4, 5],
  ["🎲 桌游", 3, 6],
  ["🥾 登山鞋", 4, 4],
  ["🍫 零食", 2, 6],
  ["🔌 充电宝", 1, 5],
  ["🧥 外套", 3, 3],
  ["🎧 耳机", 1, 4],
  ["⛱️ 遮阳伞", 5, 5],
  ["🍷 红酒", 3, 6],
  ["🎈 气球", 1, 2],
];
const PK_CAP = 15,
  PK_MAX = 60;
interface PK extends MiniState {
  pass:boolean[];
  pairs: number[][];
  owners: number[];
  items: number[];
  bag: number[];
  ok: [boolean, boolean];
  moves: number;
  best: number;
}
const pkWeight = (s: PK, bag = s.bag) =>
  bag.reduce((a, k) => a + ITEMS[k][1], 0);
const tiers=[0,4,9,15];
const pkBonus=(s:PK)=>tiers[s.pairs.filter(([a,b])=>s.owners[a]!==-1&&s.owners[b]!==-1&&s.owners[a]!==s.owners[b]).length];
const pkJoy = (s: PK) =>
  s.bag.reduce((a, k) => a + ITEMS[k][2], 0) + pkBonus(s);
const pkOver = (s: PK) => (s.ok[0] && s.ok[1]) || s.moves >= PK_MAX;
// Three disjoint pairs and four loose items. Each pair can always be
// split between the two packers, so the maximum is attainable.
function pkBest(s: PK) {
  let best = 0;
  for (let mask = 1; mask < 1 << s.items.length; mask++) {
    let total = 0,
      w = 0;
    for (let i = 0; i < s.items.length; i++)
      if (mask & (1 << i)) {
        const item = ITEMS[s.items[i]];
        w += item[1];
        total += item[2];
      }
    if (w > PK_CAP) continue;
    total+=tiers[s.pairs.filter(([a,b])=>mask&(1<<a)&&mask&(1<<b)).length];
    best = Math.max(best, total);
  }
  return best;
}
export const packing: MiniDef<PK> = {
  id: "m-packing",
  init(seed) {
    const s: PK = {
      r: seed,
      owners: Array(10).fill(-1), pass:[true,true],
      pairs: [
        [0, 1],
        [2, 3],
        [4, 5],
      ],
      items: [],
      bag: [],
      ok: [false, false],
      moves: 0,
      best: 0,
    };
    // Keep all three pair goals physically attainable for every seed.
    const deck=shuffle(s,[...ITEMS.keys()]);
    while(pkWeight(s,deck.slice(0,6))>PK_CAP){
      const largest=deck.slice(0,6).reduce((a,b)=>ITEMS[a][1]>ITEMS[b][1]?a:b);
      const lightest=deck.slice(6).reduce((a,b)=>ITEMS[a][1]<ITEMS[b][1]?a:b);
      const i=deck.indexOf(largest),j=deck.indexOf(lightest);
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    s.items=deck.slice(0,10);
    s.best = pkBest(s);
    return s;
  },
  view(s, seat) {
    const over = pkOver(s),
      w = pkWeight(s);
    return {
      social: {
        kind: "packing",
        items: s.items.map((k) => ITEMS[k]),
        pass:s.pass[seat],
        weight: w,
        capacity: PK_CAP,
        joy: pkJoy(s),
        target: Math.ceil(0.9 * s.best),
        moves: s.moves,
        ok: s.ok,
        owners: s.owners.slice(),
        pairs: s.pairs,
        bonus: pkBonus(s),
      } satisfies TripTable,
      status: over
        ? "行李打包好了"
        : s.ok[seat]
          ? "你说可以了，等 TA 点头（谁再改一下就要重新确认）"
          : "一起往箱子里放东西，别超重",
      turn: null,
      scoreLabel: `重量 ${w} 斤 · 开心值 ${pkJoy(s)}（箱子最多装 ${PK_CAP} 斤）`,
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
        {
          b: "buttons",
          items: [{ t: "我觉得可以了", cmd: "ok", on: !over && !s.ok[seat] }],
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (pkOver(s)) bad();
    if (p?.revision !== undefined && p.revision !== s.moves) bad();
    if(cmd==="pass"){
      const i=idx(p?.i,s.items.length);
      if(!s.pass[seat]||s.owners[i]!==seat)bad();
      s.pass[seat]=false;
      s.owners[i]=other(seat);
      s.moves++;
      s.ok=[false,false];
      return;
    }
    if (cmd === "swap") {
      const out = s.items[idx(p?.out, s.items.length)],
        entry = s.items[idx(p?.i, s.items.length)];
      if (!s.bag.includes(out) || s.bag.includes(entry)) bad();
      const bag = s.bag.map((k) => (k === out ? entry : k));
      if (pkWeight(s, bag) > PK_CAP) bad();
      s.bag = bag;
      s.owners[s.items.indexOf(out)] = -1;
      s.owners[s.items.indexOf(entry)] = seat;
      s.moves++;
      s.ok = [false, false];
      return;
    }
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
    s.owners[s.items.indexOf(k)] = s.bag.includes(k) ? seat : -1;
    s.ok = [false, false];
    s.moves++;
  },
  end: (s) =>
    pkOver(s)
      ? together(
          "打包行李",
          pkJoy(s) === s.best
            ? `满分 ${s.best} 开心值`
            : `${pkJoy(s)} / ${s.best} 开心值`,
          [
            pkJoy(s) === s.best
              ? "这箱子装得刚刚好"
              : `最多能装出 ${s.best} 开心值`,
          ],
          { joy: pkJoy(s), best: s.best },
        )
      : null,
  bot(s, seat) {
    if (pkOver(s) || s.ok[seat]) return null;
    const room = PK_CAP - pkWeight(s),
      fit = s.items
        .map((k, i) => (!s.bag.includes(k) && ITEMS[k][1] <= room ? i : -1))
        .filter((i) => i >= 0);
    return fit.length && rand(s) < 0.8
      ? ["toggle", { i: pick(s, fit) }]
      : ["ok", {}];
  },
};

// ---------- 双人迷宫 ----------
const MZ = 5,
  MW = MZ * 2 + 1;
interface MZS extends MiniState {
  route:number[];
  tides:number[];
  collected:number;
  chain:number;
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
    const s: MZS = { r: seed, route:[], tides:[], collected:0, chain:0, walls: [], pos: MW + 1, seen: [MW + 1], hint: "", steps: 0, bumps: 0 };
    mzBuild(s);
    // Two mandatory waypoints on the unique path through this perfect maze.
    const probe = {...s}, path:number[]=[];
    while (probe.pos!==mzExit) path.push(probe.pos=mzPath(probe));
    s.tides=[path[Math.floor(path.length/3)],path[Math.floor(2*path.length/3)]];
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
          ? "你看全图，点箭头给 TA 指路"
          : `你只看得到走过的路。${s.hint ? `TA 说：${s.hint}` : "听 TA 指挥"}`,
      turn: null,
      trek:{trail:s.route,tides:s.tides,level:s.collected,chain:s.chain},
      scoreLabel: `${s.steps}/${MZ_STEPS} 步 · 撞墙 ${s.bumps}/${MZ_BUMPS}`,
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
      s.route = [];
      return;
    }
    if (cmd === "route") {
      if (seat !== 0 || !Array.isArray(p?.trail) || p.trail.length<1 || p.trail.length>4-s.collected || p.from!==s.pos) bad();
      let from=s.pos;
      const route:number[]=[];
      for(const to of p.trail){
        if(!mzNbrs(from).includes(to)||s.walls[to]||to===s.pos||route.includes(to))bad();
        route.push(to);
        from=to;
      }
      s.route=route;
      s.hint="按编号走";
      return;
    }
    if (cmd !== "step" || seat !== 1) bad(seat !== 1 ? "NOT_YOUR_TURN" : "INVALID");
    const i = idx(p?.i, MW * MW);
    if (!mzNbrs(s.pos).includes(i) || (s.walls[i] && s.seen.includes(i))) bad();
    if (!s.seen.includes(i)) s.seen.push(i);
    if(s.route[0]===i){
      s.route.shift();
      s.chain++;
      if(s.chain===3){
        s.chain=0;
        for (const j of mzNbrs(i)) if(!s.seen.includes(j))s.seen.push(j);
      }
    }else {s.route=[];s.chain=0}
    if (s.walls[i]) s.bumps++;
    else {
      s.pos = i;
      if(s.tides[s.collected]===i)s.collected++;
      s.steps++;
    }
    s.hint = s.route.length?"按编号走":"";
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
  pearls:number;
  guide:number;
  blind:number;
  used:[boolean,boolean];
  round: number;
  picks: [number | null, number | null];
  history: [number, number][];
  met: boolean;
}
const ML_N = 10;
const mlOver = (s: ML) => s.met || s.round >= ML_N;
function mlZone(s: ML) {
  const prev = s.history.at(-1);
  if (!prev) return { low: 1, high: 100, parity: -1 };
  const [a, b] = [Math.min(...prev), Math.max(...prev)];
  // Do not create an empty interval when the two buoys are adjacent.
  let low = b - a >= 2 ? a + 1 : a,
    high = b - a >= 2 ? b - 1 : b;
  if(s.guide===1)high=Math.floor((low+high)/2);
  if(s.guide===2)low=Math.ceil((low+high)/2);
  const parity = s.round < 2 || low === high ? -1 : s.round % 2;
  return { low, high, parity };
}
// Choose only reachable numbers. A shared landing earns its pearl once.
function mlReefs(s: ML) {
  const { low, high, parity } = mlZone(s);
  const nums = Array.from({ length: high - low + 1 }, (_, i) => low + i)
    .filter((n) => parity < 0 || n % 2 === parity);
  return [...new Set([.22, .78].map((x) => nums[Math.round(x * (nums.length - 1))]))];
}
export const meld: MiniDef<ML> = {
  id: "m-meld",
  init: (seed) => ({
    r: seed,
    round: 0,
    picks: [null, null],
    history: [],
    pearls:0,guide:0,blind:0,used:[false,false],
    met: false,
  }),
  view(s, seat) {
    const over = mlOver(s),
      last = s.history[s.history.length - 1];
    return {
      social: {
        kind: "meld",
        reefs:mlReefs(s), pearls:s.pearls,
        mayGuide:s.round%2===seat&&!s.used[seat]&&s.round<9,guide:s.guide,
        ...mlZone(s),
        history: s.history,
        mine: s.picks[seat],
      } satisfies TripTable,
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
        ...(!over && s.picks[seat] === null
          ? [
              {
                b: "input" as const,
                cmd: "say",
                hint: "1 到 100",
                max: 3,
                num: true,
              },
            ]
          : []),
        {
          b: "log",
          title: "每一次",
          lines: s.history
            .map(([a, b], i) => `第 ${i + 1} 次：${a} 和 ${b}`)
            .reverse(),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "say" || mlOver(s) || s.picks[seat] !== null) bad();
    const n = Number(words(p?.text, 3));
    const { low, high, parity } = mlZone(s);
    if (
      !Number.isInteger(n) ||
      n < low ||
      n > high ||
      (parity >= 0 && n % 2 !== parity)
    )
      bad();
    if(p?.guide){
      if(s.round%2!==seat||s.used[seat]||s.round>=9||![1,2].includes(p.guide))bad();
      s.blind=p.guide;
    }
    s.picks[seat] = n;
    if (s.picks[0] === null || s.picks[1] === null) return;
    s.pearls += mlReefs(s).filter((x) => s.picks.includes(x)).length;
    s.history.push([s.picks[0], s.picks[1]]);
    s.guide=s.blind;
    if(s.guide)s.used[s.round%2]=true;
    s.blind=0;
    s.met = s.picks[0] === s.picks[1];
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    mlOver(s)
      ? together(
          "数字靠拢",
          s.met ? `第 ${s.round} 次就撞上了` : "下次再试试",
          [`沿途收集 ${s.pearls} 颗珍珠${s.met && s.pearls >= 3 ? " · 满载归航" : ""}`,s.history.map(([a, b]) => `${a}/${b}`).join(" → ")],
          {
            met: s.met ? 1 : 0,
            rounds: s.round,
          },
        )
      : null,
  bot(s, seat) {
    if (mlOver(s) || s.picks[seat] !== null) return null;
    const last = s.history[s.history.length - 1];
    const { low, high, parity } = mlZone(s);
    let n = last ? Math.round((low + high) / 2) : 1 + Math.floor(rand(s) * 100);
    if (parity >= 0 && n % 2 !== parity) n += n < high ? 1 : -1;
    return ["say", { text: String(n) }];
  },
};

// ---------- 合作数织 ----------
interface NGS extends MiniState {
 focus:[number,number];reveal:number;
  erased:number;pic:boolean[];fill:boolean[];ink:number[];moves:number;round:number;pattern:number;
}
const motifs=[
 [["01110","11011","11111","01110","00100"],["10001","11111","10101","11111","01110"]],
 [["001100","001100","011110","011110","111111","010010"],["001100","011110","110011","111111","001100","011110"]],
 [["1000001","1100011","1110111","0111110","0011100","0111110","1101011"],["0010100","0111110","1111111","1011101","1011101","0111110","0001000"]]
];
function weave(s:NGS){
 s.focus=[-1,-1];s.reveal=-1;
 s.pattern=Math.floor(rand(s)*2);
 s.pic=motifs[s.round][s.pattern].join("").split("").map(c=>c==="1");
 s.fill=s.pic.map(()=>false);s.ink=s.pic.map(()=>0)
}
const runs=(a:boolean[])=>a.map(v=>v?"1":"0").join("").match(/1+/g)?.map(g=>g.length).join(" ")??"0";
function clue(s:NGS,line:number){
 const n=5+s.round, ids=Array.from({length:n},(_,k)=>line<n?k*n+line:(line-n)*n+k);
 const target=runs(ids.map(i=>s.pic[i]));
 return {ids,target,fit:target===runs(ids.map(i=>s.fill[i]))};
}
const ngDone=(s:NGS)=>s.round===motifs.length;
export const nonogram:MiniDef<NGS>={
 id:"m-nonogram",
 init(seed){const s:NGS={focus:[-1,-1],reveal:-1,r:seed,moves:0,round:0,pattern:0,erased:0,pic:[],fill:[],ink:[]};weave(s);return s},
 view(s,seat){
 if(ngDone(s))return {status:"三幅挂毯完成",turn:null,blocks:[]};
 const n=s.round+5, clues=Array.from({length:n*2},(_,i)=>clue(s,i));
 return {round:s.round,turn:null,status:"按连续格数织图，数字间至少留一格",blocks:[{b:"grid",cols:n+1,cmd:"fill",cells:Array.from({length:(n+1)**2},(_,i)=>i<=n||i%(n+1)===0?{}:{on:1 as const})}],weave:{focus:s.focus,reveal:s.reveal<0?-1:s.reveal*2+Number(s.pic[s.reveal]),round:s.round,ink:s.ink,clues:clues.map(({target,fit})=>({target,fit})),axis:seat===s.round%2?0:1}};
 },
 act(s,seat,cmd,p){
 if(ngDone(s))bad();
 if(p?.r!==undefined&&p.r!==s.round)bad('STALE');
 const n=5+s.round;
 if(cmd==="focus"){
   if(s.reveal>=0)bad();
   const axis=seat===s.round%2?0:1;
   const index=idx(p?.i,n);
   s.focus[axis]=index;
   if(s.focus.every(x=>x>=0))s.reveal=s.focus[1]*n+s.focus[0];
   return;
 }
 if(cmd==="seal"){
 const line=idx(p.i,2*n),c=clue(s,line);
 if(!c.fit||Number(line>=n)!==Number(seat!==s.round%2))bad();
 if(!c.ids.some(i=>!s.ink[i]))bad();
 for(const i of c.ids)if(!s.ink[i])s.ink[i]=-1;
 return;
 }
 if(cmd!=="fill"&&cmd!=="cross")bad();
 const i=idx(p?.i,(n+1)**2),r=Math.floor(i/(n+1))-1,c=i%(n+1)-1,k=r*n+c;
 if(r<0||c<0||p.prev!==undefined&&p.prev!==s.ink[k])bad();
 if(cmd==="cross"){if(s.fill[k])bad();s.ink[k]=s.ink[k]?0:-1;return}
 if(s.fill[k])s.erased++; s.fill[k]=!s.fill[k];s.ink[k]=s.fill[k]?seat+1:0;s.moves++;
 if(Array.from({length:2*n},(_,i)=>clue(s,i).fit).every(Boolean)){
 s.round++;if(!ngDone(s))weave(s)
 }
 },
 end:s=>ngDone(s)?together("合作数织",s.moves+" 笔织完三幅挂毯",["从五格到七格，合作完成三件作品"],{moves:s.moves,erased:s.erased}):null,
 bot(s){if(ngDone(s))return null;const n=5+s.round,k=s.fill.findIndex((v,i)=>v!==s.pic[i]);return ["fill",{i:(Math.floor(k/n)+1)*(n+1)+k%n+1}]}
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
  sample?:string;
  advise:number;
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
  s.sample=undefined;
  s.advise=-1; const len = [3,4,5+Math.floor(rand(s)*2)][s.module];
  s.wires = Array.from({ length: len }, () => Math.floor(rand(s) * WIRES.length));
  s.cut = [];
}
export const bomb: MiniDef<BM> = {
  id: "m-bomb",
  init(seed) {
    const s: BM = { r: seed,advise:-1, wires: [], cut: [], module: 0, strikes: 0, log: [] };
    bmDeal(s);
    return s;
  },
  view(s, seat) {
    const over = bmOver(s),
      defuser = seat === s.module%2;
    const blocks: Block[] = [];
    if (!over && defuser)
      blocks.push({
        b: "grid",
        cols: 1,
        cmd: "cut",
        title: `第 ${s.module + 1}/${BM_N} 个炸弹，${s.wires.length} 根线（从左往右数）`,
        cells: s.wires.map((c, i): Cell => ({
          t: `${i + 1}. ${WIRES[c][0]}线${s.cut.includes(i) ? " ✂️" : ""}`,
          bg: WIRES[c][1],
          ...(s.cut.includes(i) ? { dim: 1 as const } : s.module===2&&s.advise!==i?{}:{ on: 1 as const }),
        })),
      });
    if (!over && !defuser)blocks.push({b:"grid",cols:6,cmd:"advise",cells:Array.from({length:6},()=>({on:1 as const}))});
    if (!over && !defuser)
      for (const n of [3, 4, 5, 6]) blocks.push({ b: "log", title: `${n} 根线（从左往右，按顺序看，第一条符合的就照做）`, lines: BOOK[n] });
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
      panel:{sample:s.sample,defuser,module:s.module,advise:s.advise,strikes:s.strikes},
      scoreLabel: `拆掉 ${s.module} 个 · 剪错 ${s.strikes} / ${BM_STRIKES} 次`,
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if(bmOver(s)||p?.module!==undefined&&p.module!==s.module)bad();
    if(cmd==="sample"){
      if(seat!==s.module%2 || s.sample)bad();
      const i=idx(p?.i,s.wires.length);
      if(s.cut.includes(i))bad();
      s.sample="第 "+(i+1)+" 根 · "+WIRES[s.wires[i]][0]+"色";
      return;
    }
    if(cmd==="advise"){
     if(seat===s.module%2)bad("NOT_YOUR_TURN");
     s.advise=idx(p?.i,6);
     return;
    }
    if(cmd!=="cut"||seat!==s.module%2)bad("NOT_YOUR_TURN");
    if(s.module===2&&p?.i!==s.advise)bad();
    const i = idx(p?.i, s.wires.length);
    if (s.cut.includes(i)) bad();
    s.advise=-1; s.cut.push(i);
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
    if(bmOver(s))return null;
    if(seat!==s.module%2)return s.advise===answer(s.wires)?null:["advise",{i:answer(s.wires)}];
    if(s.module===2)return s.advise<0?null:["cut",{i:s.advise}];
    const right = answer(s.wires),
      wrong = s.wires.map((_, i) => i).filter((i) => i !== right && !s.cut.includes(i));
    return ["cut", { i: rand(s) < 0.75 || !wrong.length ? right : pick(s, wrong) }];
  },
};
export { answer as bombAnswer };
