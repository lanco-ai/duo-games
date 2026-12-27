import { rand, pick, shuffle, other } from "./kit";
import {
  duel,
  table,
  seq,
  who,
  compare,
  finish,
  type Score,
  type Action,
} from "./table-engine";
import type { Seat } from "../protocol";

function take(h: number[], x: number) {
  const i = h.indexOf(x);
  if (i >= 0) h.splice(i, 1);
}
const name = (q: Seat, t: Seat, m: string) => (q === t ? m : "对方行动 · " + m);
const masquerade = (n: number) => (n < 3 ? 0 : n < 6 ? 1 : 2);
export const oldmaid = duel("m-oldmaid", {
  name: "抽鬼牌",
  max: 95,
  caption: "配成的对子",
  init: (r) => {
    const s = table(r);
    const pack = shuffle(s, seq(8));
    const hands = [pack.slice(), pack.slice()];
    hands[rand(s) < 0.5 ? 0 : 1].push(8);
    const dealt = hands.map((h) => shuffle(s, h));
    return {
      ...s,
      hands: dealt,
      altar: -1,
      offer: false,
      seen: -1,
      ban: -1,
    };
  },
  status: (s, q) =>
    name(
      q,
      s.turn,
      s.offer ? "点手牌做诱饵，藏好鬼面" : "猜金面下是什么，抽一张",
    ),
  look: (s, q) => ({
    stage: masquerade(s.score[0] + s.score[1]),
    hand: s.hands[q],
    other: s.hands[other(q)].length,
    altar: s.altar,
    offer: s.offer,
    seen: s.seen,
    ban: s.ban,
  }),
  moves: (s, q) => {
    if (s.offer) return seq(s.hands[q].length).map((i) => [i]);
    return seq(s.hands[other(q)].length)
      .filter((i) => i !== s.ban)
      .map((i) => [i]);
  },
  play(s, q, [i]) {
    const foe = other(q),
      mine = s.hands[q];
    if (s.offer) {
      // Only the marked index is public. Shuffle every other card, and never expose order after the handoff.
      const card = mine[i];
      const rest = shuffle(
        s,
        mine.filter((v) => v !== card),
      );
      s.altar = Math.floor(rand(s) * mine.length);
      rest.splice(s.altar, 0, card);
      s.hands[q] = rest;
      s.offer = false;
      s.turn = foe;
      s.seen = -1;
      const stage = masquerade(s.score[0] + s.score[1]);
      if (stage === 1 && rest.length > 2)
        s.ban = pick(
          s,
          seq(rest.length).filter((j) => j !== s.altar),
        );
      else s.ban = -1;
      return;
    }
    const card = s.hands[foe].splice(i, 1)[0],
      hit = mine.includes(card),
      marked = i === s.altar;
    s.n++;
    s.seen = card;
    s.altar = -1;
    s.ban = -1;
    if (hit) {
      take(mine, card);
      s.score[q]++;
    } else mine.push(card);
    s.last = who(q) + (hit ? "配对成功" : "未配对");
    if (!mine.length || !s.hands[foe].length) {
      const out = !mine.length ? q : foe;
      finish(
        s,
        out,
        `玩家 ${out + 1} 先出完手牌，玩家 ${other(out) + 1} 留下鬼牌`,
      );
      return;
    }
    const left = s.score[0] + s.score[1];
    if (marked && hit) {
      s.last += " · 追抽";
      return;
    }
    if (masquerade(left) === 2) {
      s.turn = foe;
      s.seen = -1;
      s.hands[q] = shuffle(s, mine);
      return;
    }
    s.offer = true;
  },
});
function book(h: number[], q: Seat, s: { wins: number[][]; score: Score }) {
  for (const f of seq(8))
    if (h.filter((c) => c === f).length === 4) {
      for (let n = 0; n < 4; n++) take(h, f);
      s.wins[q].push(f);
      s.score[q]++;
    }
}
const reef = (n: number) => (n > 12 ? 0 : n > 5 ? 1 : 2);
export const gofish = duel("m-gofish", {
  name: "钓鱼",
  caption: "鱼群",
  init: (r) => {
    const s = table(r),
      deck = shuffle(
        s,
        seq(32).map((i) => i % 8),
      );
    const hands = [deck.splice(0, 6), deck.splice(0, 6)],
      wins: [number[], number[]] = [[], []];
    for (const q of [0, 1] as const) {
      book(hands[q], q, { score: s.score, wins });
      hands[q].sort();
    }
    return { ...s, hands, deck, wins, lastFish: -1 };
  },
  status: (s, q) => name(q, s.turn, "选手中鱼种，再押一个钓点"),
  look: (s, q) => ({
    stage: reef(s.deck.length),
    hand: s.hands[q],
    other: s.hands[other(q)].length,
    pond: s.deck
      .slice(0, Math.min(4, s.deck.length))
      .map((f, i) =>
        i === 3 ||
        (i === 2 && s.deck.length <= 12) ||
        (i === 1 && s.deck.length <= 5)
          ? -1
          : f,
      ),
    remaining: s.deck.length,
    wins: s.wins,
    lastFish: s.lastFish,
  }),
  moves: (s, q) =>
    [...new Set(s.hands[q])].flatMap((f) =>
      seq(Math.max(1, Math.min(4, s.deck.length))).map((i) => [f, i]),
    ),
  play(s, q, [f, i]) {
    const mine = s.hands[q],
      foe = s.hands[other(q)],
      catching = foe.filter((c) => c === f),
      shallow = s.deck[i],
      lure = shallow === f;
    let keep = false;
    if (catching.length) {
      const gain = lure ? catching.length : Math.min(catching.length, 2);
      for (let j = 0; j < gain; j++) {
        take(foe, f);
        mine.push(f);
      }
      keep = true;
      s.last = who(q) + "索到 " + gain + " 条" + (lure ? " · 同饵满网" : "");
      // Backing a correct request with matching bait lets the rival take the bait.
      if (lure && s.deck.length) {
        foe.push(s.deck.splice(i, 1)[0]);
        s.last += "，饵归对手";
      }
    } else if (s.deck.length) {
      mine.push(s.deck.splice(i, 1)[0]);
      keep = lure;
      s.last = who(q) + (lure ? "钓中目标" : "钓回一条");
    } else {
      s.last = who(q) + "扑空";
      keep = false;
    }
    s.lastFish = f;
    s.n++;
    for (const seat of [0, 1] as const) {
      const h = s.hands[seat];
      book(h, seat, s);
      if (!h.length && s.deck.length) h.push(s.deck.pop()!);
      h.sort();
    }
    if (s.wins.flat().length === 8) {
      finish(s, compare(s.score), "八群鱼全部收齐");
      return;
    }
    if (!catching.length && shallow !== undefined)
      s.last += lure ? "，再问" : "，换手";
    // When one hand empties with no deck, the other contains only complete sets.
    s.turn = keep ? q : other(q);
    if (!s.hands[s.turn].length) s.turn = other(s.turn);
  },
  bot: (s, q, a) => pick(s, a),
});
const stageLine = (n: number) => (n < 10 ? 0 : n < 22 ? 1 : 2);
function tracks(a: number[], st: number, c: number) {
  const suit = Math.floor(c / 9),
    rank = c % 9;
  if (!a.length) return rank === 4;
  const ends = [a[0], a.at(-1)!];
  return ends.some(
    (v) =>
      (Math.abs((v % 9) - rank) === 1 &&
        (Math.floor(v / 9) === suit || st >= 1)) ||
      (st === 2 && rank === v % 9),
  );
}
export const sevens = duel("m-sevens", {
  name: "接龙",
  caption: "列车积分",
  init: (r) => {
    const s = table(r),
      pack = shuffle(s, seq(36));
    return {
      ...s,
      hand: [
        pack.slice(0, 18).sort((a, b) => a - b),
        pack.slice(18).sort((a, b) => a - b),
      ],
      lanes: [[], [], [], []] as number[][],
      lastLane: -1,
    };
  },
  status: (s, q) => name(q, s.turn, "接两端赚车票，无牌可接则寄存"),
  look: (s, q) => ({
    stage: stageLine(s.n),
    hand: s.hand[q],
    other: s.hand[other(q)].length,
    lanes: s.lanes,
    lastLane: s.lastLane,
  }),
  moves: (s, q) => {
    const routes: Action[] = [];
    for (const c of s.hand[q])
      for (const [i, a] of s.lanes.entries()) {
        if (!a.length && Math.floor(c / 9) !== i) continue;
        const st = stageLine(s.n);
        if (!tracks(a, st, c)) continue;
        if (!a.length) {
          routes.push([c, i, 1]);
          continue;
        }
        if (tracks([a[0]], st, c)) routes.push([c, i, 0]);
        if (a.length !== 1 && tracks([a.at(-1)!], st, c))
          routes.push([c, i, 1]);
      }
    return routes.length ? routes : s.hand[q].map((c) => [c, -1, 0]);
  },
  play(s, q, [c, i, side]) {
    take(s.hand[q], c);
    const same = i === s.lastLane,
      points = i < 0 ? 0 : (same ? 1 : 2) + (i === Math.floor(c / 9) ? 1 : 0);
    if (i === -1) s.last = who(q) + "寄存一张";
    else {
      const a = s.lanes[i];
      if (side) a.push(c);
      else a.unshift(c);
      s.score[q] += points;
      s.last = who(q) + (same ? "跟车" : "换线") + " +" + points;
    }
    s.n++;
    s.lastLane = i;
    s.turn = other(q);
    if (s.n === 35) {
      s.score[q] += 1;
      finish(s, compare(s.score), "先清手牌加一票，车票多者胜");
    }
  },
});

function crazyTier(n: number) {
  return n < 5 ? 0 : n < 10 ? 1 : 2;
}
export const crazy8 = duel("m-crazy8", {
  name: "疯狂八点",
  caption: "剩牌",
  init: (r) => {
    const s = table(r),
      pack = shuffle(s, seq(36)),
      tops = [pack.pop()!, pack.pop()!];
    return {
      ...s,
      deck: pack.slice(14),
      tops,
      suits: tops.map((c) => Math.floor(c / 9)),
      hand: [pack.slice(0, 7), pack.slice(7, 14)],
      score: [7, 7] as Score,
      pile: [] as number[],
      debt: 0,
      lane: -1,
      pass: 0,
    };
  },
  status: (s, q) =>
    name(
      q,
      s.turn,
      s.debt ? "红道反击 2、取消 8 或拿罚牌" : "出到任一轨，双轨同点能追加",
    ),
  look: (s, q) => ({
    stage: crazyTier(s.n),
    hand: s.hand[q],
    other: s.hand[other(q)].length,
    tops: s.tops,
    suits: s.suits,
    debt: s.debt,
    lane: s.lane,
    pool: s.deck.length + s.pile.length,
  }),
  moves: (s, q) => {
    const options: number[][] = [];
    for (const c of s.hand[q]) {
      const suit = Math.floor(c / 9),
        r = (c % 9) + 1;
      for (const i of [0, 1]) {
        if (s.debt && (i !== s.lane || (r !== 2 && r !== 8))) continue;
        if (r === 8) for (const a of seq(4)) options.push([c, i, a]);
        else if (s.debt || s.suits[i] === suit || s.tops[i] % 9 === r - 1)
          options.push([c, i, suit]);
      }
    }
    if (!options.length || s.debt) options.push([-1]);
    return options;
  },
  play(s, q, [c, i, suit]) {
    let keep = false;
    if (c === -1) {
      const need = s.debt || 1;
      let count = 0;
      for (let j = 0; j < need; j++) {
        if (!s.deck.length) {
          s.deck = shuffle(s, s.pile);
          s.pile = [];
        }
        if (!s.deck.length) break;
        s.hand[q].push(s.deck.pop()!);
        count++;
      }
      s.debt = 0;
      s.pass = count ? 0 : s.pass + 1;
      s.last = who(q) + "摸 " + count + " 张";
    } else {
      s.pass = 0;
      take(s.hand[q], c);
      s.pile.push(s.tops[i]);
      s.tops[i] = c;
      s.suits[i] = suit;
      if (c % 9 === 1) {
        s.debt = Math.min(6, s.debt + 1 + crazyTier(s.n));
        s.lane = i;
      } else if (c % 9 === 7) s.debt = 0;
      keep = !s.debt && s.tops[0] % 9 === s.tops[1] % 9;
      s.last =
        who(q) +
        "上" +
        (i ? "右" : "左") +
        "轨" +
        (keep && s.hand[q].length && s.n + 1 < 90 ? " · 同点追加" : "");
    }
    s.turn = keep ? q : other(q);
    s.n++;
    s.score = [s.hand[0].length, s.hand[1].length];
    if (!s.score[q]) finish(s, q, "清空手牌");
    else if (s.n >= 90 || s.pass >= 2)
      finish(s, compare([s.score[1], s.score[0]]), "剩牌少者获胜");
  },
});
