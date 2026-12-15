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
const lead = (score: number[]) => (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1) as Seat | null;
const waitLine = (mine: unknown, theirs: unknown) =>
  mine !== null && theirs === null ? "等 TA 选好" : null;
const chars = (t: string) => [...t];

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
];
interface PR extends MiniState {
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
    const s: PR = { r: seed, round: 0, order: [], picks: [null, null], score: [0, 0], log: [] };
    s.order = shuffle(s, [...WYR.keys()]).slice(0, PR_N);
    return s;
  },
  view(s, seat) {
    const over = s.round >= PR_N,
      q = WYR[s.order[s.round]],
      mine = s.picks[seat];
    return {
      status: over ? "八题都猜完了" : waitLine(mine, s.picks[other(seat)]) || "先选你自己的，再猜 TA 会选哪个",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "猜中 TA 的次数",
      blocks: [
        ...(over
          ? []
          : [
              { b: "text" as const, text: `${q[0]} 还是 ${q[1]}？`, size: "big" as const },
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
    s.picks[seat] = [v >> 1, v & 1];
    if (!s.picks[0] || !s.picks[1]) return;
    const [a, b] = s.picks,
      q = WYR[s.order[s.round]];
    if (a[1] === b[0]) s.score[0]++;
    if (b[1] === a[0]) s.score[1]++;
    s.log.push(`${q[0]}/${q[1]}：玩家 1 选${q[a[0]]}${a[1] === b[0] ? "，被猜中" : ""}；玩家 2 选${q[b[0]]}${b[1] === a[0] ? "，被猜中" : ""}`);
    s.picks = [null, null];
    s.round++;
  },
  end: (s) => (s.round >= PR_N ? winner("二选一预测", lead(s.score), s.score, ["谁更懂对方，一目了然"]) : null),
  bot: (s, seat) => (s.round >= PR_N || s.picks[seat] !== null ? null : ["pick", { v: Math.floor(rand(s) * 4) }]),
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
];
interface NV extends MiniState {
  round: number;
  order: number[];
  picks: [boolean | null, boolean | null];
  both: number;
  log: string[];
}
const NV_N = 10;
export const never: MiniDef<NV> = {
  id: "m-never",
  init(seed) {
    const s: NV = { r: seed, round: 0, order: [], picks: [null, null], both: 0, log: [] };
    s.order = shuffle(s, [...NEVER.keys()]).slice(0, NV_N);
    return s;
  },
  view(s, seat) {
    const over = s.round >= NV_N;
    return {
      status: over ? "十句都说完了" : waitLine(s.picks[seat], s.picks[other(seat)]) || "老实说，你做过吗？",
      turn: null,
      round: s.round,
      blocks: [
        ...(over
          ? []
          : [
              { b: "text" as const, text: NEVER[s.order[s.round]], size: "big" as const },
              {
                b: "buttons" as const,
                items: [
                  { t: "我做过 🙋", cmd: "say", p: { v: 1 }, on: s.picks[seat] === null },
                  { t: "真没有 🙅", cmd: "say", p: { v: 0 }, on: s.picks[seat] === null },
                ],
              },
            ]),
        { b: "log", title: "翻开的答案（聊聊背后的故事吧）", lines: s.log.slice(-5).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "say" || s.round >= NV_N || s.picks[seat] !== null) bad();
    s.picks[seat] = idx(p?.v, 2) === 1;
    if (s.picks[0] === null || s.picks[1] === null) return;
    const [a, b] = s.picks,
      line = NEVER[s.order[s.round]].replace("我从来没有", "");
    if (a && b) s.both++;
    s.log.push(`${line}：${a && b ? "你们都做过" : a ? "只有玩家 1 做过" : b ? "只有玩家 2 做过" : "你们都没有"}`);
    s.picks = [null, null];
    s.round++;
  },
  end: (s) =>
    s.round >= NV_N
      ? together("我从来没有", `一起做过的 ${s.both} 件`, ["没做过的，可以列进下次约会"], { both: s.both })
      : null,
  bot: (s, seat) => (s.round >= NV_N || s.picks[seat] !== null ? null : ["say", { v: rand(s) < 0.5 ? 1 : 0 }]),
};

// ---------- 夸夸接力 ----------
const PRAISE = ["笑起来", "做饭", "穿搭", "声音", "脾气", "眼睛", "手", "认真的时候", "睡相", "说晚安", "照顾人", "生气的时候", "唱歌", "记性", "品味", "幽默"];
interface CP extends MiniState {
  topics: number[];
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
    const s: CP = { r: seed, topics: [], turn: (seed % 2) as Seat, line: null, hearts: [0, 0], done: 0, log: [] };
    s.topics = shuffle(s, [...PRAISE.keys()]).slice(0, CP_N);
    return s;
  },
  view(s, seat) {
    const over = s.done >= CP_N,
      topic = PRAISE[s.topics[s.done]],
      writer = s.turn === seat;
    return {
      status: over
        ? "夸完了"
        : s.line === null
          ? writer
            ? `用「${topic}」夸夸 TA，要带上这个词`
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
              ? [{ b: "input" as const, cmd: "say", hint: `关于「${topic}」的一句夸奖`, max: 40 }]
              : []
            : [
                { b: "text" as const, text: `“${s.line}”`, size: "big" as const },
                ...(!writer
                  ? [{ b: "choices" as const, cmd: "rate", items: [1, 2, 3].map((v) => ({ t: "❤️".repeat(v), v })) }]
                  : []),
              ]),
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done >= CP_N) bad();
    if (cmd === "say") {
      if (seat !== s.turn) bad("NOT_YOUR_TURN");
      if (s.line !== null) bad();
      const t = words(p?.text, 40);
      if (!t.includes(PRAISE[s.topics[s.done]])) bad();
      s.line = t;
    } else if (cmd === "rate") {
      if (seat === s.turn) bad("NOT_YOUR_TURN");
      if (s.line === null) bad();
      const v = idx(p?.v, 4);
      if (v < 1) bad();
      s.hearts[s.turn] += v;
      s.log.push(`${who(s.turn)}：“${s.line}” ${"❤️".repeat(v)}`);
      s.line = null;
      s.done++;
      s.turn = other(s.turn);
    } else bad();
  },
  end: (s) =>
    s.done >= CP_N ? together("夸夸接力", `一共 ${s.hearts[0] + s.hearts[1]} 颗心`, s.log.slice(-2), { hearts: s.hearts[0] + s.hearts[1] }) : null,
  bot(s, seat) {
    if (s.done >= CP_N) return null;
    if (s.line === null) return seat === s.turn ? ["say", { text: `你${PRAISE[s.topics[s.done]]}真好` }] : null;
    return seat !== s.turn ? ["rate", { v: 1 + Math.floor(rand(s) * 3) }] : null;
  },
};

// ---------- 词语接龙 ----------
const STARTS = ["开心", "月亮", "春天", "咖啡", "电影", "旅行", "星星", "蛋糕", "大海", "音乐"];
interface WC extends MiniState {
  chain: string[];
  by: number[]; // who said each word, -1 for the starting word
  turn: Seat;
  loser: Seat | null;
  vetoes: [number, number];
  /** Index of the last word someone answered; it can't be vetoed any more. */
  acc: number;
}
const WC_MAX = 30,
  WC_VETOES = 3;
const wcLast = (s: WC) => chars(s.chain[s.chain.length - 1]).pop()!;
const wcOver = (s: WC) => s.loser !== null || s.chain.length > WC_MAX;
export const wordchain: MiniDef<WC> = {
  id: "m-wordchain",
  init(seed) {
    const s: WC = { r: seed, chain: [], by: [-1], turn: (seed % 2) as Seat, loser: null, vetoes: [WC_VETOES, WC_VETOES], acc: 0 };
    s.chain = [pick(s, STARTS)];
    return s;
  },
  view(s, seat) {
    const over = wcOver(s),
      can = !over && s.turn === seat,
      canVeto = can && s.chain.length - 1 > s.acc && s.vetoes[seat] > 0;
    return {
      status: over
        ? "接龙结束"
        : can
          ? `接一个以「${wcLast(s)}」开头的词（两到六个字）`
          : `等 TA 接「${wcLast(s)}」`,
      turn: over ? null : s.turn,
      score: [0, 1].map((q) => s.by.filter((x) => x === q).length) as [number, number],
      scoreLabel: `接了几个（最多 ${WC_MAX} 个）`,
      blocks: [
        { b: "text", text: s.chain.slice(-6).join(" → "), size: "big" },
        ...(can
          ? [
              { b: "input" as const, cmd: "say", hint: `「${wcLast(s)}」开头的词`, max: 8 },
              {
                b: "buttons" as const,
                items: [
                  { t: `上一个不算词（还能喊 ${s.vetoes[seat]} 次）`, cmd: "veto", on: canVeto },
                  { t: "接不上了，认输", cmd: "give" },
                ],
              },
            ]
          : []),
        { b: "text", text: "不能重复用过的词。觉得 TA 编了个词，可以喊「不算」，TA 就得换一个", size: "small" },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (wcOver(s)) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    if (cmd === "veto") {
      // The player about to answer may reject the word just said; its
      // author has to try another.
      if (s.chain.length - 1 <= s.acc || s.vetoes[seat] <= 0) bad();
      s.vetoes[seat]--;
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
    if (!/^[一-鿿]{2,6}$/.test(t) || chars(t)[0] !== wcLast(s) || s.chain.includes(t)) bad();
    s.acc = s.chain.length - 1;
    s.chain.push(t);
    s.by.push(seat);
    s.turn = other(seat);
  },
  end(s) {
    if (!wcOver(s)) return null;
    const n = s.chain.length - 1;
    return s.loser === null
      ? together("词语接龙", `一口气接了 ${n} 个`, [s.chain.slice(-4).join(" → ")], { words: n })
      : winner("词语接龙", other(s.loser), null, [`接了 ${n} 个词`, s.chain.slice(-3).join(" → ")]);
  },
  bot(s, seat) {
    if (wcOver(s) || seat !== s.turn) return null;
    const roll = rand(s);
    if (roll < 0.03) return ["give", {}];
    if (roll < 0.08 && s.chain.length > 1 && s.vetoes[seat] > 0) return ["veto", {}];
    const tail = ["天", "心", "光", "花", "风", "雨", "子", "家", "乐", "人"];
    return ["say", { text: wcLast(s) + pick(s, tail) + String.fromCharCode(0x4e00 + Math.floor(rand(s) * 200)) }];
  },
};

// ---------- 禁词描述 ----------
const TABOO: [string, string][] = [
  ["电影院", "影票看"],
  ["冰淇淋", "冷甜雪"],
  ["生日蛋糕", "蜡烛岁"],
  ["摩天轮", "转高圈"],
  ["火锅", "辣涮锅"],
  ["企鹅", "南极鸟"],
  ["圣诞节", "老树礼"],
  ["奶茶", "珍珠杯"],
  ["长颈鹿", "脖子高"],
  ["烟花", "放天亮"],
  ["月饼", "中秋圆"],
  ["空调", "冷热风"],
  ["婚礼", "戒指新"],
  ["彩虹", "七雨色"],
  ["雪人", "冬堆白"],
  ["钢琴", "琴键弹"],
];
interface TB extends MiniState {
  order: number[];
  done: number;
  clues: string[];
  guesses: string[];
  score: [number, number];
  log: string[];
}
const TB_N = 6,
  TB_TRIES = 3;
const tbDescriber = (s: TB) => (s.done % 2) as Seat;
const tbBanned = (s: TB) => {
  const [word, extra] = TABOO[s.order[s.done]];
  return [...new Set([...chars(word), ...chars(extra)])];
};
function tbNext(s: TB, hit: boolean) {
  const word = TABOO[s.order[s.done]][0],
    d = tbDescriber(s);
  if (hit) {
    const pts = TB_TRIES + 1 - s.clues.length;
    s.score[d] += pts;
    s.score[other(d)] += pts;
  }
  s.log.push(`${word}：${hit ? `第 ${s.clues.length} 条提示就猜中了` : "没猜出来"}`);
  s.done++;
  s.clues = [];
  s.guesses = [];
}
export const taboo: MiniDef<TB> = {
  id: "m-taboo",
  init(seed) {
    const s: TB = { r: seed, order: [], done: 0, clues: [], guesses: [], score: [0, 0], log: [] };
    s.order = shuffle(s, [...TABOO.keys()]).slice(0, TB_N);
    return s;
  },
  view(s, seat) {
    const over = s.done >= TB_N,
      d = tbDescriber(s),
      me = seat === d,
      cluing = s.clues.length === s.guesses.length;
    const blocks: Block[] = [];
    if (!over) {
      if (me) {
        blocks.push({ b: "text", text: `要让 TA 猜：${TABOO[s.order[s.done]][0]}`, size: "big" });
        blocks.push({ b: "text", text: `这些字不能用：${tbBanned(s).join(" ")}`, size: "small" });
      }
      blocks.push({ b: "log", title: "提示和猜测", lines: s.clues.map((c, i) => `💬 ${c}${s.guesses[i] ? `  🤔 ${s.guesses[i]}` : ""}`) });
      if (me && cluing) blocks.push({ b: "input", cmd: "clue", hint: "写一句提示", max: 30 });
      if (!me && !cluing) blocks.push({ b: "input", cmd: "guess", hint: "你猜是什么？", max: 10 });
    }
    blocks.push({ b: "log", title: "前几题", lines: s.log.slice(-3).reverse() });
    return {
      status: over
        ? "六个词都描述完了"
        : me
          ? cluing
            ? `给第 ${s.clues.length + 1} 条提示（最多 ${TB_TRIES} 条）`
            : "等 TA 猜"
          : cluing
            ? "等 TA 写提示"
            : "猜猜看",
      turn: over ? null : cluing ? d : other(d),
      score: s.score,
      scoreLabel: "两人一起的得分",
      blocks,
    };
  },
  act(s, seat, cmd, p) {
    if (s.done >= TB_N) bad();
    const d = tbDescriber(s),
      cluing = s.clues.length === s.guesses.length;
    if (cmd === "clue") {
      if (seat !== d || !cluing) bad(seat !== d ? "NOT_YOUR_TURN" : "INVALID");
      const t = words(p?.text, 30);
      if (tbBanned(s).some((ch) => t.includes(ch))) bad();
      s.clues.push(t);
    } else if (cmd === "guess") {
      if (seat === d || cluing) bad(seat === d ? "NOT_YOUR_TURN" : "INVALID");
      const t = bare(words(p?.text, 12));
      if (!t) bad();
      s.guesses.push(t);
      const hit = t === TABOO[s.order[s.done]][0];
      if (hit || s.clues.length >= TB_TRIES) tbNext(s, hit);
    } else bad();
  },
  end: (s) =>
    s.done >= TB_N ? together("禁词描述", `一起拿了 ${s.score[0]} 分`, s.log.slice(-3), { score: s.score[0] }) : null,
  bot(s, seat) {
    if (s.done >= TB_N) return null;
    const d = tbDescriber(s),
      cluing = s.clues.length === s.guesses.length;
    if (seat === d && cluing) return ["clue", { text: "嗯嗯嗯" }];
    if (seat !== d && !cluing) return ["guess", { text: rand(s) < 0.5 ? TABOO[s.order[s.done]][0] : "不知道" }];
    return null;
  },
};

// ---------- 故事接龙 ----------
const KEYWORDS = ["猫", "雨", "钥匙", "火车", "月亮", "蛋糕", "秘密", "海", "雪", "信", "伞", "气球", "小狗", "灯", "地图", "糖", "星星", "花", "镜子", "帽子"];
interface ST extends MiniState {
  words: number[];
  lines: string[];
  turn: Seat;
}
const ST_N = 8;
export const story: MiniDef<ST> = {
  id: "m-story",
  init(seed) {
    const s: ST = { r: seed, words: [], lines: [], turn: (seed % 2) as Seat };
    s.words = shuffle(s, [...KEYWORDS.keys()]).slice(0, ST_N);
    return s;
  },
  view(s, seat) {
    const over = s.lines.length >= ST_N,
      can = !over && s.turn === seat,
      key = KEYWORDS[s.words[s.lines.length]];
    return {
      status: over ? "故事写完了" : can ? `写下一句，里面要有「${key}」` : `TA 正在用「${key}」写下一句`,
      turn: over ? null : s.turn,
      blocks: [
        { b: "log", title: over ? "你们的故事" : `故事（${s.lines.length}/${ST_N} 句）`, lines: s.lines },
        ...(can ? [{ b: "input" as const, cmd: "write", hint: `带「${key}」的一句话`, max: 40 }] : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "write" || s.lines.length >= ST_N) bad();
    if (seat !== s.turn) bad("NOT_YOUR_TURN");
    const t = words(p?.text, 40);
    if (!t.includes(KEYWORDS[s.words[s.lines.length]])) bad();
    s.lines.push(t);
    s.turn = other(seat);
  },
  end: (s) =>
    s.lines.length >= ST_N ? together("故事接龙", "写完了一个故事", [s.lines[0], s.lines[s.lines.length - 1]], { lines: ST_N }) : null,
  bot: (s, seat) =>
    s.lines.length >= ST_N || seat !== s.turn ? null : ["write", { text: `然后${KEYWORDS[s.words[s.lines.length]]}出现了` }],
};

// ---------- 二十个问题 ----------
const THINGS = ["🐱 猫", "🐘 大象", "🍉 西瓜", "🚲 自行车", "📱 手机", "🌙 月亮", "🍕 披萨", "🎸 吉他", "🌂 雨伞", "🧸 小熊", "🚀 火箭", "🌵 仙人掌", "🐟 鱼", "⏰ 闹钟", "🍦 冰淇淋", "📚 书"];
interface TQ extends MiniState {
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
  s.q = null;
  s.asked = 0;
  s.wrong = [];
}
export const twentyq: MiniDef<TQ> = {
  id: "m-twentyq",
  init(seed) {
    const s: TQ = { r: seed, board: [], secret: [null, null], part: 0, q: null, asked: 0, wrong: [], log: [], cost: [0, 0] };
    s.board = shuffle(s, [...THINGS.keys()]).slice(0, 12);
    return s;
  },
  view(s, seat) {
    if (tqOver(s))
      return { status: "两轮都猜完了", turn: null, score: s.cost, scoreLabel: "用掉的问题（少的赢）", blocks: [{ b: "log", lines: s.log.slice(-6).reverse() }] };
    const asker = tqAsker(s),
      keeper = other(asker),
      secret = s.secret[keeper],
      me = seat === asker;
    const blocks: Block[] = [];
    const grid = (cmd: string, on: (k: number) => boolean): Block => ({
      b: "grid",
      cols: 4,
      cmd,
      cells: s.board.map((k): Cell => ({
        t: THINGS[k],
        k: "w",
        ...(s.wrong.includes(k) ? { dim: 1 as const } : {}),
        ...(!me && secret === k ? { hl: 1 as const } : {}),
        ...(on(k) ? { on: 1 as const } : {}),
      })),
    });
    if (secret === null) {
      blocks.push(grid("secret", () => !me));
    } else {
      blocks.push(grid("guess", (k) => me && s.q === null && !s.wrong.includes(k)));
      if (s.q !== null)
        blocks.push({ b: "text", text: `TA 问：${s.q}`, size: "big" });
      if (me && s.q === null && s.asked < TQ_MAX) blocks.push({ b: "input", cmd: "ask", hint: "问一个能用是或不是回答的问题", max: 30 });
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
      if (s.wrong.includes(k)) bad();
      if (k === secret) {
        s.log.push(`${who(asker)}猜中了 ${THINGS[k]}，用了 ${s.asked} 个问题`);
        tqFinish(s, s.asked + s.wrong.length);
      } else {
        s.wrong.push(k);
        if (s.wrong.length >= 3) {
          s.log.push(`${who(asker)}猜错三次，答案是 ${THINGS[secret as number]}`);
          tqFinish(s, TQ_MAX + 3);
        }
      }
    } else bad();
  },
  end: (s) =>
    tqOver(s) ? winner("二十个问题", s.cost[0] === s.cost[1] ? null : s.cost[0] < s.cost[1] ? 0 : 1, s.cost, ["猜错一次也算用掉一个问题"]) : null,
  bot(s, seat) {
    if (tqOver(s)) return null;
    const asker = tqAsker(s),
      keeper = other(asker),
      secret = s.secret[keeper];
    if (secret === null) return seat === keeper ? ["secret", { i: Math.floor(rand(s) * s.board.length) }] : null;
    if (seat === keeper) return s.q !== null ? ["answer", { v: Math.floor(rand(s) * 3) }] : null;
    if (s.q !== null) return null;
    if (s.asked < TQ_MAX && rand(s) < 0.5) return ["ask", { text: "它会动吗" }];
    const left = s.board.map((k, i) => (s.wrong.includes(k) ? -1 : i)).filter((i) => i >= 0);
    return ["guess", { i: pick(s, left) }];
  },
};

// ---------- 情话填空 ----------
const TEMPLATES: { text: string; asks: string[] }[] = [
  { text: "今天我想带你去{0}，一起{1}，然后送你一只{2}。", asks: ["一个地方", "一件事", "一种动物"] },
  { text: "你就像{0}一样{1}，让我忍不住想{2}。", asks: ["一种食物", "一个形容词", "一个动作"] },
  { text: "如果你是{0}，那我愿意当{1}，每天陪你{2}。", asks: ["一种东西", "另一种东西", "一个动作"] },
  { text: "第一次见到你，我的心跳得像{0}，脑子里全是{1}，嘴里只会说「{2}」。", asks: ["一种乐器", "一种食物", "一句口头禅"] },
  { text: "等我们老了，就搬去{0}，养{1}，每天下午{2}。", asks: ["一个地方", "一种宠物", "一件事"] },
  { text: "我爱你，比{0}还多，比{1}还久，比{2}还甜。", asks: ["一个很大的东西", "一段时间", "一种零食"] },
];
interface ML extends MiniState {
  order: number[];
  done: number;
  answers: string[];
  stories: string[];
}
const ML_N = 4;
const mlAsker = (s: ML) => ((s.done + s.answers.length) % 2) as Seat;
export const madlibs: MiniDef<ML> = {
  id: "m-madlibs",
  init(seed) {
    const s: ML = { r: seed, order: [], done: 0, answers: [], stories: [] };
    s.order = shuffle(s, [...TEMPLATES.keys()]).slice(0, ML_N);
    return s;
  },
  view(s, seat) {
    const over = s.done >= ML_N,
      t = TEMPLATES[s.order[s.done]],
      can = !over && mlAsker(s) === seat;
    return {
      status: over ? "情话都写好了" : can ? `填一个：${t.asks[s.answers.length]}（先别想句子是什么）` : "TA 在填空",
      turn: over ? null : mlAsker(s),
      blocks: [
        ...(can ? [{ b: "input" as const, cmd: "fill", hint: t.asks[s.answers.length], max: 10 }] : []),
        { b: "log", title: "你们拼出来的情话", lines: s.stories.slice().reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (cmd !== "fill" || s.done >= ML_N) bad();
    if (seat !== mlAsker(s)) bad("NOT_YOUR_TURN");
    s.answers.push(words(p?.text, 10));
    const t = TEMPLATES[s.order[s.done]];
    if (s.answers.length === t.asks.length) {
      s.stories.push(t.text.replace(/\{(\d)\}/g, (_, n) => s.answers[Number(n)]));
      s.answers = [];
      s.done++;
    }
  },
  end: (s) => (s.done >= ML_N ? together("情话填空", "拼出了四句情话", s.stories.slice(0, 2), { lines: ML_N }) : null),
  bot: (s, seat) =>
    s.done >= ML_N || seat !== mlAsker(s) ? null : ["fill", { text: pick(s, ["小猪", "月亮", "跳舞", "公园", "棉花糖"]) }],
};

// ---------- 表情猜句 ----------
const EMOJI_Q = ["一见钟情", "画蛇添足", "守株待兔", "对牛弹琴", "泰坦尼克号", "小红帽", "白雪公主", "西游记", "冰雪奇缘", "狮子王", "海底总动员", "望梅止渴", "井底之蛙", "猴年马月", "鸡飞狗跳", "七上八下"];
interface EM extends MiniState {
  order: number[];
  done: number;
  clue: string | null;
  tries: number;
  score: [number, number];
  log: string[];
}
const EM_N = 6,
  EM_TRIES = 3;
const emTeller = (s: EM) => (s.done % 2) as Seat;
// Keycap emoji such as 7️⃣ are pictures; letters in any width or script are not.
const hasWords = (t: string) =>
  /[一-鿿A-Za-z0-9Ａ-Ｚａ-ｚ\u3040-\u30ff\u3100-\u312f]/.test(t.replace(/[0-9#*]\ufe0f?\u20e3/g, ""));
export const emojiguess: MiniDef<EM> = {
  id: "m-emojiguess",
  init(seed) {
    const s: EM = { r: seed, order: [], done: 0, clue: null, tries: 0, score: [0, 0], log: [] };
    s.order = shuffle(s, [...EMOJI_Q.keys()]).slice(0, EM_N);
    return s;
  },
  view(s, seat) {
    const over = s.done >= EM_N,
      teller = emTeller(s),
      me = seat === teller,
      answer = EMOJI_Q[s.order[s.done]];
    return {
      status: over
        ? "六题都猜完了"
        : me
          ? s.clue === null
            ? `只用表情符号让 TA 猜出「${answer}」`
            : "等 TA 猜"
          : s.clue === null
            ? "TA 在找表情"
            : `猜猜是什么（还能猜 ${EM_TRIES - s.tries} 次）`,
      turn: over ? null : s.clue === null ? teller : other(teller),
      score: s.score,
      scoreLabel: "猜中的题",
      blocks: [
        ...(over ? [] : s.clue !== null ? [{ b: "text" as const, text: s.clue, size: "big" as const }] : []),
        ...(!over && me && s.clue === null ? [{ b: "input" as const, cmd: "clue", hint: "只能用表情，不能写字", max: 24 }] : []),
        ...(!over && !me && s.clue !== null ? [{ b: "input" as const, cmd: "guess", hint: "成语、电影或故事名", max: 12 }] : []),
        { b: "log", lines: s.log.slice(-4).reverse() },
      ],
    };
  },
  act(s, seat, cmd, p) {
    if (s.done >= EM_N) bad();
    const teller = emTeller(s),
      answer = EMOJI_Q[s.order[s.done]];
    if (cmd === "clue") {
      if (seat !== teller) bad("NOT_YOUR_TURN");
      const t = words(p?.text, 24);
      if (s.clue !== null || hasWords(t)) bad();
      s.clue = t;
    } else if (cmd === "guess") {
      if (seat === teller) bad("NOT_YOUR_TURN");
      if (s.clue === null) bad();
      const t = bare(words(p?.text, 14));
      if (!t) bad();
      s.tries++;
      const hit = t === answer;
      if (hit) s.score[seat]++;
      if (hit || s.tries >= EM_TRIES) {
        s.log.push(`${s.clue} = ${answer}${hit ? "，猜中了" : "，没猜出来"}`);
        s.done++;
        s.clue = null;
        s.tries = 0;
      }
    } else bad();
  },
  end: (s) => (s.done >= EM_N ? winner("表情猜句", lead(s.score), s.score) : null),
  bot(s, seat) {
    if (s.done >= EM_N) return null;
    const teller = emTeller(s);
    if (seat === teller) return s.clue === null ? ["clue", { text: "❤️👀✨" }] : null;
    if (s.clue === null) return null;
    return ["guess", { text: rand(s) < 0.4 ? EMOJI_Q[s.order[s.done]] : "不知道" }];
  },
};
