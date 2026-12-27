import {
  game,
  index,
  bad,
  dist,
  finish,
  other,
  pick,
  range,
  shuffle,
  zero,
  type Seat,
} from "./tools";

// Cantilevers. The new floor's centre and its loaded side must be supported.
type Deck = { x: number; w: number; weight: number };
type Tower = {
  r: number;
  round: number;
  turn: Seat;
  slabs: Deck[];
  score: [number, number];
  wind: number;
  load: number;
  stock: number[];
  hearts: number;
  targets: number[];
};
const width = (s: Tower) =>
  s.slabs.length <= 4 ? 5 : s.slabs.length <= 8 ? 4 : 3;
const balance = (s: Tower, x: number, w: number) => {
  const prev = s.slabs.at(-1)!,
    pivot = x + w / 2 + s.wind * 0.32 + s.load * 0.38;
  return pivot >= prev.x + 0.45 && pivot <= prev.x + prev.w - 0.45;
};
function supply(s: Tower) {
  s.wind = pick(s, s.slabs.length > 8 ? [-2, 2] : [-1, 0, 1]);
  s.load = pick(s, [-1, 1]);
  const w = width(s);
  s.stock = [w, w + 1];
  s.targets = shuffle(s, range(9)).slice(0, 2);
}
function place(s: Tower, b: number, x: number) {
  const w = s.stock[b],
    safe = balance(s, x, w);
  return { safe, stars: s.targets.filter((t) => t >= x && t < x + w).length };
}
export const stack = game<Tower>("stack", {
  init(r) {
    const s: Tower = {
      r,
      turn: (r % 2) as Seat,
      round: 0,
      slabs: [{ x: 1, w: 7, weight: 0 }],
      score: zero(),
      wind: 0,
      load: 0,
      stock: [],
      targets: [],
      hearts: 3,
    };
    supply(s);
    return s;
  },
  view(s, q) {
    const { slabs, targets, stock, wind, load, hearts } = s;
    return {
      turn: s.turn,
      score: s.score,
      scoreLabel: "塔高 " + (slabs.length - 1) + "/12",
      status:
        q === s.turn
          ? "选一根梁，点落位。重锤要压在下层梁上"
          : "TA 正在铺梁，下一层你来接",
      lab: {
        slabs,
        targets,
        stock,
        wind,
        load,
        hearts,
        slots: stock.map((w, b) => range(10 - w).map((x) => place(s, b, x))),
      },
    };
  },
  play(s, q, p) {
    const b = index(p.b, s.stock.length),
      w = s.stock[b],
      x = index(p.x, 10 - w);
    const { safe, stars } = place(s, b, x);
    if (safe) {
      s.slabs.push({ x, w, weight: s.load });
      s.score[q] += 1 + stars;
      // Spending the long beam gives the other builder a wider foundation but a smaller reserve.
      s.turn = other(q);
      s.round++;
      const spent = s.stock.length > 1 && w === Math.max(...s.stock);
      supply(s);
      if (spent)
        s.stock = s.stock[0] === 3 ? [3] : [s.stock[0], s.stock[0] - 1];
    } else {
      s.hearts--;
      s.round++;
      s.turn = other(q);
    }
  },
  auto(s) {
    return s.stock
      .flatMap((w, b) =>
        range(10 - w).map((x) => ({ x, b, ...place(s, b, x) })),
      )
      .filter((p) => p.safe)
      .sort((a, b) => b.stars - a.stars)[0];
  },
  end(s) {
    if (s.hearts && s.slabs.length <= 12) return null;
    return finish(
      "叠叠高",
      s.hearts > 0,
      "垒起 " +
        (s.slabs.length - 1) +
        " 层 · 采到 " +
        (s.score[0] + s.score[1] - s.slabs.length + 1) +
        " 颗星",
      { score0: s.score[0], score1: s.score[1] },
    );
  },
});

// The star map and the switch network are the same graph. Each seat controls
// one spectrum. Scramble by actual moves, so the reverse sequence is a proof.
type Sky = {
  r: number;
  level: number;
  round: number;
  nodes: number[][];
  edges: number[][];
  on: boolean[];
  key: number[];
  moves: number;
  done: boolean;
  mark: number;
};
function flip(s: Sky, i: number) {
  for (const j of [
    i,
    ...s.edges.filter((e) => e.includes(i)).map((e) => e.find((x) => x !== i)!),
  ])
    s.on[j] = !s.on[j];
  const k = s.key.indexOf(i);
  if (k < 0) s.key.push(i);
  else s.key.splice(k, 1);
}
function chart(s: Sky) {
  const n = [7, 10, 13][s.level];
  s.nodes = range(n).map((i) => {
    const a = (i * 2 * Math.PI) / (n - 1);
    return i === n - 1
      ? [50, 49]
      : [50 + 39 * Math.sin(a), 49 - 39 * Math.cos(a)];
  });
  s.edges = range(n - 1).map((i) => [i, (i + 1) % (n - 1)]);
  for (let i = 0; i < n - 1; i += s.level === 1 ? 3 : 2)
    s.edges.push([i, n - 1]);
  if (s.level === 2) s.edges.push([1, 5], [7, 11]);
  do {
    s.on = range(n).map(() => false);
    s.key = [];
    for (const i of shuffle(s, range(n)).slice(0, 3 + 2 * s.level)) flip(s, i);
  } while (
    s.on.filter(Boolean).length < 2 ||
    !s.key.some((i) => i % 2) ||
    !s.key.some((i) => !(i % 2))
  );
  s.mark = -1;
}
export const lights = game<Sky>("lights", {
  init(r) {
    const s: Sky = {
      r,
      round: 0,
      level: 0,
      nodes: [],
      edges: [],
      on: [],
      key: [],
      moves: 0,
      done: false,
      mark: -1,
    };
    chart(s);
    return s;
  },
  view(s, q) {
    const { nodes, edges, on, level, moves, mark } = s;
    return {
      turn: null,
      scoreLabel: "星图 " + (level + 1) + "/3",
      status: "你管" + (q ? "蓝" : "橙") + "星 · 翻转自身和直连星",
      lab: { nodes, edges, on, level, moves, mark },
    };
  },
  play(s, q, p) {
    const i = index(p.i, s.on.length);
    if (i % 2 !== q) bad();
    flip(s, i);
    s.moves++;
    s.mark = i;
    s.round++;
    if (!s.on.some(Boolean)) {
      if (s.level === 2) s.done = true;
      else {
        s.level++;
        chart(s);
      }
    }
  },
  auto(s, q) {
    const i = s.key.find((x) => x % 2 === q);
    return i === undefined ? null : { i };
  },
  end: (s) =>
    s.done || s.moves >= 45
      ? finish("双人关灯", s.done, "切换 " + s.moves + " 次", {
          moves: s.moves,
        })
      : null,
});

type Shift = { axis: number; line: number; by: number };
type Slide = {
  r: number;
  round: number;
  n: number;
  level: number;
  board: number[];
  route: number[];
  trail: Shift[];
  solution: Shift[];
  moves: number;
  done: boolean;
};
function shift(s: Slide, p: Shift) {
  const { axis, line, by } = p,
    n = s.n;
  const cells = range(n).map((i) => (axis ? i * n + line : line * n + i)),
    was = s.board.slice();
  cells.forEach((c, i) => (s.board[c] = was[cells[(i - by + n) % n]]));
}
function deal(s: Slide) {
  s.n = s.level === 2 ? 4 : 3;
  s.trail = [];
  s.solution = [];
  s.board = range(s.n ** 2);
  for (let i = 0; i < 4 + 2 * s.level; i++) {
    const p = { axis: i % 2, line: pick(s, range(s.n)), by: pick(s, [1, -1]) };
    shift(s, p);
    s.solution.unshift({ ...p, by: -p.by });
  }
  if (s.board.every((x, i) => i === x)) deal(s);
}
export const slider = game<Slide>("slider", {
  init(r) {
    const s: Slide = {
      r,
      round: 0,
      n: 3,
      level: 0,
      board: [],
      route: [],
      trail: [],
      solution: [],
      moves: 0,
      done: false,
    };
    s.route = shuffle(s, range(6)).slice(0, 3);
    deal(s);
    return s;
  },
  view(s, q) {
    const { n, board, level, route, moves } = s;
    return {
      turn: null,
      scoreLabel: "旅程 " + (level + 1) + "/3",
      status: q ? "上下滑动一列 · TA 移动整行" : "左右滑动一行 · TA 移动整列",
      lab: { n, board, level, route, moves, undo: s.trail.length > 0 },
    };
  },
  play(s, q, p) {
    if (p.undo === true) {
      const last = s.trail.pop();
      if (!last) throw Error("INVALID");
      shift(s, { ...last, by: -last.by });
    } else {
      const line = index(p.line, s.n);
      if (p.by !== 1 && p.by !== -1) bad();
      const m = { axis: q, line, by: p.by };
      shift(s, m);
      s.trail.push(m);
      s.moves++;
    }
    s.round++;
    if (s.board.every((x, i) => i === x)) {
      if (s.level === 2) s.done = true;
      else {
        s.level++;
        deal(s);
      }
    }
  },
  auto(s, q) {
    const p = s.solution[s.trail.length];
    return p?.axis === q ? p : null;
  },
  end: (s) =>
    s.done || s.moves >= 60
      ? finish("双人滑块", s.done, "平移 " + s.moves + " 次", {
          moves: s.moves,
        })
      : null,
});

// Twin number tiles: each pair is a small two-cell cage in a valid Latin grid.
type Cage = {
  r: number;
  round: number;
  level: number;
  turn: Seat;
  n: number;
  solution: number[];
  board: number[];
  cages: number[][];
  mistakes: number;
  done: boolean;
  miss: number;
};
// Reject ambiguous cages. A move must have the same answer in every
// completion compatible with the visible row, column, box and sum clues.
export function cageSolutions(
  board: number[],
  n: number,
  cages: number[][],
  sums: number[],
) {
  const cells = board.slice();
  function fits(i: number, v: number) {
    const row = Math.floor(i / n),
      col = i % n;
    return !cells.some(
      (x, j) =>
        x === v &&
        (Math.floor(j / n) === row ||
          j % n === col ||
          (Math.floor(j / (2 * n)) === Math.floor(row / 2) &&
            Math.floor((j % n) / (n / 2)) === Math.floor(col / (n / 2)))),
    );
  }
  function search(k: number): number {
    if (k === cages.length) return 1;
    const [a, b] = cages[k];
    let total = 0;
    for (let x = 1; x <= n && total < 2; x++) {
      const y = sums[k] - x;
      if (x === y || y < 1 || y > n || !fits(a, x) || !fits(b, y)) continue;
      cells[a] = x;
      cells[b] = y;
      total += search(k + 1);
      cells[a] = cells[b] = 0;
    }
    return total;
  }
  return search(0);
}
function sudokuPage(s: Cage) {
  const n = (s.n = s.level ? 6 : 4),
    d = shuffle(s, range(n)).map((i) => i + 1);
  s.solution = range(n * n).map(
    (i) =>
      d[((i % n) + (Math.floor(i / n) * n) / 2 + Math.floor(i / (2 * n))) % n],
  );
  const cages = shuffle(s, range((n * n) / 2)).map((i) =>
    s.level === 1
      ? [
          2 * n * Math.floor(i / n) + (i % n),
          2 * n * Math.floor(i / n) + (i % n) + n,
        ]
      : [2 * i, 2 * i + 1],
  );
  s.cages = [];
  s.board = s.solution.slice();
  s.miss = -1;
  for (const [a, b] of cages) {
    s.cages.push([a, b]);
    s.board[a] = s.board[b] = 0;
    if (
      cageSolutions(
        s.board,
        n,
        s.cages,
        s.cages.map(([x, y]) => s.solution[x] + s.solution[y]),
      ) !== 1
    ) {
      s.cages.pop();
      s.board[a] = s.solution[a];
      s.board[b] = s.solution[b];
    }
    if (s.cages.length === [4, 7, 11][s.level]) break;
  }
}
export const sudoku = game<Cage>("sudoku", {
  init(r) {
    const s: Cage = {
      r,
      round: 0,
      level: 0,
      n: 4,
      solution: [],
      board: [],
      cages: [],
      mistakes: 0,
      turn: 0,
      miss: -1,
      done: false,
    };
    sudokuPage(s);
    return s;
  },
  view(s, q) {
    const { board, cages, n, level, mistakes, miss } = s;
    return {
      turn: null,
      scoreLabel: "双生宫 " + (level + 1) + "/3",
      status:
        s.turn === q
          ? "找一对数填进相邻空格，和要对"
          : "轮到 TA 填数 · 你可以指定下一对",
      lab: {
        board,
        n,
        level,
        miss,
        mistakes,
        turn: s.turn,
        cages: cages.map(([a, b]) => [a, b, s.solution[a] + s.solution[b]]),
      },
    };
  },
  play(s, q, p) {
    const k = index(p.k, s.cages.length),
      [a, b] = s.cages[k];
    if (s.turn !== q) {
      if (!p.point || s.miss === a) bad();
      s.miss = a;
      return;
    }
    const x = index(p.x, s.n + 1),
      y = index(p.y, s.n + 1);
    if (!x || !y || x === y || x + y !== s.solution[a] + s.solution[b]) bad();
    if (s.solution[a] !== x) {
      s.mistakes++;
      s.miss = a;
    } else {
      s.board[a] = x;
      s.board[b] = y;
      s.cages.splice(k, 1);
      s.miss = -1;
    }
    s.turn = other(q);
    s.round++;
    if (!s.cages.length) {
      if (s.level === 2) s.done = true;
      else {
        s.level++;
        sudokuPage(s);
      }
    }
  },
  auto(s, q) {
    const [a, b] = s.cages[0];
    return q === s.turn ? { k: 0, x: s.solution[a], y: s.solution[b] } : null;
  },
  end: (s) =>
    s.done || s.mistakes === 6
      ? finish("双人数独", s.done, "失误 " + s.mistakes + " 次", {
          mistakes: s.mistakes,
        })
      : null,
});
