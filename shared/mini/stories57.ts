import {
  bad,
  bare,
  idx,
  other,
  shuffle,
  together,
  winner,
  words,
  type MiniDef,
  type MiniState,
  type MiniView,
  type Block,
} from "./kit";
import type { Seat } from "../protocol";

// Only the visible part of the board crosses the wire. Never spread a state that contains hidden picks.
const controls = (...commands: string[]): Block[] => [
  { b: "buttons", items: commands.map((cmd) => ({ cmd, t: cmd })) },
];
const scoreWinner = (score: [number, number]) =>
  score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
const select = (n: unknown, max: number) =>
  typeof n === "number" ? idx(n, max) : bad();
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const live = (s: { round: number }, p: any) => {
  if (s.round !== p?.r) bad("STALE");
};
const mintext = (v: unknown, max: number, min: number) => {
  const str = words(v, max);
  if ([...bare(str)].length < min) bad();
  return str;
};

// At each table a finger can be played once. Opponent depletion is public, hands and forecasts are not.
interface Finger extends MiniState {
  round: number;
  left: number[][];
  hid: (number[] | null)[];
  score: [number, number];
  last: string;
}
function total(r: number, a: number, b: number) {
  return r < 3 ? a + b : r < 6 ? Math.abs(a - b) : a * b;
}
const fingers: MiniDef<Finger> = {
  id: "m-morra",
  init: (r) => ({
    r,
    round: 0,
    left: [range(6), range(6)],
    hid: [null, null],
    score: [0, 0],
    last: "",
  }),
  view(s, q) {
    return {
      status: s.hid[q] ? "已封拳，等对方亮相" : "每章同一个手势只能出一次",
      turn: null,
      round: s.round,
      score: s.score,
      scoreLabel: "九局擂台",
      scene57: { left: s.left, locked: s.hid[q], last: s.last },
      blocks: s.hid[q] ? [] : controls("duel"),
    };
  },
  act(s, q, c, p) {
    live(s, p);
    if (c !== "duel" || s.hid[q] || s.round >= 9) bad();
    const n = select(p.hand, 6),
      t = select(p.value, 26);
    if (
      !s.left[q].includes(n) ||
      !s.left[other(q)].some((x) => total(s.round, n, x) === t)
    )
      bad();
    s.hid[q] = [n, t];
    if (!s.hid[0] || !s.hid[1]) return;
    const [[a, g], [b, h]] = s.hid,
      v = total(s.round, a, b);
    const prize = [g, h].map((x) =>
      x === v ? 3 : Math.abs(x - v) === 1 ? 1 : 0,
    );
    s.last = [
      a,
      ["+", "−", "×"][Math.floor(s.round / 3)],
      b,
      "→",
      v,
      " · 得分 +" + prize.join(" / +"),
    ].join(" ");
    for (const i of [0, 1]) {
      s.score[i] += prize[i];
      s.left[i] = s.left[i].filter((f) => f !== s.hid[i]![0]);
    }
    s.round++;
    if (s.round % 3 === 0) s.left = [range(6), range(6)];
    s.hid = [null, null];
  },
  end: (s) =>
    s.round < 9
      ? null
      : winner("猜拳数", scoreWinner(s.score), s.score, [s.last]),
  bot(s, q) {
    return s.hid[q]
      ? null
      : [
          "duel",
          {
            hand: s.left[q][0],
            value: total(s.round, s.left[q][0], s.left[other(q)][1]),
            r: s.round,
          },
        ];
  },
};

// Directed paths with unique initial characters on every dealt stretch. A move can extend either side, never strand the chain.
const circuits = [
  [
    "星光 光影 影子 子夜 夜空 空中 中心 心意",
    "风车 车站 站台 台灯 灯塔 塔楼 楼顶 顶风",
    "花园 园林 林木 木马 马路 路边 边关 关心 心意",
  ],
  [
    "月光 光明 明天 天空 空气 气球 球场 场地 地图 图书 书本 本月",
    "山水 水果 果树 树林 林海 海风 风雨 雨衣 衣服 服装 装备 备课 课堂 堂屋 屋顶 顶峰",
    "白天 天空 空气 气球 球门 门铃 铃声 声音 音乐 乐园 园丁 丁香 香水 水手 手心 心情 情书 书包 包子 子夜 夜色 色彩 彩笔 笔画 画报 报告 告白",
  ],
  [
    "山水 水果 果树 树叶 叶片 片段 段落 落日 日出 出门 门口 口袋 袋鼠 鼠标 标记 记忆 忆苦 苦瓜 瓜子 子夜 夜空 空白 白云 云海 海岛 岛屿",
    "月亮 亮光 光线 线条 条件 件数 数字 字典 典礼 礼物 物品 品牌 牌照 照片 片段 段落 落日 日月",
    "火车 车票 票价 价格 格子 子夜 夜晚 晚饭 饭店 店员 员工 工作 作业 业主 主人 人生 生活 活动 动力 力气 气球 球场 场地 地面 面包",
  ],
];
// Each chapter draws an unbroken stretch. No forced dictionary calls or ambiguous homophones.
interface Chain extends MiniState {
  round: number;
  stage: number;
  deck: string[];
  track: string[];
  used: number[];
  chain: string[];
  score: [number, number];
  turn: Seat;
  mistakes: number;
  last: string;
  gate: boolean;
}
function chainDeck(s: Chain) {
  const pool = shuffle(s, circuits[s.stage])[0].split(" "),
    n = 7 + s.stage * 2;
  const off = shuffle(s, range(pool.length - n + 1))[0],
    cards = pool.slice(off, off + n);
  const root = cards.splice(Math.floor(n / 2), 1)[0];
  s.deck = shuffle(s, cards);
  s.track = [root];
  s.used = [];
  s.gate = false;
}
const chains: MiniDef<Chain> = {
  id: "m-wordchain",
  init(r) {
    const s: Chain = {
      r,
      round: 0,
      stage: 0,
      deck: [],
      track: [],
      used: [],
      chain: [""],
      score: [0, 0],
      turn: 0,
      mistakes: 0,
      last: "",
      gate: false,
    };
    chainDeck(s);
    return s;
  },
  view(s, q) {
    return {
      status: s.gate
        ? "桥已合拢，看看下一段"
        : s.turn === q
          ? "接左边的头或右边的尾"
          : "等 TA 搭桥，帮忙找下一个字",
      turn: s.turn,
      round: s.round,
      score: s.score,
      scoreLabel: "三岛接力",
      scene57: {
        stage: s.stage,
        track: s.track,
        deck: s.deck,
        used: s.used,
        last: s.last,
        gate: s.gate,
      },
      blocks: s.turn !== q ? [] : controls(s.gate ? "cross" : "bridge"),
    };
  },
  act(s, q, c, p) {
    live(s, p);
    if (q !== s.turn || s.stage === 3) bad();
    if (s.gate) {
      if (c !== "cross") bad();
      s.stage++;
      chainDeck(s);
      s.round++;
      return;
    }
    if (c !== "bridge") bad();
    const pos = select(p.i, s.deck.length),
      side = select(p.side, 2),
      w = s.deck[pos];
    if (s.used.includes(pos)) bad();
    const ok = side
      ? w[0] === s.track.at(-1)!.at(-1)
      : w.at(-1) === s.track[0][0];
    if (!ok) {
      s.mistakes++;
      s.score[other(q)]++;
      s.last = w + " 没接上，对方得 1 分";
    } else {
      side ? s.track.push(w) : s.track.unshift(w);
      s.used.push(pos);
      s.chain.push(w);
      const points = pos % 4 === s.stage ? 2 : 1;
      s.score[q] += points;
      s.last = w + "  " + (side ? "接尾" : "接头") + " +" + points;
      if (s.used.length === s.deck.length) {
        if (s.stage === 2) s.stage++;
        else s.gate = true;
      }
    }
    s.turn = other(q);
    s.round++;
  },
  end: (s) =>
    s.stage < 3
      ? null
      : winner("词语接龙", scoreWinner(s.score), s.score, [
          "合拢三座桥 · 接出 " + (s.chain.length - 1) + " 词",
          "失误 " + s.mistakes + " 次",
        ]),
  bot(s, q) {
    if (q !== s.turn) return null;
    if (s.gate) return ["cross", { r: s.round }];
    for (let i = 0; i < s.deck.length; i++)
      if (!s.used.includes(i))
        for (const side of [0, 1])
          if (
            side
              ? s.deck[i][0] === s.track.at(-1)!.at(-1)
              : s.deck[i].at(-1) === s.track[0][0]
          )
            return ["bridge", { i, side, r: s.round }];
    return null;
  },
};

// Each person may shield one suggestion for a single elimination. The selected outing pays for the next chapter.
const dates = [
  [
    ["抱猫喝茶", "猫", 2],
    ["逛早市", "店", 1],
    ["植物园", "树", 2],
    ["烤面包", "炉", 3],
    ["骑车", "车", 1],
    ["桥边看鱼", "鱼", 0],
  ],
  [
    ["吃火锅", "锅", 3],
    ["看画展", "画", 2],
    ["做陶杯", "杯", 3],
    ["书店", "书", 1],
    ["公园野餐", "树", 1],
    ["合拍自拍", "照", 0],
  ],
  [
    ["天台看星", "星", 0],
    ["听现场", "琴", 3],
    ["江上轮渡", "舟", 2],
    ["看电影", "影", 2],
    ["吃甜品", "糕", 1],
    ["夜市散步", "店", 1],
  ],
] as const;
interface DatePlan extends MiniState {
  round: number;
  stage: number;
  hearts: boolean[];
  pins: number;
  budget: number;
  spent: number;
  deck: number[];
  turn: Seat;
  album: number[];
  log: string;
}
function options(s: DatePlan) {
  const pool = dates[s.stage];
  const legal = shuffle(
    s,
    range(6).filter((i) => pool[i][2] <= s.budget),
  );
  s.deck = legal.slice(0, 4);
  s.pins = -1;
}
const outing: MiniDef<DatePlan> = {
  id: "m-dateveto",
  init(r) {
    const s: DatePlan = {
      r,
      round: 0,
      stage: 0,
      hearts: [true, true],
      pins: -1,
      budget: 7,
      spent: 0,
      deck: [],
      turn: 0,
      album: [],
      log: "",
    };
    options(s);
    return s;
  },
  view(s, q) {
    const places = dates[Math.min(2, s.stage)];
    return {
      turn: s.turn,
      round: s.round,
      status:
        s.turn === q
          ? "划掉一个地点，可为下一手锁定心愿"
          : "等 TA 安排下一个地点",
      scoreLabel: "约会经费 " + s.budget + " 枚",
      scene57: {
        ...s,
        r: undefined,
        places,
        trip: s.album.map((x, i) => dates[i][x][0]),
      },
      blocks: q === s.turn ? controls("strike") : [],
    };
  },
  act(s, q, c, p) {
    live(s, p);
    if (c !== "strike" || q !== s.turn || s.stage >= 3) bad();
    const cut = select(p.i, 6),
      pin = p.keep === -1 ? -1 : select(p.keep, 6);
    if (!s.deck.includes(cut) || s.pins === cut) bad();
    if (
      pin >= 0 &&
      (!s.hearts[q] ||
        s.deck.length < 3 ||
        !s.deck.includes(pin) ||
        pin === cut)
    )
      bad();
    s.pins = pin;
    if (pin >= 0) s.hearts[q] = false;
    s.deck = s.deck.filter((i) => i !== cut);
    s.round++;
    s.turn = other(q);
    s.log =
      "划掉了" +
      dates[s.stage][cut][0] +
      (pin < 0 ? "" : "，保留了" + dates[s.stage][pin][0]);
    if (s.deck.length === 1) {
      const x = s.deck[0],
        cost = dates[s.stage][x][2];
      s.album.push(x);
      s.budget -= cost;
      s.spent += cost;
      s.log = "选定 " + dates[s.stage][x][0] + " · 剩 " + s.budget + " 枚";
      s.stage++;
      if (s.stage < 3) options(s);
    }
  },
  end: (s) =>
    s.stage !== 3
      ? null
      : together(
          "约会排除法",
          "三站约会 · 花费 " + s.spent + " 枚",
          s.album.map(
            (x, i) => ["清晨", "午后", "入夜"][i] + " · " + dates[i][x][0],
          ),
          { idea: s.album[0] },
        ),
  bot(s, q) {
    return s.turn === q
      ? [
          "strike",
          { i: s.deck.find((i) => i !== s.pins), keep: -1, r: s.round },
        ]
      : null;
  },
};

const gifts = [
  ["铃兰", "放心", "说 TA 照顾你的一件小事"],
  ["向日葵", "勇气", "写下 TA 让你变勇敢的瞬间"],
  ["山茶", "欣赏", "夸夸 TA 的一项本领"],
  ["玫瑰", "心动", "哪一秒让你心动"],
  ["绣球", "团圆", "一起做过什么小事"],
  ["雏菊", "期待", "最想和 TA 一起去哪里"],
];
interface Bloom extends MiniState {
  round: number;
  order: number[];
  turn: Seat;
  note: string;
  hidden: number;
  hearts: [number, number];
  album: { flower: number; letter: string; reply: string; hit: boolean }[];
}
const bouquet: MiniDef<Bloom> = {
  id: "m-compliment",
  init: (r) => ({
    r,
    round: 0,
    order: shuffle({ r }, range(6)),
    turn: 0,
    note: "",
    hidden: -1,
    hearts: [0, 0],
    album: [],
  }),
  view(s, q) {
    const opts = range(2 + Math.floor(s.round / 2)).map(
      (i) => s.order[(s.round + i) % 6],
    );
    return {
      round: s.round,
      turn: s.turn,
      status:
        s.turn !== q
          ? "等 TA 送信，看看花束"
          : s.note
            ? "猜花语，写回信"
            : "挑一枝花，用提示写给 TA",
      score: s.hearts,
      scoreLabel: "花束 " + s.album.length + "/6",
      scene57: { gifts, opts, note: s.note, album: s.album },
      blocks: q !== s.turn ? [] : controls(s.note ? "reply" : "letter"),
    };
  },
  act(s, q, c, p) {
    live(s, p);
    if (q !== s.turn || s.round >= 6) bad();
    const flower = select(p.i, 6),
      n = s.order.indexOf(flower),
      letter = mintext(p.text, 48, s.note ? 2 : 4);
    if ((n - s.round + 6) % 6 >= 2 + Math.floor(s.round / 2)) bad();
    if (!s.note) {
      if (
        c !== "letter" ||
        letter.includes(gifts[flower][0]) ||
        letter.includes(gifts[flower][1]) ||
        s.album.some((x) => x.letter === letter)
      )
        bad();
      s.note = letter;
      s.hidden = flower;
      s.turn = other(q);
    } else {
      if (c !== "reply") bad();
      const hit = flower === s.hidden;
      s.album.push({ flower: s.hidden, letter: s.note, reply: letter, hit });
      s.hearts[q] += 1 + Number(hit);
      s.note = "";
      s.hidden = -1;
      s.round++;
    }
  },
  end(s) {
    return s.round < 6
      ? null
      : together(
          "夸夸接力",
          "一束花 · 六封信",
          s.album.map(
            (x) => gifts[x.flower][0] + " · " + x.letter + " / " + x.reply,
          ),
          { hearts: s.hearts[0] + s.hearts[1] },
        );
  },
  bot(s, q) {
    if (q !== s.turn) return null;
    return [
      s.note ? "reply" : "letter",
      { i: s.order[s.round], text: "我喜欢你的小习惯" + s.round, r: s.round },
    ];
  },
};

// A suitcase chapter is a tiling, not a knapsack score. Every puzzle has a known packing.
// Each move can be undone by the partner, including the last one until the lid is closed.
const plans = [
  ["AABB", "AACC", "DDCC"],
  ["AAABB", "CCABB", "CDDEE", "DDDEE"],
  ["AAABBB", "CAADDB", "CCCDDE", "FFGGEE", "FFGGGE"],
];
const giftItems = ["相机", "衣服", "日记", "鞋子", "毛巾", "枕头", "茶杯"];
function cells(m: string[], j: number) {
  const a: number[][] = [];
  m.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch.charCodeAt(0) - 65 === j) a.push([x, y]);
    }),
  );
  return a;
}
function orient(shape: number[][], r: number) {
  let a = shape;
  for (let i = 0; i < r; i++) a = a.map(([x, y]) => [-y, x]);
  const mx = Math.min(...a.map((p) => p[0])),
    my = Math.min(...a.map((p) => p[1]));
  return a.map(([x, y]) => [x - mx, y - my]);
}
interface Bag extends MiniState {
  round: number;
  stage: number;
  turn: Seat;
  board: number[];
  undo: number[];
  rewinds: number;
  order: number[];
  twist: number[];
}
function open(s: Bag) {
  const plan = plans[s.stage];
  s.order = shuffle(s, range(new Set(plan.join("")).size));
  s.board = Array(plan.length * plan[0].length).fill(-1);
  s.undo = [];
  s.twist = s.order.map((i) => Math.floor((i + 2 + s.stage) % 4));
}
const suitcase: MiniDef<Bag> = {
  id: "m-packing",
  init(r) {
    const s: Bag = {
      r,
      round: 0,
      stage: 0,
      turn: 0,
      board: [],
      undo: [],
      rewinds: 0,
      order: [],
      twist: [],
    };
    open(s);
    return s;
  },
  view(s, q) {
    const m = plans[Math.min(s.stage, 2)],
      full = !s.board.includes(-1);
    return {
      round: s.round,
      turn: s.turn,
      status:
        q !== s.turn
          ? "帮 TA 看剩余空间"
          : full
            ? "装满了，合箱或回退"
            : "选行李、旋转，点箱子试放",
      scoreLabel: "第 " + (s.stage + 1) + "/3 箱",
      scene57: {
        cols: m[0].length,
        board: s.board,
        items: s.order.map((i) => ({
          i,
          name: giftItems[i],
          shape: orient(cells(m, i), s.twist[i]),
        })),
        undo: s.undo.length,
        full,
        stage: s.stage,
      },
      blocks:
        q === s.turn
          ? controls(
              ...(full ? ["lid"] : ["pack"]),
              ...(s.undo.length ? ["unpack"] : []),
            )
          : [],
    };
  },
  act(s, q, c, p) {
    live(s, p);
    if (q !== s.turn || s.stage >= 3) bad();
    if (c === "unpack" && s.undo.length) {
      const prev = s.undo.pop()!;
      s.board = s.board.map((v) => (v === prev ? -1 : v));
      s.rewinds++;
    } else if (c === "lid" && !s.board.includes(-1)) {
      s.stage++;
      if (s.stage < 3) open(s);
    } else {
      if (c !== "pack") bad();
      const m = plans[s.stage],
        cols = m[0].length,
        i = select(p.item, s.order.length),
        r = select(p.spin, 4),
        spot = select(p.i, s.board.length);
      if (s.undo.includes(i)) bad();
      const where = orient(cells(m, i), (s.twist[i] + r) % 4).map(([x, y]) => {
        const j = spot + y * cols + x;
        if ((spot % cols) + x >= cols || s.board[j] !== -1) bad();
        return j;
      });
      for (const j of where) s.board[j] = i;
      s.undo.push(i);
    }
    s.round++;
    s.turn = other(q);
  },
  end: (s) =>
    s.stage === 3
      ? together(
          "打包行李",
          "三箱全部装满",
          ["回退 " + s.rewinds + " 次", "不留空隙，顺利出发"],
          { joy: Math.max(0, 30 - s.rewinds), best: 30 },
        )
      : null,
  bot(s, q) {
    if (q !== s.turn) return null;
    if (!s.board.includes(-1)) return ["lid", { r: s.round }];
    const m = plans[s.stage];
    // A human may choose a different piece or arrangement. Undo just the
    // incompatible suffix before following the known solution.
    if (
      s.board.some((id, i) => id >= 0 && m.join("").charCodeAt(i) - 65 !== id)
    )
      return ["unpack", { r: s.round }];
    const item = s.order.find((i) => !s.undo.includes(i))!,
      shape = cells(m, item);
    const i =
      Math.min(...shape.map((a) => a[0])) +
      m[0].length * Math.min(...shape.map((a) => a[1]));
    return ["pack", { r: s.round, item, spin: (4 - s.twist[item]) % 4, i }];
  },
};

const topics = [
  "水果",
  "城市",
  "动物",
  "家电",
  "早餐",
  "运动",
  "乐器",
  "饮料",
  "蔬菜",
  "颜色",
  "衣物",
  "职业",
  "文具",
  "甜点",
  "交通工具",
  "花草",
];
interface Fuse extends MiniState {
  round: number;
  turn: Seat;
  said: string[];
  wires: number[];
  debt: number[];
  topic: number;
  fuse: number | null;
  hot: number;
  life: [number, number];
  log: string;
  stage: number;
  prev: number;
  fouls: number[];
  lastAt: number;
  ready: boolean;
}
function burn(s: Fuse, now: number) {
  s.life[s.turn]--;
  s.prev = -1;
  s.hot = 0;
  s.log = "玩家 " + (s.turn + 1) + " 超时，失去一枚熔芯";
  s.stage++;
  s.turn = other(s.turn);
  s.ready = false;
  s.fuse = null;
  s.debt = [0, 0];
  s.round++;
}
function chooseWires(s: Fuse) {
  s.wires = shuffle(
    s,
    range(topics.length).filter((i) => i !== s.topic),
  ).slice(0, 3);
}
const wire: MiniDef<Fuse> = {
  id: "m-hotpotato",
  clock: ["fuse", "lastAt"],
  init(r) {
    const s: Fuse = {
      r,
      turn: 0,
      round: 0,
      said: [],
      debt: [0, 0],
      wires: [],
      topic: r % topics.length,
      fuse: null,
      hot: 0,
      life: [2, 2],
      log: "",
      stage: 0,
      prev: -1,
      fouls: [2, 2],
      lastAt: 0,
      ready: false,
    };
    chooseWires(s);
    return s;
  },
  view(s, q) {
    return {
      turn: s.turn,
      round: s.round,
      score: s.life,
      scoreLabel: "熔芯 · 第 " + (s.stage + 1) + " 局",
      status:
        q === s.turn ? "限时答词，选一根线传给 TA" : "等 TA 剪线，留意下个主题",
      scene57: {
        topic: topics[s.topic],
        options: s.wires.map((i) => topics[i]),
        left: s.fuse,
        debt: s.debt,
        hot: s.hot,
        log: s.log,
        said: s.said.slice(-4),
        can: s.prev >= 0 && s.fouls[q] > 0,
        bonus: s.stage,
        ready: s.ready,
      },
      blocks:
        q === s.turn
          ? controls(
              s.ready ? "pass" : "ignite",
              ...(s.prev >= 0 && s.fouls[q] ? ["reject"] : []),
            )
          : [],
    };
  },
  act(s, q, c, p, now) {
    live(s, p);
    if (q !== s.turn || Math.min(...s.life) <= 0) bad();
    if (!s.ready) {
      if (c !== "ignite") bad();
      s.ready = true;
      s.fuse = now + (14 - s.stage * 2) * 1000;
      s.round++;
      return;
    }
    if (now >= s.fuse!) {
      burn(s, now);
      return;
    }
    if (c === "reject" && s.prev >= 0 && s.fouls[q]) {
      s.fouls[q]--;
      s.topic = s.prev;
      s.prev = -1;
      s.log = "退回 " + s.said.pop() + " · 重新接词";
      s.fuse = now + 7000;
      s.hot = 0;
    } else {
      if (c !== "pass") bad();
      const w = select(p.line, 3),
        t = bare(words(p.text, 10)).toLowerCase();
      if (
        !t ||
        s.said.includes(t) ||
        [...t].length < (s.stage > 0 ? 2 : 1) ||
        (s.stage === 2 && [...t].length > 3)
      )
        bad();
      s.said.push(t);
      s.prev = s.topic;
      s.topic = s.wires[w];
      s.hot = w;
      s.log = topics[s.prev] + " · " + t;
      // The short wire burns a second from the attacker's own NEXT turn too.
      s.debt[q] = w;
      s.fuse =
        now +
        Math.max(
          5,
          14 -
            2 * s.stage -
            Math.floor(s.said.length / 4) -
            w * 2 -
            s.debt[other(q)],
        ) *
          1000;
    }
    s.turn = other(s.turn);
    s.round++;
    s.lastAt = now;
    chooseWires(s);
  },
  tick(s, now) {
    if (!s.ready || s.fuse === null || now < s.fuse || Math.min(...s.life) <= 0)
      return false;
    burn(s, now);
    return true;
  },
  end: (s) =>
    Math.min(...s.life) > 0
      ? null
      : winner("传炸弹", scoreWinner(s.life), s.life, [
          "传出 " + s.said.length + " 个词",
          s.log,
        ]),
  bot(s, q) {
    if (s.turn !== q) return null;
    if (!s.ready) return ["ignite", { r: s.round }];
    if (s.said.length >= 12 + 4 * s.stage) return null;
    return ["pass", { r: s.round, line: 1, text: "词" + s.said.length }];
  },
};
function evidence(def: MiniDef): MiniDef {
  return {
    ...def,
    init(r) {
      return Object.assign(def.init(r), { channels: [] });
    },
    view(s, q) {
      const v: any = def.view(s, q);
      if (!v.taboo) return v;
      const stop = s.round % 2 === q,
        used = s.channels[s.round] ?? [];
      return {
        ...v,
        scene57: { options: v.redaction.options, used },
        status: stop
          ? "在三个频道里发线索，不可复用"
          : "对照线索，从档案墙选答案",
      };
    },
    act(s, q, c, p, now) {
      live(s, p);
      const round = s.round;
      if (c === "clue") {
        const band = select(p.band, 3),
          used = s.channels[round] ?? [];
        if (
          used.includes(band) ||
          [...bare(words(p.text, 18))].length > [6, 12, 18][band]
        )
          bad();
        def.act(s, q, c, p, now);
        s.channels[round] = [...used, band];
        return;
      }
      if (c === "guess") {
        const opts = (def.view(s, q) as any).redaction?.options ?? [];
        if (
          !s.channels[round]?.length ||
          !opts.includes(p.text) ||
          s.guesses.includes(p.text)
        )
          bad();
        const channel = s.channels[round].at(-1),
          before = s.score[0];
        def.act(s, q, c, p, now);
        if (s.round !== round && s.score[0] > before) {
          for (const i of [0, 1]) s.score[i] += 2 - channel;
        }
        return;
      }
      if (c === "reveal" || c === "swap") return def.act(s, q, c, p, now);
      bad();
    },
    bot(s, q) {
      const v: any = def.view(s, q);
      if (v.turn !== q) return null;
      if (q === s.round % 2)
        return [
          "clue",
          {
            text: "嗯".repeat(s.clues.length + 1),
            band: s.clues.length,
            r: s.round,
          },
        ];
      const answer = v.redaction.options.find(
        (w: string) => !s.guesses.includes(w),
      );
      return ["guess", { text: answer, r: s.round }];
    },
  };
}

function camera(def: MiniDef): MiniDef {
  const target = (s: any) =>
    [0, 1].map((q) => (s.done.length * 3 + s.focus[q] + q) % 5);
  function ready(s: any) {
    return s.shutter.every((x: number, i: number) => x === target(s)[i]);
  }
  return {
    ...def,
    init(r) {
      const s = def.init(r);
      s.shutter = [-1, -1];
      s.focus = shuffle(s, range(5)).slice(0, 2);
      return s;
    },
    view(s, q) {
      const v = def.view(s, q),
        d = (v.blocks[0] as any).data;
      d.shutter = s.shutter;
      d.focus = target(s);
      d.lock = ready(s);
      d.mirror = s.done.length >= 2;
      d.gear = s.done.length >= 4;
      (v.blocks[0] as any).cmds.push("frame");
      return v;
    },
    act(s, q, c, p, now) {
      const n = s.done.length;
      if (c === "frame") {
        if (p?.n !== n || s.over || !s.start || n >= 6 || ready(s)) bad();
        const v = select(p.i, 5);
        const mirrored = n >= 2 ? 4 - v : v;
        s.shutter[q] = mirrored;
        if (n >= 4 && s.shutter[other(q)] !== target(s)[other(q)])
          s.shutter[other(q)] = (s.shutter[other(q)] + 1) % 5;
        return;
      }
      if (!ready(s) && c !== "guide") bad();
      def.act(s, q, c, p, now);
      if (s.done.length > n) s.shutter = [-1, -1];
    },
    bot(s, q) {
      if (!s.start) return null;
      if (!ready(s))
        return s.shutter[q] === target(s)[q]
          ? null
          : [
              "frame",
              {
                i: s.done.length >= 2 ? 4 - target(s)[q] : target(s)[q],
                n: s.done.length,
              },
            ];
      return def.bot(s, q);
    },
  };
}
const defs: Record<string, MiniDef> = {
  "m-morra": fingers,
  "m-wordchain": chains,
  "m-dateveto": outing,
  "m-compliment": bouquet,
  "m-packing": suitcase,
  "m-hotpotato": wire,
};
export function stories57(d: MiniDef): MiniDef {
  return d.id === "m-taboo"
    ? evidence(d)
    : d.id === "m-campus"
      ? camera(d)
      : (defs[d.id] ?? d);
}
