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
  mine === null
    ? "选好后会和 TA 同时亮出"
    : theirs === null
      ? "你选好了，等 TA"
      : "";
const lead = (score: [number, number]) =>
  score[0] === score[1]
    ? null
    : score[0] > score[1]
      ? (0 as Seat)
      : (1 as Seat);

export type MindTable =
  | {
      kind: "rps";
      smash: boolean;
      smashing: boolean;
      shield: boolean[];
      hands: number[][];
      flips: boolean[];
      spent: boolean;
      reverse: boolean;
    }
  | {
      kind: "flowers";
      graft: boolean;
      prize: number;
      pot: number;
      next?: number;
      canPeek: boolean;
      remaining: number[];
      power: boolean[];
      boost: boolean;
      season: number;
    }
  | {
      kind: "auction";
      starred:boolean;
      available:boolean;
      name: string;
      value: number;
      purse: number[];
      bid: number | null;
      lots: string[];
      next?: { name: string; value: number };
      mode: number;
      edge: number[];
      voucher: boolean[];
      bonus: boolean;
    }
  | {
      kind: "bulls";
      own: string | null;
      notes: string[];
      pulse: number;
      attempts: number;
    }
  | {
      kind: "morra";
      extra: number | null;
      spare: boolean;
      fingers: number | null;
      total: number | null;
      rule: number;
      prev: number[];
    }
  | {
      kind: "candy";
      order: number[];
      delivered: number;
      streak: number;
      both: number;
      jar: number;
      gains: number[][][];
      stock: number[];
    }
  | {
      kind: "samewave";
      canCue: boolean;
      cue: number[];
      hint: number[];
      hits: number;
      streak: number;
      best: number;
      signal: number;
      forecast: number | null;
      phase: number;
      track: number[];
    }
  | {
      kind: "pig";
      bet: number | null;
      tickets: boolean[];
      pot: number;
      rolls: number[];
      safe: boolean;
      last: string;
      contest: number;
      passes: boolean[];
      stage: number;
      face: number;
    };

// ---------- 心动猜拳 ----------
const HANDS = ["石头", "剪刀", "布"];
interface RPS extends MiniState {
  smash: boolean[];
  smashing: boolean[];
  round: number;
  picks: (number | null)[];
  score: [number, number];
  hands: number[][];
  shield: [boolean, boolean];
  flips: boolean[];
  flip: boolean[];
  log: string[];
}
const beats = (a: number, b: number) => (a + 1) % 3 === b;
export const rps: MiniDef<RPS> = {
  id: "m-rps",
  init: (seed) => ({
    r: seed,
    smash: [true, true],
    smashing: [false, false],
    round: 0,
    picks: [null, null],
    score: [0, 0],
    hands: [],
    shield: [true, true],
    flips: [true, true],
    flip: [false, false],
    log: [],
  }),
  view(s, seat) {
    const over = Math.max(...s.score) >= 3;
    return {
      social: {
        kind: "rps",
        smash: s.smash[seat],
        smashing: s.smashing[seat],
        shield: s.shield,
        hands: s.hands.slice(-6),
        flips: s.flips,
        spent: s.flip[seat],
        reverse: s.round % 3 === 2,
      } satisfies MindTable,
      status: over
        ? "先拿到 3 分的人赢了"
        : waiting(s.picks[seat], s.picks[other(seat)]) || "出招吧",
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
    if (cmd !== "hand" || Math.max(...s.score) >= 3 || s.picks[seat] !== null)
      bad();
    const flip = p?.flip === true;
    if (flip && !s.flips[seat]) bad();
    const crush = p?.smash === true;
    if (crush && (!s.smash[seat] || flip)) bad();
    s.picks[seat] = idx(p?.v, 3);
    s.smashing[seat] = crush;
    s.flip[seat] = flip;
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[];
    const reverse = (s.round % 3 === 2) !== (s.flip[0] !== s.flip[1]);
    s.flips = s.flips.map((f, i) => f && !s.flip[i]);
    let line =
      HANDS[a] +
      (s.flip[0] ? "↻" : "") +
      " 对 " +
      HANDS[b] +
      (s.flip[1] ? "↻" : "") +
      (reverse ? " · 反克 " : " · 正克 ");
    if (s.smashing.some(Boolean)) {
      line +=
        "破盾拳 " +
        s.smashing
          .map((b, i) => (b ? "玩家 " + (i + 1) : ""))
          .filter(Boolean)
          .join("、") +
        " · ";
      s.smash = s.smash.map((b, i) => b && !s.smashing[i]);
    }
    if (a === b) line += "平手";
    else {
      const w: Seat = beats(a, b) !== reverse ? 0 : 1;
      const loser = other(w);
      if (s.smashing[loser] || s.smashing[w]) s.shield[loser] = false;
      if (s.shield[loser]) {
        s.shield[loser] = false;
        line += `玩家 ${loser + 1} 举起爱心盾，算平手`;
      } else {
        s.score[w]++;
        line += `玩家 ${w + 1} 得分`;
      }
    }
    s.smashing = [false, false];
    s.hands.push([a, b]);
    s.flip = [false, false];
    s.log.push(line);
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    Math.max(...s.score) >= 3
      ? winner("心动猜拳", lead(s.score), s.score, [`一共出了 ${s.round} 拳`])
      : null,
  bot: (s, seat) =>
    Math.max(...s.score) >= 3 || s.picks[seat] !== null
      ? null
      : [
          "hand",
          { v: Math.floor(rand(s) * 3), flip: s.flips[seat] && rand(s) < 0.22 },
        ],
};

// ---------- 抢花牌 (goofspiel) ----------
function petal(season: number, prize: number, v: number, boost: boolean) {
  const base = season === 0 ? v : season === 1 ? -v : -Math.abs(prize - v);
  return boost ? Math.min(season === 2 ? 0 : Infinity, base + 2) : base;
}
interface GS extends MiniState {
  graft: boolean[];
  power: boolean[];
  boost: boolean[];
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
      graft: [true, true],
      round: 0,
      prizes: [],
      power: [true, true],
      boost: [false, false],
      peek: [-1, -1],
      pot: 0,
      hands: [
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
      ],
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
      social: {
        kind: "flowers",
        graft:
          s.graft[seat] && s.round > 0 && s.round < 9 && s.picks[seat] === null,
        prize: prize ?? 0,
        pot: s.pot,
        next: s.peek[seat] === s.round ? s.prizes[s.round + 1] : undefined,
        canPeek: s.round < 8 && s.peek[seat] < 0 && s.picks[seat] === null,
        remaining: s.hands[other(seat)],
        season: Math.min(2, Math.floor(s.round / 3)),
        power: s.power,
        boost: s.boost[seat],
      } satisfies MindTable,
      status: over
        ? "九朵花都分完了"
        : waiting(s.picks[seat], s.picks[other(seat)]) || "出一张牌抢这朵花",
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
        {
          b: "text",
          text: "前三朵比大，中间比小，最后比谁接近花分。平手累积到下一朵。",
          size: "small",
        },
        { b: "log", title: "已经分的花", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd === "graft") {
      const hand = s.hands[seat],
        out = idx(p?.out, 10),
        into = idx(p?.into, 10);
      if (
        !s.graft[seat] ||
        !s.round ||
        s.round >= 9 ||
        s.picks[seat] !== null ||
        !hand.includes(out) ||
        !into ||
        hand.includes(into)
      )
        bad();
      hand[hand.indexOf(out)] = into;
      hand.sort((a, b) => a - b);
      s.graft[seat] = false;
      s.log.push("玩家 " + (seat + 1) + " 用 " + out + " 换回 " + into);
      return;
    }
    if (cmd === "peek") {
      if (s.round >= 8 || s.peek[seat] >= 0 || s.picks[seat] !== null) bad();
      s.peek[seat] = s.round;
      return;
    }
    if (cmd !== "bid" || s.round >= 9 || s.picks[seat] !== null) bad();
    const v = Number(p?.v);
    if (!s.hands[seat].includes(v) || (p?.boost === true && !s.power[seat]))
      bad();
    s.boost[seat] = p?.boost === true;
    s.picks[seat] = v;
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[],
      value = s.prizes[s.round] + s.pot;
    s.hands = [
      s.hands[0].filter((x) => x !== a),
      s.hands[1].filter((x) => x !== b),
    ];
    const power = [a, b].map((v, i) =>
      petal(Math.floor(s.round / 3), s.prizes[s.round], v, s.boost[i]),
    );
    const line =
      value +
      " 分 · " +
      a +
      (s.boost[0] ? " ✿" : "") +
      " 对 " +
      b +
      (s.boost[1] ? " ✿" : "") +
      " · ";
    s.power = s.power.map((f, i) => f && !s.boost[i]);
    s.boost = [false, false];
    if (power[0] === power[1]) {
      s.pot = s.round === 8 ? 0 : value;
      s.log.push(line + (s.round >= 8 ? "平手，末花落地" : "平手，留到下一轮"));
    } else {
      const w: Seat = power[0] > power[1] ? 0 : 1;
      s.score[w] += value;
      s.pot = 0;
      s.log.push(line + "归玩家 " + (w + 1));
    }
    s.picks = [null, null];
    s.round++;
  },
  end: (s) => (s.round >= 9 ? winner("抢花牌", lead(s.score), s.score) : null),
  bot: (s, seat) =>
    s.round >= 9 || s.picks[seat] !== null
      ? null
      : [
          "bid",
          {
            v: pick(s, s.hands[seat]),
            boost: s.power[seat] && s.prizes[s.round] + s.pot >= 7,
          },
        ],
};

// ---------- 心动拍卖 ----------
const LOTS = [
  "一起看日出",
  "周末睡到自然醒",
  "一顿火锅",
  "一次长长的拥抱",
  "去海边散步",
  "一束花",
  "一场电影",
  "一起做饭",
  "一封手写信",
  "一张合照",
  "一杯奶茶",
  "一次说走就走",
];
const bidEdge = (s: AU) =>
  s.score.map((v) => (s.round >= 4 && v < Math.max(...s.score) ? 5 : 0));
interface AU extends MiniState {
  hearts:[boolean,boolean];
  star:[boolean,boolean];
  voucher: boolean[];
  bonus: boolean[];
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
      star:[false,false],hearts:[true,true],
      r: seed,
      round: 0,
      lots: [],
      voucher: [true, true],
      bonus: [false, false],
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
      steps = [0, 5, 10, 15, 20, 30, 40, 50, 70, 100].filter(
        (x) => x <= s.purse[seat],
      );
    return {
      social: {
        kind: "auction",
        starred:s.star[seat],available:s.hearts[seat],
        name: lot?.name ?? "",
        value: lot?.value ?? 0,
        purse: s.purse,
        bid: s.picks[seat],
        lots: s.won[seat],
        next: s.lots[s.round + 1],
        mode: Math.floor(s.round / 2),
        edge: bidEdge(s),
        voucher: s.voucher,
        bonus: s.bonus[seat],
      } satisfies MindTable,
      status: over
        ? "拍卖结束"
        : waiting(s.picks[seat], s.picks[other(seat)]) || "出个价吧",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "拍到的心动值",
      blocks: [
        ...(over
          ? []
          : [
              {
                b: "text" as const,
                text: `第 ${s.round + 1}/6 件：${lot.name}（心动值 ${lot.value}）`,
                size: "big" as const,
              },
              {
                b: "choices" as const,
                cmd: "bid",
                title: `你还有 ${s.purse[seat]} 颗心，出多少？`,
                items: steps.map((v) => ({
                  t: String(v),
                  v,
                  on: s.picks[seat] === null,
                  hl: s.picks[seat] === v,
                })),
              },
            ]),
        {
          b: "pair",
          title: "手里的心",
          left: `${s.purse[seat]} 颗`,
          right: `${s.purse[other(seat)]} 颗`,
        },
        {
          b: "text",
          text: "同价流拍。第三、四件按次价加一结算。末两件落后者出正价时加五竞争力。",
          size: "small",
        },
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "bid" || s.round >= s.lots.length || s.picks[seat] !== null)
      bad();
    const v = Number(p?.v);
    if (
      !Number.isInteger(v) ||
      v < 0 ||
      v > s.purse[seat] ||
      (p?.bonus === true && (!s.voucher[seat] || !v))
    )
      bad();
    if(p?.star===true && (!s.hearts[seat] || !v || p?.bonus===true))bad();
    s.star[seat]=p?.star===true;
    s.bonus[seat] = p?.bonus === true;
    s.picks[seat] = v;
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[],
      lot = s.lots[s.round];
    const bids = [a, b],
      edge = bidEdge(s),
      rank = bids.map((v, i) => (v ? v + edge[i] + (s.bonus[i] ? 8 : 0) : 0));
    const line =
      lot.name +
      " · " +
      bids
        .map((v, i) => v + (rank[i] > v ? "+" + (rank[i] - v) : ""))
        .join(" 比 ") +
      " · ";
    s.voucher = s.voucher.map((f, i) => f && !s.bonus[i]);
    s.bonus = [false, false];
    const stars=s.star;
    s.star=[false,false];
    for(const i of [0,1]) if(stars[i])s.hearts[i]=false;
    if (rank[0] === rank[1]) s.log.push(line + "流拍");
    else {
      const w: Seat = rank[0] > rank[1] ? 0 : 1;
      const fee =
        s.round >= 2 && s.round <= 3
          ? Math.min(bids[w], bids[other(w)] + 1)
          : bids[w];
      s.purse[w] -= fee;
      s.score[w] += lot.value + (stars[w]?3:0);
      s.won[w].push(lot.name);
      s.log.push(line + "玩家 " + (w + 1) + " 付 " + fee + " 心" + (stars[w]?" · 心愿 +3":""));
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
  bot(s, seat) {
    if (s.round >= s.lots.length || s.picks[seat] !== null) return null;
    const options = [0, 5, 10, 15, 20, 30, 40, 50, 70, 100].filter(
      (x) => x <= s.purse[seat],
    );
    const target =
      s.round === 5
        ? s.purse[seat]
        : (s.purse[seat] / (6 - s.round)) *
          (s.lots[s.round].value / 6) *
          (0.8 + rand(s) * 0.6);
    const v = options.reduce((a, b) =>
      Math.abs(b - target) < Math.abs(a - target) ? b : a,
    );
    return [
      "bid",
      {
        v,
        bonus:
          v > 0 &&
          s.voucher[seat] &&
          (s.round === 5 || s.lots[s.round].value >= 8),
      },
    ];
  },
};

// ---------- 猜数字 (1A2B) ----------
function pulse(s: BC, seat: Seat) {
  const n = s.guesses[seat].length;
  return n >= 5 && s.notes[seat].length === 1
    ? 2
    : n >= 2 && !s.notes[seat].length
      ? 1
      : 0;
}
interface BC extends MiniState {
  notes: [string[], string[]];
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
    notes: [[], []],
    solved: [0, 0],
    first: (seed % 2) as Seat,
  }),
  view(s, seat) {
    const setup = s.secret.some((x) => x === null),
      over = bcOver(s),
      mine = s.guesses[seat].map(
        (g) => `${g} → ${ab(s.secret[other(seat)]!, g)}`,
      ),
      theirs = s.guesses[other(seat)].map(
        (g) => `${g} → ${ab(s.secret[seat]!, g)}`,
      );
    const blocks: Block[] = [];
    if (setup)
      blocks.push(
        s.secret[seat] === null
          ? {
              b: "input",
              cmd: "secret",
              hint: "写一个四位数，数字不重复",
              max: 4,
              num: true,
            }
          : { b: "text", text: `你的秘密数字：${s.secret[seat]}` },
      );
    else {
      blocks.push({
        b: "text",
        text: `你的秘密数字：${s.secret[seat]}`,
        size: "small",
      });
      if (!over && s.turn === seat && !s.solved[seat])
        blocks.push({
          b: "input",
          cmd: "guess",
          hint: "猜 TA 的四位数",
          max: 4,
          num: true,
        });
      blocks.push({ b: "log", title: "你猜的", lines: [...mine].reverse() });
      blocks.push({ b: "log", title: "TA 猜的", lines: [...theirs].reverse() });
    }
    blocks.push({
      b: "text",
      text: "A 是数字和位置都对，B 是数字对但位置不对",
      size: "small",
    });
    return {
      social: {
        kind: "bulls",
        own: s.secret[seat],
        attempts: s.guesses[seat].length,
        notes: s.notes[seat],
        pulse: !setup && !over && s.turn === seat ? pulse(s, seat) : 0,
      } satisfies MindTable,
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
    if (
      (cmd !== "scan" && cmd !== "guess") ||
      s.secret.some((x) => x === null) ||
      bcOver(s)
    )
      bad();
    if (seat !== s.turn || s.solved[seat]) bad("NOT_YOUR_TURN");
    if (cmd === "scan") {
      const level = pulse(s, seat);
      if (!level) bad();
      const i = idx(p?.v, level === 1 ? 10 : 4);
      const secret = s.secret[other(seat)]!;
      s.notes[seat].push(
        level === 1
          ? i + (secret.includes(String(i)) ? " 在数字中" : " 不在数字中")
          : "第 " + (i + 1) + " 位是 " + secret[i],
      );
      return;
    }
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
    if (s.secret[seat] === null)
      return [
        "secret",
        {
          text: shuffle(s, [..."0123456789"])
            .slice(0, 4)
            .join(""),
        },
      ];
    if (
      s.secret.some((x) => x === null) ||
      bcOver(s) ||
      s.turn !== seat ||
      s.solved[seat]
    )
      return null;
    // Restrict the bot to previous A/B results, just like its human opponent.
    const prior = s.guesses[seat].map(
      (g) => [g, ab(s.secret[other(seat)]!, g)] as const,
    );
    const possible: string[] = [];
    for (let i = 0; i < 10000; i++) {
      const digits = String(i).padStart(4, "0");
      if (
        validCode(digits) &&
        prior.every(([g, result]) => ab(digits, g) === result)
      )
        possible.push(digits);
    }
    const text = pick(s, possible);
    return ["guess", { text }];
  },
};

// ---------- 猜拳数 (morra) ----------
// The star alternates between the two hands on each third beat.
const fingerRule = (r: number) =>
  r % 3 === 2 ? 2 + (Math.floor(r / 3) % 2) : r % 3;
const countFingers = (rule: number, a: number, b: number) =>
  rule === 0
    ? a + b
    : rule === 1
      ? Math.abs(a - b)
      : a + b + (rule === 2 ? a : b);
const fingerTotals = (rule: number, seat: Seat, v: number) =>
  [
    ...new Set(
      Array.from({ length: 6 }, (_, i) =>
        countFingers(rule, seat ? i : v, seat ? v : i),
      ),
    ),
  ].sort((a, b) => a - b);
interface MO extends MiniState {
  spare: boolean[];
  extra: (number | null)[];
  prev: number[];
  round: number;
  hand: (number | null)[];
  guess: (number | null)[];
  score: [number, number];
  log: string[];
}
export const morra: MiniDef<MO> = {
  id: "m-morra",
  init: (seed) => ({
    r: seed,
    spare: [true, true],
    extra: [null, null],
    round: 0,
    prev: [],
    hand: [null, null],
    guess: [null, null],
    score: [0, 0],
    log: [],
  }),
  view(s, seat) {
    const over = Math.max(...s.score) >= 3,
      locked = s.hand[seat] !== null && s.guess[seat] !== null,
      rule = fingerRule(s.round),
      legal =
        s.hand[seat] === null ? [] : fingerTotals(rule, seat, s.hand[seat]!);
    return {
      social: {
        kind: "morra",
        spare: s.spare[seat],
        extra: s.extra[seat],
        fingers: s.hand[seat],
        total: s.guess[seat],
        prev: s.prev,
        rule,
      } satisfies MindTable,
      status: over
        ? "先到 3 分的人赢了"
        : locked
          ? waiting(
              1,
              s.hand[other(seat)] !== null && s.guess[other(seat)] !== null
                ? 1
                : null,
            ) || "揭晓中"
          : "先伸手指，再按擂台规则猜结果",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "先到 3 分",
      blocks: [
        {
          b: "choices",
          cmd: "hand",
          title: "你伸几根手指",
          items: [0, 1, 2, 3, 4, 5].map((v) => ({
            t: String(v),
            v,
            on: !over && s.hand[seat] === null,
            hl: s.hand[seat] === v,
          })),
        },
        {
          b: "choices",
          cmd: "guess",
          title: "猜结果",
          items: legal.map((v) => ({
            t: String(v),
            v,
            on: !over && s.guess[seat] === null,
            hl: s.guess[seat] === v,
          })),
        },
        {
          b: "text",
          text: "只有一个人猜中时得 1 分，都猜中或都没猜中就再来",
          size: "small",
        },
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
      const v = idx(p?.v, 16),
        hand = s.hand[seat];
      if (
        s.guess[seat] !== null ||
        hand === null ||
        !fingerTotals(fingerRule(s.round), seat, hand).includes(v)
      )
        bad();
      if (p?.extra != null) {
        const extra = idx(p.extra, 16);
        if (
          !s.spare[seat] ||
          extra === v ||
          !fingerTotals(fingerRule(s.round), seat, hand!).includes(extra)
        )
          bad();
        s.extra[seat] = extra;
      }
      s.guess[seat] = v;
    } else bad();
    if ([...s.hand, ...s.guess].some((x) => x === null)) return;
    const rule = fingerRule(s.round),
      total = countFingers(rule, s.hand[0]!, s.hand[1]!),
      hit = s.guess.map((g, i) =>
        g === total || s.extra[i] === total ? (s.extra[i] === null ? 2 : 1) : 0,
      );
    s.prev = s.hand as number[];
    let line =
      ["和", "差", "左双倍", "右双倍"][rule] +
      " · " +
      s.hand.join(" 与 ") +
      " → " +
      total +
      "，猜 " +
      s.guess
        .map((g, i) => (s.extra[i] === null ? g : g + "或" + s.extra[i]))
        .join(" / ") +
      " · ";
    if (hit[0] !== hit[1]) {
      const w: Seat = hit[0] > hit[1] ? 0 : 1;
      s.score[w]++;
      line += `玩家 ${w + 1} 猜中`;
    } else line += hit[0] ? "都猜中了" : "都没猜中";
    s.spare = s.spare.map((v, i) => v && s.extra[i] === null);
    s.extra = [null, null];
    s.log.push(line);
    s.hand = [null, null];
    s.guess = [null, null];
    s.round++;
  },
  end: (s) =>
    Math.max(...s.score) >= 3
      ? winner("猜拳数", lead(s.score), s.score, [`一共 ${s.round} 轮`])
      : null,
  bot(s, seat) {
    if (Math.max(...s.score) >= 3) return null;
    if (s.hand[seat] === null) return ["hand", { v: Math.floor(rand(s) * 6) }];
    if (s.guess[seat] === null)
      return [
        "guess",
        { v: pick(s, fingerTotals(fingerRule(s.round), seat, s.hand[seat]!)) },
      ];
    return null;
  },
};

// ---------- 吹牛骰 ----------
interface LD extends MiniState {
  cups: [boolean,boolean];
  rerolled: [boolean,boolean];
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
    const s: LD = { cups:[true,true],rerolled:[false,false], r: seed, round: 0, dice: [[], []], count: [4, 4], bid: null, bidder: null, turn: (seed % 2) as Seat, last: "", reveal:null };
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
      saloon:{cups:s.cups,rerolled:s.rerolled},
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
    if(cmd==="shake"){
      const i=idx(p?.i,s.count[seat]);
      if(!s.cups[seat])bad();
      s.dice[seat][i]=1+Math.floor(rand(s)*6);
      s.cups[seat]=false;
      s.rerolled[seat]=true;
      return;
    }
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
    if(s.round===3 || s.round===5) s.cups=[true,true];
    s.rerolled=[false,false];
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
const orderOf = (s: TR) => {
  const round = s.round;
  const order =
    round < 2
      ? []
      : ([
          [1, 2],
          [0, 1],
          [1, 1],
          [0, 2],
          [0, 1],
          [1, 2],
          [1, 1],
        ][round - 2] ?? []);
  // When both have exhausted the pot supply, offer a feasible pair.
  return order.includes(2) && !s.stock.some(Boolean) ? [0, 1] : order;
};
function confection(jar: number, order: number[]) {
  const gain = [
    [1, 5, 2],
    [0, 3 + jar, 3],
    [1, 2, 2],
  ];
  return gain.map((line, i) =>
    line.map((v, j) => {
      const bonus =
        order[0] === Math.min(i, j) && order[1] === Math.max(i, j) ? 2 : 0;
      return [v + bonus, gain[j][i] + bonus];
    }),
  );
}
interface TR extends MiniState {
  delivered: number;
  jar: number;
  stock: number[];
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
    const s: TR = {
      r: seed,
      delivered: 0,
      round: 0,
      picks: [null, null],
      score: [0, 0],
      log: [],
      rounds: 6,
      streak: 0,
      both: 0,
      jar: 0,
      stock: [2, 2],
    };
    s.rounds = 6 + Math.floor(rand(s) * 4);
    return s;
  },
  view(s, seat) {
    const over = s.round >= s.rounds;
    return {
      social: {
        kind: "candy",
        order: orderOf(s),
        delivered: s.delivered,
        both: s.both,
        streak: s.streak,
        jar: s.jar,
        stock: s.stock,
        gains: confection(s.jar, orderOf(s)),
      } satisfies MindTable,
      status: over
        ? "糖果分完了"
        : waiting(s.picks[seat], s.picks[other(seat)]) || "选好本轮糖果去向",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "糖果",
      blocks: [
        {
          b: "text",
          text: `第 ${Math.min(s.round + 1, s.rounds)} 轮，一共几轮是秘密`,
          size: "small",
        },
        {
          b: "choices",
          cmd: "pick",
          items: [
            {
              t: "🍬 分享",
              v: 1,
              on: !over && s.picks[seat] === null,
              hl: s.picks[seat] === 1,
            },
            {
              t: "留着",
              v: 0,
              on: !over && s.picks[seat] === null,
              hl: s.picks[seat] === 0,
            },
            {
              t: "熬糖",
              v: 2,
              on: !over && s.picks[seat] === null && s.stock[seat] > 0,
              hl: s.picks[seat] === 2,
            },
          ],
        },
        {
          b: "text",
          text: "每人可熬糖两次，糖罐加二。两人都分享时每人获得三颗和一份糖罐奖励。",
          size: "small",
        },
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "pick" || s.round >= s.rounds || s.picks[seat] !== null) bad();
    const pick = idx(p?.v, 3);
    if (pick === 2 && !s.stock[seat]) bad();
    s.picks[seat] = pick;
    if (s.picks.some((x) => x === null)) return;
    const [a, b] = s.picks as number[],
      gain = confection(s.jar, orderOf(s))[a][b];
    const order = orderOf(s);
    const served = order[0] === Math.min(a, b) && order[1] === Math.max(a, b);
    if (served) s.delivered++;
    const both = a === 1 && b === 1;
    const harvest = both ? s.jar : 0;
    if (both) {
      s.both++;
      s.jar = 0;
    }
    for (const i of [0, 1])
      if (s.picks[i] === 2) {
        s.stock[i]--;
        s.jar += 2;
      }
    s.streak = both ? s.streak + 1 : 0;
    s.score = [s.score[0] + gain[0], s.score[1] + gain[1]];
    const name = (x: number) => ["留着", "分享", "熬糖"][x];
    s.log.push(
      `玩家 1 ${name(a)}、玩家 2 ${name(b)}${served ? "（完成订单，各加二）" : ""}：+${gain[0]} / +${gain[1]}${harvest ? "（含糖罐各 " + harvest + "）" : ""}`,
    );
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= s.rounds
      ? winner("糖果分享", lead(s.score), s.score, [
          `两人一共 ${s.score[0] + s.score[1]} 颗糖，一起分享了 ${s.both} 次，交付 ${s.delivered} 单，罐中剩余 ${s.jar} 颗奖励`,
        ])
      : null,
  bot: (s, seat) =>
    s.round >= s.rounds || s.picks[seat] !== null
      ? null
      : [
          "pick",
          {
            v:
              s.stock[seat] && s.round < 5 && s.jar < 4 && rand(s) < 0.36
                ? 2
                : rand(s) < (s.jar ? 0.9 : 0.7)
                  ? 1
                  : 0,
          },
        ],
};

// ---------- 心有同频 ----------
const SYNC: [string, string[]][] = [
  ["周末早上第一件事", ["再睡一会儿", "做早餐", "刷手机", "出门走走"]],
  ["下雨天最想", ["窝着看剧", "听雨发呆", "出门踩水", "煮一锅汤"]],
  ["一起旅行最想去", ["海边", "雪山", "古镇", "大城市"]],
  [
    "吵架后最快的和好方式",
    ["一个拥抱", "一顿好吃的", "认真聊聊", "睡一觉就好"],
  ],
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
const frequency = (round: number) => (round < 3 ? 0 : round < 6 ? 1 : 2);
interface SY extends MiniState {
  used: boolean[];
  cues: number[][];
  forecasts: (number | null)[];
  signal: number;
  track: number[];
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
    const s: SY = {
      r: seed,
      used: [false, false],
      cues: [[], []],
      round: 0,
      order: [],
      picks: [null, null],
      forecasts: [null, null],
      signal: 0,
      track: [],
      hits: 0,
      streak: 0,
      best: 0,
      log: [],
    };
    s.order = [
      ...shuffle(s, [...Array(24).keys()]).slice(0, 6),
      ...shuffle(s, [...SYNC.keys()].slice(24)).slice(0, 2),
    ];
    return s;
  },
  view(s, seat) {
    const over = s.round >= s.order.length,
      q = SYNC[s.order[s.round]];
    return {
      social: {
        kind: "samewave",
        canCue: !over && !s.used[seat] && s.picks[seat] === null,
        cue: s.cues[seat],
        hint: s.cues[other(seat)],
        hits: s.hits,
        streak: s.streak,
        best: s.best,
        phase: frequency(s.round),
        signal: s.signal,
        forecast: s.forecasts[seat],
        track: s.track,
      } satisfies MindTable,
      status: over
        ? "八题做完了"
        : waiting(s.picks[seat], s.picks[other(seat)]) ||
          "选一个，看看能不能和 TA 选一样",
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
                items: q[1].map((t, v) => ({
                  t,
                  v,
                  on: s.picks[seat] === null,
                  hl: s.picks[seat] === v,
                })),
              },
            ]),
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd === "cue") {
      if (s.round >= s.order.length || s.used[seat] || s.picks[seat] !== null)
        bad();
      const a = idx(p?.a, 4),
        b = idx(p?.b, 4);
      if (a === b) bad();
      // A cue can arrive after the other seat has locked. Let them
      // respond to it without leaking their previous lock to the sender.
      s.picks[other(seat)] = null;
      s.forecasts[other(seat)] = null;
      s.cues[seat] = [a, b].sort();
      s.used[seat] = true;
      return;
    }
    if (cmd !== "pick" || s.round >= s.order.length || s.picks[seat] !== null)
      bad();
    const prediction = frequency(s.round) ? idx(p?.forecast, 4) : null;
    const choice = idx(p?.v, 4);
    if (s.cues[seat].length && !s.cues[seat].includes(choice)) bad();
    s.picks[seat] = choice;
    s.forecasts[seat] = prediction;
    if (s.picks.some((x) => x === null)) return;
    const q = SYNC[s.order[s.round]],
      [a, b] = s.picks as number[];
    const readers = Number(s.forecasts[0] === b) + Number(s.forecasts[1] === a);
    const gain =
      Number(a === b) +
      (frequency(s.round) === 2 ? (readers === 2 ? 3 : 0) : readers);
    s.track.push(gain);
    s.signal += gain;
    if (a === b) s.hits++;
    s.streak = a === b ? s.streak + 1 : 0;
    s.best = Math.max(s.best, s.streak);
    s.log.push(
      q[0] +
        " · " +
        (a === b ? "都选了「" + q[1][a] + "」" : q[1][a] + " / " + q[1][b]) +
        (frequency(s.round)
          ? " · 预测 " +
            s.forecasts
              .map((f, i) => q[1][f!] + (f === s.picks[1 - i] ? "✓" : "×"))
              .join(" / ")
          : "") +
        " · +" +
        gain,
    );
    s.cues = [[], []];
    s.forecasts = [null, null];
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= s.order.length
      ? together(
          "心有同频",
          `${s.signal}/20 信号 · ${s.hits}/8 同频`,
          [
            s.hits >= 6
              ? "你们简直是同一个脑袋"
              : s.hits >= 3
                ? "有默契，也有惊喜"
                : "不一样才有得聊",
            `最长连续同频 ${s.best} 次，${s.signal >= 15 ? "双人主播" : s.signal >= 8 ? "默契搭档" : "试播成功"}`,
          ],
          { hits: s.hits, best: s.best, signal: s.signal },
        )
      : null,
  bot: (s, seat) =>
    s.round >= s.order.length || s.picks[seat] !== null
      ? null
      : [
          "pick",
          { v: Math.floor(rand(s) * 4), forecast: Math.floor(rand(s) * 4) },
        ],
};

// ---------- 猪猪骰 (pig) ----------
const raceStage = (s: PG) => Math.min(2, Math.floor(Math.max(...s.bank) / 17));
function settle(s: PG, value: number, reason: string) {
  const seat = s.turn;
  s.last = "玩家 " + (seat + 1) + " " + reason;
  s.bank[seat] += value;
  if (s.contest) {
    const victor = value >= s.contest ? seat : other(seat);
    s.bank[victor] += 4;
    s.last += " · 玩家 " + (victor + 1) + " 赢得挑战 +4";
    s.contest = 0;
  }
  s.rolls = [];
  s.pot = 0;
  if (Math.max(...s.bank) < PIG_GOAL) s.turn = other(seat);
}
interface PG extends MiniState {
  tickets: boolean[];
  bet: number | null;
  contest: number;
  passes: boolean[];
  face: number;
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
  init: (seed) => ({
    r: seed,
    tickets: [true, true],
    bet: null,
    turn: (seed % 2) as Seat,
    bank: [0, 0],
    pot: 0,
    rolls: [],
    safe: [true, true],
    last: "",
    passes: [true, true],
    contest: 0,
    face: 0,
  }),
  view(s, seat) {
    const over = Math.max(...s.bank) >= PIG_GOAL,
      can = !over && s.turn === seat;
    return {
      social: {
        kind: "pig",
        tickets: s.tickets,
        bet: s.bet,
        pot: s.pot,
        rolls: s.rolls,
        safe: s.safe[seat],
        last: s.last,
        passes: s.passes,
        contest: s.contest,
        stage: raceStage(s),
        face: s.face,
      } satisfies MindTable,
      status: over ? `有人先到 ${PIG_GOAL} 分了` : turnText(seat, s.turn),
      turn: over ? null : s.turn,
      score: s.bank,
      scoreLabel: `存下的分，先到 ${PIG_GOAL}`,
      blocks: [
        { b: "text", text: `这一回合攒了 ${s.pot} 分`, size: "big" },
        {
          b: "text",
          text: s.rolls.length
            ? `掷出：${s.rolls.join("、")}`
            : s.last || "掷骰子开始攒分",
        },
        {
          b: "buttons",
          items: [
            { t: "🎲 再掷一次", cmd: "roll", on: can },
            { t: "🐷 存起来", cmd: "hold", on: can && s.pot > 0 },
            { t: "护符掷", cmd: "safe", on: can && s.pot >= 3 && s.safe[seat] },
            {
              t: "存入并挑战",
              cmd: "duel",
              on:
                can &&
                !s.contest &&
                s.pot >= 6 &&
                s.passes[seat] &&
                s.bank[seat] + s.pot < PIG_GOAL,
            },
          ],
        },
        {
          b: "text",
          text: "掷到 1 这回合攒的分全没了，换 TA；见好就收就点存起来",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (Math.max(...s.bank) >= PIG_GOAL) bad();
    if (cmd === "bet") {
      if (seat === s.turn || !s.tickets[seat] || s.bet !== null) bad();
      s.bet = idx(p?.v, 2);
      s.tickets[seat] = false;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "roll" || cmd === "safe") {
      const safe = cmd === "safe";
      if (safe) {
        if (!s.safe[seat] || s.pot < 3) bad();
        s.safe[seat] = false;
        s.pot -= 2;
      }
      const d = 1 + Math.floor(rand(s) * 6);
      s.face = d;
      const supporter = other(seat);
      const bonus = s.bet === null ? null : s.bet === d % 2 ? supporter : seat;
      s.bet = null;
      if (d === 1)
        settle(
          s,
          safe ? s.pot : 0,
          safe
            ? "掷出 1，护符保住 " + s.pot + " 分"
            : "掷出 1，损失 " + s.pot + " 分",
        );
      else {
        s.pot += d;
        s.rolls.push(d);
      }
      if (bonus !== null) {
        s.bank[bonus] += 2;
        s.last =
          (d === 1 ? s.last + " · " : "") +
          "骰点 " +
          d +
          "，玩家 " +
          (bonus + 1) +
          " 赢竞猜 +2";
      }
    } else if ((cmd === "duel" || cmd === "hold") && s.pot > 0) {
      const amount = s.pot;
      if (cmd === "duel") {
        if (
          !s.passes[seat] ||
          s.contest ||
          amount < 6 ||
          s.bank[seat] + amount >= PIG_GOAL
        )
          bad();
        s.passes[seat] = false;
      }
      const goal = Math.min(amount, 12 + 4 * raceStage(s));
      if (s.bet !== null) {
        s.tickets[other(seat)] = true;
        s.bet = null;
      }
      settle(s, amount, "存下 " + amount + " 分");
      if (cmd === "duel") s.contest = goal;
    } else bad();
  },
  end: (s) =>
    Math.max(...s.bank) >= PIG_GOAL
      ? winner("猪猪骰", lead(s.bank), s.bank)
      : null,
  bot: (s, seat) =>
    Math.max(...s.bank) >= PIG_GOAL || s.turn !== seat
      ? null
      : [
          s.bank[seat] + s.pot >= PIG_GOAL &&
          (!s.contest || s.pot >= s.contest || s.bank[other(seat)] < 46)
            ? "hold"
            : s.contest
              ? s.pot >= s.contest
                ? "hold"
                : s.pot >= 8 && s.safe[seat]
                  ? "safe"
                  : "roll"
              : s.pot >= 12
                ? s.passes[seat]
                  ? "duel"
                  : "hold"
                : "roll",
          {},
        ],
};
