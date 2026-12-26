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
const RANKS = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];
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
const lead = (score: number[]) =>
  (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const handGrid = (
  cards: Cell[],
  cmd: string,
  title: string,
  cols = 7,
): Block => ({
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
  trade:[boolean,boolean];
  round: number;
  deck: number[];
  hands: [number[], number[]];
  done: [boolean, boolean];
  market: number[];
  bought: [boolean, boolean];
  score: [number, number];
  log: string[];
}
const BJ_ROUNDS = 5;
function bjDeal(s: BJ) {
  s.deck = shuffle(
    s,
    Array.from({ length: 52 }, (_, i) => i),
  );
  s.hands = [
    [s.deck.pop()!, s.deck.pop()!],
    [s.deck.pop()!, s.deck.pop()!],
  ];
  s.done = [false, false];
  s.bought = [false, false];
  s.market = s.deck.splice(0, s.round < 2 ? 2 : 1);
  for (const q of [0, 1] as Seat[])
    if (bjValue(s.hands[q]) === 21) s.done[q] = true;
  if (s.done[0] && s.done[1]) bjSettle(s);
}
function bjSettle(s: BJ) {
  const [a, b] = s.hands.map(bjValue),
    sa = a > 21 ? -1 : a,
    sb = b > 21 ? -1 : b;
  if (sa > sb) s.score[0]++;
  else if (sb > sa) s.score[1]++;
  s.log.push(
    `第 ${s.round + 1} 局：${a > 21 ? `${a} 爆了` : a} 比 ${b > 21 ? `${b} 爆了` : b}`,
  );
  s.round++;
  if (s.round < BJ_ROUNDS) bjDeal(s);
}
export const blackjack: MiniDef<BJ> = {
  id: "m-blackjack",
  init(seed) {
    const s: BJ = {
      trade:[true,true],
      r: seed,
      market: [],
      bought: [false, false],
      round: 0,
      deck: [],
      hands: [[], []],
      done: [false, false],
      score: [0, 0],
      log: [],
    };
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
      exchange:s.trade[seat] && !s.bought[seat] && !s.done[seat],
      giving:cardName(mine[mine.length-1]),
      market: s.market.map((c) => ({
        swapped:bjValue([...mine.slice(0,-1),c]),
        id: c,
        face: cardName(c),
        total: bjValue([...mine, c]),
        open: !over && !s.done[seat] && !s.bought[seat],
      })),
      bought: s.bought[seat],
      // Hypothetical ranks depend only on your hand. No deck order or hole cards.
      drawValues: s.done[seat]
        ? []
        : RANKS.slice(0, 10).map((_, i) => bjValue([...mine, i])),
      blocks: over
        ? [{ b: "log", lines: s.log.slice().reverse() }]
        : [
            handGrid(
              s.hands[foe].map((c, i) => (i === 0 ? cardCell(c) : back)),
              "none",
              s.done[foe] ? "TA 的牌（已停）" : "TA 的牌",
            ),
            handGrid(
              mine.map((c) => cardCell(c)),
              "none",
              `你的牌：${bjValue(mine)} 点`,
            ),
            {
              b: "buttons",
              items: [
                { t: "要一张", cmd: "hit", on: !s.done[seat] },
                { t: "停牌", cmd: "stand", on: !s.done[seat] },
                ...s.market.map((c) => ({
                  t: "拿 " + cardName(c),
                  cmd: "take",
                  p: { card: c },
                  on: !s.done[seat] && !s.bought[seat],
                })),
              ],
            },
            { b: "log", lines: s.log.slice(-3).reverse() },
          ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.round >= BJ_ROUNDS || s.done[seat]) bad();
    if (cmd === "take") {
      // Address the face, not its position. Simultaneous taps can't take the wrong card.
      const i = s.market.indexOf(p?.card);
      if (i < 0 || s.bought[seat]) bad();
      if(p?.swap===true){
        if(!s.trade[seat])bad();
        const hand=s.hands[seat];
        const card=s.market[i];
        s.market[i]=hand.pop()!;
        hand.push(card);
        s.trade[seat]=false;
      }else s.hands[seat].push(s.market.splice(i, 1)[0]);
      s.bought[seat] = true;
      if (s.round === 4 || bjValue(s.hands[seat]) >= 21) s.done[seat] = true;
    } else if (cmd === "hit") {
      s.hands[seat].push(s.deck.pop()!);
      if (bjValue(s.hands[seat]) >= 21) s.done[seat] = true;
    } else if (cmd === "stand") s.done[seat] = true;
    else bad();
    if (s.done[0] && s.done[1]) bjSettle(s);
  },
  end: (s) =>
    s.round >= BJ_ROUNDS ? winner("二十一点", lead(s.score), s.score) : null,
  bot: (s, seat) =>
    s.round >= BJ_ROUNDS || s.done[seat]
      ? null
      : [bjValue(s.hands[seat]) < 16 ? "hit" : "stand", {}],
};

// ---------- 抽鬼牌 ----------
const ANIMALS = ["🐱", "🐶", "🐰", "🐻", "🐼", "🦊", "🐸", "🐷"];
const JOKER = 16;
const omFace = (c: number) => (c === JOKER ? "👻" : ANIMALS[c % 8]);
function omDiscard(hand: number[]) {
  const out: number[] = [];
  for (const c of hand) {
    const j = out.findIndex(
      (x) => x !== JOKER && c !== JOKER && x % 8 === c % 8,
    );
    if (j >= 0) out.splice(j, 1);
    else out.push(c);
  }
  return out;
}
interface OM extends MiniState {
  seals?: boolean[];
  locked?: number;
  bait: number;
  bonus: boolean;
  lamp: [number | null, number | null]; // null unused, -1 spent, otherwise index inspected this turn
  hands: [number[], number[]];
  turn: Seat;
  log: string[];
}
const omOver = (s: OM) => s.hands[0].length === 0 || s.hands[1].length === 0;
export const oldmaid: MiniDef<OM> = {
  id: "m-oldmaid",
  init(seed) {
    const s: OM = {
      r: seed,
      bait: -1,
      bonus: false,
      lamp: [null, null],
      hands: [[], []],
      turn: (seed % 2) as Seat,
      log: [],
    };
    // Keep at least four cards per side for an opening bluff.
    do {
      s.hands = [[], []];
      const deck = shuffle(
        s,
        Array.from({ length: 17 }, (_, i) => i),
      );
      deck.forEach((c, i) => s.hands[(i % 2) as Seat].push(c));
      s.hands = [
        shuffle(s, omDiscard(s.hands[0])),
        shuffle(s, omDiscard(s.hands[1])),
      ];
    } while (s.hands.some((h) => h.length < 4));
    s.bait = Math.floor(rand(s) * s.hands[other(s.turn)].length);
    return s;
  },
  view(s, seat) {
    const over = omOver(s),
      can = !over && s.turn === seat,
      foe = other(seat);
    return {
      ward: {
        locked: s.locked ?? -1,
        available:
          can &&
          s.seals?.[seat] !== false &&
          s.hands[0].length + s.hands[1].length > 5 &&
          s.hands[seat].length >= 2,
      },
      lure: {
        index: s.bait,
        bonus: s.bonus,
        total: s.hands[0].length + s.hands[1].length,
      },
      lamp:
        s.lamp[seat] === null
          ? { available: can && s.hands[foe].length >= 3 }
          : can && s.lamp[seat]! >= 0
            ? {
                index: s.lamp[seat],
                ghost: s.hands[foe][s.lamp[seat]!] === JOKER,
              }
            : {},
      status: over ? "牌抽完了" : can ? "从 TA 手里抽一张" : "TA 正在抽你的牌",
      turn: over ? null : s.turn,
      score: [s.hands[0].length, s.hands[1].length],
      scoreLabel: "手里的牌",
      blocks: [
        handGrid(
          s.hands[foe].map((_, i) => ({
            ...back,
            ...(can && s.locked !== i ? { on: 1 as const } : {}),
          })),
          "draw",
          "TA 的手牌（看不到）",
          8,
        ),
        handGrid(
          s.hands[seat].map((c) => ({
            t: omFace(c),
            k: c === JOKER ? ("x" as const) : ("w" as const),
          })),
          "none",
          "你的手牌",
          8,
        ),
        {
          b: "text",
          text: "一样的两张自动打出；最后鬼牌在谁手里谁就输",
          size: "small",
        },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd === "lamp") {
      const hand = s.hands[other(seat)];
      if (
        omOver(s) ||
        seat !== s.turn ||
        hand.length < 3 ||
        s.lamp[seat] !== null ||
        s.locked === p?.i ||
        !Number.isInteger(p?.i)
      )
        bad();
      s.lamp[seat] = idx(p.i, hand.length);
      return;
    }
    if (cmd !== "draw" || omOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const foe = other(seat),
      i = idx(p?.i, s.hands[foe].length);
    if (
      p?.bait !== undefined &&
      (!Number.isInteger(p.bait) || s.hands[seat][p.bait] === undefined)
    )
      bad();
    if (i === s.locked) bad();
    if (p?.guard !== undefined && !Number.isInteger(p.guard)) bad();
    const guard =
      p?.guard === undefined ? -1 : idx(p.guard, s.hands[seat].length);
    if (
      guard >= 0 &&
      (guard === p?.bait ||
        s.seals?.[seat] === false ||
        s.hands[seat].length < 2 ||
        s.hands[0].length + s.hands[1].length <= 5)
    )
      bad();
    const protectedCard = guard < 0 ? -1 : s.hands[seat][guard];
    const lure = p?.bait === undefined ? -1 : s.hands[seat][p.bait];
    const [c] = s.hands[foe].splice(i, 1),
      before = s.hands[seat].length;
    if (s.lamp[seat] !== null) s.lamp[seat] = -1;
    s.hands[seat] = shuffle(s, omDiscard([...s.hands[seat], c]));
    s.hands[foe] = shuffle(s, s.hands[foe]);
    s.log.push(
      `${seat === 0 ? "玩家 1" : "玩家 2"}抽到了${c === JOKER ? "一张牌" : omFace(c)}${s.hands[seat].length < before ? "，凑成一对" : ""}`,
    );
    const total = s.hands[0].length + s.hands[1].length;
    const bonus =
      i === s.bait &&
      !s.bonus &&
      c !== JOKER &&
      s.hands[seat].length < before &&
      !omOver(s);
    if (i === s.bait && c === JOKER) {
      s.lamp[seat] = -1;
      s.log.push("金签下是鬼，探灯熄灭");
    }
    if (bonus) s.log.push("抽中诱饵并配对，可再抽一次");
    s.bonus = bonus;
    s.locked = -1;
    s.bait = -1;
    if (!bonus) {
      s.turn = foe;
      if (total > 3 && !omOver(s)) {
        const hand = s.hands[seat];
        const index = hand.indexOf(lure);
        if (hand.length >= 2 && hand.includes(protectedCard)) {
          s.locked = hand.indexOf(protectedCard);
          (s.seals ??= [true, true])[seat] = false;
          s.log.push("下一手有一张牌被封存");
        }
        const free = hand.map((_, i) => i).filter((i) => i !== s.locked);
        s.bait = index >= 0 ? index : free[Math.floor(rand(s) * free.length)];
      }
    }
  },
  end: (s) =>
    omOver(s)
      ? winner("抽鬼牌", s.hands[0].length === 0 ? 0 : 1, null, [
          "鬼牌最后留在了输的人手里 👻",
        ])
      : null,
  bot: (s, seat) =>
    omOver(s) || s.turn !== seat
      ? null
      : [
          "draw",
          {
            i: pick(
              s,
              s.hands[other(seat)]
                .map((_, i) => i)
                .filter((i) => i !== s.locked),
            ),
          },
        ],
};

// ---------- 钓鱼 ----------
const FISH = [
  "小丑鱼",
  "蓝吊鱼",
  "神仙鱼",
  "斑马鱼",
  "河豚",
  "锦鲤",
  "斗鱼",
  "鲨鱼",
];
interface GF extends MiniState {
  nets?: boolean[];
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
      s.log.push(`${seat === 0 ? "玩家 1" : "玩家 2"}凑齐了四张${FISH[r]}`);
    }
}
function gfSettle(s: GF) {
  // A player with no cards draws one, or hands the turn over.
  for (
    let guard = 0;
    guard < 4 && !gfOver(s) && !s.hands[s.turn].length;
    guard++
  ) {
    if (s.pond.length) {
      s.hands[s.turn].push(s.pond.pop()!);
      gfBooks(s, s.turn);
    } else s.turn = other(s.turn);
  }
}
const shoal = (s: GF) =>
  s.pond.slice(0, s.pond.length > 12 ? 3 : s.pond.length > 6 ? 2 : 1);
const gfAskable = (s: GF, seat: Seat) =>
  [...new Set(s.hands[seat].map(gfRank))].sort((a, b) => a - b);
export const gofish: MiniDef<GF> = {
  id: "m-gofish",
  init(seed) {
    const s: GF = {
      r: seed,
      hands: [[], []],
      pond: [],
      books: [[], []],
      turn: (seed % 2) as Seat,
      log: [],
    };
    s.pond = shuffle(
      s,
      Array.from({ length: 32 }, (_, i) => i),
    );
    for (let k = 0; k < 6; k++)
      for (const q of [0, 1] as Seat[]) s.hands[q].push(s.pond.pop()!);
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
      status: over
        ? "八种鱼都集齐了"
        : can
          ? "问 TA 要一种你手里有的鱼"
          : "等 TA 问你",
      turn: over ? null : s.turn,
      score: [s.books[0].length, s.books[1].length],
      scoreLabel: "集齐的鱼群",
      fishing: {
        net: can && s.nets?.[seat] !== false && gfAskable(s, seat).length >= 2,
        remaining: s.pond.length,
        opponent: s.hands[foe].length,
        slots: shoal(s).map(gfRank),
        counts: FISH.map((_, i) => mine.filter((c) => gfRank(c) === i).length),
        fish: FISH,
        sets: s.books,
      },
      blocks: [
        {
          b: "pair",
          title: "牌堆和 TA",
          names: ["池塘", "TA"],
          left: `池塘里还有 ${s.pond.length} 张`,
          right: `TA 手里 ${s.hands[foe].length} 张`,
        },
        handGrid(
          mine.map((c) => ({ t: FISH[gfRank(c)], k: "w" as const })),
          "none",
          "你的手牌",
          8,
        ),
        ...(can
          ? [
              {
                b: "choices" as const,
                cmd: "ask",
                title: "问 TA 要",
                items: gfAskable(s, seat).map((r) => ({ t: FISH[r], v: r })),
              },
            ]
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
    const slot = p?.slot;
    if (
      slot !== undefined &&
      (!Number.isInteger(slot) || shoal(s)[slot] === undefined)
    )
      bad();
    const initial = s.pond.length;
    if (p?.extra !== undefined && !Number.isInteger(p.extra)) bad();
    const extra = p?.extra === undefined ? -1 : idx(p.extra, 8);
    if (extra >= 0) {
      if (
        extra === r ||
        s.nets?.[seat] === false ||
        !gfAskable(s, seat).includes(extra)
      )
        bad();
      (s.nets ??= [true, true])[seat] = false;
      s.log.push(who + "撒双网，要" + FISH[r] + "和" + FISH[extra]);
    }
    const match = (c: number) => [r, extra].includes(gfRank(c));
    const got = s.hands[foe].filter(match);
    if (got.length) {
      s.hands[foe] = s.hands[foe].filter((c) => !match(c));
      s.hands[seat].push(...got);
      s.log.push(
        extra >= 0
          ? who + "双网拿到 " + got.length + " 张，接着问"
          : `${who}要${FISH[r]}，拿到 ${got.length} 张，接着问`,
      );
    } else if (s.pond.length) {
      // Fish in open water are public to both players; deep catches stay hidden.
      const c = slot === undefined ? s.pond.pop()! : s.pond.splice(slot, 1)[0];
      s.hands[seat].push(c);
      if (match(c))
        s.log.push(
          extra >= 0
            ? who + "双网正好钓到，接着问"
            : `${who}要${FISH[r]}，去钓鱼正好钓到，接着问`,
        );
      else {
        s.log.push(
          `${who}要${FISH[r]}，没有，${slot === undefined ? "改在深水钓鱼" : "带走了" + FISH[gfRank(c)]}`,
        );
        s.turn = foe;
      }
    } else {
      s.log.push(`${who}要${FISH[r]}，没有，池塘也空了`);
      s.turn = foe;
    }
    gfBooks(s, seat);
    gfSettle(s);
    if ([12, 6].some((n) => initial > n && s.pond.length <= n))
      s.nets = [true, true];
  },
  end: (s) =>
    gfOver(s)
      ? winner("钓鱼", lead([s.books[0].length, s.books[1].length]), [
          s.books[0].length,
          s.books[1].length,
        ])
      : null,
  bot: (s, seat) =>
    gfOver(s) || s.turn !== seat
      ? null
      : ["ask", { v: pick(s, gfAskable(s, seat)) }],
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
      return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6])
        ? 30
        : 0;
    case 5:
      return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? 40 : 0;
    default:
      return most === 5 ? 50 : 0;
  }
}
interface YA extends MiniState {
  rudder: [boolean,boolean];
  carried: number;
  sailed: number;
  dice: number[];
  held: boolean[];
  rolls: number;
  turn: Seat;
  cats: [(number | null)[], (number | null)[]];
  log: string[];
}
const anchor = (s: YA) =>
  s.carried > 0 && (s.sailed >= 10 || (s.sailed >= 4 && s.rolls >= 2));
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
      rudder:[true,true],
      r: seed,
      carried: 0,
      sailed: 0,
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
      status: over
        ? "格子都填满了"
        : can
          ? `点骰子留下它，还能再摇 ${s.rolls} 次，或者选一格记分`
          : "等 TA 摇骰子",
      turn: over ? null : s.turn,
      score: [yaTotal(s.cats[0]), yaTotal(s.cats[1])],
      scoreLabel: "总分",
      regatta: {
        rudder:s.rudder[seat],
        held: anchor(s),
        passed: s.carried,
        turn: s.sailed,
        rolls: s.rolls,
        dice: s.dice,
      },
      tally: {
        mine: s.cats[seat],
        theirs: s.cats[other(seat)],
        available: CATS.map((_, i) => catScore(s.dice, i)),
        labels: CATS,
      },
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "hold",
          cells: s.dice.map(
            (d, i): Cell => ({
              t: die(d),
              k: s.held[i] ? "c" : "w",
              ...(s.held[i] ? { hl: 1 as const } : {}),
              ...(can && s.rolls > 0 && !(i === 0 && anchor(s))
                ? { on: 1 as const }
                : {}),
            }),
          ),
        },
        {
          b: "buttons",
          items: [
            {
              t: `再摇一次（剩 ${s.rolls}）`,
              cmd: "roll",
              on: can && s.rolls > 0,
            },
          ],
        },
        {
          b: "choices",
          cmd: "score",
          title: can ? "记在哪一格" : "TA 的记分",
          items: CATS.map((t, v) => {
            const mine = s.cats[s.turn][v];
            return {
              t:
                mine !== null
                  ? `${t} ${mine}`
                  : can
                    ? `${t} +${catScore(s.dice, v)}`
                    : t,
              v,
              on: can && mine === null,
            };
          }),
        },
        {
          b: "pair",
          title: "两人的记分",
          left: CATS.map((t, i) => `${t}${s.cats[seat][i] ?? "-"}`).join(" "),
          right: CATS.map(
            (t, i) => `${t}${s.cats[other(seat)][i] ?? "-"}`,
          ).join(" "),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (yaOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "flip") {
      const i=idx(p?.i,5);
      if(!s.rudder[seat] || (i===0 && anchor(s))) bad();
      s.rudder[seat]=false;
      s.dice[i]=7-s.dice[i];
      s.held[i]=true;
    }else if (cmd === "hold") {
      if (s.rolls <= 0) bad();
      const i = idx(p?.i, 5);
      if (i === 0 && anchor(s)) bad();
      s.held[i] = !s.held[i];
    } else if (cmd === "roll") {
      if (s.rolls <= 0) bad();
      const locked = anchor(s);
      yaRoll(s);
      if (locked && !anchor(s)) s.held[0] = false;
    } else if (cmd === "score") {
      const v = idx(p?.v, 7);
      if (s.cats[seat][v] !== null) bad();
      const pass = p?.pass === undefined ? 0 : p.pass;
      if (!Number.isInteger(pass) || s.dice[pass] === undefined) bad();
      s.carried = s.dice[pass];
      s.sailed++;
      if(s.sailed===10)s.rudder=[true,true];
      s.cats[seat][v] = catScore(s.dice, v);
      s.log.push(
        `${seat === 0 ? "玩家 1" : "玩家 2"}在${CATS[v]}记了 ${s.cats[seat][v]} 分`,
      );
      s.turn = other(seat);
      s.held = Array(5).fill(false);
      s.rolls = 3;
      if (!yaOver(s)) {
        s.dice[0] = s.carried;
        s.held[0] = true;
        yaRoll(s);
        s.held[0] = anchor(s);
      }
    } else bad();
  },
  end: (s) =>
    yaOver(s)
      ? winner("快艇骰子", lead([yaTotal(s.cats[0]), yaTotal(s.cats[1])]), [
          yaTotal(s.cats[0]),
          yaTotal(s.cats[1]),
        ])
      : null,
  bot(s, seat) {
    if (yaOver(s) || s.turn !== seat) return null;
    if (s.rolls > 0 && rand(s) < 0.4) return ["roll", {}];
    const open = s.cats[seat]
      .map((x, v) => (x === null ? v : -1))
      .filter((v) => v >= 0);
    const best = open.reduce((a, b) =>
      catScore(s.dice, b) > catScore(s.dice, a) ? b : a,
    );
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
  locks: number[];
  tries: number;
  open: [number[], number[]];
  out: [boolean, boolean];
  roll: number[];
  sel: number[];
  turn: Seat;
  log: string[];
}
const sbOver = (s: SB) =>
  (s.out[0] && s.out[1]) || s.open.some((o) => !o.length);
const sbFree = (s: SB) => s.open[s.turn].filter((n) => !s.locks.includes(n));
const sbLimit = (s: SB) => (s.tries < 4 ? 1 : 2);
function sbStart(s: SB, pins: number[] = []) {
  s.locks = [];
  // Roll for whoever is up; anyone who can't make the roll is out.
  for (let guard = 0; guard < 3 && !sbOver(s); guard++) {
    if (s.out[s.turn]) {
      s.turn = other(s.turn);
      continue;
    }
    const tiles = s.open[s.turn];
    s.roll = sum(tiles) <= 6 ? [d6(s)] : [d6(s), d6(s)];
    s.sel = [];
    if (subsetFor(tiles, sum(s.roll))) {
      // Locks may force an alternative combination but never knock the other player out.
      if (!s.out.some(Boolean))
        for (const n of pins) {
          if (
            tiles.includes(n) &&
            subsetFor(
              sbFree(s).filter((t) => t !== n),
              sum(s.roll),
            )
          )
            s.locks.push(n);
        }
      return;
    }
    s.out[s.turn] = true;
    s.log.push(
      `${s.turn === 0 ? "玩家 1" : "玩家 2"}摇到 ${sum(s.roll)}，关不上了，剩 ${sum(tiles)} 分`,
    );
    s.turn = other(s.turn);
  }
}
export const shutbox: MiniDef<SB> = {
  id: "m-shutbox",
  init(seed) {
    const s: SB = {
      r: seed,
      locks: [],
      tries: 0,
      open: [
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
      ],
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
            ? `本手 ${need} 点，选加起来正好的木牌`
            : "等 TA 关木牌",
      turn: over ? null : s.turn,
      score: [sum(s.open[0]), sum(s.open[1])],
      scoreLabel: "剩点越少越好",
      chest: {
        dice: s.roll,
        need,
        chosen: s.sel,
        locks: s.locks,
        limit: sbLimit(s),
        tries: s.tries,
        foe: s.open[other(seat)],
        finished: s.out.some(Boolean),
        fits: can
          ? sbFree(s).filter(
              (t) =>
                !s.sel.includes(t) &&
                subsetFor(
                  sbFree(s).filter((n) => n !== t && !s.sel.includes(n)),
                  need - picked - t,
                ) !== null,
            )
          : [],
      },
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
              ...(can &&
              isOpen &&
              !s.locks.includes(t) &&
              (chosen || picked + t <= need)
                ? { on: 1 as const }
                : {}),
            };
          }),
        },
        {
          b: "buttons",
          items: [{ t: "关上这几块", cmd: "shut", on: can && picked === need }],
        },
        {
          b: "pair",
          title: "TA 的箱子",
          names: ["还开着", "状态"],
          left: s.open[other(seat)].join(" ") || "全关上了",
          right: s.out[other(seat)] ? "已停" : "还在关",
        },
        { b: "log", lines: s.log.slice(-3).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (sbOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if(cmd==="pattern"){
      const mask=idx(p?.mask,512);
      const chosen=sbFree(s).filter(n=>mask & (1<<(n-1)));
      if(sum(chosen)!==sum(s.roll) || chosen.reduce((a,n)=>a|(1<<(n-1)),0)!==mask)bad();
      s.sel=chosen;
      return;
    }
    if (cmd === "tile") {
      const t = idx(p?.i, 9) + 1;
      if (!sbFree(s).includes(t)) bad();
      if (s.sel.includes(t)) s.sel = s.sel.filter((x) => x !== t);
      else if (sum(s.sel) + t <= sum(s.roll)) s.sel.push(t);
      else bad();
      return;
    }
    if (cmd !== "shut" || sum(s.sel) !== sum(s.roll)) bad();
    const pins =
      p?.pins === undefined
        ? [...s.sel].sort((a, b) => b - a).slice(0, sbLimit(s))
        : p.pins;
    if (
      !Array.isArray(pins) ||
      pins.length > sbLimit(s) ||
      new Set(pins).size !== pins.length ||
      pins.some((n: unknown) => typeof n !== "number" || !s.sel.includes(n))
    )
      bad();
    s.open[seat] = s.open[seat].filter((t) => !s.sel.includes(t));
    s.tries++;
    s.turn = other(seat);
    sbStart(s, pins);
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
    const rest = subsetFor(
      sbFree(s).filter((t) => !s.sel.includes(t)),
      need - have,
    );
    return ["tile", { i: (rest ? rest[0] : s.sel[0]) - 1 }];
  },
};

// ---------- 接龙 (Sevens with nine ranks, fives in the middle) ----------
// Card c: suit = c / 9, rank 1..9 = c % 9 + 1.
const SV_RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9"];
const svName = (c: number) => SUITS[Math.floor(c / 9)] + SV_RANKS[c % 9];
interface SV extends MiniState {
  transfers?: boolean[];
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
// A train must continue an adjacent run of one suit, in one direction.
// Replying to the previous train determines whether a relay is available.
function svExpress(s: SV, c: number) {
  const last = s.table.at(-1);
  if (
    last === undefined ||
    (Math.floor(c / 9) !== Math.floor(last / 9) &&
      (s.table.length < 10 || c % 9 !== last % 9))
  )
    return 1;
  return s.table.length >= 20 ? 3 : 2;
}
function svRoutes(s: SV, seat: Seat) {
  const hand = s.hands[seat],
    routes: Record<number, number[][]> = {};
  hand.forEach((c, i) => {
    if (!svPlayable(s, c)) return;
    const max = svExpress(s, c);
    const options: number[][] = [];
    for (const d of [-1, 1]) {
      const list: number[] = [];
      for (let n = 1; n < max; n++) {
        const next = c + n * d,
          index = hand.indexOf(next);
        if (index < 0 || Math.floor(next / 9) !== Math.floor(c / 9)) break;
        list.push(index);
        options.push([...list]);
      }
    }
    // A transfer ticket lets the train change lines at an equal rank.
    if (s.transfers?.[seat] !== false)
      hand.forEach((next, j) => {
        if (i !== j && next % 9 === c % 9 && svPlayable(s, next))
          options.push([j]);
      });
    if (options.length) routes[i] = options;
  });
  return routes;
}
const svOver = (s: SV) => s.hands.some((h) => !h.length);
export const sevens: MiniDef<SV> = {
  id: "m-sevens",
  init(seed) {
    const s: SV = {
      r: seed,
      hands: [[], []],
      table: [],
      turn: (seed % 2) as Seat,
      log: [],
    };
    shuffle(
      s,
      Array.from({ length: 36 }, (_, i) => i),
    ).forEach((c, i) => s.hands[(i % 2) as Seat].push(c));
    s.hands.forEach((h) => h.sort((a, b) => a - b));
    return s;
  },
  view(s, seat) {
    const over = svOver(s),
      can = !over && s.turn === seat,
      mine = s.hands[seat],
      any = mine.some((c) => svPlayable(s, c));
    return {
      status: over
        ? "有人出完了"
        : can
          ? any
            ? "出一张能接上的牌"
            : "没有能接的牌，只能过"
          : "等 TA 出牌",
      turn: over ? null : s.turn,
      score: [s.hands[0].length, s.hands[1].length],
      scoreLabel: "手里剩的牌",
      railway: {
        length: s.table.length,
        previous: s.table.length ? svName(s.table.at(-1)!) : "",
        routes: can ? svRoutes(s, seat) : {},
        transfer: s.transfers?.[seat] !== false,
      },
      blocks: [
        {
          b: "grid",
          cols: 9,
          cmd: "none",
          shape: "card",
          title: "桌上（每种花色从 5 往两边接）",
          cells: Array.from(
            { length: 36 },
            (_, c): Cell =>
              s.table.includes(c)
                ? { t: svName(c), k: Math.floor(c / 9) % 2 ? "a" : "w" }
                : { dim: 1 },
          ),
        },
        handGrid(
          mine.map((c) => ({
            t: svName(c),
            k: Math.floor(c / 9) % 2 ? ("a" as const) : ("w" as const),
            ...(can && svPlayable(s, c) ? { on: 1 as const } : {}),
          })),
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
      const extras = p?.relay === undefined ? [] : p.relay;
      if (
        !Array.isArray(extras) ||
        extras.length > 2 ||
        (extras.length &&
          !svRoutes(s, seat)[i]?.some(
            (route) =>
              route.length === extras.length &&
              route.every((index, j) => index === extras[j]),
          ))
      )
        bad();
      const order = [i, ...extras],
        train = order.map((j) => s.hands[seat][j]);
      s.hands[seat] = s.hands[seat].filter((_, j) => !order.includes(j));
      const before = s.table.length;
      if (train.length > 1 && train[0] % 9 === train[1] % 9)
        (s.transfers ??= [true, true])[seat] = false;
      s.table.push(...train);
      if ([10, 20].some((n) => before < n && s.table.length >= n))
        s.transfers = [true, true];
      s.log.push(
        who +
          (train.length > 1 ? "连出 " : "出了 ") +
          train.map(svName).join(" → "),
      );
    } else bad();
    s.turn = other(seat);
  },
  end: (s) =>
    svOver(s) ? winner("接龙", s.hands[0].length ? 1 : 0, null) : null,
  bot(s, seat) {
    if (svOver(s) || s.turn !== seat) return null;
    const ok = s.hands[seat]
      .map((c, i) => (svPlayable(s, c) ? i : -1))
      .filter((i) => i >= 0);
    return ok.length ? ["play", { i: pick(s, ok) }] : ["pass", {}];
  },
};

// ---------- 疯狂八点 ----------
interface C8 extends MiniState {
  twins?: boolean[];
  debt: number;
  plays: number;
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
const c8Cost = (s: C8) => (s.plays < 4 ? 1 : s.plays < 8 ? 2 : 3);
const c8Ok = (s: C8, c: number) =>
  rankOf(c) === 8 ||
  (s.debt > 0
    ? rankOf(c) === 2
    : suitOf(c) === s.suit || rankOf(c) === rankOf(c8Top(s)));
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
    const s: C8 = {
      r: seed,
      plays: 0,
      debt: 0,
      hands: [[], []],
      deck: [],
      pile: [],
      suit: 0,
      turn: (seed % 2) as Seat,
      choosing: false,
      drew: false,
      passes: 0,
      log: [],
    };
    s.deck = shuffle(
      s,
      Array.from({ length: 52 }, (_, i) => i),
    );
    for (let k = 0; k < 7; k++)
      for (const q of [0, 1] as Seat[]) s.hands[q].push(s.deck.pop()!);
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
            : s.debt
              ? "出 2 叠加，出 8 化解，或接罚摸牌"
              : any
                ? `跟花色${SUITS[s.suit]}或者跟点数，8 随时能出`
                : s.drew
                  ? "摸到的也出不了，只能过"
                  : "没牌能出，摸一张",
      turn: over ? null : s.turn,
      score: [s.hands[0].length, s.hands[1].length],
      scoreLabel: "手里的牌",
      storm: {
        twin: s.twins?.[seat] !== false,
        debt: s.debt,
        cost: c8Cost(s),
        plays: s.plays,
        suit: s.suit,
      },
      blocks: [
        {
          b: "pair",
          title: `桌上 · 现在的花色 ${SUITS[s.suit]}`,
          names: ["顶上", "牌堆"],
          left: cardName(c8Top(s)),
          right: `牌堆 ${s.deck.length} 张`,
        },
        handGrid(
          mine.map((c) => cardCell(c, can && !s.choosing && c8Ok(s, c))),
          "play",
          "你的手牌",
          8,
        ),
        ...(can && s.choosing
          ? [
              {
                b: "choices" as const,
                cmd: "suit",
                title: "换成哪个花色",
                items: SUITS.map((t, v) => ({ t, v })),
              },
            ]
          : []),
        {
          b: "buttons",
          items: [
            {
              t: s.debt ? "接罚摸 " + s.debt + " 张" : "摸一张",
              cmd: "draw",
              on: can && !s.choosing && (!any || s.debt > 0) && !s.drew,
            },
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
      if (p?.twin !== undefined && !Number.isInteger(p.twin)) bad();
      const j = p?.twin === undefined ? -1 : idx(p.twin, s.hands[seat].length);
      if (
        j >= 0 &&
        (i === j ||
          s.twins?.[seat] === false ||
          [2, 8].includes(rankOf(c)) ||
          rankOf(s.hands[seat][j]) !== rankOf(c))
      )
        bad();
      s.pile.push(c);
      if (j >= 0) {
        (s.twins ??= [true, true])[seat] = false;
        s.pile.push(s.hands[seat][j]);
        s.log.push(who + "打出同点双牌，切到" + cardName(c8Top(s)));
      }
      s.hands[seat] = s.hands[seat].filter((_, k) => k !== i && k !== j);
      s.debt = rankOf(c) === 2 ? Math.min(6, s.debt + c8Cost(s)) : 0;
      s.plays++;
      if ([4, 8].includes(s.plays)) s.twins = [true, true];
      s.suit = suitOf(c8Top(s));
      s.passes = 0;
      s.drew = false;
      if (j < 0) s.log.push(who + "出了 " + cardName(c));
      if (rankOf(c) === 8 && s.hands[seat].length) s.choosing = true;
      else s.turn = other(seat);
    } else if (cmd === "draw" && s.debt > 0) {
      let taken = 0;
      while (taken < s.debt && c8Draw(s, seat) !== undefined) taken++;
      s.log.push(who + "接罚摸了 " + taken + " 张");
      s.debt = 0;
      s.drew = false;
      s.passes = 0;
      s.turn = other(seat);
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
  end: (s) =>
    c8Over(s)
      ? winner("疯狂八点", lead([s.hands[1].length, s.hands[0].length]), null)
      : null,
  bot(s, seat) {
    if (c8Over(s) || s.turn !== seat) return null;
    if (s.choosing) return ["suit", { v: Math.floor(rand(s) * 4) }];
    const ok = s.hands[seat]
      .map((c, i) => (c8Ok(s, c) ? i : -1))
      .filter((i) => i >= 0);
    if (ok.length) return ["play", { i: pick(s, ok) }];
    return [s.drew ? "pass" : "draw", {}];
  },
};
