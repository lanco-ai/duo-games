// Batch 6: games you play by talking and typing.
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
const lead = (score: number[]) =>
  (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const waitLine = (mine: unknown, theirs: unknown) =>
  mine !== null && theirs === null ? "等 TA 选好" : null;
const chars = (t: string) => [...t];

export type ChatTable =
  | {
      kind: "predict";
      allIn: boolean;
      available: boolean;
      options: string[];
      mine: [number, number] | null;
      chapter: string;
      stars: [number, number];
      last?: [number, number];
    }
  | {
      kind: "never";
      route: number;
      matches: number;
      photos: number[];
      both: number;
      mine: number | null;
      album: string[];
      fork: string;
    }
  | {
      kind: "compliment";
      hasFlower: boolean;
      colors: number[];
      links: number;
      n: number;
      topic: string;
      redraw: boolean;
      stamp: string;
      gifts: string[];
      petals: number[];
    }
  | {
      kind: "wordchain";
      letter: string;
      canSend: boolean;
      words: string[];
      reverse: boolean;
      transfer: boolean;
      minimum: number;
      next: string[];
    }
  | {
      kind: "story";
      cue: number;
      cues: number[];
      keys: string[];
      n: number;
      echo: string;
      opening: string;
    }
  | {
      kind: "twentyq";
      sector: number;
      part: number;
      asked: number;
      wrong: number;
      scans: number;
      excluded: number[];
    }
  | {
      kind: "madlibs";
      scene: number;
      done: number;
      filled: number;
      duet: boolean;
      pending: string[];
    }
  | {
      kind: "emojiguess";
      maySpell: boolean;
      tiles: string[];
      n: number;
      tries: number;
      hint: string;
      limit: number;
      request: boolean;
      extra: string;
      canAsk: boolean;
    };

// ---------- 二选一预测 ----------
const WYR: [string, string][] = [
  ["早起看日出", "熬夜看星星"],
  ["吃火锅", "吃烧烤"],
  ["去海边", "去山里"],
  ["猫", "狗"],
  ["一起做饭", "一起点外卖"],
  ["窝在家看电影", "出门逛街"],
  ["收到惊喜", "收到早就想要的东西"],
  ["吵架当天和好", "冷静一晚再说"],
  ["夏天", "冬天"],
  ["自驾旅行", "坐火车旅行"],
  ["甜粽子", "咸粽子"],
  ["每天说一次我爱你", "每天抱一次"],
  ["住城市中心", "住安静的郊区"],
  ["养一盆花", "养一缸鱼"],
  ["一起打游戏", "一起看综艺"],
  ["发很长的消息", "直接打电话"],
  ["计划好的旅行", "说走就走的旅行"],
  ["牵手散步", "并肩骑车"],
  ["吃甜的", "吃辣的"],
  ["拍很多照片", "只用眼睛记住"],
  ["收到一整本回忆录", "收到一张未来车票"],
  ["两人互换一天工作", "一起去学一门新手艺"],
  ["重新过第一次约会", "看看十年后的今天"],
  ["把开心的日子重复一次", "给难过的自己写信"],
  ["做一周彼此的摄影师", "一起录一段播客"],
  ["一起开间深夜小店", "搬进山间木屋"],
  ["有一扇任意门", "有一部旧时光电话"],
  ["一起给未来留暗号", "为过去画张地图"],
];
interface PR extends MiniState {
  correct: [number, number];
  allIn: boolean[];
  used: boolean[];
  stars: [number, number];
  // The third choice is whether my partner will have guessed me.
  read: [boolean, boolean];
  last?: [number, number];
  round: number;
  order: number[];
  picks: [[number, number] | null, [number, number] | null]; // [my choice, my guess of TA]
  score: [number, number];
  log: string[];
}
const PR_N = 8;
export const predict: MiniDef<PR> = {
  id: "m-predict",
  init(seed) {
    const s: PR = {
      correct: [0, 0],
      r: seed,
      allIn: [false, false],
      used: [false, false],
      round: 0,
      stars: [0, 0],
      read: [false, false],
      order: [],
      picks: [null, null],
      score: [0, 0],
      log: [],
    };
    const draw = (ids: number[], n: number) => shuffle(s, ids).slice(0, n);
    s.order = [
      ...draw([0, 1, 2, 3, 4, 5, 8, 9, 10, 13, 14, 18], 3),
      ...draw([6, 7, 11, 12, 15, 16, 17, 19], 3),
      ...draw([20, 21, 22, 23, 24, 25, 26, 27], 2),
    ];
    return s;
  },
  view(s, seat) {
    const over = s.round >= PR_N,
      q = WYR[s.order[s.round]],
      mine = s.picks[seat];
    return {
      social: {
        kind: "predict",
        allIn: s.allIn[seat],
        available: !s.used[seat],
        options: q ?? [],
        mine,
        stars: [...s.stars],
        last: s.last,
        chapter:
          s.round < 3 ? "日常口味" : s.round < 6 ? "相处小事" : "如果可以",
      } satisfies ChatTable,
      status: over
        ? "八题都猜完了"
        : waitLine(mine, s.picks[other(seat)]) ||
          "先选你自己的，再猜 TA 会选哪个",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "预测得分",
      blocks: [
        ...(over
          ? []
          : [
              {
                b: "text" as const,
                text: `${q[0]} 还是 ${q[1]}？`,
                size: "big" as const,
              },
              {
                b: "buttons" as const,
                items: [0, 1].flatMap((me) =>
                  [0, 1].map((guess) => ({
                    t: `我选${q[me]}，猜 TA 选${q[guess]}`,
                    cmd: "pick",
                    p: { v: me * 2 + guess },
                    on: mine === null,
                  })),
                ),
              },
            ]),
        { b: "log", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "pick" || s.round >= PR_N || s.picks[seat] !== null) bad();
    const v = idx(p?.v, 4);
    if (p?.allIn === true && s.used[seat]) bad();
    s.allIn[seat] = p?.allIn === true;
    s.read[seat] = p?.read === true;
    s.picks[seat] = [v >> 1, v & 1];
    if (!s.picks[0] || !s.picks[1]) return;
    const [a, b] = s.picks,
      q = WYR[s.order[s.round]];
    if (a[1] === b[0]) {
      s.correct[0]++;
      s.score[0]++;
    }
    if (b[1] === a[0]) {
      s.correct[1]++;
      s.score[1]++;
    }
    const bursts: string[] = [];
    for (const k of [0, 1] as const) {
      if (!s.allIn[k]) continue;
      const win = s.picks[k]![1] === s.picks[other(k)]![0] ? k : other(k);
      s.score[win]++;
      s.used[k] = true;
      bursts.push(who(k) + " 押流星，" + who(win) + " 额外 +1");
    }
    s.allIn = [false, false];
    s.last = [a[0], b[0]];
    if (s.round >= 3) {
      const worth = s.round >= 6 ? 2 : 1;
      if (s.read[0] === (b[1] === a[0])) s.stars[0] += worth;
      if (s.read[1] === (a[1] === b[0])) s.stars[1] += worth;
    }
    s.log.push(
      `${q[0]}/${q[1]}：玩家 1 选${q[a[0]]}${b[1] === a[0] ? "，被猜中" : ""}；玩家 2 选${q[b[0]]}${a[1] === b[0] ? "，被猜中" : ""}` +
        (bursts.length ? " · " + bursts.join(" · ") : ""),
    );
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= PR_N
      ? winner("二选一预测", lead(s.score) ?? lead(s.stars), s.score, [
          "平分时比读心星 · " + s.stars.join(" 比 "),
        ])
      : null,
  bot: (s, seat) =>
    s.round >= PR_N || s.picks[seat] !== null
      ? null
      : ["pick", { v: Math.floor(rand(s) * 4) }],
};

// ---------- 我从来没有 ----------
const NEVER = [
  "我从来没有一个人去看过电影",
  "我从来没有在雨里奔跑过",
  "我从来没有偷偷翻过 TA 的手机",
  "我从来没有为了见 TA 迟到过",
  "我从来没有哭着看完一部电影",
  "我从来没有一个人去旅行过",
  "我从来没有给 TA 写过手写信",
  "我从来没有吃过榴莲",
  "我从来没有通宵玩游戏",
  "我从来没有在朋友圈发过 TA 的丑照",
  "我从来没有假装喜欢一件礼物",
  "我从来没有在 KTV 唱到嗓子哑",
  "我从来没有为 TA 学过一道菜",
  "我从来没有坐过过山车",
  "我从来没有在梦里梦到过 TA",
  "我从来没有偷偷吃掉 TA 的零食",
  "我从来没有说过一句后悔的气话",
  "我从来没有养过宠物",
  "我从来没有在海边看过日落",
  "我从来没有把 TA 的备注改过好几次",
  "我从来没有坐错过末班车",
  "我从来没有在陌生的城市迷路",
  "我从来没有买过同一件衣服的两个颜色",
  "我从来没有把歌词唱错好多年",
  "我从来没有把喜欢的一幕倒回去看三次",
  "我从来没有为了给 TA 惊喜而假装忘记",
  "我从来没有为陌生人撑过伞",
  "我从来没有记得 TA 爱吃的所有口味",
];
// Follow a shared memory with a different chapter. A pass always keeps
// the original order and never changes the album, whatever TA submitted.
const tracks = [
  [0, 1, 4, 5, 7, 11, 13, 15, 17, 18, 19],
  [3, 6, 8, 9, 10, 12, 14, 16, 23, 24, 25, 27],
  [20, 21, 22, 26, 1, 5, 7, 8, 11, 13, 18],
];
interface NV extends MiniState {
  routes: number[];
  matches: number;
  photos: number[];
  share: [boolean, boolean];
  album: string[];
  fork: string;
  round: number;
  order: number[];
  picks: [number | null, number | null];
  both: number;
  log: string[];
}
const NV_N = 10;
export const never: MiniDef<NV> = {
  id: "m-never",
  init(seed) {
    const s: NV = {
      r: seed,
      routes: [0, 0],
      matches: 0,
      photos: [],
      round: 0,
      share: [false, false],
      album: [],
      fork: "日常",
      order: [],
      picks: [null, null],
      both: 0,
      log: [],
    };
    s.order = shuffle(s, [...NEVER.keys()]);
    return s;
  },
  view(s, seat) {
    const over = s.round >= NV_N;
    return {
      social: {
        kind: "never",
        route: s.routes[seat],
        matches: s.matches,
        photos: s.photos.slice(),
        album: s.album.slice(),
        fork: s.fork,
        both: s.both,
        mine: s.picks[seat],
      } satisfies ChatTable,
      status: over
        ? "十句都说完了"
        : waitLine(s.picks[seat], s.picks[other(seat)]) || "老实说，你做过吗？",
      turn: null,
      round: s.round,
      blocks: [
        ...(over
          ? []
          : [
              {
                b: "text" as const,
                text: NEVER[s.order[s.round]],
                size: "big" as const,
              },
              {
                b: "buttons" as const,
                items: [
                  {
                    t: "我做过 🙋",
                    cmd: "say",
                    p: { v: 1 },
                    on: s.picks[seat] === null,
                  },
                  {
                    t: "真没有 🙅",
                    cmd: "say",
                    p: { v: 0 },
                    on: s.picks[seat] === null,
                  },
                  {
                    t: "不想说",
                    cmd: "say",
                    p: { v: 2 },
                    on: s.picks[seat] === null,
                  },
                ],
              },
            ]),
        {
          b: "log",
          title: "翻开的答案（聊聊背后的故事吧）",
          lines: s.log.slice(-5).reverse(),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "say" || s.round >= NV_N || s.picks[seat] !== null) bad();
    const route = idx(p?.route ?? 0, 4);
    if (route && s.round >= NV_N - 1) bad();
    s.picks[seat] = idx(p?.v, 3);
    s.routes[seat] = route;
    s.share[seat] = p?.keep === true;
    if (s.picks[0] === null || s.picks[1] === null) return;
    const [a, b] = s.picks,
      line = NEVER[s.order[s.round]].replace("我从来没有", "");
    if (a === 1 && b === 1) s.both++;
    if (a !== 2 && b !== 2) {
      const branch = a + b;
      if (s.share.every(Boolean)) {
        s.photos.push(s.round);
        s.album.push(
          ["还没试过", "不同经历", "共同回忆"][branch] + " · " + line,
        );
      }
      if (s.round < NV_N - 1) {
        s.fork = ["尝鲜", "彼此", "回忆"][branch];
        // At chapters 4 and 8 bias the next prompt toward the two of us
        // or toward an adventure. Never re-draw an earlier prompt.
        const chapter = s.round >= 6 ? 2 : s.round >= 2 ? 1 : 0;
        const destination =
          s.routes[0] && s.routes[0] === s.routes[1] ? s.routes[0] : 0;
        if (destination) {
          s.matches++;
          s.fork = ["", "日常", "彼此", "远行"][destination];
        }
        const pool = tracks[
          destination ? destination - 1 : (branch + chapter) % 3
        ].filter((x) => !s.order.slice(0, s.round + 1).includes(x));
        if (pool.length) {
          const i = s.order.indexOf(pick(s, pool)),
            j = s.round + 1;
          [s.order[i], s.order[j]] = [s.order[j], s.order[i]];
        }
      }
    } else {
      s.fork = "下一页";
    }
    s.routes = [0, 0];
    s.share = [false, false];
    s.log.push(
      a === 2 || b === 2
        ? "这题跳过，双方答案都没有公开"
        : `${line}：${a && b ? "你们都做过" : a ? "只有玩家 1 做过" : b ? "只有玩家 2 做过" : "你们都没有"}`,
    );
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= NV_N
      ? together(
          "我从来没有",
          `一起做过的 ${s.both} 件 · 同行 ${s.matches} 次`,
          s.album.length ? s.album.slice(-3) : ["未共同收藏的答案不收录"],
          { both: s.both, album: s.album.length },
        )
      : null,
  bot: (s, seat) =>
    s.round >= NV_N || s.picks[seat] !== null
      ? null
      : ["say", { v: rand(s) < 0.5 ? 1 : 0 }],
};

// ---------- 夸夸接力 ----------
const PRAISE = [
  "笑起来",
  "做饭",
  "穿搭",
  "声音",
  "脾气",
  "眼睛",
  "手",
  "认真的时候",
  "睡相",
  "说晚安",
  "照顾人",
  "生气的时候",
  "唱歌",
  "记性",
  "品味",
  "幽默",
];
const giftWords = [
  ["像", "每次", "因为"],
  ["遇见", "记得", "那天"],
  ["以后", "谢谢", "愿意"],
];
const giftsFor = (n: number) =>
  n >= 5 ? [] : giftWords[Math.floor((n + 1) / 2)];
interface CP extends MiniState {
  color: number;
  colors: number[];
  links: number;
  stamp: string;
  petals: number[];
  topics: number[];
  redraw: [boolean, boolean];
  turn: Seat;
  line: string | null;
  hearts: [number, number];
  done: number;
  log: string[];
}
const CP_N = 6;
export const compliment: MiniDef<CP> = {
  id: "m-compliment",
  init(seed) {
    const s: CP = {
      r: seed,
      color: -1,
      colors: [],
      links: 0,
      stamp: "",
      petals: [],
      topics: [],
      redraw: [true, true],
      turn: (seed % 2) as Seat,
      line: null,
      hearts: [0, 0],
      done: 0,
      log: [],
    };
    s.topics = shuffle(s, [...PRAISE.keys()]).slice(0, CP_N + 2);
    return s;
  },
  view(s, seat) {
    const over = s.done >= CP_N,
      topic = PRAISE[s.topics[s.done]],
      writer = s.turn === seat;
    return {
      social: {
        kind: "compliment",
        hasFlower: s.color >= 0,
        colors: s.colors.slice(),
        links: s.links,
        n: s.done,
        stamp: s.stamp,
        gifts: giftsFor(s.done),
        petals: s.petals.slice(),
        topic: topic ?? "",
        redraw: !over && writer && s.line === null && s.redraw[seat],
      } satisfies ChatTable,
      status: over
        ? "夸完了"
        : s.line === null
          ? writer
            ? `夸 TA 时带上「${topic}」` + (s.stamp ? `和「${s.stamp}」` : "")
            : "TA 在想怎么夸你"
          : writer
            ? "等 TA 给你打心"
            : "给这句夸奖打几颗心？",
      turn: over ? null : s.line === null ? s.turn : other(s.turn),
      score: s.hearts,
      scoreLabel: "收到的心",
      blocks: [
        ...(over
          ? []
          : s.line === null
            ? writer
              ? [
                  {
                    b: "input" as const,
                    cmd: "say",
                    hint: `关于「${topic}」的一句夸奖`,
                    max: 40,
                  },
                ]
              : []
            : [
                {
                  b: "text" as const,
                  text: `“${s.line}”`,
                  size: "big" as const,
                },
                ...(!writer
                  ? [
                      {
                        b: "choices" as const,
                        cmd: "rate",
                        items: [1, 2, 3].map((v) => ({ t: "❤️".repeat(v), v })),
                      },
                    ]
                  : []),
              ]),
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done >= CP_N) bad();
    if (cmd === "redraw") {
      if (seat !== s.turn || s.line !== null || !s.redraw[seat]) bad();
      s.topics[s.done] = s.topics[CP_N + seat];
      s.redraw[seat] = false;
      return;
    }
    if (cmd === "say") {
      if (seat !== s.turn) bad("NOT_YOUR_TURN");
      if (s.line !== null) bad();
      const t = words(p?.text, 40);
      if (!t.includes(PRAISE[s.topics[s.done]]) || !t.includes(s.stamp)) bad();
      const gifts = giftsFor(s.done);
      const color = p?.color == null ? -1 : idx(p.color, 3);
      s.stamp = gifts.length ? gifts[idx(p?.gift ?? 0, gifts.length)] : "";
      s.color = color;
      s.line = t;
    } else if (cmd === "rate") {
      if (seat === s.turn) bad("NOT_YOUR_TURN");
      if (s.line === null) bad();
      const v = idx(p?.v, 4);
      if (v < 1) bad();
      const color = p?.color == null ? -1 : idx(p.color, 3);
      const same = color >= 0 && color === s.color;
      if (same) s.links++;
      s.hearts[s.turn] += v + Number(same);
      s.colors.push(color);
      const names = ["珊瑚", "金黄", "紫藤"];
      const msg =
        color >= 0 && s.color >= 0
          ? " · " +
            names[s.color] +
            " / " +
            names[color] +
            (same ? " 同色 +1" : "")
          : "";
      s.color = -1;
      s.petals.push(v);
      s.log.push(`${who(s.turn)}：“${s.line}” ${"❤️".repeat(v)}` + msg);
      s.line = null;
      s.done++;
      s.turn = other(s.turn);
    } else bad();
  },
  end: (s) =>
    s.done >= CP_N
      ? together(
          "夸夸接力",
          `一共 ${s.hearts[0] + s.hearts[1]} 颗心 · 同色 ${s.links} 次`,
          s.log.slice(-2),
          { hearts: s.hearts[0] + s.hearts[1] },
        )
      : null,
  bot(s, seat) {
    if (s.done >= CP_N) return null;
    if (s.line === null)
      return seat === s.turn
        ? ["say", { text: `你${PRAISE[s.topics[s.done]]}真好${s.stamp}` }]
        : null;
    return seat !== s.turn
      ? ["rate", { v: 1 + Math.floor(rand(s) * 3) }]
      : null;
  },
};

// ---------- 词语接龙 ----------
const STARTS = [
  "开心",
  "月亮",
  "春天",
  "咖啡",
  "电影",
  "旅行",
  "星星",
  "蛋糕",
  "大海",
  "音乐",
];
interface WC extends MiniState {
  letters: string[];
  letter: string;
  transfer: [number, number];
  chain: string[];
  reversed: [number, number];
  by: number[]; // who said each word, -1 for the starting word
  turn: Seat;
  loser: Seat | null;
  vetoes: [number, number];
  /** Index of the last word someone answered; it can't be vetoed any more. */
  acc: number;
}
const WC_MAX = 30,
  WC_VETOES = 3;
const wcMinimum = (s: WC) =>
  s.chain.length % 10 === 0 ? 4 : s.chain.length % 5 === 0 ? 3 : 2;
const wcLast = (s: WC) => chars(s.chain[s.chain.length - 1]).pop()!;
const wcOver = (s: WC) => s.loser !== null || s.chain.length > WC_MAX;
// Veto restores the previous word and any pending support. Derive the
// quota from accepted moves so crossing a line and undoing it is reversible.
function canSendLetter(s: WC, seat: Seat) {
  const start = 10 * Math.floor((s.chain.length - 1) / 10);
  return (
    seat !== s.turn &&
    !s.letter &&
    !s.letters
      .slice(start)
      .some((letter, i) => letter && s.by[start + i + 1] !== seat)
  );
}
export const wordchain: MiniDef<WC> = {
  id: "m-wordchain",
  init(seed) {
    const s: WC = {
      r: seed,
      letters: [],
      letter: "",
      chain: [],
      transfer: [-1, -1],
      reversed: [-1, -1],
      by: [-1],
      turn: (seed % 2) as Seat,
      loser: null,
      vetoes: [WC_VETOES, WC_VETOES],
      acc: 0,
    };
    s.chain = [pick(s, STARTS)];
    return s;
  },
  view(s, seat) {
    const over = wcOver(s),
      can = !over && s.turn === seat,
      canVeto = can && s.chain.length - 1 > s.acc && s.vetoes[seat] > 0;
    return {
      social: {
        kind: "wordchain",
        letter: s.letter,
        canSend: !over && canSendLetter(s, seat),
        words: s.chain,
        minimum: wcMinimum(s),
        next: [wcLast(s), s.chain.at(-1)![0], "风", "花", "星"],
        transfer: can && s.transfer[seat] < 0,
        reverse: can && s.reversed[seat] < 0,
      } satisfies ChatTable,
      status: over
        ? "接龙结束"
        : can
          ? `接「${wcLast(s)}」开头的词 · ${wcMinimum(s)} 到 6 个字`
          : `等 TA 接「${wcLast(s)}」`,
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.by.filter((x) => x === q).length) as [
        number,
        number,
      ],
      scoreLabel: `接了几个（最多 ${WC_MAX} 个）`,
      blocks: [
        { b: "text", text: s.chain.slice(-6).join(" → "), size: "big" },
        ...(can
          ? [
              {
                b: "input" as const,
                cmd: "say",
                hint: `「${wcLast(s)}」开头的词`,
                max: 8,
              },
              {
                b: "buttons" as const,
                items: [
                  {
                    t: `上一个不算词（还能喊 ${s.vetoes[seat]} 次）`,
                    cmd: "veto",
                    on: canVeto,
                  },
                  { t: "接不上了，认输", cmd: "give" },
                ],
              },
            ]
          : []),
        {
          b: "text",
          text: "不能重复用过的词。觉得 TA 编了个词，可以喊「不算」，TA 就得换一个",
          size: "small",
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (wcOver(s)) bad();
    if (cmd === "supply") {
      if (!canSendLetter(s, seat)) bad();
      const letter = words(p?.letter, 1);
      if (!/^[一-鿿]$/.test(letter)) bad();
      s.letter = letter;
      return;
    }
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "veto") {
      // The player about to answer may reject the word just said; its
      // author has to try another.
      if (s.chain.length - 1 <= s.acc || s.vetoes[seat] <= 0) bad();
      s.vetoes[seat]--;
      if (s.transfer[other(seat)] === s.chain.length - 1)
        s.transfer[other(seat)] = -1;
      if (s.reversed[other(seat)] === s.chain.length - 1)
        s.reversed[other(seat)] = -1;

      s.letter = s.letters.pop() ?? "";
      s.chain.pop();
      s.by.pop();
      s.turn = other(seat);
      return;
    }
    if (cmd === "give") {
      s.loser = seat;
      return;
    }
    if (cmd !== "say") bad();
    // Input methods often add 。or ！; drop those, and accept only Chinese.
    const t = bare(words(p?.text, 10));
    const reverse = p?.reverse === true;
    if (reverse && s.reversed[seat] >= 0) bad();
    const transfer = p?.transfer === undefined ? null : idx(p.transfer, 3);
    if (transfer !== null && (reverse || s.transfer[seat] >= 0)) bad();
    const supply = p?.supply === true;
    if (supply && (!s.letter || transfer !== null || reverse)) bad();
    const start = supply
      ? s.letter
      : transfer !== null
        ? ["风", "花", "星"][transfer]
        : reverse
          ? s.chain.at(-1)![0]
          : wcLast(s);
    if (
      !/^[一-鿿]{2,6}$/.test(t) ||
      chars(t)[0] !== start ||
      s.chain.includes(t) ||
      chars(t).length < wcMinimum(s)
    )
      bad();
    if (transfer !== null) s.transfer[seat] = s.chain.length;
    if (reverse) s.reversed[seat] = s.chain.length;
    s.acc = s.chain.length - 1;
    s.letters.push(s.letter);
    s.letter = "";
    s.chain.push(t);
    s.by.push(seat);
    s.turn = other(seat);
  },
  end(s) {
    if (!wcOver(s)) return null;
    const n = s.chain.length - 1;
    return s.loser === null
      ? together(
          "词语接龙",
          `一口气接了 ${n} 个`,
          [s.chain.slice(-4).join(" → ")],
          { words: n },
        )
      : winner("词语接龙", other(s.loser), null, [
          `接了 ${n} 个词`,
          s.chain.slice(-3).join(" → "),
        ]);
  },
  bot(s, seat) {
    if (wcOver(s) || seat !== s.turn) return null;
    const roll = rand(s);
    if (roll < 0.03) return ["give", {}];
    if (roll < 0.08 && s.chain.length - 1 > s.acc && s.vetoes[seat] > 0)
      return ["veto", {}];
    const tail = ["天", "心", "光", "花", "风", "雨", "子", "家", "乐", "人"];
    const prefix =
      wcLast(s) + pick(s, tail) + (wcMinimum(s) === 4 ? pick(s, tail) : "");
    let suffix = 0x4e00 + Math.floor(rand(s) * 200);
    while (s.chain.includes(prefix + String.fromCharCode(suffix))) suffix++;
    return ["say", { text: prefix + String.fromCharCode(suffix) }];
  },
};

// ---------- 禁词描述 ----------
// Two cards per chapter. Each player describes one, with a shorter
// clue budget and less literal answers as the team advances.
const decks = [
 [
 ["电影院","影票看屏幕"],["冰淇淋","冷甜雪夏奶"],["生日蛋糕","蜡烛岁庆祝"],["摩天轮","转高圈游乐"],
 ["火锅","辣涮汤吃肉"],["企鹅","南极鸟黑白"],["圣诞节","老树礼冬红"],["奶茶","珍珠杯喝甜"],
 ["长颈鹿","脖子高斑点"],["烟花","放天亮爆炸"],["月饼","中秋圆馅吃"],["空调","冷热风温度"],
 ["彩虹","七雨色桥天"],["雪人","冬堆白萝卜"],["钢琴","键弹黑白音"],["耳机","听音歌戴蓝牙"],
 ["向日葵","黄花太阳瓜子"],["降落伞","跳飞机天空"],["指南针","方北东磁转"],["电梯","楼层上下按"],
 ],
 [
 ["摩天大楼","高层城市建筑"],["隐形眼镜","近视戴看度数"],["旋转木马","骑游乐园圈童"],
 ["过山车","游乐园刺激快"],["自助餐","吃拿随便饱"],["露天电影","看票夜幕户外"],
 ["自动售货机","买钱饮料投币"],["洗衣机","脏干净滚筒水"],["人工智能","机器聊天电脑"],
 ["共享单车","骑扫街道码锁"],["平行宇宙","时空世界另一个"],["密室逃脱","解谜门锁恐怖"],
 ["抓娃娃机","夹币玩偶毛绒"],["回旋镖","飞扔投转来"],["红绿灯","停走路口交通"],
 ["许愿池","硬币扔喷泉梦"],["剧本杀","推理角色凶手"],["二维码","扫黑白支付图"],
 ],
 [
 ["一见钟情","爱喜欢遇次心"],["心有灵犀","默契想同通知"],["画蛇添足","多余脚动物成语"],
 ["守株待兔","树等撞农夫成语"],["亡羊补牢","丢晚错圈修成语"],["掩耳盗铃","偷听响自己骗"],
 ["对牛弹琴","懂听动物音乐成语"],["杯弓蛇影","怕害疑水吓"],["井底之蛙","小天青跳看"],
 ["半途而废","放弃坚持路完"],["望梅止渴","酸水口喝曹操"],["自相矛盾","冲突说武器攻防"],
 ["不约而同","默契样商量起"],["雪中送炭","帮助冷暖冬难"],["刻舟求剑","船掉水找成语"],
 ["破镜重圆","复合分手碎好"],["一箭双雕","两鸟射得同时"],["水落石出","真相明白清楚"],
 ]
];
interface TB extends MiniState {
  channels?:number[][];
  reveals:[boolean,boolean];
  opened:number;
  order:number[][];
  round:number;
  clues:string[];
  guesses:string[];
  score:[number,number];
  skips:[number,number];
  streak:number;
  log:string[];
}
const TB_N=6, TB_TRIES=3;
const tbDescriber=(s:TB)=>(s.round%2) as Seat;
const tbLevel=(s:TB)=>Math.floor(s.round/2);
const tbCard=(s:TB)=>decks[tbLevel(s)][s.order[tbLevel(s)][0]];
const tbLimit=(s:TB)=>[18,12,8][tbLevel(s)];
const tbBanned=(s:TB)=>[...new Set(chars(tbCard(s).join("")))];
const tbAward=(s:TB,n:number)=>Math.max(1,(TB_TRIES+1-n)*(tbLevel(s)+1)+Math.min(s.streak,3)-(s.opened>=0?tbLevel(s)+1:0));
function tbNext(s:TB,hit:boolean){
 const [word]=tbCard(s);
 const bonus=2-(s.channels?.[s.round]?.at(-1) ?? 2);
 const pts=hit?tbAward(s,s.clues.length)+bonus:0;
 s.score[0]+=pts;s.score[1]+=pts;
 s.streak=hit?s.streak+1:0;
 s.log.push(word+(hit?" · 第 "+s.clues.length+" 条猜中 +"+pts:" · 没猜中"));
 s.order[tbLevel(s)].shift();s.round++;s.clues=[];s.guesses=[];
 s.opened=-1;
 if(s.round===4)s.reveals=[true,true];
}
export const taboo: MiniDef<TB> = {
 id:"m-taboo",
 init(seed){
  const s:TB={reveals:[true,true],opened:-1,r:seed,round:0,order:[],clues:[],guesses:[],score:[0,0],log:[],streak:0,skips:[1,1]};
  s.order=decks.map(deck=>shuffle(s,[...deck.keys()]));
  return s;
 },
 view(s,seat){
  if(s.round>=TB_N)return {status:"六题完成",blocks:[],turn:null,score:s.score};
  const d=tbDescriber(s),me=seat===d,cluing=s.clues.length===s.guesses.length;
  const blocks:Block[]=[];
  if(me&&cluing){
   blocks.push({b:"input",cmd:"clue",hint:"写一条新提示",max:tbLimit(s)});
   if(s.skips[seat]&&!s.clues.length)blocks.push({b:"buttons",items:[{t:"换一题",cmd:"swap"}]});
  }
  if(!me&&!cluing)blocks.push({b:"input",cmd:"guess",hint:"输入答案",max:12});
  return {
   status:me?cluing?"你来描述，避开卡片上的字":"等 TA 猜答案":cluing?"等 TA 发来提示":"你来猜，三次机会",
   turn:cluing?d:other(d),round:s.round,scoreLabel:"共同得分",score:s.score,blocks,
   redaction:{options:s.order[tbLevel(s)].slice(0,4+tbLevel(s)*2).map(i=>decks[tbLevel(s)][i][0]).sort()},
   mailbox:{tiles:[...tbCard(s)[0]].map((ch,i)=>i===s.opened?ch:""),can:!me&&!cluing&&s.reveals[seat],left:s.reveals[other(d)]},
   taboo:{
    ...(me?{word:tbCard(s)[0],banned:tbBanned(s)}:{}),
    level:tbLevel(s)+1,category:["日常事物","奇妙生活","四字成语"][tbLevel(s)],limit:tbLimit(s),
    streak:s.streak,cards:TB_N,award:tbAward(s,s.guesses.length+1),skips:s.skips[seat],
    exchange:s.clues.map((clue,i)=>({clue,guess:s.guesses[i]})),last:s.log.at(-1)
   }
  }
 },
 act(s,seat,cmd,p){
   if(s.round>=TB_N)bad();
   const d=tbDescriber(s),cluing=s.clues.length===s.guesses.length;
   if(seat!==(cluing?d:other(d)))bad("NOT_YOUR_TURN");
   if(cmd==="swap"&&cluing&&!s.clues.length&&s.skips[seat]){
     s.order[tbLevel(s)].shift();s.skips[seat]--;s.streak=0;return;
   }
   if(cmd==="clue"&&cluing){
    const t=words(p?.text,tbLimit(s));
    if(!bare(t)||tbBanned(s).some(ch=>t.includes(ch))||s.clues.some(c=>bare(c)===bare(t)))bad();
    s.clues.push(t);return;
   }
   if(cmd==="reveal"&&!cluing){
     if(!s.reveals[seat])bad();
     s.opened=idx(p?.i,[...tbCard(s)[0]].length);
     s.reveals[seat]=false;
     return;
   }
   if(cmd!=="guess"||cluing)bad();
   const t=bare(words(p?.text,12));if(!t)bad();
   s.guesses.push(t);const hit=t===tbCard(s)[0];
   if(hit||s.clues.length>=TB_TRIES)tbNext(s,hit);
 },
 end:s=>s.round>=TB_N?together("禁词描述","一起拿了 "+s.score[0]+" 分",s.log.slice(-3),{score:s.score[0]}):null,
 bot(s,seat){
  if(s.round>=TB_N)return null;
  const d=tbDescriber(s),cluing=s.clues.length===s.guesses.length;
  if(seat===d&&cluing)return ["clue",{text:"嗯".repeat(s.clues.length+1)}];
  if(seat!==d&&!cluing)return ["guess",{text:rand(s)<0.5?tbCard(s)[0]:"不知道"}];
  return null;
 }
};

// ---------- 故事接龙 ----------
const KEYWORDS = [
  "猫",
  "雨",
  "钥匙",
  "火车",
  "月亮",
  "蛋糕",
  "秘密",
  "海",
  "雪",
  "信",
  "伞",
  "气球",
  "小狗",
  "灯",
  "地图",
  "糖",
  "星星",
  "花",
  "镜子",
  "帽子",
];
interface ST extends MiniState {
  cue: number;
  cues: number[];
  motif: string[];
  words: number[];
  lines: string[];
  turn: Seat;
}
const ST_N = 8;
const echo = (s: ST) =>
  s.lines.length < 2
    ? ""
    : s.lines.length >= 6
      ? s.motif[s.lines.length - 6]
      : s.motif.at(-1)!;
export const story: MiniDef<ST> = {
  id: "m-story",
  init(seed) {
    const s: ST = {
      r: seed,
      cue: 0,
      cues: [],
      motif: [],
      words: [],
      lines: [],
      turn: (seed % 2) as Seat,
    };
    s.words = shuffle(s, [...KEYWORDS.keys()]).slice(0, 2 * ST_N);
    return s;
  },
  view(s, seat) {
    const over = s.lines.length >= ST_N,
      can = !over && s.turn === seat,
      keys = over
        ? []
        : [
            KEYWORDS[s.words[s.lines.length]],
            KEYWORDS[s.words[s.lines.length + ST_N]],
          ];
    return {
      social: {
        kind: "story",
        cue: s.cue,
        cues: s.cues.slice(),
        keys,
        echo: over ? "" : echo(s),
        opening: s.motif[0] ?? "",
        n: s.lines.length,
      } satisfies ChatTable,
      status: over
        ? "故事写完了"
        : can
          ? echo(s)
            ? "带上「" + echo(s) + "」，再选一个新词"
            : "挑一个词写进下一句"
          : "TA 正在续写故事",
      turn: over ? null : s.turn,
      blocks: [
        {
          b: "log",
          title: over ? "你们的故事" : `故事（${s.lines.length}/${ST_N} 句）`,
          lines: s.lines,
        },
        ...(can
          ? [
              {
                b: "input" as const,
                cmd: "write",
                hint: "至少用上一个词",
                max: 40,
              },
            ]
          : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "write" || s.lines.length >= ST_N) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const t = words(p?.text, 40);
    const options = [0, ST_N].map((k) => KEYWORDS[s.words[s.lines.length + k]]);
    const selected =
      p?.motif === undefined
        ? options.find((w) => t.includes(w))
        : options[idx(p.motif, 2)];
    if (!selected || !t.includes(selected) || !t.includes(echo(s))) bad();
    const cue = idx(p?.cue ?? 0, 4);
    if (cue && s.lines.length >= ST_N - 1) bad();
    if (![/.+/u, /[？?]/u, /[！!]/u, /[“「"].+[”」"]/u][s.cue].test(t)) bad();
    s.cues.push(s.cue);
    s.cue = cue;
    s.motif.push(selected!);
    s.lines.push(t);
    s.turn = other(seat);
  },
  end: (s) =>
    s.lines.length >= ST_N
      ? together(
          "故事接龙",
          "写完了一个故事",
          [s.lines[0], s.lines[s.lines.length - 1]],
          { lines: ST_N },
        )
      : null,
  bot: (s, seat) =>
    s.lines.length >= ST_N || seat !== s.turn
      ? null
      : [
          "write",
          {
            text:
              `然后${KEYWORDS[s.words[s.lines.length]]}出现了${echo(s)}` +
              ["。", "？", "！", "「你来了」"][s.cue],
          },
        ],
};

// ---------- 二十个问题 ----------
const THINGS = [
  "🐱 猫",
  "🐘 大象",
  "🍉 西瓜",
  "🚲 自行车",
  "📱 手机",
  "🌙 月亮",
  "🍕 披萨",
  "🎸 吉他",
  "🌂 雨伞",
  "🧸 小熊",
  "🚀 火箭",
  "🌵 仙人掌",
  "🐟 鱼",
  "⏰ 闹钟",
  "🍦 冰淇淋",
  "📚 书",
];
interface TQ extends MiniState {
  sector: number;
  excluded: number[];
  scans: number;
  board: number[];
  secret: [number | null, number | null];
  part: number; // 0: seat 0 asks, 1: seat 1 asks
  q: string | null;
  asked: number;
  wrong: number[];
  log: string[];
  cost: [number, number];
}
const TQ_MAX = 10;
const tqAsker = (s: TQ) => s.part as Seat;
const tqOver = (s: TQ) => s.part >= 2;
function tqFinish(s: TQ, cost: number) {
  s.cost[tqAsker(s)] = cost;
  s.part++;
  s.excluded = [];
  s.scans = 0;
  s.sector = -1;
  if (s.part === 1) s.board = shuffle(s, [...THINGS.keys()]);
  s.q = null;
  s.asked = 0;
  s.wrong = [];
}
export const twentyq: MiniDef<TQ> = {
  id: "m-twentyq",
  init(seed) {
    const s: TQ = {
      r: seed,
      sector: -1,
      scans: 0,
      excluded: [],
      board: [],
      secret: [null, null],
      part: 0,
      q: null,
      asked: 0,
      wrong: [],
      log: [],
      cost: [0, 0],
    };
    s.board = shuffle(s, [...THINGS.keys()]).slice(0, 12);
    return s;
  },
  view(s, seat) {
    if (tqOver(s))
      return {
        status: "两轮都猜完了",
        turn: null,
        score: s.cost,
        scoreLabel: "用掉的问题（少的赢）",
        blocks: [{ b: "log", lines: s.log.slice(-6).reverse() }],
      };
    const asker = tqAsker(s),
      keeper = other(asker),
      secret = s.secret[keeper],
      me = seat === asker;
    const blocks: Block[] = [];
    const grid = (cmd: string, on: (k: number) => boolean): Block => ({
      b: "grid",
      cols: 4,
      cmd,
      cells: s.board.map(
        (k): Cell => ({
          t: THINGS[k],
          k: "w",
          ...(s.wrong.includes(k) || s.excluded.includes(k)
            ? { dim: 1 as const }
            : {}),
          ...(!me && secret === k ? { hl: 1 as const } : {}),
          ...(on(k) ? { on: 1 as const } : {}),
        }),
      ),
    });
    if (secret === null) {
      blocks.push(grid("secret", () => !me));
    } else {
      blocks.push(
        grid(
          "guess",
          (k) =>
            me &&
            s.q === null &&
            !s.wrong.includes(k) &&
            !s.excluded.includes(k),
        ),
      );
      if (s.q !== null)
        blocks.push({
          b: "text",
          text: `${me ? "你" : "TA"}问：${s.q}`,
          size: "big",
        });
      if (me && s.q === null && s.asked < TQ_MAX)
        blocks.push({
          b: "input",
          cmd: "ask",
          hint: "问一个能用是或不是回答的问题",
          max: 30,
        });
      if (!me && s.q !== null)
        blocks.push({
          b: "buttons",
          items: [
            { t: "是", cmd: "answer", p: { v: 0 } },
            { t: "不是", cmd: "answer", p: { v: 1 } },
            { t: "说不准", cmd: "answer", p: { v: 2 } },
          ],
        });
    }
    blocks.push({ b: "log", lines: s.log.slice(-5).reverse() });
    return {
      social: {
        kind: "twentyq",
        sector: s.sector,
        part: s.part,
        excluded: s.excluded.slice(),
        scans: 2 - s.scans,
        asked: s.asked,
        wrong: s.wrong.length,
      } satisfies ChatTable,
      status:
        secret === null
          ? me
            ? "TA 正在偷偷选一样东西"
            : "偷偷选一样东西让 TA 猜"
          : me
            ? s.q === null
              ? `问问题，或者直接点你猜的东西（问了 ${s.asked}/${TQ_MAX}）`
              : "等 TA 回答"
            : s.q === null
              ? "等 TA 问"
              : "老实回答",
      turn: secret === null ? keeper : s.q === null ? asker : keeper,
      score: s.cost,
      scoreLabel: "用掉的问题（少的赢）",
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (tqOver(s)) bad();
    const asker = tqAsker(s),
      keeper = other(asker),
      secret = s.secret[keeper];
    if (cmd === "secret") {
      if (seat !== keeper || secret !== null) bad();
      s.secret[keeper] = s.board[idx(p?.i, s.board.length)];
      return;
    }
    if (secret === null) bad();
    if (cmd === "sector") {
      if (
        seat !== asker ||
        s.q !== null ||
        s.sector !== -1 ||
        s.asked >= TQ_MAX
      )
        bad();
      const direction = idx(p?.v, s.part ? 3 : 2);
      const side = (i: number) =>
        direction === 0
          ? i % 4 < 2
          : direction === 1
            ? i < s.board.length / 2
            : (i + Math.floor(i / 4)) % 2 === 0;
      const keep = side(s.board.indexOf(secret!));
      const ruled = s.board.filter(
        (k, i) =>
          side(i) !== keep && !s.excluded.includes(k) && !s.wrong.includes(k),
      );
      if (!ruled.length) bad();
      s.excluded.push(...ruled);
      s.sector = direction;
      s.asked++;
      s.log.push(
        "区域排查 · 答案在" +
          [
            ["右区", "左区"],
            ["下区", "上区"],
            ["蓝区", "红区"],
          ][direction][Number(keep)],
      );
      return;
    }
    if (cmd === "scan") {
      if (seat !== asker || s.q !== null || s.scans >= 2 || s.asked >= TQ_MAX)
        bad();
      if (!Array.isArray(p?.cards) || p.cards.length !== 3) bad();
      const selection: number[] = p.cards.map(
        (i: unknown) => s.board[idx(i, s.board.length)],
      );
      if (
        new Set(selection).size !== 3 ||
        selection.some((k) => s.excluded.includes(k) || s.wrong.includes(k))
      )
        bad();
      const inside = selection.includes(secret!);
      s.excluded = s.board.filter(
        (k) => selection.includes(k) !== inside || s.excluded.includes(k),
      );
      s.asked++;
      s.scans++;
      s.log.push(
        "排查 " +
          selection.map((k) => THINGS[k].split(" ")[1]).join("、") +
          " · " +
          (inside ? "在其中" : "都不是"),
      );
      return;
    }
    if (cmd === "ask") {
      if (seat !== asker) bad("NOT_YOUR_TURN");
      if (s.q !== null || s.asked >= TQ_MAX) bad();
      s.q = words(p?.text, 30);
    } else if (cmd === "answer") {
      if (seat !== keeper) bad("NOT_YOUR_TURN");
      if (s.q === null) bad();
      s.log.push(`${s.q} —— ${["是", "不是", "说不准"][idx(p?.v, 3)]}`);
      s.q = null;
      s.asked++;
    } else if (cmd === "guess") {
      if (seat !== asker) bad("NOT_YOUR_TURN");
      if (s.q !== null) bad();
      const k = s.board[idx(p?.i, s.board.length)];
      if (s.wrong.includes(k) || s.excluded.includes(k)) bad();
      if (k === secret) {
        s.log.push(`${who(asker)}猜中了 ${THINGS[k]}，用了 ${s.asked} 个问题`);
        tqFinish(s, s.asked + s.wrong.length);
      } else {
        s.wrong.push(k);
        if (s.wrong.length >= 3) {
          s.log.push(
            `${who(asker)}猜错三次，答案是 ${THINGS[secret as number]}`,
          );
          tqFinish(s, TQ_MAX + 3);
        }
      }
    } else bad();
  },
  end: (s) =>
    tqOver(s)
      ? winner(
          "二十个问题",
          s.cost[0] === s.cost[1] ? null : s.cost[0] < s.cost[1] ? 0 : 1,
          s.cost,
          ["用点少者胜。每次提问或猜错用 1 点，猜错三次按 13 点结算。"],
        )
      : null,
  bot(s, seat) {
    if (tqOver(s)) return null;
    const asker = tqAsker(s),
      keeper = other(asker),
      secret = s.secret[keeper];
    if (secret === null)
      return seat === keeper
        ? ["secret", { i: Math.floor(rand(s) * s.board.length) }]
        : null;
    if (seat === keeper)
      return s.q !== null ? ["answer", { v: Math.floor(rand(s) * 3) }] : null;
    if (s.q !== null) return null;
    if (s.asked < TQ_MAX && rand(s) < 0.5) return ["ask", { text: "它会动吗" }];
    const left = s.board
      .map((k, i) => (s.wrong.includes(k) || s.excluded.includes(k) ? -1 : i))
      .filter((i) => i >= 0);
    return ["guess", { i: pick(s, left) }];
  },
};

// ---------- 情话填空 ----------
const TEMPLATES: { text: string; asks: string[] }[] = [
  {
    text: "今天我想带你去{0}，一起{1}，然后送你一只{2}。",
    asks: ["一个地方", "一件事", "一种动物"],
  },
  {
    text: "你就像{0}一样{1}，让我忍不住想{2}。",
    asks: ["一种食物", "一个形容词", "一个动作"],
  },
  {
    text: "如果你是{0}，那我愿意当{1}，每天陪你{2}。",
    asks: ["一种东西", "另一种东西", "一个动作"],
  },
  {
    text: "第一次见到你，我的心跳得像{0}，脑子里全是{1}，嘴里只会说「{2}」。",
    asks: ["一种乐器", "一种食物", "一句口头禅"],
  },
  {
    text: "等我们老了，就搬去{0}，养{1}，每天下午{2}。",
    asks: ["一个地方", "一种宠物", "一件事"],
  },
  {
    text: "我爱你，比{0}还多，比{1}还久，比{2}还甜。",
    asks: ["一个很大的东西", "一段时间", "一种零食"],
  },
  {
    text: "我们的旅行守则是，先去{0}，带上{1}，迷路时就{2}。",
    asks: ["一个地方", "一种食物", "一个动作"],
  },
  {
    text: "如果能把今天装进{0}，我会等到{1}，再和你一起{2}。",
    asks: ["一种东西", "一段时间", "一件事"],
  },
  {
    text: "我在{0}开了一间店，专卖{1}，暗号是「{2}」。",
    asks: ["一个地方", "一种零食", "一句口头禅"],
  },
  {
    text: "假如明早我们变成了{0}，就去{1}，比赛谁先学会{2}。",
    asks: ["一种动物", "一个地方", "一个动作"],
  },
];
interface ML extends MiniState {
  scene: number;
  pending: string[];
  lastFilled: string;
  round: number;
  order: number[];
  done: number;
  answers: string[];
  stories: string[];
}
const ML_N = 4;
const mlDuet = (s: ML) => s.answers.length < s.done;
const mlAsker = (s: ML) => ((s.done + s.answers.length) % 2) as Seat;
export const madlibs: MiniDef<ML> = {
  id: "m-madlibs",
  init(seed) {
    const s: ML = {
      r: seed,
      scene: 0,
      round: 0,
      pending: [],
      lastFilled: "",
      order: [],
      done: 0,
      answers: [],
      stories: [],
    };
    s.order = shuffle(s, [...TEMPLATES.keys()]).slice(0, ML_N);
    return s;
  },
  view(s, seat) {
    const over = s.done >= ML_N,
      t = TEMPLATES[s.order[s.done]],
      drafting = s.pending.length > 0,
      can = !over && (drafting ? other(mlAsker(s)) : mlAsker(s)) === seat;
    return {
      social: {
        kind: "madlibs",
        scene: s.scene,
        done: s.done,
        filled: s.answers.length,
        duet: mlDuet(s),
        pending: can ? s.pending.slice() : [],
      } satisfies ChatTable,
      round: s.round,
      status: over
        ? "情话都写好了"
        : drafting
          ? can
            ? "从 TA 写的两个词里挑一个"
            : "等 TA 从两个词里挑一个"
          : can
            ? `填一个：${t.asks[s.answers.length]}（先别想句子是什么）`
            : "TA 在填空",
      turn: over ? null : drafting ? other(mlAsker(s)) : mlAsker(s),
      blocks: [
        ...(can
          ? drafting
            ? [
                {
                  b: "choices" as const,
                  cmd: "pick",
                  items: s.pending.map((t, v) => ({ t, v })),
                },
              ]
            : [
                {
                  b: "input" as const,
                  cmd: "fill",
                  hint: t.asks[s.answers.length],
                  max: 10,
                },
              ]
          : []),
        {
          b: "log",
          title: "你们拼出来的情话",
          lines: s.stories.slice().reverse(),
        },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done >= ML_N) bad();
    const scene = idx(p?.scene ?? 0, 4),
      ending = idx(p?.ending ?? 0, 4);
    if (
      (scene && (s.answers.length > 0 || s.pending.length)) ||
      (ending && s.answers.length !== 2)
    )
      bad();
    if (s.pending.length) {
      if (cmd !== "pick" || seat === mlAsker(s)) bad();
      s.answers.push(s.pending[idx(p?.v, 2)]);
      s.pending = [];
    } else {
      if (cmd !== "fill" || seat !== mlAsker(s)) bad("NOT_YOUR_TURN");
      const text = words(p?.text, 10);
      if (mlDuet(s)) {
        const alt = words(p?.alt, 10);
        if (!bare(text) || !bare(alt) || bare(text) === bare(alt)) bad();
        if (!s.answers.length) s.scene = scene;
        s.pending = [text, alt];
        s.lastFilled = "";
        s.round++;
        return;
      }
      if (!s.answers.length) s.scene = scene;
      s.answers.push(text);
    }
    s.round++;
    s.lastFilled = s.answers.at(-1)!;
    const t = TEMPLATES[s.order[s.done]];
    if (s.answers.length === t.asks.length) {
      s.stories.push(
        [
          "",
          "末班车开走前，我拉住你的手。",
          "在月球的第一夜，我小声告诉你。",
          "十年后你翻到了一张旧字条。",
        ][s.scene] +
          t.text.replace(/\{(\d)\}/g, (_, n) => s.answers[Number(n)]) +
          [
            "",
            "你点点头，把票藏进了口袋。",
            "窗外刚好落下一颗流星。",
            "我们笑到忘了关灯。",
          ][ending],
      );
      s.scene = 0;
      s.answers = [];
      s.done++;
    }
  },
  end: (s) =>
    s.done >= ML_N
      ? together("情话填空", "拼出了四句情话", s.stories.slice(-2), {
          lines: ML_N,
        })
      : null,
  bot: (s, seat) =>
    s.done >= ML_N
      ? null
      : s.pending.length
        ? seat === mlAsker(s)
          ? null
          : ["pick", { v: 0 }]
        : seat !== mlAsker(s)
          ? null
          : [
              "fill",
              {
                text: pick(s, ["小猪", "月亮", "跳舞", "公园", "棉花糖"]),
                alt: "苹果",
              },
            ],
};

// ---------- 表情猜句 ----------
const EMOJI_Q = [
  "一见钟情",
  "画蛇添足",
  "守株待兔",
  "对牛弹琴",
  "泰坦尼克号",
  "小红帽",
  "白雪公主",
  "西游记",
  "冰雪奇缘",
  "狮子王",
  "海底总动员",
  "望梅止渴",
  "井底之蛙",
  "猴年马月",
  "鸡飞狗跳",
  "七上八下",
  "一石二鸟",
  "鸦雀无声",
  "指鹿为马",
  "杯弓蛇影",
  "水滴石穿",
  "虎头蛇尾",
  "鱼跃龙门",
  "一箭双雕",
];
interface EM extends MiniState {
  used: boolean[];
  tiles: string[];
  request: boolean;
  extra: string;
  round: number;
  order: number[];
  done: number;
  clue: string | null;
  tries: number;
  score: [number, number];
  log: string[];
}
const EM_N = 6,
  EM_TRIES = 3;
const emLimit = (s: EM) => (s.request ? 2 : 5 - Math.floor(s.done / 2));
const emTeller = (s: EM) => (s.done % 2) as Seat;
// Keycap emoji such as 7️⃣ are pictures; letters in any width or script are not.
const hasWords = (t: string) =>
  /[\p{Letter}\p{Number}]/u.test(t.replace(/[0-9#*]\ufe0f?\u20e3/g, ""));
export const emojiguess: MiniDef<EM> = {
  id: "m-emojiguess",
  init(seed) {
    const s: EM = {
      r: seed,
      used: [false, false],
      tiles: [],
      round: 0,
      request: false,
      extra: "",
      order: [],
      done: 0,
      clue: null,
      tries: 0,
      score: [0, 0],
      log: [],
    };
    s.order = shuffle(s, [...EMOJI_Q.keys()]).slice(0, EM_N);
    return s;
  },
  view(s, seat) {
    const over = s.done >= EM_N,
      teller = emTeller(s),
      me = seat === teller,
      answer = EMOJI_Q[s.order[s.done]];
    return {
      social: {
        kind: "emojiguess",
        maySpell: !me && !over && s.tries > 0 && !s.used[seat] && !s.request,
        tiles: me ? [] : s.tiles.slice(),
        n: s.done,
        tries: s.tries,
        request: s.request,
        extra: s.extra,
        limit: emLimit(s),
        canAsk: !me && s.tries > 0 && !s.request && !s.extra,
        hint:
          !over && s.tries
            ? answer.length +
              " 个字" +
              (s.tries > 1
                ? s.order[s.done] >= 4 && s.order[s.done] <= 10
                  ? " · 影视或故事"
                  : " · 成语"
                : "")
            : "",
      } satisfies ChatTable,
      round: s.round,
      status: over
        ? "六题都猜完了"
        : s.request
          ? me
            ? `再用两枚以内的表情解释「${answer}」`
            : "等 TA 补两枚表情"
          : me
            ? s.clue === null
              ? `只用表情符号让 TA 猜出「${answer}」`
              : "等 TA 猜"
            : s.clue === null
              ? "TA 在找表情"
              : `猜猜是什么（还能猜 ${EM_TRIES - s.tries} 次）`,
      turn: over ? null : s.clue === null || s.request ? teller : other(teller),
      score: s.score,
      scoreLabel: "猜中的题",
      blocks: [
        ...(over
          ? []
          : s.clue !== null
            ? [{ b: "text" as const, text: s.clue, size: "big" as const }]
            : []),
        ...(!over && me && (s.clue === null || s.request)
          ? [
              {
                b: "input" as const,
                cmd: "clue",
                hint: "只能用表情，不能写字",
                max: 24,
              },
            ]
          : []),
        ...(!over && !me && !s.request && s.clue !== null
          ? [
              {
                b: "input" as const,
                cmd: "guess",
                hint: "成语、电影或故事名",
                max: 12,
              },
            ]
          : []),
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done >= EM_N) bad();
    const teller = emTeller(s),
      answer = EMOJI_Q[s.order[s.done]];
    if (cmd === "spell") {
      if (
        seat === teller ||
        s.request ||
        s.clue === null ||
        !s.tries ||
        s.used[seat]
      )
        bad();
      const extras = shuffle(
        s,
        [...new Set(EMOJI_Q.join(""))].filter((c) => !answer.includes(c)),
      ).slice(0, 12 - answer.length);
      s.tiles = shuffle(s, [...answer, ...extras]);
      s.used[seat] = true;
    } else if (cmd === "clue") {
      if (seat !== teller) bad("NOT_YOUR_TURN");
      const t = words(p?.text, 24);
      if (
        (s.clue !== null && !s.request) ||
        hasWords(t) ||
        [...new Intl.Segmenter().segment(t)].length > emLimit(s) ||
        !/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(t)
      )
        bad();
      if (s.request) {
        if (s.clue === t) bad();
        s.extra = t;
        s.request = false;
      } else s.clue = t;
    } else if (cmd === "guess") {
      if (seat === teller) bad("NOT_YOUR_TURN");
      if (s.clue === null || s.request) bad();
      const t = bare(words(p?.text, 14));
      if (!t) bad();
      s.tries++;
      const hit = t === answer;
      if (hit) s.score[seat]++;
      if (hit || s.tries >= EM_TRIES) {
        s.log.push(`${s.clue} = ${answer}${hit ? "，猜中了" : "，没猜出来"}`);
        s.done++;
        s.clue = null;
        s.extra = "";
        s.tiles = [];
        s.tries = 0;
      }
    } else if (
      cmd === "request" &&
      seat !== teller &&
      s.clue !== null &&
      s.tries > 0 &&
      !s.extra &&
      !s.request
    ) {
      s.request = true;
    } else bad();
    s.round++;
  },
  end: (s) =>
    s.done >= EM_N ? winner("表情猜句", lead(s.score), s.score) : null,
  bot(s, seat) {
    if (s.done >= EM_N) return null;
    const teller = emTeller(s);
    if (seat === teller)
      return s.request
        ? ["clue", { text: "🌷" }]
        : s.clue === null
          ? ["clue", { text: "❤️👀✨" }]
          : null;
    if (s.clue === null || s.request) return null;
    return [
      "guess",
      { text: rand(s) < 0.4 ? EMOJI_Q[s.order[s.done]] : "不知道" },
    ];
  },
};
