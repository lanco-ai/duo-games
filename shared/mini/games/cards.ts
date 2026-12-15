// Batch 5: cards and dice.
import type { Seat } from "../../protocol";
import {
  bad,
  idx,
  other,
  pick,
  rand,
  shuffle,
  winner,
  type Block,
  type Cell,
  type MiniDef,
  type MiniState,
} from "../kit";

const SUITS = ["♠", "♥", "♣", "♦"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suitOf = (c: number) => Math.floor(c / 13);
const rankOf = (c: number) => (c % 13) + 1;
const cardName = (c: number) => SUITS[suitOf(c)] + RANKS[c % 13];
const cardCell = (c: number, on = false): Cell => ({
  t: cardName(c),
  k: suitOf(c) % 2 ? "a" : "w",
  ...(on ? { on: 1 as const } : {}),
});
const back: Cell = { t: "🎴", k: "x" };
const die = (n: number) => "⚀⚁⚂⚃⚄⚅"[n - 1];
const d6 = (s: { r: number }) => 1 + Math.floor(rand(s) * 6);
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const lead = (score: number[]) => (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const handGrid = (cards: Cell[], cmd: string, title: string, cols = 7): Block => ({
  b: "grid",
  cols: Math.max(1, Math.min(cols, cards.length)),
  cmd,
  shape: "card",
  title,
  cells: cards,
});

// ---------- 二十一点 ----------
const bjValue = (hand: number[]) => {
  let total = 0,
    aces = 0;
  for (const c of hand) {
    const r = rankOf(c);
    total += r === 1 ? 11 : Math.min(10, r);
    if (r === 1) aces++;
  }
  while (total > 21 && aces--) total -= 10;
  return total;
};
interface BJ extends MiniState {
  round: number;
  deck: number[];
  hands: [number[], number[]];
  done: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const BJ_ROUNDS = 5;
function bjDeal(s: BJ) {
  s.deck = shuffle(s, Array.from({ length: 52 }, (_, i) => i));
  s.hands = [[s.deck.pop()!, s.deck.pop()!], [s.deck.pop()!, s.deck.pop()!]];
  s.done = [false, false];
  for (const q of [0, 1] as Seat[]) if (bjValue(s.hands[q]) === 21) s.done[q] = true;
  if (s.done[0] && s.done[1]) bjSettle(s);
}
function bjSettle(s: BJ) {
  const [a, b] = s.hands.map(bjValue),
    sa = a > 21 ? -1 : a,
    sb = b > 21 ? -1 : b;
  if (sa > sb) s.score[0]++;
  else if (sb > sa) s.score[1]++;
  s.log.push(`第 ${s.round + 1} 局：${a > 21 ? `${a} 爆了` : a} 比 ${b > 21 ? `${b} 爆了` : b}`);
  s.round++;
  if (s.round < BJ_ROUNDS) bjDeal(s);
}
export const blackjack: MiniDef<BJ> = {
  id: "m-blackjack",
  init(seed) {
    const s: BJ = { r: seed, round: 0, deck: [], hands: [[], []], done: [false, false], score: [0, 0], log: [] };
    bjDeal(s);
    return s;
  },
  view(s, seat) {
    const over = s.round >= BJ_ROUNDS,
      foe = other(seat),
      mine = s.hands[seat];
    return {
      status: over
        ? "五局打完了"
        : s.done[seat]
          ? "你停牌了，等 TA"
          : `你现在 ${bjValue(mine)} 点，要牌还是停牌？`,
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: `赢的局数（共 ${BJ_ROUNDS} 局）`,
      blocks: over
        ? [{ b: "log", lines: s.log.slice().reverse() }]
        : [
            handGrid(s.hands[foe].map((c, i) => (i === 0 ? cardCell(c) : back)), "none", s.done[foe] ? "TA 的牌（已停）" : "TA 的牌"),
            handGrid(mine.map((c) => cardCell(c)), "none", `你的牌：${bjValue(mine)} 点`),
            {
              b: "buttons",
              items: [
                { t: "要一张", cmd: "hit", on: !s.done[seat] },
                { t: "停牌", cmd: "stand", on: !s.done[seat] },
              ],
            },
            { b: "log", lines: s.log.slice(-3).reverse() },
          ],
    };
  },
  act(s, seat, cmd) {
    if (s.round >= BJ_ROUNDS || s.done[seat]) bad();
    if (cmd === "hit") {
      s.hands[seat].push(s.deck.pop()!);
      if (bjValue(s.hands[seat]) >= 21) s.done[seat] = true;
    } else if (cmd === "stand") s.done[seat] = true;
    else bad();
    if (s.done[0] && s.done[1]) bjSettle(s);
  },
  end: (s) => (s.round >= BJ_ROUNDS ? winner("二十一点", lead(s.score), s.score) : null),
  bot: (s, seat) =>
    s.round >= BJ_ROUNDS || s.done[seat] ? null : [bjValue(s.hands[seat]) < 16 ? "hit" : "stand", {}],
};

// ---------- 抽鬼牌 ----------
const ANIMALS = ["🐱", "🐶", "🐰", "🐻", "🐼", "🦊", "🐸", "🐷"];
const JOKER = 16;
const omFace = (c: number) => (c === JOKER ? "👻" : ANIMALS[c % 8]);
function omDiscard(hand: number[]) {
  const out: number[] = [];
  for (const c of hand) {
    const j = out.findIndex((x) => x !== JOKER && c !== JOKER && x % 8 === c % 8);
    if (j >= 0) out.splice(j, 1);
    else out.push(c);
  }
  return out;
}
interface OM extends MiniState {
  hands: [number[], number[]];
  turn: Seat;
  log: string[];
}
const omOver = (s: OM) => s.hands[0].length === 0 || s.hands[1].length === 0;
export const oldmaid: MiniDef<OM> = {
  id: "m-oldmaid",
  init(seed) {
    const s: OM = { r: seed, hands: [[], []], turn: (seed % 2) as Seat, log: [] };
    // Deal again on the rare deal where pairing off empties a hand.
    do {
      s.hands = [[], []];
      const deck = shuffle(s, Array.from({ length: 17 }, (_, i) => i));
      deck.forEach((c, i) => s.hands[(i % 2) as Seat].push(c));
      s.hands = [shuffle(s, omDiscard(s.hands[0])), shuffle(s, omDiscard(s.hands[1]))];
    } while (!s.hands[0].length || !s.hands[1].length);
    return s;
  },
  view(s, seat) {
    const over = omOver(s),
      can = !over && s.turn === seat,
      foe = other(seat);
    return {
      status: over ? "牌抽完了" : can ? "从 TA 手里抽一张" : "TA 正在抽你的牌",
      turn: over ? null : s.turn,
      score: [s.hands[0].length, s.hands[1].length],
      scoreLabel: "手里的牌",
      blocks: [
        handGrid(s.hands[foe].map(() => ({ ...back, ...(can ? { on: 1 as const } : {}) })), "draw", "TA 的手牌（看不到）", 8),
        handGrid(s.hands[seat].map((c) => ({ t: omFace(c), k: c === JOKER ? ("x" as const) : ("w" as const) })), "none", "你的手牌", 8),
        { b: "text", text: "一样的两张自动打出；最后鬼牌在谁手里谁就输", size: "small" },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "draw" || omOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const foe = other(seat),
      i = idx(p?.i, s.hands[foe].length),
      [c] = s.hands[foe].splice(i, 1),
      before = s.hands[seat].length;
    s.hands[seat] = shuffle(s, omDiscard([...s.hands[seat], c]));
    s.hands[foe] = shuffle(s, s.hands[foe]);
    s.log.push(
      `${seat === 0 ? "玩家 1" : "玩家 2"}抽到了${c === JOKER ? "一张牌" : omFace(c)}${s.hands[seat].length < before ? "，凑成一对" : ""}`,
    );
    s.turn = foe;
  },
  end: (s) =>
    omOver(s) ? winner("抽鬼牌", s.hands[0].length === 0 ? 0 : 1, null, ["鬼牌最后留在了输的人手里 👻"]) : null,
  bot: (s, seat) =>
    omOver(s) || s.turn !== seat ? null : ["draw", { i: Math.floor(rand(s) * s.hands[other(seat)].length) }],
};

// ---------- 钓鱼 ----------
const FRUITS = ["🍎", "🍊", "🍋", "🍇", "🍓", "🍑", "🍒", "🥝"];
interface GF extends MiniState {
  hands: [number[], number[]];
  pond: number[];
  books: [number[], number[]];
  turn: Seat;
  log: string[];
}
const gfRank = (c: number) => c % 8;
const gfOver = (s: GF) => s.books[0].length + s.books[1].length === 8;
function gfBooks(s: GF, seat: Seat) {
  for (let r = 0; r < 8; r++)
    if (s.hands[seat].filter((c) => gfRank(c) === r).length === 4) {
      s.hands[seat] = s.hands[seat].filter((c) => gfRank(c) !== r);
      s.books[seat].push(r);
      s.log.push(`${seat === 0 ? "玩家 1" : "玩家 2"}凑齐了四张${FRUITS[r]}`);
    }
}
function gfSettle(s: GF) {
  // A player with no cards draws one, or hands the turn over.
  for (let guard = 0; guard < 4 && !gfOver(s) && !s.hands[s.turn].length; guard++) {
    if (s.pond.length) {
      s.hands[s.turn].push(s.pond.pop()!);
      gfBooks(s, s.turn);
    } else s.turn = other(s.turn);
  }
}
const gfAskable = (s: GF, seat: Seat) => [...new Set(s.hands[seat].map(gfRank))].sort((a, b) => a - b);
export const gofish: MiniDef<GF> = {
  id: "m-gofish",
  init(seed) {
    const s: GF = { r: seed, hands: [[], []], pond: [], books: [[], []], turn: (seed % 2) as Seat, log: [] };
    s.pond = shuffle(s, Array.from({ length: 32 }, (_, i) => i));
    for (let k = 0; k < 6; k++) for (const q of [0, 1] as Seat[]) s.hands[q].push(s.pond.pop()!);
    gfBooks(s, 0);
    gfBooks(s, 1);
    gfSettle(s);
    return s;
  },
  view(s, seat) {
    const over = gfOver(s),
      can = !over && s.turn === seat,
      foe = other(seat),
      mine = [...s.hands[seat]].sort((a, b) => gfRank(a) - gfRank(b));
    return {
      status: over ? "八种水果都凑齐了" : can ? "问 TA 要一种你手里有的水果" : "等 TA 问你",
      turn: over ? null : s.turn,
      score: [s.books[0].length, s.books[1].length],
      scoreLabel: "凑齐的四张",
      blocks: [
        { b: "pair", title: "牌堆和 TA", names: ["池塘", "TA"], left: `池塘里还有 ${s.pond.length} 张`, right: `TA 手里 ${s.hands[foe].length} 张` },
        handGrid(mine.map((c) => ({ t: FRUITS[gfRank(c)], k: "w" as const })), "none", "你的手牌", 8),
        ...(can
          ? [{ b: "choices" as const, cmd: "ask", title: "问 TA 要", items: gfAskable(s, seat).map((r) => ({ t: FRUITS[r], v: r })) }]
          : []),
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "ask" || gfOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const r = idx(p?.v, 8),
      foe = other(seat),
      who = seat === 0 ? "玩家 1" : "玩家 2";
    if (!gfAskable(s, seat).includes(r)) bad();
    const got = s.hands[foe].filter((c) => gfRank(c) === r);
    if (got.length) {
      s.hands[foe] = s.hands[foe].filter((c) => gfRank(c) !== r);
      s.hands[seat].push(...got);
      s.log.push(`${who}要${FRUITS[r]}，拿到 ${got.length} 张，接着问`);
    } else if (s.pond.length) {
      const c = s.pond.pop()!;
      s.hands[seat].push(c);
      if (gfRank(c) === r) s.log.push(`${who}要${FRUITS[r]}，去钓鱼正好钓到，接着问`);
      else {
        s.log.push(`${who}要${FRUITS[r]}，没有，去钓鱼`);
        s.turn = foe;
      }
    } else {
      s.log.push(`${who}要${FRUITS[r]}，没有，池塘也空了`);
      s.turn = foe;
    }
    gfBooks(s, seat);
    gfSettle(s);
  },
  end: (s) =>
    gfOver(s) ? winner("钓鱼", lead([s.books[0].length, s.books[1].length]), [s.books[0].length, s.books[1].length]) : null,
  bot: (s, seat) => (gfOver(s) || s.turn !== seat ? null : ["ask", { v: pick(s, gfAskable(s, seat)) }]),
};

// ---------- 猜大小 ----------
const HL_GOAL = 12;
interface HL extends MiniState {
  deck: number[];
  cur: number;
  turn: Seat;
  streak: number;
  score: [number, number];
  log: string[];
}
const hlOver = (s: HL) => Math.max(...s.score) >= HL_GOAL || !s.deck.length;
export const hilo: MiniDef<HL> = {
  id: "m-hilo",
  init(seed) {
    const s: HL = { r: seed, deck: [], cur: 0, turn: (seed % 2) as Seat, streak: 0, score: [0, 0], log: [] };
    s.deck = shuffle(s, Array.from({ length: 52 }, (_, i) => i));
    s.cur = s.deck.pop()!;
    return s;
  },
  view(s, seat) {
    const over = hlOver(s),
      can = !over && s.turn === seat;
    return {
      status: over ? "这一盘结束了" : can ? `下一张比 ${RANKS[s.cur % 13]} 大还是小？连对 ${s.streak} 次` : "等 TA 猜",
      turn: over ? null : s.turn,
      score: s.score,
      scoreLabel: `先拿到 ${HL_GOAL} 分`,
      blocks: [
        handGrid([cardCell(s.cur)], "none", `现在这张（还剩 ${s.deck.length} 张）`),
        {
          b: "buttons",
          items: [
            { t: "更大", cmd: "high", on: can },
            { t: "更小", cmd: "low", on: can },
            { t: `收下 ${s.streak} 分`, cmd: "bank", on: can && s.streak > 0 },
          ],
        },
        { b: "text", text: "猜对一次攒 1 分，可以继续赌也可以收下；猜错这轮攒的分全没。一样大算猜错", size: "small" },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd) {
    if (hlOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const who = seat === 0 ? "玩家 1" : "玩家 2";
    if (cmd === "bank") {
      if (!s.streak) bad();
      s.score[seat] += s.streak;
      s.log.push(`${who}收下 ${s.streak} 分`);
      s.streak = 0;
      s.turn = other(seat);
      return;
    }
    if (cmd !== "high" && cmd !== "low") bad();
    const next = s.deck.pop()!,
      a = rankOf(s.cur),
      b = rankOf(next),
      right = cmd === "high" ? b > a : b < a;
    s.cur = next;
    if (right) s.streak++;
    else {
      s.log.push(`${who}猜${cmd === "high" ? "大" : "小"}，翻出 ${cardName(next)}，${s.streak ? `丢了 ${s.streak} 分` : "猜错了"}`);
      s.streak = 0;
      s.turn = other(seat);
    }
    if (!s.deck.length && s.streak) {
      s.score[seat] += s.streak;
      s.streak = 0;
    }
  },
  end: (s) => (hlOver(s) ? winner("猜大小", lead(s.score), s.score) : null),
  bot(s, seat) {
    if (hlOver(s) || s.turn !== seat) return null;
    if (s.streak >= 3) return ["bank", {}];
    return [rankOf(s.cur) <= 7 ? "high" : "low", {}];
  },
};

// ---------- 快艇骰子 ----------
const CATS = ["机会", "三条", "四条", "葫芦", "小顺", "大顺", "快艇"];
function catScore(d: number[], cat: number) {
  const counts = [1, 2, 3, 4, 5, 6].map((n) => d.filter((x) => x === n).length),
    most = Math.max(...counts),
    has = (run: number[]) => run.every((n) => d.includes(n));
  switch (cat) {
    case 0:
      return sum(d);
    case 1:
      return most >= 3 ? sum(d) : 0;
    case 2:
      return most >= 4 ? sum(d) : 0;
    case 3:
      return counts.includes(3) && counts.includes(2) ? 25 : 0;
    case 4:
      return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) ? 30 : 0;
    case 5:
      return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? 40 : 0;
    default:
      return most === 5 ? 50 : 0;
  }
}
interface YA extends MiniState {
  dice: number[];
  held: boolean[];
  rolls: number;
  turn: Seat;
  cats: [(number | null)[], (number | null)[]];
  log: string[];
}
const yaTotal = (c: (number | null)[]) => sum(c.map((x) => x ?? 0));
const yaOver = (s: YA) => s.cats.every((c) => c.every((x) => x !== null));
function yaRoll(s: YA) {
  s.dice = s.dice.map((v, i) => (s.held[i] ? v : d6(s)));
  s.rolls--;
}
export const yacht: MiniDef<YA> = {
  id: "m-yacht",
  init(seed) {
    const s: YA = {
      r: seed,
      dice: [1, 1, 1, 1, 1],
      held: Array(5).fill(false),
      rolls: 3,
      turn: (seed % 2) as Seat,
      cats: [Array(7).fill(null), Array(7).fill(null)],
      log: [],
    };
    yaRoll(s);
    return s;
  },
  view(s, seat) {
    const over = yaOver(s),
      can = !over && s.turn === seat;
    return {
      status: over ? "格子都填满了" : can ? `点骰子留下它，还能再摇 ${s.rolls} 次，或者选一格记分` : "等 TA 摇骰子",
      turn: over ? null : s.turn,
      score: [yaTotal(s.cats[0]), yaTotal(s.cats[1])],
      scoreLabel: "总分",
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "hold",
          cells: s.dice.map((d, i): Cell => ({
            t: die(d),
            k: s.held[i] ? "c" : "w",
            ...(s.held[i] ? { hl: 1 as const } : {}),
            ...(can && s.rolls > 0 ? { on: 1 as const } : {}),
          })),
        },
        { b: "buttons", items: [{ t: `再摇一次（剩 ${s.rolls}）`, cmd: "roll", on: can && s.rolls > 0 }] },
        {
          b: "choices",
          cmd: "score",
          title: can ? "记在哪一格" : "TA 的记分",
          items: CATS.map((t, v) => {
            const mine = s.cats[s.turn][v];
            return {
              t: mine !== null ? `${t} ${mine}` : can ? `${t} +${catScore(s.dice, v)}` : t,
              v,
              on: can && mine === null,
            };
          }),
        },
        { b: "pair", title: "两人的记分", left: CATS.map((t, i) => `${t}${s.cats[seat][i] ?? "-"}`).join(" "), right: CATS.map((t, i) => `${t}${s.cats[other(seat)][i] ?? "-"}`).join(" ") },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (yaOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "hold") {
      if (s.rolls <= 0) bad();
      const i = idx(p?.i, 5);
      s.held[i] = !s.held[i];
    } else if (cmd === "roll") {
      if (s.rolls <= 0) bad();
      yaRoll(s);
    } else if (cmd === "score") {
      const v = idx(p?.v, 7);
      if (s.cats[seat][v] !== null) bad();
      s.cats[seat][v] = catScore(s.dice, v);
      s.log.push(`${seat === 0 ? "玩家 1" : "玩家 2"}在${CATS[v]}记了 ${s.cats[seat][v]} 分`);
      s.turn = other(seat);
      s.held = Array(5).fill(false);
      s.rolls = 3;
      if (!yaOver(s)) yaRoll(s);
    } else bad();
  },
  end: (s) => (yaOver(s) ? winner("快艇骰子", lead([yaTotal(s.cats[0]), yaTotal(s.cats[1])]), [yaTotal(s.cats[0]), yaTotal(s.cats[1])]) : null),
  bot(s, seat) {
    if (yaOver(s) || s.turn !== seat) return null;
    if (s.rolls > 0 && rand(s) < 0.4) return ["roll", {}];
    const open = s.cats[seat].map((x, v) => (x === null ? v : -1)).filter((v) => v >= 0);
    const best = open.reduce((a, b) => (catScore(s.dice, b) > catScore(s.dice, a) ? b : a));
    return ["score", { v: best }];
  },
};

// ---------- 关箱子 ----------
function subsetFor(tiles: number[], n: number): number[] | null {
  const go = (i: number, left: number): number[] | null => {
    if (left === 0) return [];
    if (i >= tiles.length || left < 0) return null;
    const take = go(i + 1, left - tiles[i]);
    if (take) return [tiles[i], ...take];
    return go(i + 1, left);
  };
  return go(0, n);
}
interface SB extends MiniState {
  open: [number[], number[]];
  out: [boolean, boolean];
  roll: number[];
  sel: number[];
  turn: Seat;
  log: string[];
}
const sbOver = (s: SB) => (s.out[0] && s.out[1]) || s.open.some((o) => !o.length);
function sbStart(s: SB) {
  // Roll for whoever is up; anyone who can't make the roll is out.
  for (let guard = 0; guard < 3 && !sbOver(s); guard++) {
    if (s.out[s.turn]) {
      s.turn = other(s.turn);
      continue;
    }
    const tiles = s.open[s.turn];
    s.roll = sum(tiles) <= 6 ? [d6(s)] : [d6(s), d6(s)];
    s.sel = [];
    if (subsetFor(tiles, sum(s.roll))) return;
    s.out[s.turn] = true;
    s.log.push(`${s.turn === 0 ? "玩家 1" : "玩家 2"}摇到 ${sum(s.roll)}，关不上了，剩 ${sum(tiles)} 分`);
    s.turn = other(s.turn);
  }
}
export const shutbox: MiniDef<SB> = {
  id: "m-shutbox",
  init(seed) {
    const s: SB = {
      r: seed,
      open: [[1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 7, 8, 9]],
      out: [false, false],
      roll: [],
      sel: [],
      turn: (seed % 2) as Seat,
      log: [],
    };
    sbStart(s);
    return s;
  },
  view(s, seat) {
    const over = sbOver(s),
      can = !over && s.turn === seat,
      need = sum(s.roll),
      picked = sum(s.sel);
    return {
      status: over
        ? "这一盘结束了"
        : s.out[seat]
          ? "你的箱子关不动了，等 TA"
          : can
            ? `摇到 ${s.roll.map(die).join(" ")} = ${need}，选加起来是 ${need} 的木牌`
            : "等 TA 关木牌",
      turn: over ? null : s.turn,
      score: [sum(s.open[0]), sum(s.open[1])],
      scoreLabel: "没关上的点数（越少越好）",
      blocks: [
        {
          b: "grid",
          cols: 9,
          cmd: "tile",
          title: "你的箱子",
          cells: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((t): Cell => {
            const isOpen = s.open[seat].includes(t),
              chosen = can && s.sel.includes(t);
            return {
              t: isOpen ? String(t) : "",
              k: isOpen ? "y" : "z",
              ...(isOpen ? {} : { dim: 1 as const }),
              ...(chosen ? { hl: 1 as const } : {}),
              ...(can && isOpen && (chosen || picked + t <= need) ? { on: 1 as const } : {}),
            };
          }),
        },
        { b: "buttons", items: [{ t: "关上这几块", cmd: "shut", on: can && picked === need }] },
        { b: "pair", title: "TA 的箱子", names: ["还开着", "状态"], left: s.open[other(seat)].join(" ") || "全关上了", right: s.out[other(seat)] ? "已停" : "还在关" },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (sbOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "tile") {
      const t = idx(p?.i, 9) + 1;
      if (!s.open[seat].includes(t)) bad();
      if (s.sel.includes(t)) s.sel = s.sel.filter((x) => x !== t);
      else if (sum(s.sel) + t <= sum(s.roll)) s.sel.push(t);
      else bad();
      return;
    }
    if (cmd !== "shut" || sum(s.sel) !== sum(s.roll)) bad();
    s.open[seat] = s.open[seat].filter((t) => !s.sel.includes(t));
    s.turn = other(seat);
    sbStart(s);
  },
  end(s) {
    if (!sbOver(s)) return null;
    const left: [number, number] = [sum(s.open[0]), sum(s.open[1])];
    const w = left[0] === left[1] ? null : left[0] < left[1] ? 0 : 1;
    return winner("关箱子", w as Seat | null, left, ["剩下的点数少的人赢"]);
  },
  bot(s, seat) {
    if (sbOver(s) || s.turn !== seat) return null;
    const need = sum(s.roll),
      have = sum(s.sel);
    if (have === need) return ["shut", {}];
    const rest = subsetFor(s.open[seat].filter((t) => !s.sel.includes(t)), need - have);
    return ["tile", { i: (rest ? rest[0] : s.sel[0]) - 1 }];
  },
};

// ---------- 接龙 (Sevens with nine ranks, fives in the middle) ----------
// Card c: suit = c / 9, rank 1..9 = c % 9 + 1.
const SV_RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9"];
const svName = (c: number) => SUITS[Math.floor(c / 9)] + SV_RANKS[c % 9];
interface SV extends MiniState {
  hands: [number[], number[]];
  table: number[];
  turn: Seat;
  log: string[];
}
const svPlayable = (s: SV, c: number) => {
  const suit = Math.floor(c / 9),
    r = c % 9;
  if (r === 4) return true;
  const at = (k: number) => s.table.includes(suit * 9 + k);
  return (r < 4 && at(r + 1)) || (r > 4 && at(r - 1));
};
const svOver = (s: SV) => s.hands.some((h) => !h.length);
export const sevens: MiniDef<SV> = {
  id: "m-sevens",
  init(seed) {
    const s: SV = { r: seed, hands: [[], []], table: [], turn: (seed % 2) as Seat, log: [] };
    shuffle(s, Array.from({ length: 36 }, (_, i) => i)).forEach((c, i) => s.hands[(i % 2) as Seat].push(c));
    s.hands.forEach((h) => h.sort((a, b) => a - b));
    return s;
  },
  view(s, seat) {
    const over = svOver(s),
      can = !over && s.turn === seat,
      mine = s.hands[seat],
      any = mine.some((c) => svPlayable(s, c));
    return {
      status: over ? "有人出完了" : can ? (any ? "出一张能接上的牌" : "没有能接的牌，只能过") : "等 TA 出牌",
      turn: over ? null : s.turn,
      score: [s.hands[0].length, s.hands[1].length],
      scoreLabel: "手里剩的牌",
      blocks: [
        {
          b: "grid",
          cols: 9,
          cmd: "none",
          shape: "card",
          title: "桌上（每种花色从 5 往两边接）",
          cells: Array.from({ length: 36 }, (_, c): Cell =>
            s.table.includes(c) ? { t: svName(c), k: Math.floor(c / 9) % 2 ? "a" : "w" } : { dim: 1 },
          ),
        },
        handGrid(
          mine.map((c) => ({ t: svName(c), k: Math.floor(c / 9) % 2 ? ("a" as const) : ("w" as const), ...(can && svPlayable(s, c) ? { on: 1 as const } : {}) })),
          "play",
          "你的手牌",
          9,
        ),
        { b: "buttons", items: [{ t: "过", cmd: "pass", on: can && !any }] },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (svOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const who = seat === 0 ? "玩家 1" : "玩家 2";
    if (cmd === "pass") {
      if (s.hands[seat].some((c) => svPlayable(s, c))) bad();
      s.log.push(`${who}过了`);
    } else if (cmd === "play") {
      const i = idx(p?.i, s.hands[seat].length),
        c = s.hands[seat][i];
      if (!svPlayable(s, c)) bad();
      s.hands[seat].splice(i, 1);
      s.table.push(c);
      s.log.push(`${who}出了 ${svName(c)}`);
    } else bad();
    s.turn = other(seat);
  },
  end: (s) => (svOver(s) ? winner("接龙", s.hands[0].length ? 1 : 0, null) : null),
  bot(s, seat) {
    if (svOver(s) || s.turn !== seat) return null;
    const ok = s.hands[seat].map((c, i) => (svPlayable(s, c) ? i : -1)).filter((i) => i >= 0);
    return ok.length ? ["play", { i: pick(s, ok) }] : ["pass", {}];
  },
};

// ---------- 疯狂八点 ----------
interface C8 extends MiniState {
  hands: [number[], number[]];
  deck: number[];
  pile: number[];
  suit: number;
  turn: Seat;
  choosing: boolean;
  drew: boolean;
  passes: number;
  log: string[];
}
const c8Top = (s: C8) => s.pile[s.pile.length - 1];
const c8Ok = (s: C8, c: number) => rankOf(c) === 8 || suitOf(c) === s.suit || rankOf(c) === rankOf(c8Top(s));
const c8Over = (s: C8) => s.hands.some((h) => !h.length) || s.passes >= 4;
function c8Draw(s: C8, seat: Seat) {
  if (!s.deck.length && s.pile.length > 1) {
    const top = s.pile.pop()!;
    s.deck = shuffle(s, s.pile);
    s.pile = [top];
  }
  const c = s.deck.pop();
  if (c !== undefined) s.hands[seat].push(c);
  return c;
}
export const crazy8: MiniDef<C8> = {
  id: "m-crazy8",
  init(seed) {
    const s: C8 = { r: seed, hands: [[], []], deck: [], pile: [], suit: 0, turn: (seed % 2) as Seat, choosing: false, drew: false, passes: 0, log: [] };
    s.deck = shuffle(s, Array.from({ length: 52 }, (_, i) => i));
    for (let k = 0; k < 7; k++) for (const q of [0, 1] as Seat[]) s.hands[q].push(s.deck.pop()!);
    const first = s.deck.findIndex((c) => rankOf(c) !== 8);
    s.pile = s.deck.splice(first, 1);
    s.suit = suitOf(s.pile[0]);
    return s;
  },
  view(s, seat) {
    const over = c8Over(s),
      can = !over && s.turn === seat,
      mine = s.hands[seat],
      any = mine.some((c) => c8Ok(s, c));
    return {
      status: over
        ? "这一盘结束了"
        : !can
          ? "等 TA 出牌"
          : s.choosing
            ? "你出了 8，选一个花色"
            : any
              ? `跟花色${SUITS[s.suit]}或者跟点数，8 随时能出`
              : s.drew
                ? "摸到的也出不了，只能过"
                : "没牌能出，摸一张",
      turn: over ? null : s.turn,
      score: [s.hands[0].length, s.hands[1].length],
      scoreLabel: "手里的牌",
      blocks: [
        { b: "pair", title: `桌上 · 现在的花色 ${SUITS[s.suit]}`, names: ["顶上", "牌堆"], left: cardName(c8Top(s)), right: `牌堆 ${s.deck.length} 张` },
        handGrid(mine.map((c) => cardCell(c, can && !s.choosing && c8Ok(s, c))), "play", "你的手牌", 8),
        ...(can && s.choosing
          ? [{ b: "choices" as const, cmd: "suit", title: "换成哪个花色", items: SUITS.map((t, v) => ({ t, v })) }]
          : []),
        {
          b: "buttons",
          items: [
            { t: "摸一张", cmd: "draw", on: can && !s.choosing && !any && !s.drew },
            { t: "过", cmd: "pass", on: can && !s.choosing && !any && s.drew },
          ],
        },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (c8Over(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const who = seat === 0 ? "玩家 1" : "玩家 2",
      any = s.hands[seat].some((c) => c8Ok(s, c));
    if (cmd === "suit") {
      if (!s.choosing) bad();
      s.suit = idx(p?.v, 4);
      s.choosing = false;
      s.log.push(`${who}把花色换成了${SUITS[s.suit]}`);
      s.turn = other(seat);
      return;
    }
    if (s.choosing) bad();
    if (cmd === "play") {
      const i = idx(p?.i, s.hands[seat].length),
        c = s.hands[seat][i];
      if (!c8Ok(s, c)) bad();
      s.hands[seat].splice(i, 1);
      s.pile.push(c);
      s.suit = suitOf(c);
      s.passes = 0;
      s.drew = false;
      s.log.push(`${who}出了 ${cardName(c)}`);
      if (rankOf(c) === 8 && s.hands[seat].length) s.choosing = true;
      else s.turn = other(seat);
    } else if (cmd === "draw") {
      if (any || s.drew) bad();
      s.drew = true;
      const c = c8Draw(s, seat);
      if (c === undefined) {
        s.drew = false;
        s.passes++;
        s.turn = other(seat);
      } else s.passes = 0;
    } else if (cmd === "pass") {
      if (any || !s.drew) bad();
      s.drew = false;
      s.passes++;
      s.log.push(`${who}过了`);
      s.turn = other(seat);
    } else bad();
  },
  end: (s) => (c8Over(s) ? winner("疯狂八点", lead([s.hands[1].length, s.hands[0].length]), null) : null),
  bot(s, seat) {
    if (c8Over(s) || s.turn !== seat) return null;
    if (s.choosing) return ["suit", { v: Math.floor(rand(s) * 4) }];
    const ok = s.hands[seat].map((c, i) => (c8Ok(s, c) ? i : -1)).filter((i) => i >= 0);
    if (ok.length) return ["play", { i: pick(s, ok) }];
    return [s.drew ? "pass" : "draw", {}];
  },
};

// ---------- 船长与船员 ----------
const SC_ROUNDS = 3;
interface SC extends MiniState {
  turn: Seat;
  turns: number;
  dice: number[];
  crew: number; // 0 none, 1 ship, 2 + captain, 3 + crew
  rolls: number;
  totals: [number, number];
  log: string[];
}
const scOver = (s: SC) => s.turns >= SC_ROUNDS * 2;
const scCargo = (s: SC) => (s.crew === 3 ? sum(s.dice) : 0);
function scEndTurn(s: SC) {
  const got = scCargo(s);
  s.totals[s.turn] += got;
  s.log.push(`${s.turn === 0 ? "玩家 1" : "玩家 2"}${s.crew === 3 ? `装了 ${got} 分的货` : "没凑齐船长船员，0 分"}`);
  s.turns++;
  s.turn = other(s.turn);
  s.dice = [];
  s.crew = 0;
  s.rolls = 3;
}
export const shipcaptain: MiniDef<SC> = {
  id: "m-shipcaptain",
  init: (seed) => ({ r: seed, turn: (seed % 2) as Seat, turns: 0, dice: [], crew: 0, rolls: 3, totals: [0, 0], log: [] }),
  view(s, seat) {
    const over = scOver(s),
      can = !over && s.turn === seat,
      shown = ["🚢", "👨‍✈️", "👷"].slice(0, s.crew).join(" ");
    return {
      status: over
        ? "三轮都开完了"
        : !can
          ? "等 TA 摇"
          : s.rolls === 3
            ? "摇骰子，先找 6 当船，再找 5 当船长、4 当船员"
            : s.crew === 3
              ? `货物 ${scCargo(s)} 分，可以停也可以再摇货物（剩 ${s.rolls} 次）`
              : `还剩 ${s.rolls} 次`,
      turn: over ? null : s.turn,
      score: s.totals,
      scoreLabel: `货物总分（每人 ${SC_ROUNDS} 轮）`,
      blocks: [
        { b: "pair", title: "已经上船的", names: ["船上", "骰子"], left: shown || "还没有", right: s.dice.length ? s.dice.map(die).join(" ") : "还没摇" },
        {
          b: "buttons",
          items: [
            { t: s.crew === 3 ? "再摇货物" : "摇骰子", cmd: "roll", on: can && s.rolls > 0 },
            { t: "就这样了", cmd: "stop", on: can && s.rolls < 3 && (s.crew === 3 || s.rolls === 0) },
          ],
        },
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd) {
    if (scOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "roll") {
      if (s.rolls <= 0) bad();
      s.dice = Array.from({ length: 5 - s.crew }, () => d6(s));
      s.rolls--;
      for (;;) {
        const need = [6, 5, 4][s.crew],
          i = need ? s.dice.indexOf(need) : -1;
        if (i < 0) break;
        s.dice.splice(i, 1);
        s.crew++;
      }
      if (s.rolls === 0 && s.crew < 3) scEndTurn(s);
    } else if (cmd === "stop") {
      if (s.rolls === 3 || (s.crew < 3 && s.rolls > 0)) bad();
      scEndTurn(s);
    } else bad();
  },
  end: (s) => (scOver(s) ? winner("船长与船员", lead(s.totals), s.totals) : null),
  bot(s, seat) {
    if (scOver(s) || s.turn !== seat) return null;
    if (s.rolls > 0 && (s.crew < 3 || scCargo(s) < 7)) return ["roll", {}];
    return ["stop", {}];
  },
};
