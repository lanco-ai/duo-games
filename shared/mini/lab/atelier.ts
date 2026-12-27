import {
  game,
  index,
  bad,
  finish,
  other,
  pick,
  range,
  shuffle,
  type Seat,
  type MiniDef,
} from "./tools";
import { evaluate, twentyfour } from "../games/coop";

const drawings = [
  ["纸船", "0010000110001111111101110"],
  ["花苞", "0111011111011100010000110"],
  ["猫脸", "1000111111101011111101110"],
  ["钻石", "0111011111011100101000100"],
  ["蘑菇", "0111011111111110010001110"],
  ["铃铛", "0010001110011101111100100"],
];
const bits = (v: number) => range(5).map((i) => Number(!!(v & (1 << i))));
const clues = (v: number) =>
  bits(v)
    .join("")
    .split("0")
    .filter(Boolean)
    .map((t) => t.length)
    .join(" ") || "0";
const mask = (pic: number, i: number) =>
  range(5).reduce(
    (m, j) =>
      m + (Number(drawings[pic][1][i < 5 ? 5 * i + j : i - 5 + j * 5]) << j),
    0,
  );
function lines(pic: number) {
  return range(10).map((i) => mask(pic, i));
}
type Loom = {
  r: number;
  round: number;
  level: number;
  pages: number[];
  done: boolean;
  erased: number;
  turn: Seat;
  board: number[];
  filled: boolean[];
};
function weave(s: Loom, i: number, v: number) {
  const js = range(5).map((j) => (i < 5 ? 5 * i + j : i - 5 + j * 5));
  if (js.some((k, j) => s.board[k] >= 0 && s.board[k] !== bits(v)[j])) bad();
  const solution = mask(s.pages[s.level], i);
  if (clues(solution) !== clues(v)) bad();
  if (solution !== v) {
    s.erased++;
    s.turn = other(s.turn);
    s.round++;
    return;
  }
  js.forEach((k, j) => (s.board[k] = bits(v)[j]));
  s.filled[i] = true;
  s.round++;
  s.turn = other(s.turn);
  if (s.board.every((x) => x >= 0)) {
    if (s.level === 2) s.done = true;
    else {
      s.level++;
      s.board.fill(-1);
      s.filled.fill(false);
    }
  }
}
export const nonogram = game<Loom>("nonogram", {
  init(r) {
    const s: Loom = {
      r,
      round: 0,
      level: 0,
      turn: 0,
      pages: [],
      done: false,
      filled: Array(10).fill(false),
      erased: 0,
      board: Array(25).fill(-1),
    };
    s.pages = [pick(s, [1, 4]), pick(s, [2, 5]), pick(s, [0, 3])];
    return s;
  },
  view(s, q) {
    const { board, level, erased, filled } = s;
    const values = lines(s.pages[level]);
    return {
      turn: s.turn,
      scoreLabel: "绣样 " + (level + 1) + "/3",
      status:
        q === s.turn
          ? q
            ? "选竖线，穿一整列"
            : "选横线，织一整行"
          : "TA 在穿线 · 交点就是你的线索",
      lab: {
        board,
        level,
        erased,
        filled,
        clues: values.map(clues),
        options: values.map((v, i) =>
          range(32).filter(
            (x) =>
              clues(x) === clues(v) &&
              bits(x).every((b, j) => {
                const k = i < 5 ? 5 * i + j : i - 5 + j * 5;
                return board[k] < 0 || board[k] === b;
              }),
          ),
        ),
      },
    };
  },
  play(s, q, p) {
    const i = index(p.i, 5) + 5 * q;
    if (s.filled[i]) bad();
    weave(s, i, index(p.v, 32));
  },
  auto(s, q) {
    const i = range(5).find((i) => !s.filled[5 * q + i])!;
    return { i, v: mask(s.pages[s.level], 5 * q + i) };
  },
  end: (s) =>
    s.done || s.erased >= 9
      ? finish("合作数织", s.done, "拆线 " + s.erased + " 次", {
          erased: s.erased,
        })
      : null,
});

type Paint = {
  r: number;
  level: number;
  round: number;
  guide: Seat;
  board: number[];
  pages: number[];
  cursor: number;
  brush: number;
  credit: number;
  errors: number;
  done: boolean;
  receipt: number[];
};
const photo = (s: Paint) => drawings[s.pages[s.level]][1].split("").map(Number);
// Translate a square on the master plate into the partner's print coordinates.
function imprint(i: number, level: number) {
  const x = i % 5,
    y = Math.floor(i / 5);
  return level === 0 ? i : level === 1 ? (4 - y) * 5 + x : x * 5 + 4 - y;
}
const targetPrint = (s: Paint) => {
  const target: number[] = [];
  photo(s).forEach((ink, i) => (target[imprint(i, s.level)] = ink));
  return target;
};
function checkPaint(s: Paint) {
  const target = targetPrint(s);
  if (s.board.join("") !== target.join("")) {
    s.errors++;
    s.receipt = range(5).map(
      (i) =>
        s.board
          .slice(5 * i, 5 * i + 5)
          .filter((v, k) => v !== target[5 * i + k]).length,
    );
    return;
  }
  if (s.level === 2) s.done = true;
  else {
    s.level++;
    s.guide = other(s.guide);
    s.cursor = -1;
    s.credit = 3;
    s.receipt = [];
    s.board.fill(0);
  }
}
export const pixeltrace = game<Paint>("pixeltrace", {
  init(r) {
    const s: Paint = {
      r,
      level: 0,
      round: 0,
      guide: 0,
      pages: [],
      board: Array(25).fill(0),
      credit: 3,
      receipt: [],
      cursor: -1,
      brush: 0,
      errors: 0,
      done: false,
    };
    s.pages = shuffle(s, range(drawings.length)).slice(0, 3);
    return s;
  },
  view(s, q) {
    const { guide, level, board, cursor, brush, credit, receipt, errors } = s;
    return {
      turn: null,
      scoreLabel: "印版 " + (level + 1) + "/3",
      status:
        q === guide
          ? "你看原稿 · 选一笔发倒影提示"
          : "你来拓印 · 根据 TA 的指示下印",
      lab: {
        guide,
        level,
        board:
          q === guide ? range(25).map((i) => board[imprint(i, level)]) : board,
        cursor: q !== guide && cursor >= 0 ? imprint(cursor, level) : cursor,
        brush,
        credit,
        receipt,
        errors,
        ...(q === guide
          ? { pic: photo(s), name: drawings[s.pages[level]][0] }
          : {}),
      },
    };
  },
  play(s, q, p) {
    if (q === s.guide) {
      const i = index(p.i, 25);
      if (!s.credit || s.cursor === i || !photo(s)[i]) bad();
      s.credit--;
      s.cursor = i;
      return;
    }
    if (p.check === true) {
      checkPaint(s);
      s.round++;
      return;
    }
    const i = index(p.i, 25),
      b = index(p.b, 5),
      stamp = [[0], [0, 1], [0, 5], [0, 1, 5], [0, 1, 2]][b];
    if (stamp.some((j) => i + j >= 25 || (i % 5) + (j % 5) >= 5)) bad();
    for (const j of stamp) s.board[i + j] ^= 1;
    s.brush = b;
    s.receipt = [];
    s.round++;
  },
  auto(s, q) {
    if (q === s.guide) return null;
    const target = targetPrint(s);
    const i = s.board.findIndex((v, j) => v !== target[j]);
    return i < 0 ? { check: true } : { i, b: 0 };
  },
  end: (s) =>
    s.done || s.errors >= 6
      ? finish("照描小画", s.done, "核对失误 " + s.errors + " 次", {
          done: +s.done,
        })
      : null,
});

const signs = ["+", "−", "×", "÷"];
function value(t: string) {
  const [a, b] = evaluate(t).value;
  return b === 1 ? String(a) : a + "/" + b;
}
function join(a: string, b: string, k: number) {
  return "(" + a + ["+", "-", "×", "÷"][k] + b + ")";
}
type Pot = ReturnType<typeof twentyfour.init> & {
  store: string[][];
  turn: Seat;
  tries: number;
  feedback: string;
  nonce: number;
};
function works(pool: string[]): number[] | null {
  if (pool.length === 1) return value(pool[0]) === "24" ? [] : null;
  for (let a = 0; a < pool.length; a++)
    for (let b = 0; b < pool.length; b++)
      if (a !== b)
        for (let k = 0; k < 4; k++) {
          if (k === 3 && value(pool[b]) === "0") continue;
          const m = join(pool[a], pool[b], k);
          if (works([...pool.filter((_, i) => i !== a && i !== b), m]))
            return [a, b, k];
        }
  return null;
}
const pool = (s: Pot) => s.store.at(-1) || s.hand.map(String);
function recipe(s: Pot) {
  s.store = [];
  s.turn = (s.round % 2) as Seat;
  s.tries = 0;
}
export const forge = game<Pot>("24", {
  init(r) {
    return {
      ...twentyfour.init(r),
      store: [],
      turn: 0,
      tries: 0,
      nonce: 0,
      feedback: "",
    };
  },
  view(s, q) {
    const pieces = pool(s);
    return {
      turn: null,
      scoreLabel: "炼金 " + Math.min(5, s.round + 1) + "/5",
      status:
        s.turn === q
          ? "选两瓶和一种运算，交给搭档"
          : "等搭档调配 · 你来接下一步",
      lab: {
        values: pieces.map(value),
        pieces,
        turn: s.turn,
        hand: s.hand,
        skip: s.skip,
        tries: s.tries,
        feedback: s.feedback,
        rev: s.nonce,
        op: signs,
        solved: s.combos,
      },
    };
  },
  play(s, q, p) {
    if (p.rev !== s.nonce) bad("STALE");
    if (p.skip === true) {
      if (s.skip[q]) bad();
      twentyfour.act(s, q, "skip", {}, 0);
      if (!s.skip[q]) {
        recipe(s);
        s.feedback = s.log.at(-1) ?? "";
      }
      s.nonce++;
      return;
    }
    if (s.turn !== q) bad("NOT_YOUR_TURN");
    if (p.undo === true) {
      if (!s.store.length) bad();
      s.store.pop();
      s.turn = other(q);
      s.nonce++;
      s.feedback = "撤回一瓶";
      return;
    }
    const cards = pool(s),
      a = index(p.a, cards.length),
      b = index(p.b, cards.length),
      k = index(p.k, 4);
    if (a === b || (k === 3 && value(cards[b]) === "0")) bad();
    const v = join(cards[a], cards[b], k);
    const next = [...cards.filter((_, i) => i !== a && i !== b), v];
    s.nonce++;
    s.skip = [false, false];
    s.feedback =
      value(cards[a]) +
      " " +
      signs[k] +
      " " +
      value(cards[b]) +
      " = " +
      value(v);
    if (next.length > 1) {
      s.store.push(next);
      s.turn = other(q);
      return;
    }
    if (value(v) !== "24") {
      s.tries++;
      s.feedback += " · 换个配方";
      s.store = [];
      s.turn = other(q);
      return;
    }
    twentyfour.act(s, q, "answer", { text: v }, 0);
    s.score[other(q)]++;
    s.combos++;
    recipe(s);
    s.feedback = v + " = 24 · 调配成功";
  },
  auto(s, q) {
    if (s.turn !== q) return null;
    const [a, b, k] = works(pool(s))!;
    return { a, b, k, rev: s.nonce };
  },
  end: (s) =>
    s.round >= 5
      ? finish("算 24 点", s.combos === 5, "成功调配 " + s.combos + " / 5 瓶", {
          score0: s.score[0],
          score1: s.score[1],
        })
      : null,
});

// Both players seal their own tray. Changing either side invalidates both seals.
type Mint = {
  seals: boolean[];
  r: number;
  round: number;
  level: number;
  n: number;
  heavy: boolean;
  fake: number;
  solved: number;
  tries: number;
  trays: number[][];
  votes: number[];
  history: { left: number[]; right: number[]; dir: number }[];
  done: boolean;
  news: string;
};
function mintPage(s: Mint) {
  s.n = [6, 9, 12][s.level];
  s.heavy = s.level === 0 || (s.level === 2 && pick(s, [false, true]));
  s.fake = pick(s, range(s.n));
  s.history = [];
  s.tries = 0;
  s.seals = [false, false];
  s.votes = [-1, -1];
  s.trays = [[], []];
}
function suspects(s: Mint) {
  return range(s.n).filter((i) =>
    s.history.every(
      ({ left, right, dir }) =>
        (Number(left.includes(i)) - Number(right.includes(i))) *
          (s.heavy ? 1 : -1) ===
        dir,
    ),
  );
}
export const coins = game<Mint>("coins", {
  init(r) {
    const s: Mint = {
      r,
      seals: [false, false],
      level: 0,
      n: 0,
      heavy: true,
      fake: 0,
      solved: 0,
      tries: 0,
      trays: [],
      votes: [],
      history: [],
      done: false,
      news: "",
      round: 0,
    };
    mintPage(s);
    return s;
  },
  view(s, q) {
    const { n, level, heavy, tries, history, votes, trays, news, solved } = s;
    return {
      turn: null,
      scoreLabel: "铸币局 " + (level + 1) + "/3",
      status:
        "本局假币偏" +
        (heavy ? "重" : "轻") +
        " · 你管" +
        (q ? "右盘" : "左盘"),
      lab: {
        seals: s.seals,
        n,
        level,
        heavy,
        tries,
        history,
        votes,
        trays,
        news,
        solved,
        suspects: suspects(s),
      },
    };
  },
  play(s, q, p) {
    if (p.vote !== undefined) {
      const i = index(p.vote, s.n);
      if (!suspects(s).includes(i)) bad();
      s.votes[q] = s.votes[q] === i ? -1 : i;
      if (s.votes[0] === i && s.votes[1] === i) {
        const win = i === s.fake;
        if (win) s.solved++;
        s.news =
          "上局 " + (s.fake + 1) + " 号是假币 · " + (win ? "认对了" : "猜错了");
        s.round++;
        if (s.level === 2) s.done = true;
        else {
          s.level++;
          mintPage(s);
        }
      }
      return;
    }
    if (s.tries >= 3) bad();
    if (p.weigh) {
      const [left, right] = s.trays;
      if (!left.length || left.length !== right.length) bad();
      if (s.seals[q]) bad();
      s.seals[q] = true;
      if (!s.seals[other(q)]) return;
      s.seals = [false, false];
      const dir =
        (Number(left.includes(s.fake)) - Number(right.includes(s.fake))) *
        (s.heavy ? 1 : -1);
      s.history.push({ left, right, dir });
      s.tries++;
      s.trays = [[], []];
      s.votes = [-1, -1];
      s.round++;
      return;
    }
    const i = index(p.i, s.n);
    if (s.trays[other(q)].includes(i)) bad();
    const side = s.trays[q];
    if (side.includes(i)) side.splice(side.indexOf(i), 1);
    else {
      if (side.length >= Math.floor(s.n / 2)) bad();
      side.push(i);
    }
    s.seals = [false, false];
  },
  auto(s, q) {
    const left = suspects(s);
    if (left.length <= 1 || s.tries >= 3)
      return s.votes[q] === s.fake ? null : { vote: s.fake };
    const n = Math.ceil(left.length / 3),
      target = left.slice(n * q, n * q + n),
      i = target.find((v) => !s.trays[q].includes(v));
    if (i !== undefined) return { i };
    if (s.seals[q]) return null;
    return s.trays[0].length === s.trays[1].length ? { weigh: true } : null;
  },
  end: (s) =>
    s.done
      ? finish("找假币", s.solved === 3, "辨出 " + s.solved + " 枚假币", {
          solved: s.solved,
        })
      : null,
});
