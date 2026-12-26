// Batch 2: mind games where both pick in secret, then reveal.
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
  words,
  together,
  type DiceReveal,
  type Block,
  type MiniDef,
  type MiniState,
} from "../kit";

const waiting = (mine: unknown, theirs: unknown) =>
  mine === null ? "选好后会和 TA 同时亮出" : theirs === null ? "你选好了，等 TA" : "";
const lead = (score: [number, number]) =>
  score[0] === score[1] ? null : score[0] > score[1] ? (0 as Seat) : (1 as Seat);

export type MindTable =
  | { kind: "rps"; shield: boolean[]; hands: number[][] }
  | { kind: "flowers"; prize: number; pot: number; next?: number; canPeek: boolean; remaining: number[] }
  | { kind: "auction"; name: string; value: number; purse: number[]; bid: number | null; lots: string[] }
  | { kind: "bulls"; own: string | null }
  | { kind: "morra"; fingers: number | null; total: number | null }
  | { kind: "candy"; streak: number; both: number }
  | { kind: "samewave"; hits: number; streak: number; best: number }
  | { kind: "pig"; pot: number; rolls: number[]; safe: boolean; last: string };

// ---------- 心动猜拳 ----------
const HANDS = ["✊ 石头", "✌️ 剪刀", "🖐️ 布"];
interface RPS extends MiniState {
  round: number;
  picks: (number | null)[];
  score: [number, number];
  hands: number[][];
  shield: [boolean, boolean];
  log: string[];
}
const beats = (a: number, b: number) => (a + 1) % 3 === b;
export const rps: MiniDef<RPS> = {
  id: "m-rps",
  init: (seed) => ({
    r: seed,
    round: 0,
    picks: [null, null],
    score: [0, 0],
    hands: [],
    shield: [true, true],
    log: [],
  }),
  view(s, seat) {
    const over = Math.max(...s.score) >= 3;
    return {
      social: { kind: "rps", shield: s.shield, hands: s.hands.slice(-6) } satisfies MindTable,
      status: over ? "先拿到 3 分的人赢了" : waiting(s.picks[seat], s.picks[other(seat)]) || "出招吧",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "先到 3 分",
      blocks: [
        {
          b: "choices",
          cmd: "hand",
          title: "这一拳出什么？",
          items: HANDS.map((t, v) => ({
            t,
            v,
            on: !over && s.picks[seat] === null,
            hl: s.picks[seat] === v,
          })),
        },
        {
          b: "text",
          text: s.shield[seat]
            ? "你还有一次爱心盾：输掉的那一拳会自动变成平手"
            : "你的爱心盾已经用掉了",
          size: "small",
        },
        { b: "log", title: "前几拳", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "hand" || Math.max(...s.score) >= 3 || s.picks[seat] !== null) bad();
    s.picks[seat] = idx(p?.v, 3);
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[];
    let line = `${HANDS[a]} 对 ${HANDS[b]}：`;
    if (a === b) line += "平手";
    else {
      const w: Seat = beats(a, b) ? 0 : 1;
      const loser = other(w);
      if (s.shield[loser]) {
        s.shield[loser] = false;
        line += `玩家 ${loser + 1} 举起爱心盾，算平手`;
      } else {
        s.score[w]++;
        line += `玩家 ${w + 1} 得分`;
      }
    }
    s.hands.push([a, b]);
    s.log.push(line);
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    Math.max(...s.score) >= 3 ? winner("心动猜拳", lead(s.score), s.score, [`一共出了 ${s.round} 拳`]) : null,
  bot: (s, seat) =>
    Math.max(...s.score) >= 3 || s.picks[seat] !== null ? null : ["hand", { v: Math.floor(rand(s) * 3) }],
};

// ---------- 抢花牌 (goofspiel) ----------
interface GS extends MiniState {
  round: number;
  prizes: number[];
  peek: [number, number];
  pot: number;
  hands: [number[], number[]];
  picks: (number | null)[];
  score: [number, number];
  log: string[];
}
export const flowers: MiniDef<GS> = {
  id: "m-flowers",
  init(seed) {
    const s: GS = {
      r: seed,
      round: 0,
      prizes: [],
      peek: [-1, -1],
      pot: 0,
      hands: [[1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 7, 8, 9]],
      picks: [null, null],
      score: [0, 0],
      log: [],
    };
    s.prizes = shuffle(s, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    return s;
  },
  view(s, seat) {
    const over = s.round >= 9,
      prize = s.prizes[s.round];
    return {
      social: { kind: "flowers", prize: prize ?? 0, pot: s.pot,
        next: s.peek[seat] === s.round ? s.prizes[s.round+1] : undefined,
        canPeek: s.round < 8 && s.peek[seat] < 0 && s.picks[seat] === null,
        remaining: s.hands[other(seat)],
      } satisfies MindTable,
      status: over ? "九朵花都分完了" : waiting(s.picks[seat], s.picks[other(seat)]) || "出一张牌抢这朵花",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "花的分数",
      blocks: [
        ...(over
          ? []
          : [
              {
                b: "text" as const,
                text: `🌸 ${prize} 分${s.pot ? `（加上次平手留下的 ${s.pot} 分）` : ""}`,
                size: "big" as const,
              },
              {
                b: "choices" as const,
                cmd: "bid",
                title: "你的手牌（每张只能用一次）",
                items: s.hands[seat].map((v) => ({
                  t: String(v),
                  v,
                  on: s.picks[seat] === null,
                  hl: s.picks[seat] === v,
                })),
              },
            ]),
        { b: "text", text: "出的牌大的人拿走这朵花；一样大就留到下一轮一起抢", size: "small" },
        { b: "log", title: "已经分的花", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd === "peek") {
      if (s.round >= 8 || s.peek[seat] >= 0 || s.picks[seat] !== null) bad();
      s.peek[seat] = s.round;
      return;
    }
    if (cmd !== "bid" || s.round >= 9 || s.picks[seat] !== null) bad();
    const v = Number(p?.v);
    if (!s.hands[seat].includes(v)) bad();
    s.picks[seat] = v;
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[],
      value = s.prizes[s.round] + s.pot;
    s.hands = [s.hands[0].filter((x) => x !== a), s.hands[1].filter((x) => x !== b)];
    if (a === b) {
      s.pot = value;
      s.log.push(`${value} 分的花：两人都出 ${a}，${s.round >= 8 ? "最后一朵，谁也没拿到" : "留到下一轮"}`);
    } else {
      const w: Seat = a > b ? 0 : 1;
      s.score[w] += value;
      s.pot = 0;
      s.log.push(`${value} 分的花：${a} 对 ${b}，归玩家 ${w + 1}`);
    }
    s.picks = [null, null];
    s.round++;
  },
  end: (s) => (s.round >= 9 ? winner("抢花牌", lead(s.score), s.score) : null),
  bot: (s, seat) =>
    s.round >= 9 || s.picks[seat] !== null ? null : ["bid", { v: pick(s, s.hands[seat]) }],
};

// ---------- 心动拍卖 ----------
const LOTS = [
  "一起看日出", "周末睡到自然醒", "一顿火锅", "一次长长的拥抱", "去海边散步", "一束花",
  "一场电影", "一起做饭", "一封手写信", "一张合照", "一杯奶茶", "一次说走就走",
];
interface AU extends MiniState {
  round: number;
  lots: { name: string; value: number }[];
  purse: [number, number];
  picks: (number | null)[];
  won: [string[], string[]];
  score: [number, number];
  log: string[];
}
export const auction: MiniDef<AU> = {
  id: "m-auction",
  init(seed) {
    const s: AU = {
      r: seed,
      round: 0,
      lots: [],
      purse: [100, 100],
      picks: [null, null],
      won: [[], []],
      score: [0, 0],
      log: [],
    };
    s.lots = shuffle(s, LOTS)
      .slice(0, 6)
      .map((name) => ({ name, value: 2 + Math.floor(rand(s) * 9) }));
    return s;
  },
  view(s, seat) {
    const over = s.round >= s.lots.length,
      lot = s.lots[s.round],
      steps = [0, 5, 10, 15, 20, 30, 40, 50, 70, 100].filter((x) => x <= s.purse[seat]);
    return {
      social: { kind: "auction", name: lot?.name ?? "", value: lot?.value ?? 0, purse: s.purse, bid: s.picks[seat], lots: s.won[seat] } satisfies MindTable,
      status: over ? "拍卖结束" : waiting(s.picks[seat], s.picks[other(seat)]) || "出个价吧",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "拍到的心动值",
      blocks: [
        ...(over
          ? []
          : [
              { b: "text" as const, text: `第 ${s.round + 1}/6 件：${lot.name}（心动值 ${lot.value}）`, size: "big" as const },
              {
                b: "choices" as const,
                cmd: "bid",
                title: `你还有 ${s.purse[seat]} 颗心，出多少？`,
                items: steps.map((v) => ({ t: String(v), v, on: s.picks[seat] === null, hl: s.picks[seat] === v })),
              },
            ]),
        { b: "pair", title: "手里的心", left: `${s.purse[seat]} 颗`, right: `${s.purse[other(seat)]} 颗` },
        { b: "text", text: "出价高的人拍到，心花掉；出价一样就流拍，心退回", size: "small" },
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "bid" || s.round >= s.lots.length || s.picks[seat] !== null) bad();
    const v = Number(p?.v);
    if (!Number.isInteger(v) || v < 0 || v > s.purse[seat]) bad();
    s.picks[seat] = v;
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[],
      lot = s.lots[s.round];
    if (a === b) s.log.push(`${lot.name}：都出 ${a}，流拍`);
    else {
      const w: Seat = a > b ? 0 : 1;
      s.purse[w] -= Math.max(a, b);
      s.score[w] += lot.value;
      s.won[w].push(lot.name);
      s.log.push(`${lot.name}：${a} 对 ${b}，玩家 ${w + 1} 拍到`);
    }
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= s.lots.length
      ? winner("心动拍卖", lead(s.score), s.score, [
          `玩家 1 拍到：${s.won[0].join("、") || "没有"}`,
          `玩家 2 拍到：${s.won[1].join("、") || "没有"}`,
          "拍到的事，记得真的一起去做",
        ])
      : null,
  bot: (s, seat) =>
    s.round >= s.lots.length || s.picks[seat] !== null
      ? null
      : ["bid", { v: pick(s, [0, 5, 10, 15, 20, 30, 40, 50, 70, 100].filter((x) => x <= s.purse[seat])) }],
};

// ---------- 猜数字 (1A2B) ----------
interface BC extends MiniState {
  secret: (string | null)[];
  turn: Seat;
  guesses: [string[], string[]];
  solved: [number, number]; // guess count when solved, 0 if not
  first: Seat;
}
function ab(secret: string, guess: string) {
  let a = 0,
    b = 0;
  [...guess].forEach((d, i) => {
    if (secret[i] === d) a++;
    else if (secret.includes(d)) b++;
  });
  return `${a}A${b}B`;
}
const validCode = (t: string) => /^\d{4}$/.test(t) && new Set(t).size === 4;
const bcOver = (s: BC) => {
  const [x, y] = s.solved;
  if (!x && !y) return false;
  // The second player always gets the same number of tries.
  const second = other(s.first);
  return s.guesses[second].length >= s.guesses[s.first].length;
};
export const bulls: MiniDef<BC> = {
  id: "m-bulls",
  init: (seed) => ({
    r: seed,
    secret: [null, null],
    turn: (seed % 2) as Seat,
    guesses: [[], []],
    solved: [0, 0],
    first: (seed % 2) as Seat,
  }),
  view(s, seat) {
    const setup = s.secret.some((x) => x === null),
      over = bcOver(s),
      mine = s.guesses[seat].map((g) => `${g} → ${ab(s.secret[other(seat)]!, g)}`),
      theirs = s.guesses[other(seat)].map((g) => `${g} → ${ab(s.secret[seat]!, g)}`);
    const blocks: Block[] = [];
    if (setup)
      blocks.push(
        s.secret[seat] === null
          ? { b: "input", cmd: "secret", hint: "写一个四位数，数字不重复", max: 4, num: true }
          : { b: "text", text: `你的秘密数字：${s.secret[seat]}` },
      );
    else {
      blocks.push({ b: "text", text: `你的秘密数字：${s.secret[seat]}`, size: "small" });
      if (!over && s.turn === seat && !s.solved[seat])
        blocks.push({ b: "input", cmd: "guess", hint: "猜 TA 的四位数", max: 4, num: true });
      blocks.push({ b: "log", title: "你猜的", lines: [...mine].reverse() });
      blocks.push({ b: "log", title: "TA 猜的", lines: [...theirs].reverse() });
    }
    blocks.push({ b: "text", text: "A 是数字和位置都对，B 是数字对但位置不对", size: "small" });
    return {
      social: { kind: "bulls", own: s.secret[seat] } satisfies MindTable,
      status: setup
        ? s.secret[seat] === null
          ? "先写下你的秘密数字"
          : "等 TA 写好秘密数字"
        : over
          ? "揭晓了"
          : s.solved[seat]
            ? "你猜中了，等 TA 用完同样的次数"
            : turnText(seat, s.turn),
      turn: setup || over ? null : s.turn,
      score: [s.guesses[0].length, s.guesses[1].length],
      scoreLabel: "已猜次数",
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (cmd === "secret") {
      if (s.secret[seat] !== null) bad();
      const t = words(p?.text, 4);
      if (!validCode(t)) bad();
      s.secret[seat] = t;
      return;
    }
    if (cmd !== "guess" || s.secret.some((x) => x === null) || bcOver(s)) bad();
    if (seat !== s.turn || s.solved[seat]) bad("NOT_YOUR_TURN");
    const t = words(p?.text, 4);
    if (!validCode(t)) bad();
    s.guesses[seat].push(t);
    if (t === s.secret[other(seat)]) s.solved[seat] = s.guesses[seat].length;
    if (!s.solved[other(seat)]) s.turn = other(seat);
  },
  end(s) {
    if (!bcOver(s)) return null;
    const [x, y] = s.solved,
      w = x && y ? (x === y ? null : x < y ? 0 : 1) : x ? 0 : 1;
    return winner("猜数字", w as Seat | null, null, [
      `玩家 1 的数字是 ${s.secret[0]}，玩家 2 的是 ${s.secret[1]}`,
      `玩家 1 用了 ${s.guesses[0].length} 次，玩家 2 用了 ${s.guesses[1].length} 次`,
    ]);
  },
  bot(s, seat) {
    if (s.secret[seat] === null) return ["secret", { text: shuffle(s, [..."0123456789"]).slice(0, 4).join("") }];
    if (s.secret.some((x) => x === null) || bcOver(s) || s.turn !== seat || s.solved[seat]) return null;
    // A cheating bot guesses right sometimes so test games finish.
    const text = rand(s) < 0.15 ? s.secret[other(seat)]! : shuffle(s, [..."0123456789"]).slice(0, 4).join("");
    return ["guess", { text }];
  },
};

// ---------- 猜拳数 (morra) ----------
interface MO extends MiniState {
  round: number;
  hand: (number | null)[];
  guess: (number | null)[];
  score: [number, number];
  log: string[];
}
export const morra: MiniDef<MO> = {
  id: "m-morra",
  init: (seed) => ({ r: seed, round: 0, hand: [null, null], guess: [null, null], score: [0, 0], log: [] }),
  view(s, seat) {
    const over = Math.max(...s.score) >= 3,
      locked = s.hand[seat] !== null && s.guess[seat] !== null;
    return {
      social: { kind: "morra", fingers: s.hand[seat], total: s.guess[seat] } satisfies MindTable,
      status: over
        ? "先到 3 分的人赢了"
        : locked
          ? waiting(1, s.hand[other(seat)] !== null && s.guess[other(seat)] !== null ? 1 : null) || "揭晓中"
          : "伸几根手指？再猜两人加起来是几",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "先到 3 分",
      blocks: [
        {
          b: "choices",
          cmd: "hand",
          title: "你伸几根手指",
          items: [0, 1, 2, 3, 4, 5].map((v) => ({ t: String(v), v, on: !over && s.hand[seat] === null, hl: s.hand[seat] === v })),
        },
        {
          b: "choices",
          cmd: "guess",
          title: "猜两人一共几根",
          items: [...Array(11).keys()].map((v) => ({
            t: String(v),
            v,
            on: !over && s.guess[seat] === null && (s.hand[seat] !== null && v >= s.hand[seat]! && v <= s.hand[seat]! + 5),
            hl: s.guess[seat] === v,
          })),
        },
        { b: "text", text: "只有一个人猜中时得 1 分，都猜中或都没猜中就再来", size: "small" },
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (Math.max(...s.score) >= 3) bad();
    if (cmd === "hand") {
      if (s.hand[seat] !== null) bad();
      s.hand[seat] = idx(p?.v, 6);
    } else if (cmd === "guess") {
      const v = idx(p?.v, 11), hand = s.hand[seat];
      if (s.guess[seat] !== null || hand === null || v < hand || v > hand + 5) bad();
      s.guess[seat] = v;
    } else bad();
    if ([...s.hand, ...s.guess].some((x) => x === null)) return;
    const total = s.hand[0]! + s.hand[1]!,
      hit = s.guess.map((g) => g === total);
    let line = `${s.hand[0]} + ${s.hand[1]} = ${total}，两人猜 ${s.guess[0]} 和 ${s.guess[1]}：`;
    if (hit[0] !== hit[1]) {
      const w: Seat = hit[0] ? 0 : 1;
      s.score[w]++;
      line += `玩家 ${w + 1} 猜中`;
    } else line += hit[0] ? "都猜中了" : "都没猜中";
    s.log.push(line);
    s.hand = [null, null];
    s.guess = [null, null];
    s.round++;
  },
  end: (s) => (Math.max(...s.score) >= 3 ? winner("猜拳数", lead(s.score), s.score, [`一共 ${s.round} 轮`]) : null),
  bot(s, seat) {
    if (Math.max(...s.score) >= 3) return null;
    if (s.hand[seat] === null) return ["hand", { v: Math.floor(rand(s) * 6) }];
    if (s.guess[seat] === null) return ["guess", { v: s.hand[seat]! + Math.floor(rand(s) * 6) }];
    return null;
  },
};

// ---------- 吹牛骰 ----------
interface LD extends MiniState {
  round: number;
  dice: [number[], number[]];
  count: [number, number];
  bid: [number, number] | null; // [count, face]
  bidder: Seat | null;
  turn: Seat;
  last: string;
  reveal: DiceReveal | null;
}
function roll(s: LD) {
  s.dice = [0, 1].map((p) =>
    [...Array(s.count[p]).keys()].map(() => 1 + Math.floor(rand(s) * 6)),
  ) as [number[], number[]];
}
const ldOver = (s: LD) => s.count.some((c) => c === 0);
function nextBids(s: LD) {
  const total = s.count[0] + s.count[1],
    out: [number, number][] = [];
  for (let c = Math.max(1, s.bid ? s.bid[0] : 1); c <= total; c++)
    for (let f = 2; f <= 6; f++)
      if (!s.bid || c > s.bid[0] || (c === s.bid[0] && f > s.bid[1])) out.push([c, f]);
  return out;
}
export const liar: MiniDef<LD> = {
  id: "m-liar",
  init(seed) {
    const s: LD = { r: seed, round: 0, dice: [[], []], count: [4, 4], bid: null, bidder: null, turn: (seed % 2) as Seat, last: "", reveal:null };
    roll(s);
    return s;
  },
  view(s, seat) {
    const over = ldOver(s),
      can = !over && s.turn === seat;
    return {
      status: over ? "有人的骰子输光了" : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      round: s.round,
      dice:{hand:s.dice[seat],bid:s.bid,bidder:s.bidder,reveal:s.reveal},
      score: s.count,
      scoreLabel: "剩下的骰子",
      blocks: [
        {
          b: "choices",
          cmd: "bid",
          title: "往上喊",
          items: nextBids(s).map(([c, f]) => ({ t: `${c} 个 ${f}`, v: c * 10 + f, on: can })),
        },
        ...(s.bid ? [{ b: "buttons" as const, items: [{ t: "开！我不信", cmd: "call", on: can }] }] : []),
        { b: "text", text: "1 点算万能，可以当任何点数。开了之后数两人所有骰子，喊错的人或开错的人丢一颗骰子", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (ldOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "bid") {
      if(!Number.isInteger(p?.v)) bad();
      const v = Number(p?.v),
        c = Math.floor(v / 10),
        f = v % 10;
      if (!nextBids(s).some(([x, y]) => x === c && y === f)) bad();
      s.bid = [c, f];
      s.bidder = seat;
      s.turn = other(seat);
      return;
    }
    if (cmd !== "call" || !s.bid) bad();
    const [c, f] = s.bid!,
      have = [...s.dice[0], ...s.dice[1]].filter((d) => d === f || d === 1).length,
      loser = have >= c ? seat : s.bidder!;
    s.reveal = {dice:s.dice,loser,bid:[c,f],have};
    s.last = `开了：桌上有 ${have} 个 ${f}（算上 1），玩家 ${loser + 1} 丢一颗骰子。上一轮玩家 1 是 ${s.dice[0].join("")}，玩家 2 是 ${s.dice[1].join("")}`;
    s.count[loser]--;
    s.bid = null;
    s.bidder = null;
    s.turn = loser;
    s.round++;
    if (!ldOver(s)) roll(s);
  },
  end: (s) => (ldOver(s) ? winner("吹牛骰", s.count[0] ? 0 : 1, null, [s.last]) : null),
  bot(s, seat) {
    if (ldOver(s) || s.turn !== seat) return null;
    const bids = nextBids(s);
    if (s.bid && (rand(s) < 0.4 || !bids.length)) return ["call", {}];
    const [c, f] = pick(s, bids);
    return ["bid", { v: c * 10 + f }];
  },
};

// ---------- 糖果分享 ----------
interface TR extends MiniState {
  round: number;
  picks: (number | null)[];
  score: [number, number];
  log: string[];
  rounds: number;
  streak: number;
  both: number;
}
export const candy: MiniDef<TR> = {
  id: "m-candy",
  init(seed) {
    const s: TR = { r: seed, round: 0, picks: [null, null], score: [0, 0], log: [], rounds: 6, streak: 0, both: 0 };
    s.rounds = 6 + Math.floor(rand(s) * 4);
    return s;
  },
  view(s, seat) {
    const over = s.round >= s.rounds;
    return {
      social: { kind: "candy", both: s.both, streak: s.streak } satisfies MindTable,
      status: over ? "糖果分完了" : waiting(s.picks[seat], s.picks[other(seat)]) || "这一轮，分享还是自己留着？",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "糖果",
      blocks: [
        { b: "text", text: `第 ${Math.min(s.round + 1, s.rounds)} 轮，一共几轮是秘密`, size: "small" },
        {
          b: "choices",
          cmd: "pick",
          items: [
            { t: "🍬 分享", v: 1, on: !over && s.picks[seat] === null, hl: s.picks[seat] === 1 },
            { t: "🙈 自己留着", v: 0, on: !over && s.picks[seat] === null, hl: s.picks[seat] === 0 },
          ],
        },
        { b: "text", text: "都分享各得 3 颗；一人留着他得 5 颗、分享的人 0 颗；都留着各得 1 颗", size: "small" },
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "pick" || s.round >= s.rounds || s.picks[seat] !== null) bad();
    s.picks[seat] = idx(p?.v, 2);
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[],
      gain = a && b ? [3, 3] : !a && !b ? [1, 1] : a ? [0, 5] : [5, 0];
    if (a && b) s.both++;
    s.streak = a && b ? s.streak + 1 : 0;
    s.score = [s.score[0] + gain[0], s.score[1] + gain[1]];
    const name = (x: number) => (x ? "分享" : "留着");
    s.log.push(`玩家 1 ${name(a)}、玩家 2 ${name(b)}：+${gain[0]} / +${gain[1]}`);
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= s.rounds
      ? winner("糖果分享", lead(s.score), s.score, [
          `两人一共 ${s.score[0] + s.score[1]} 颗糖，最多能有 ${s.rounds * 6} 颗`,
        ])
      : null,
  bot: (s, seat) =>
    s.round >= s.rounds || s.picks[seat] !== null ? null : ["pick", { v: rand(s) < 0.7 ? 1 : 0 }],
};

// ---------- 心有同频 ----------
const SYNC: [string, string[]][] = [
  ["周末早上第一件事", ["再睡一会儿", "做早餐", "刷手机", "出门走走"]],
  ["下雨天最想", ["窝着看剧", "听雨发呆", "出门踩水", "煮一锅汤"]],
  ["一起旅行最想去", ["海边", "雪山", "古镇", "大城市"]],
  ["吵架后最快的和好方式", ["一个拥抱", "一顿好吃的", "认真聊聊", "睡一觉就好"]],
  ["最像我们的动物", ["猫和狗", "两只熊", "企鹅", "仓鼠"]],
  ["夜宵首选", ["烧烤", "泡面", "炸鸡", "水果"]],
  ["理想的约会时间", ["清晨", "午后", "傍晚", "深夜"]],
  ["收到礼物最想要", ["花", "手写信", "吃的", "惊喜旅行"]],
  ["最理想的家务分工", ["一人一半", "按喜好分", "一起做", "请人做"]],
  ["一起看电影选", ["喜剧", "爱情", "恐怖", "动画"]],
  ["最想一起学", ["做饭", "跳舞", "一门语言", "潜水"]],
  ["冬天最喜欢", ["火锅", "下雪", "暖气", "围巾"]],
  ["纪念日想怎么过", ["大餐", "旅行", "在家", "重走第一次约会"]],
  ["最怕对方", ["不回消息", "生病", "饿肚子", "不开心"]],
  ["以后想住在", ["市中心", "海边", "山里", "哪都行"]],
  ["压力大的时候想", ["抱一下", "大吃一顿", "出去跑", "睡一觉"]],
  ["最想养", ["猫", "狗", "鱼", "绿植"]],
  ["我们的口头禅更像", ["哈哈哈", "好的好的", "在干嘛", "想你了"]],
  ["一起逛超市先去", ["零食区", "水果区", "冷冻区", "试吃区"]],
  ["最喜欢的季节", ["春", "夏", "秋", "冬"]],
  ["拍照时更常", ["比耶", "嘟嘴", "抓拍", "不想拍"]],
  ["生日蛋糕选", ["奶油", "巧克力", "水果", "冰淇淋"]],
  ["两个人的歌更像", ["情歌", "摇滚", "民谣", "儿歌"]],
  ["假期最想", ["宅家", "出远门", "见朋友", "补觉"]],
  ["两人只能带一件东西去露营", ["星图", "吉他", "双人毯", "相机"]],
  ["给我们的组合选个超能力", ["读心", "瞬移", "时光倒流", "暂停时间"]],
  ["想把哪一天做成明信片", ["第一次见面", "上次旅行", "平凡周末", "今天"]],
  ["为我们的故事选一个结局", ["环游世界", "小镇定居", "开间小店", "继续连载"]],
  ["如果今晚停电了", ["数星星", "讲鬼故事", "睡觉", "点蜡烛吃饭"]],
  ["把下个月的一个周六留给", ["学新技能", "放空", "散步", "去郊外"]],
];
interface SY extends MiniState {
  round: number;
  order: number[];
  picks: (number | null)[];
  hits: number;
  streak: number;
  best: number;
  log: string[];
}
export const samewave: MiniDef<SY> = {
  id: "m-samewave",
  init(seed) {
    const s: SY = { r: seed, round: 0, order: [], picks: [null, null], hits: 0, streak: 0, best: 0, log: [] };
    s.order = [...shuffle(s, [...Array(24).keys()]).slice(0, 6),
      ...shuffle(s, [...SYNC.keys()].slice(24)).slice(0, 2)];
    return s;
  },
  view(s, seat) {
    const over = s.round >= s.order.length,
      q = SYNC[s.order[s.round]];
    return {
      social: { kind: "samewave", hits: s.hits, streak: s.streak, best: s.best } satisfies MindTable,
      status: over ? "八题做完了" : waiting(s.picks[seat], s.picks[other(seat)]) || "选一个，看看能不能和 TA 选一样",
      turn: null,
      round: s.round,
      blocks: [
        { b: "text", text: `同频 ${s.hits}/${s.round}`, size: "small" },
        ...(over
          ? []
          : [
              { b: "text" as const, text: q[0], size: "big" as const },
              {
                b: "choices" as const,
                cmd: "pick",
                items: q[1].map((t, v) => ({ t, v, on: s.picks[seat] === null, hl: s.picks[seat] === v })),
              },
            ]),
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "pick" || s.round >= s.order.length || s.picks[seat] !== null) bad();
    s.picks[seat] = idx(p?.v, 4);
    if (s.picks.some((x) => x === null)) return;
    const q = SYNC[s.order[s.round]],
      [a, b] = s.picks as number[];
    if (a === b) s.hits++;
    s.streak = a === b ? s.streak + 1 : 0;
    s.best = Math.max(s.best, s.streak);
    s.log.push(a === b ? `${q[0]}：都选了「${q[1][a]}」` : `${q[0]}：「${q[1][a]}」和「${q[1][b]}」`);
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= s.order.length
      ? together("心有同频", `${s.hits}/8 同频`, [
          s.hits >= 6 ? "你们简直是同一个脑袋" : s.hits >= 3 ? "有默契，也有惊喜" : "不一样才有得聊",
          `最长连续同频 ${s.best} 次`,
        ], { hits: s.hits, best: s.best })
      : null,
  bot: (s, seat) =>
    s.round >= s.order.length || s.picks[seat] !== null ? null : ["pick", { v: Math.floor(rand(s) * 4) }],
};

// ---------- 猪猪骰 (pig) ----------
interface PG extends MiniState {
  turn: Seat;
  bank: [number, number];
  pot: number;
  rolls: number[];
  safe: [boolean, boolean];
  last: string;
}
const PIG_GOAL = 50;
export const pig: MiniDef<PG> = {
  id: "m-pig",
  init: (seed) => ({ r: seed, turn: (seed % 2) as Seat, bank: [0, 0], pot: 0, rolls: [], safe: [true, true], last: "" }),
  view(s, seat) {
    const over = Math.max(...s.bank) >= PIG_GOAL,
      can = !over && s.turn === seat;
    return {
      social: { kind: "pig", pot: s.pot, rolls: s.rolls, safe: s.safe[seat], last: s.last } satisfies MindTable,
      status: over ? `有人先到 ${PIG_GOAL} 分了` : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      score: s.bank,
      scoreLabel: `存下的分，先到 ${PIG_GOAL}`,
      blocks: [
        { b: "text", text: `这一回合攒了 ${s.pot} 分`, size: "big" },
        { b: "text", text: s.rolls.length ? `掷出：${s.rolls.join("、")}` : s.last || "掷骰子开始攒分" },
        {
          b: "buttons",
          items: [
            { t: "🎲 再掷一次", cmd: "roll", on: can },
            { t: "🐷 存起来", cmd: "hold", on: can && s.pot > 0 },
          ],
        },
        { b: "text", text: "掷到 1 这回合攒的分全没了，换 TA；见好就收就点存起来", size: "small" },
      ],
    };
  },
  act(s, seat, cmd) {
    if (Math.max(...s.bank) >= PIG_GOAL) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "roll" || cmd === "safe") {
      const safe = cmd === "safe";
      if (safe) {
        if (!s.safe[seat] || s.pot < 3) bad();
        s.safe[seat] = false;
        s.pot -= 2;
      }
      const d = 1 + Math.floor(rand(s) * 6);
      if (d === 1) {
        if (safe) {
          s.bank[seat] += s.pot;
          s.last = `玩家 ${seat + 1} 掷出 1，护符保住了 ${s.pot} 分`;
        } else s.last = `玩家 ${seat + 1} 掷出 1，这回合的 ${s.pot} 分没了`;
        s.pot = 0;
        s.rolls = [];
        s.turn = other(seat);
      } else {
        s.pot += d;
        s.rolls.push(d);
      }
    } else if (cmd === "hold" && s.pot > 0) {
      s.bank[seat] += s.pot;
      s.last = `玩家 ${seat + 1} 存下 ${s.pot} 分`;
      s.pot = 0;
      s.rolls = [];
      if (s.bank[seat] < PIG_GOAL) s.turn = other(seat);
    } else bad();
  },
  end: (s) => (Math.max(...s.bank) >= PIG_GOAL ? winner("猪猪骰", s.bank[0] >= PIG_GOAL ? 0 : 1, s.bank) : null),
  bot: (s, seat) =>
    Math.max(...s.bank) >= PIG_GOAL || s.turn !== seat
      ? null
      : [s.pot >= 12 ? "hold" : "roll", {}],
};
