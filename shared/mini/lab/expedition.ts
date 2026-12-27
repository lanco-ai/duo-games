import {
  game,
  index,
  bad,
  dist,
  duel,
  other,
  pick,
  finish,
  range,
  shuffle,
  zero,
  type Seat,
  type MiniDef,
} from "./tools";
import { animals } from "../album";
import { sweeper as mine } from "../games/coop";

type Bomb = {
  r: number;
  round: number;
  level: number;
  n: number;
  turn: Seat;
  mines: number[];
  probes: number[];
  readings: number[];
  score: [number, number];
  news: string;
  remaining: number[];
};
function arm(s: Bomb) {
  s.n = 5 + s.level;
  s.remaining = range(s.n ** 2);
  s.mines = shuffle(s, s.remaining).slice(0, 2 + s.level);
  s.probes = [];
  s.readings = [];
}
const signal = (s: Bomb, i: number) =>
  Math.min(...s.mines.map((b) => dist(i, b, s.n)));
export const numbomb = game<Bomb>("numbomb", {
  init(r) {
    const s: Bomb = {
      r,
      level: 0,
      n: 0,
      turn: (r % 2) as Seat,
      mines: [],
      remaining: [],
      round: 0,
      readings: [],
      probes: [],
      score: zero(),
      news: "",
    };
    arm(s);
    return s;
  },
  view(s, q) {
    const { level, n, remaining, readings, probes, mines, news } = s;
    return {
      turn: s.turn,
      status:
        s.turn === q
          ? "翻一个安全数，或排除一整条线"
          : "用测距找出雷区，轮到 TA 排查",
      score: s.score,
      scoreLabel: "雷阵 " + (level + 1) + "/3",
      lab: { n, level, remaining, readings, probes, count: mines.length, news },
    };
  },
  play(s, q, p) {
    const i = index(p.i, s.n ** 2),
      dir = index(p.dir, 3);
    if (!s.remaining.includes(i)) bad();
    // A sweep is a high-risk way to leave a losing position to the other player.
    const ids = s.remaining.filter(
      (j) =>
        j === i ||
        (dir === 1
          ? Math.floor(j / s.n) === Math.floor(i / s.n)
          : dir === 2 && j % s.n === i % s.n),
    );
    const hit = ids.find((j) => s.mines.includes(j));
    s.round++;
    for (const j of ids) {
      s.probes.push(j);
      s.readings.push(signal(s, j));
    }
    s.remaining = s.remaining.filter((j) => !ids.includes(j));
    if (hit !== undefined || s.remaining.length === s.mines.length) {
      const w = hit === undefined ? q : other(q);
      s.score[w]++;
      s.news =
        (hit === undefined ? "排清安全数" : hit + 1 + " 号爆炸") +
        " · 玩家 " +
        (w + 1) +
        " 拿下一局";
      if (s.score[w] !== 2) {
        s.level++;
        arm(s);
        s.turn = other(w);
      }
    } else {
      s.turn = other(q);
      s.news = "最近的炸弹距 " + (i + 1) + " 号有 " + signal(s, i) + " 步";
    }
  },
  auto: (s) => ({ i: s.remaining[0], dir: 0 }),
  end: (s) =>
    s.score.includes(2) ? duel("数字炸弹", s.score, [s.news]) : null,
});

type History = { path: number[]; exact: number; near: number };
type Lock = {
  r: number;
  round: number;
  level: number;
  n: number;
  turn: Seat;
  secrets: number[][];
  history: History[][];
  guesses: number[][];
  score: [number, number];
  news: string;
};
function pathOK(p: number[], n: number) {
  return (
    p.length === n &&
    new Set(p).size === n &&
    p.every(
      (v, i) =>
        Number.isInteger(v) &&
        v >= 0 &&
        v < 9 &&
        (!i || dist(p[i - 1], v, 3) === 1),
    )
  );
}
function crack(s: Lock) {
  s.n = s.level + 3;
  s.history = [[], []];
  s.secrets = [[], []];
  for (const q of [0, 1]) {
    do {
      const path = [pick(s, range(9))];
      while (path.length < s.n) {
        const near = range(9).filter(
          (i) => !path.includes(i) && dist(path.at(-1)!, i, 3) === 1,
        );
        if (!near.length) break;
        path.push(pick(s, near));
      }
      s.secrets[q] = path;
    } while (!pathOK(s.secrets[q], s.n));
  }
}
export const bulls = game<Lock>("bulls", {
  init(r) {
    const s: Lock = {
      r,
      round: 0,
      level: 0,
      n: 0,
      turn: (r % 2) as Seat,
      secrets: [],
      history: [],
      guesses: [[], []],
      score: zero(),
      news: "",
    };
    crack(s);
    return s;
  },
  view(s, q) {
    const { n, level, history, news } = s;
    return {
      turn: null,
      score: s.score,
      scoreLabel: "密道 " + (level + 1) + "/3",
      status: "连 " + n + " 个相邻数字，猜出 TA 的路线",
      lab: {
        n,
        level,
        record: history[q],
        peer: history[other(q)].length,
        own: s.secrets[q],
        news,
      },
    };
  },
  play(s, q, p) {
    const t = p.path;
    if (!Array.isArray(t) || !pathOK(t, s.n)) bad();
    const key = s.secrets[other(q)],
      exact = key.filter((x, i) => t[i] === x).length;
    if (
      s.history[q].length >= 8 ||
      s.history[q].some((h) => h.path.join() === t.join())
    )
      bad();
    const near = key.filter((x) => t.includes(x)).length - exact;
    s.history[q].push({ path: t, exact, near });
    s.guesses[q].push(exact);
    if (exact === s.n || s.history.every((h) => h.length === 8)) {
      if (exact === s.n) s.score[q]++;
      s.news =
        exact === s.n
          ? "玩家 " + (q + 1) + " 破译 " + key.map((x) => x + 1).join("")
          : "八次机会用尽 · 平局";
      s.level++;
      s.round++;
      if (s.level < 3 && !s.score.includes(2)) crack(s);
    }
  },
  auto: (s, q) => ({ path: s.secrets[other(q)] }),
  end: (s) =>
    s.score.includes(2) || s.level === 3
      ? duel("猜数字", s.score, [s.news])
      : null,
});

type Album = {
  r: number;
  round: number;
  page: number;
  turn: Seat;
  photos: number[][];
  found: number[];
  score: [number, number];
  pending: number;
  message: string;
  used: number[];
  errors: number;
};
function spread(s: Album) {
  const k = s.page + 2,
    n = 6 + 2 * s.page,
    ids = shuffle(s, range(Object.keys(animals).length)),
    both = ids.slice(0, k);
  s.photos = [
    shuffle(s, ids.slice(0, n)),
    shuffle(s, [...both, ...ids.slice(n, n + n - k)]),
  ];
  s.found = [];
  s.used = [];
  s.pending = -1;
}
export const spot = game<Album>("spot", {
  init(r) {
    const s: Album = {
      r,
      round: 0,
      page: 0,
      turn: (r % 2) as Seat,
      photos: [],
      score: zero(),
      found: [],
      pending: -1,
      message: "",
      used: [],
      errors: 0,
    };
    spread(s);
    return s;
  },
  view(s, q) {
    const { found, pending, page, message, used, errors } = s;
    return {
      turn: s.turn,
      score: s.score,
      scoreLabel: "野拍 " + (page + 1) + "/3",
      status:
        s.turn !== q
          ? "看自己的底片，和 TA 互报线索"
          : pending < 0
            ? "选一张传给搭档，找同种动物"
            : "比对来片 · 找同伴或退片",
      lab: {
        photos: s.photos[q],
        found,
        left: page + 2 - found.length,
        page,
        message,
        pending,
        used,
        errors,
      },
    };
  },
  play(s, q, p) {
    if (s.pending < 0) {
      const k = s.photos[q][index(p.i, s.photos[q].length)];
      if (s.found.includes(k) || s.used.includes(k)) bad();
      s.pending = k;
      s.turn = other(q);
      s.round++;
      return;
    }
    const reject = p.i === -1,
      a = s.pending;
    const b = reject ? -1 : s.photos[q][index(p.i, s.photos[q].length)];
    if (s.found.includes(b) || s.used.includes(b)) bad();
    s.round++;
    s.pending = -1;
    if (a === b) {
      s.found.push(a);
      s.score[0]++;
      s.score[1]++;
      s.message = "配对成功 · " + Object.keys(animals)[a];
      if (s.found.length === s.page + 2 && s.page < 2) {
        s.page++;
        spread(s);
      }
    } else if (reject && !s.photos[q].includes(a)) {
      s.used.push(a);
      s.message = "退片正确，排除一张";
    } else {
      s.errors++;
      s.message = "误判了 · 重新选片";
    }
  },
  auto(s, q) {
    return {
      i:
        s.pending < 0
          ? s.photos[q].findIndex(
              (x) => !s.found.includes(x) && s.photos[other(q)].includes(x),
            )
          : s.photos[q].indexOf(s.pending),
    };
  },
  end: (s) =>
    s.found.length === s.page + 2 || s.errors >= 5
      ? finish("一眼找同", s.errors < 5, "收录 " + s.score[0] + " 对动物", {
          score0: s.score[0],
          score1: s.score[1],
          pairs: s.score[0],
        })
      : null,
});

const verses = [
  ["春眠不觉晓处处闻啼鸟", "春", "椿"],
  ["白日依山尽黄河入海流", "日", "目"],
  ["举头望明月低头思故乡", "乡", "多"],
  ["飞流直下三千尺疑是银河落九天", "千", "干"],
  ["两个黄鹂鸣翠柳一行白鹭上青天", "鸣", "呜"],
  ["孤帆远影碧空尽唯见长江天际流", "帆", "帜"],
  ["竹外桃花三两枝春江水暖鸭先知", "桃", "挑"],
  ["小荷才露尖尖角早有蜻蜓立上头", "才", "寸"],
  ["欲穷千里目更上一层楼", "目", "日"],
  ["春风又绿江南岸明月何时照我还", "月", "用"],
  ["床前明月光疑是地上霜", "明", "朋"],
  ["会当凌绝顶一览众山小", "山", "出"],
];
type Proof = {
  r: number;
  round: number;
  page: number;
  order: number[];
  fault: number;
  turn: Seat;
  score: [number, number];
  choices: string[];
  selected: number;
  errors: number;
  message: string;
};
function proof(s: Proof) {
  const [verse, right, wrong] = verses[s.order[s.page]];
  s.fault = verse.indexOf(right);
  s.choices = shuffle(s, [
    right,
    wrong,
    ...shuffle(
      s,
      [...new Set(verses.flatMap((row) => row.slice(1)))].filter(
        (x) => x !== right && x !== wrong,
      ),
    ).slice(0, 1 + Math.floor(s.page / 3)),
  ]);
  s.selected = -1;
}
export const hanzi = game<Proof>("hanzi", {
  init(r) {
    const s: Proof = {
      r,
      round: 0,
      page: 0,
      order: [],
      fault: -1,
      turn: (r % 2) as Seat,
      score: zero(),
      choices: [],
      selected: -1,
      errors: 0,
      message: "",
    };
    s.order = shuffle(s, range(verses.length)).sort(
      (i, j) => verses[i][0].length - verses[j][0].length,
    );
    proof(s);
    return s;
  },
  view(s, q) {
    const [verse, , wrong] = verses[s.order[s.page]],
      chars = [...verse];
    chars[s.fault] = wrong;
    return {
      turn: s.turn,
      score: s.score,
      scoreLabel: "校书 " + (s.page + 1) + "/9",
      status:
        s.turn === q
          ? s.selected < 0
            ? "圈出诗里写错的字"
            : "替搭档选出正确的活字"
          : "留意诗句，等 TA 交卷",
      lab: {
        chars,
        tiles: s.selected >= 0 ? s.choices : [],
        selected: s.selected,
        page: s.page,
        message: s.message,
        errors: s.errors,
      },
    };
  },
  play(s, q, p) {
    const fixing = s.selected >= 0,
      [line, right] = verses[s.order[s.page]];
    const i = index(p.i, fixing ? s.choices.length : line.length);
    s.round++;
    s.turn = other(q);
    if (fixing ? s.choices[i] !== right : i !== s.fault) {
      s.errors++;
      s.message = fixing ? "不是这个字，换人再排" : "这一字没错，换人找找";
      return;
    }
    if (fixing) {
      s.score[0]++;
      s.score[1]++;
      s.message = "合校成功 · " + line;
      s.page++;
      if (s.page < 9) {
        s.turn = q;
        proof(s);
      }
    } else {
      s.selected = i;
      s.message = "找到错字 · 请搭档补字";
    }
  },
  auto: (s) => ({
    i: s.selected < 0 ? s.fault : s.choices.indexOf(verses[s.order[s.page]][1]),
  }),
  end: (s) =>
    s.page >= 9 || s.errors >= 8
      ? finish(
          "汉字找茬",
          s.page >= 9,
          "合校 " + s.page + " 首，误判 " + s.errors + " 次",
          { score0: s.score[0], score1: s.score[1], correct: s.page },
        )
      : null,
});

// The home port is the start of the navigable channel. Three lost
// research buoys are placed on the same safe component as the first dive.
type Dive = ReturnType<typeof mine.init> & {
  buoys: number[];
  harbour: number;
  round: number;
  route: number[];
  rescued: number;
};
function component(s: Dive, i: number) {
  const seen = new Set([i]);
  for (const a of seen)
    for (const b of [a - 8, a + 8, a + 1, a - 1])
      if (b >= 0 && b < 64 && dist(a, b, 8) === 1 && !s.mines.includes(b))
        seen.add(b);
  return [...seen];
}
function connect(s: Dive) {
  const open = new Set(s.open);
  const seen = new Set([s.harbour]);
  for (const a of seen)
    for (const b of [a - 8, a + 8, a + 1, a - 1])
      if (open.has(b) && dist(a, b, 8) === 1) seen.add(b);
  s.route = [...seen];
  s.rescued = s.buoys.filter((i) => seen.has(i)).length;
}
const rescued = (s: Dive) =>
  s.rescued === 3 &&
  s.flags.length >= 5 &&
  s.flags.every((i) => s.mines.includes(i));
export const sweeper: MiniDef<Dive> = {
  ...mine,
  init: (r) => ({
    ...mine.init(r),
    round: 0,
    buoys: [],
    harbour: -1,
    route: [],
    rescued: 0,
  }),
  view(s, q) {
    const v = mine.view(s, q);
    const {
      open,
      flags,
      flagMode,
      area,
      count,
      scans,
      buoys,
      route,
      rescued,
      harbour,
      rescue,
    } = s;
    return {
      ...v,
      round: s.round,
      status: !s.mines.length
        ? "选母港 · 相邻海域安全"
        : q === s.turn
          ? "沿安全格打通三座浮标，标对至少五雷"
          : "你来探测 · 标记安全航道",
      scoreLabel: "救援 " + rescued + "/3",
      lab: {
        open,
        flags,
        flagMode,
        area,
        count,
        scans,
        buoys,
        route,
        rescued,
        harbour,
        rescue,
        numbers: range(64).map((i) =>
          !s.open.includes(i)
            ? -1
            : s.mines.filter(
                (b) =>
                  Math.abs((i % 8) - (b % 8)) <= 1 &&
                  Math.abs((i >> 3) - (b >> 3)) <= 1,
              ).length,
        ),
      },
    };
  },
  act(s, q, c, p, t) {
    if (rescued(s) || mine.end(s)) bad();
    const first = !s.mines.length;
    mine.act(s, q, c, p, t);
    if (c === "dig" && s.mines.length) {
      if (first) {
        s.harbour = Number(p.i);
        if (s.harbour === 9) s.scans++;
        if (s.harbour === 54) s.rescue = 1;
        const safe = component(s, s.harbour).sort(
          (a, b) => dist(b, s.harbour, 8) - dist(a, s.harbour, 8),
        );
        // Select far, separated destinations when the coast allows it.
        for (const radius of [5, 3, 1])
          for (const cell of safe)
            if (
              s.buoys.length < 3 &&
              s.buoys.every((b) => dist(b, cell, 8) >= radius) &&
              cell !== s.harbour
            )
              s.buoys.push(cell);
      }
      connect(s);
      s.round++;
    }
  },
  end(s) {
    if (rescued(s))
      return finish("合作扫雷", true, "已救回全部浮标，标出至少五颗雷", {
        opened: s.open.length,
      });
    return mine.end(s);
  },
  bot(s, q) {
    return mine.bot(s, q);
  },
};
