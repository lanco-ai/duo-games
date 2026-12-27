import {
  game,
  index,
  bad,
  finish,
  duel,
  other,
  pick,
  range,
  shuffle,
  zero,
  type Seat,
  type MiniDef,
} from "./tools";
import { pat7 as drum } from "../games/action";

type Den = {
  struck: boolean;
  r: number;
  round: number;
  turn: Seat;
  den: number;
  mole: number;
  decoy: number;
  gold: boolean;
  score: [number, number];
  deadline: number;
  streak: number;
  news: string;
  miss: number;
};
function hide(s: Den, t: number) {
  s.mole = pick(
    s,
    range(12).filter((i) => i !== s.mole),
  );
  s.den = pick(
    s,
    range(12).filter((i) => i !== s.mole),
  );
  s.decoy =
    s.round >= 5
      ? pick(
          s,
          range(12).filter((i) => i !== s.mole && i !== s.den),
        )
      : -1;
  s.gold = s.round % 4 === 3;
  s.deadline = t + [6200, 4800, 3500][Math.min(2, Math.floor(s.round / 5))];
}
function advance(s: Den, t: number, ok: boolean) {
  if (ok) {
    s.streak++;
    const pts = 1 + Number(s.gold) + Number(s.streak % 3 === 0);
    s.score[0] += pts;
    s.score[1] += pts;
    s.news = "逮住了！ 双方 +" + pts;
  } else {
    s.miss++;
    s.streak = 0;
    s.news = "溜走了，换边围堵";
  }
  s.round++;
  s.turn = other(s.turn);
  s.struck = false;
  if (s.round < 15 && s.miss < 6) hide(s, t);
  else s.deadline = 0;
}
export const whack = game<Den>("whack", {
  init(r) {
    const s: Den = {
      r,
      round: 0,
      turn: (r % 2) as Seat,
      score: zero(),
      den: 0,
      mole: 0,
      decoy: -1,
      deadline: 0,
      gold: false,
      streak: 0,
      news: "",
      miss: 0,
      struck: false,
    };
    hide(s, 0);
    s.deadline = 0;
    return s;
  },
  clock: ["deadline"],
  tick(s, t) {
    if (!s.deadline || s.round >= 15 || t < s.deadline) return false;
    advance(s, t, false);
    return true;
  },
  view(s, q) {
    const {
      round,
      mole,
      den,
      decoy,
      gold,
      streak,
      turn,
      struck,
      deadline,
      miss,
      news,
    } = s;
    return {
      turn: null,
      score: s.score,
      scoreLabel: "围捕 " + (round + 1) + "/15",
      status:
        q === turn
          ? struck
            ? "你已封洞，等 TA 敲鼠"
            : "先堵住带脚印的洞口"
          : struck
            ? "趁现在，敲地鼠！"
            : "盯住地鼠 · 等搭档先封洞",
      lab: {
        round,
        mole,
        den,
        decoy,
        gold,
        streak,
        turn,
        struck,
        deadline,
        miss,
        news,
      },
    };
  },
  play(s, q, p, t) {
    const i = index(p.i, 12);
    if (s.deadline && t >= s.deadline) {
      advance(s, t, false);
      return;
    }
    if (q !== (s.struck ? other(s.turn) : s.turn)) bad("NOT_YOUR_TURN");
    if (!s.struck && i === s.den) {
      s.struck = true;
      s.deadline = t + [3700, 2600, 1900][Math.floor(s.round / 5)];
      if (s.round >= 10) [s.mole, s.decoy] = [s.decoy, s.mole];
    } else advance(s, t, s.struck && i === s.mole);
  },
  auto: (s, q) =>
    q === (s.struck ? other(s.turn) : s.turn)
      ? { i: s.struck ? s.mole : s.den }
      : null,
  end: (s) =>
    s.round >= 15 || s.miss >= 6
      ? finish(
          "打地鼠",
          s.miss <= 5,
          "成功围捕 " + (s.round - s.miss) + " 只，逃走 " + s.miss + " 只",
          { score0: s.score[0], score1: s.score[1], caught: s.round - s.miss },
        )
      : null,
});

type Trail = {
  r: number;
  round: number;
  board: number[];
  level: number;
  slips: [number, number];
  next: [number, number];
  score: [number, number];
  last: number[];
  bonus: number;
  lock: number[];
  shared: number;
};
function relay(s: Trail) {
  s.board = shuffle(s, range([9, 16, 25][s.level])).map((i) => i + 1);
  s.last = [-1, -1];
  s.bonus = 0;
  s.lock = [-1, -1];
  s.next = [1, s.board.length];
}
const target = (s: Trail) => s.next[0] === s.next[1];
export const schulte = game<Trail>("schulte", {
  init(r) {
    const s: Trail = {
      r,
      round: 0,
      board: [],
      level: 0,
      next: zero(),
      score: zero(),
      slips: zero(),
      last: [],
      bonus: 0,
      lock: [],
      shared: 0,
    };
    relay(s);
    return s;
  },
  view(s, q) {
    const { board, level, slips, next, lock, last, shared } = s;
    return {
      turn: null,
      score: s.score,
      scoreLabel: "合流 " + (level + 1) + "/3",
      status: target(s)
        ? lock[q] >= 0
          ? "已到桥心，等 TA"
          : "桥心会合 · 都点 " + next[q]
        : q
          ? "从大到小找数，与 TA 会合"
          : "从小到大找数，与 TA 会合",
      lab: { board, level, slips, next, lock, last, shared },
    };
  },
  play(s, q, p) {
    const i = index(p.i, s.board.length);
    if (s.lock[q] !== -1 || s.board[i] < s.next[0] || s.board[i] > s.next[1])
      bad();
    if (s.board[i] !== s.next[q]) {
      s.slips[q]++;
      s.score[q] = Math.max(0, s.score[q] - 1);
      s.round++;
      return;
    }
    if (target(s)) {
      s.lock[q] = i;
      if (s.lock[other(q)] === -1) return;
      s.shared++;
      s.score[0]++;
      s.score[1]++;
      s.level++;
      if (s.level < 3) relay(s);
    } else {
      s.score[q]++;
      s.next[q] += q ? -1 : 1;
      s.last[q] = i;
      if (s.level >= 1) {
        const free = range(s.board.length).filter(
          (j) => s.board[j] >= s.next[0] && s.board[j] <= s.next[1],
        );
        const part =
          s.level === 1
            ? free.filter((j) => Math.floor(i / 4) === Math.floor(j / 4))
            : free.filter(
                (j) =>
                  i % 5 === j % 5 || Math.floor(i / 5) === Math.floor(j / 5),
              );
        if (part.length > 1) {
          const values = part.map((j) => s.board[j]);
          part.forEach((j, k) => (s.board[j] = values[(k + 1) % part.length]));
        }
      }
    }
    s.round++;
  },
  auto: (s, q) => (s.lock[q] === -1 ? { i: s.board.indexOf(s.next[q]) } : null),
  end: (s) =>
    s.level === 3 ? duel("数字快找", s.score, ["三次桥心会合"]) : null,
});

type Dye = {
  r: number;
  round: number;
  level: number;
  word: number[];
  ink: number[];
  base: number[];
  mode: number[];
  keys: number[];
  votes: number[];
  score: [number, number];
  correct: number;
  last: string;
};
const dyes = ["红", "黄", "蓝"];
function palette(s: Dye) {
  s.level = Math.min(2, Math.floor(s.round / 4));
  s.keys = shuffle(s, [0, 1, 2]);
  s.word = [];
  s.ink = [];
  s.base = [];
  s.mode = [];
  s.votes = [-1, -1];
  for (const i of [0, 1]) {
    const k = pick(s, range(s.level + 1));
    s.mode.push(k);
    const a = shuffle(
      s,
      range(3).filter((c) => c !== s.keys[i]),
    );
    a.splice(k, 0, s.keys[i]);
    s.word.push(a[0]);
    s.ink.push(a[1]);
    s.base.push(a[2]);
  }
}
export const stroop = game<Dye>("stroop", {
  init(r) {
    const s: Dye = {
      r,
      round: 0,
      level: 0,
      word: [],
      ink: [],
      base: [],
      mode: [],
      keys: [],
      votes: [],
      score: zero(),
      correct: 0,
      last: "",
    };
    palette(s);
    return s;
  },
  view(s, q) {
    const { round, level, mode, word, ink, base, votes, correct, last } = s;
    return {
      turn: null,
      score: s.score,
      scoreLabel: "调色 " + (round + 1) + "/12",
      status:
        votes[q] < 0
          ? "按你的色样选颜料，双方锁色后混合"
          : "颜料已入管，等待 TA",
      lab: {
        level,
        mode: mode[q],
        word: word[q],
        ink: ink[q],
        base: base[q],
        vote: votes[q],
        partner: votes[other(q)] !== -1,
        target: s.keys[2],
        correct,
        last,
      },
    };
  },
  play(s, q, p) {
    if (s.votes[q] >= 0) bad();
    s.votes[q] = index(p.i, 3);
    if (s.votes.includes(-1)) return;
    const right = s.votes.map((v, i) => v === s.keys[i]);
    if (right.every(Boolean)) s.correct++;
    for (const k of [0, 1]) if (right[k]) s.score[k]++;
    s.last =
      (right.every(Boolean) ? "装瓶成功" : "混色失败") +
      " · 应为 " +
      dyes[s.keys[0]] +
      " + " +
      dyes[s.keys[1]];
    s.round++;
    if (s.round < 12) palette(s);
  },
  auto: (s, q) => (s.votes[q] < 0 ? { i: s.keys[q] } : null),
  end: (s) =>
    s.round >= 12
      ? finish("颜色陷阱", s.correct >= 8, "装瓶 " + s.correct + "/12", {
          correct: s.correct,
          score0: s.score[0],
          score1: s.score[1],
        })
      : null,
});

type Market = {
  r: number;
  round: number;
  level: number;
  nums: number[];
  goal: number;
  keys: number[];
  locked: boolean[];
  score: [number, number];
  last: string;
  correct: number;
};
const calc = (a: number, b: number, op: number) => [a + b, a - b, a * b][op];
function puzzle(s: Market) {
  s.level = Math.min(2, Math.floor(s.round / 3));
  s.locked = [false, false];
  const n = s.level === 2 ? 3 : 2;
  do {
    s.nums = shuffle(
      s,
      range(s.level === 2 ? 9 : 15).map((i) => 1 + i),
    ).slice(0, 6);
    const [a, b, c] = shuffle(s, range(6)),
      k = pick(s, range(s.level ? 3 : 2));
    const m = pick(s, [0, 1]);
    s.goal = calc(s.nums[a], s.nums[b], k);
    s.keys = [a, k, b];
    if (n === 3) {
      s.goal = calc(s.goal, s.nums[c], m);
      s.keys.push(m, c);
    }
  } while (s.goal <= 0 || s.goal > 99);
}
export const mathrace = game<Market>("mathrace", {
  init(r) {
    const s: Market = {
      r,
      round: 0,
      level: 0,
      nums: [],
      goal: 0,
      keys: [],
      locked: [],
      score: zero(),
      last: "",
      correct: 0,
    };
    puzzle(s);
    return s;
  },
  view(s, q) {
    const { nums, level, goal, last, locked, round } = s;
    return {
      turn: null,
      score: s.score,
      scoreLabel: "订单 " + (round + 1) + "/10",
      status: locked[q]
        ? "本单已锁，等 TA 出餐"
        : "选料拼算式，抢先凑出订单金额",
      lab: { nums, level, goal, last, locked },
    };
  },
  play(s, q, p) {
    if (s.locked[q] || !Array.isArray(p.seq) || p.seq.length !== s.keys.length)
      bad();
    const seq: number[] = p.seq,
      used = new Set<number>();
    let result = 0;
    for (let j = 0; j < seq.length; j += 2) {
      const i = index(seq[j], 6);
      if (used.has(i)) bad();
      used.add(i);
      result =
        j === 0
          ? s.nums[i]
          : calc(
              result,
              s.nums[i],
              index(seq[j - 1], j === 3 || !s.level ? 2 : 3),
            );
    }
    const win = result === s.goal;
    s.locked[q] = true;
    if (win || s.locked.every(Boolean)) {
      if (win) {
        s.score[q]++;
        s.correct++;
      }
      const best = win ? seq : s.keys;
      s.last =
        (win ? "玩家 " + (q + 1) + " 抢到 · " : "可用 ") +
        best.map((i, j) => (j % 2 ? ["+", "−", "×"][i] : s.nums[i])).join(" ") +
        " = " +
        s.goal;
      s.round++;
      if (s.round < 10) puzzle(s);
    }
  },
  auto: (s, q) => (s.locked[q] ? null : { seq: s.keys }),
  end: (s) =>
    s.round >= 10
      ? duel("口算抢答", s.score, ["完成 " + s.correct + " 单"])
      : null,
});

// Call and response: one performer proposes a whole phrase; the other must
// spot a wrong beat or accept it. A correct challenge reverses the lead.
type Song = ReturnType<typeof drum.init> & {
  phrase: number[];
  score: [number, number];
  last: string;
  caller: Seat;
  started: boolean;
};
const beat = (n: number) =>
  n >= 60 && n % 7 === 0 ? 2 : Number(n % 7 === 0 || String(n).includes("7"));
const phrase = (s: Song) =>
  range(Math.min(100 - s.n, s.n < 30 ? 3 : s.n < 60 ? 4 : 5)).map(
    (i) => s.n + i,
  );
const duration = (s: Song) => (s.n < 30 ? 18000 : s.n < 60 ? 15000 : 12000);
const reset = (s: Song, t: number) => {
  s.phrase = [];
  s.caller = s.turn;
  s.deadline = t + duration(s);
};
export const pat7: MiniDef<Song> = {
  id: "m-pat7",
  clock: ["deadline"],
  init(r) {
    const s = drum.init(r);
    return {
      ...s,
      phrase: [],
      score: zero(),
      last: "",
      caller: s.turn,
      started: false,
    };
  },
  view(s, q) {
    const answer = !!s.phrase.length;
    return {
      turn: s.turn,
      round: s.round,
      score: s.score,
      scoreLabel: "第 " + s.n + " / 99 拍",
      status:
        q !== s.turn
          ? "听下一段 · 等搭档交棒"
          : answer
            ? "挑一处错拍，或确认全对"
            : "给每个数字排鼓点，可埋一处假拍",
      blocks: [{ b: "buttons", items: [{ cmd: "rhythm", t: "交棒" }] }],
      lab: {
        phrase: s.phrase,
        nums: phrase(s),
        last: s.last,
        deadline: s.deadline,
        respond: answer,
      },
    };
  },
  tick(s, t) {
    if (s.loser !== null || s.n > 99) return false;
    if (s.deadline === null) {
      s.deadline = t + duration(s);
      return true;
    }
    if (t < s.deadline) return false;
    s.loser = s.turn;
    s.why = "玩家 " + (s.turn + 1) + " 错过节拍";
    return true;
  },
  act(s, q, c, p, t) {
    if (q !== s.turn || s.loser !== null || s.n > 99) bad();

    if (c !== "rhythm") bad();
    if (s.deadline !== null && t >= s.deadline) {
      s.loser = q;
      s.why = "没跟上节拍";
      return;
    }
    const nums = phrase(s);
    if (!s.phrase.length) {
      const values = p?.values;
      if (
        !Array.isArray(values) ||
        values.length !== nums.length ||
        values.some(
          (v) => !Number.isInteger(v) || v < 0 || v > (s.n >= 60 ? 2 : 1),
        )
      )
        bad();
      if (
        values.filter((v: number, i: number) => v !== beat(nums[i])).length > 1
      )
        bad();
      s.started = true;
      s.phrase = [...values];
      s.caller = q;
      s.turn = other(q);
      s.deadline = t + duration(s);
    } else {
      const i = index(p.i, nums.length + 1),
        wrong = s.phrase.findIndex((v, k) => v !== beat(nums[k]));
      const ok = i === (wrong < 0 ? nums.length : wrong);
      s.score[ok ? q : other(q)]++;
      s.last =
        (ok ? "听对了" : "被骗了") +
        " · " +
        (wrong < 0
          ? "全部正确"
          : nums[wrong] + " 应" + ["报数", "拍手", "双拍"][beat(nums[wrong])]);
      s.n += nums.length;
      reset(s, t);
    }
    s.round++;
  },
  bot(s, q) {
    if (q !== s.turn) return null;
    return [
      "rhythm",
      s.phrase.length
        ? { i: phrase(s).length }
        : { values: phrase(s).map(beat) },
    ];
  },
  end(s) {
    if (s.loser !== null) return drum.end(s);
    return s.n > 99
      ? {
          ...duel("拍七", s.score, [s.last]),
          stats: { ...duel("拍七", s.score, []).stats, n: 99 },
        }
      : null;
  },
};
