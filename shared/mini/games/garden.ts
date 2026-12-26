import {
  bad,
  idx,
  pick,
  rand,
  shuffle,
  together,
  type MiniDef,
  type MiniState,
} from "../kit";

const PIPE: Record<number, string> = {
  0: "",
  10: "━",
  5: "┃",
  3: "┗",
  6: "┏",
  12: "┓",
  9: "┛",
  7: "┣",
  14: "┳",
  13: "┫",
  11: "┻",
  15: "╋",
};
const rot = (t: number) => ((t << 1) | (t >> 3)) & 15;
const dirs = [
  [1, -5],
  [2, 1],
  [4, 5],
  [8, -1],
] as const;
const limit = 80;
const names = ["", "花圃", "山谷", "梯田"];
interface Garden extends MiniState {
  round: number;
  ready: [boolean, boolean];
  finished: boolean;
  targets: number[];
  link: number;
  joined: boolean;
  helpers: [number, number];
  used: boolean;
  stop: number;
  synced: number;
  tile: number[];
  sol: (number | null)[];
  taps: number;
  startTaps: number;
}
// Coordinates in the plans follow the screen. Each extra run forks at a cell
// already on the tree. Only the last row has outlets to the flower beds.
const plans = [
  [
    [
      [2, 7, 12, 11, 16, 21],
      [12, 13, 18, 23],
    ],
    [
      [2, 7, 6, 11, 16, 15, 20],
      [7, 8, 13, 18, 23],
    ],
    [
      [2, 7, 12, 17, 16, 21],
      [17, 18, 19, 24],
    ],
  ],
  [
    [
      [2, 7, 12, 17, 22],
      [7, 6, 5, 10, 15, 20],
      [12, 13, 18, 23],
    ],
    [
      [2, 1, 6, 11, 16, 21],
      [11, 12, 13, 18, 23],
      [13, 14, 19, 24],
    ],
    [
      [2, 7, 8, 13, 12, 17, 22],
      [7, 6, 11, 10, 15, 20],
      [13, 14, 19, 24],
    ],
  ],
  [
    [
      [2, 7, 12, 17, 22],
      [7, 6, 11, 16, 21],
      [6, 5, 10, 15, 20],
      [12, 13, 18, 23],
      [13, 14, 19, 24],
    ],
    [
      [2, 1, 6, 11, 12, 17, 22],
      [6, 5, 10, 15, 20],
      [11, 16, 21],
      [12, 13, 8, 9, 14, 19, 24],
      [13, 18, 23],
    ],
    [
      [2, 7, 8, 13, 18, 23],
      [8, 9, 14, 19, 24],
      [7, 6, 11, 12, 17, 22],
      [11, 16, 21],
      [16, 15, 20],
    ],
  ],
];
function flow(s: Garden) {
  const wet = new Set<number>(),
    fed: number[] = [];
  const queue = s.tile[10] & 8 ? [10] : [];
  for (const i of queue) {
    if (wet.has(i)) continue;
    wet.add(i);
    if (i % 5 === 4 && s.tile[i] & 2) fed.push(4 - Math.floor(i / 5));
    for (const [d, step] of dirs) {
      if (
        !(s.tile[i] & d) ||
        (d === 2 && i % 5 === 4) ||
        (d === 8 && i % 5 === 0)
      )
        continue;
      const j = i + step;
      if (
        j >= 0 &&
        j < 25 &&
        !wet.has(j) &&
        s.tile[j] & (((d << 2) | (d >> 2)) & 15)
      )
        queue.push(j);
    }
  }
  const bloom = s.targets.filter((col) => fed.includes(col));
  return { wet, bloom, clear: bloom.length === s.targets.length };
}
function build(s: Garden) {
  const layout = pick(s, plans[s.round]),
    mirror = rand(s) < 0.5;
  s.round++;
  s.startTaps = s.taps;
  s.ready = [false, false];
  s.targets = [];
  s.link = -1;
  s.joined = false;
  s.helpers = [-1, -1];
  s.used = false;
  const cell = (v: number) =>
    (mirror ? v % 5 : 4 - (v % 5)) * 5 + Math.floor(v / 5);
  const network = Array<number>(25).fill(0);
  network[10] = 8;
  for (const path of layout) {
    const tail = cell(path.at(-1)!);
    network[tail] |= 2;
    s.targets.push(4 - Math.floor(tail / 5));
    for (let n = 1; n < path.length; n++) {
      const a = cell(path[n - 1]),
        b = cell(path[n]);
      network[a] |= dirs.find(([, step]) => a + step === b)![0];
      network[b] |= dirs.find(([, step]) => b + step === a)![0];
    }
  }
  s.targets.sort((a, b) => a - b);
  s.sol = network.map((v) => v || null);
  const forks = network.flatMap((t, i) =>
    [7, 14, 13, 11].includes(t) ? [i] : [],
  );
  s.stop = pick(s, forks);
  // Stone islands leave space around the early forks. Later gardens add
  // loose pipes which can also be used to build alternate solutions.
  const spare = shuffle(
    s,
    network.flatMap((t, i) => (t ? [] : [i])),
  ).slice(0, [0, 3, 5, 5][s.round]);
  s.tile = network.map((t, i) => {
    let v = t || (spare.includes(i) ? pick(s, [10, 3]) : 0);
    for (let n = Math.floor(rand(s) * 4); n > 0; n--) v = rot(v);
    return v;
  });
  if (s.tile[s.stop] === network[s.stop]) s.tile[s.stop] = rot(s.tile[s.stop]);
  // All flowers start dry. Every outlet is a straight or an elbow.
  for (const col of s.targets) {
    const i = (4 - col) * 5 + 4;
    while (s.tile[i] & 2) s.tile[i] = rot(s.tile[i]);
  }
}
function lost(s: Garden, clear: boolean) {
  return s.taps >= limit && !(clear && s.round === 3);
}
export const pipes: MiniDef<Garden> = {
  id: "m-pipes",
  init(seed) {
    const s: Garden = {
      r: seed,
      link: -1,
      joined: false,
      ready: [false, false],
      finished: false,
      targets: [],
      round: 0,
      startTaps: 0,
      helpers: [-1, -1],
      used: false,
      stop: -1,
      synced: 0,
      tile: [],
      sol: [],
      taps: 0,
    };
    build(s);
    return s;
  },
  view(s, seat) {
    const { wet, bloom, clear } = flow(s),
      over = s.finished || lost(s, clear);
    return {
      round: s.round,
      turn: null,
      works: {
        link: s.link,
        joined: s.joined,
        stage: s.round,
        helpers: s.helpers,
        used: s.used,
        need: s.stop,
        done: s.synced,
        targets: s.targets,
        bloom,
        ready: s.ready,
        clear,
        spent: s.taps - s.startTaps,
      },
      status: over
        ? s.finished
          ? "三站花园全部盛开"
          : "转动次数用完了"
        : clear
          ? names[s.round] + "通关 · 全部花朵同时盛开！"
          : "分流浇花 · 同时供水 " +
            bloom.length +
            " / " +
            s.targets.length +
            " 盆",
      scoreLabel: "剩 " + (limit - s.taps) + " 次转动",
      blocks: [
        {
          b: "grid",
          cols: 5,
          cmd: "turn",
          shape: "square",
          cells: s.tile.map((t, i) => ({
            t: PIPE[t],
            ...(wet.has(i) ? { hl: 1 as const } : {}),
            ...(over || clear || !t ? {} : { on: 1 as const }),
          })),
        },
        ...(clear
          ? [
              {
                b: "buttons" as const,
                items: [
                  {
                    cmd: "continue",
                    t: s.round === 3 ? "查看成绩" : "下一站",
                    p: { r: s.round },
                    on: !over && !s.ready[seat],
                  },
                ],
              },
            ]
          : []),
      ],
    };
  },
  act(s, seat, cmd, p) {
    const { clear } = flow(s);
    if (s.finished || lost(s, clear) || (p?.r ?? 1) !== s.round) bad();
    if (clear) {
      if (cmd !== "continue" || s.ready[seat]) bad();
      s.ready[seat] = true;
      if (s.ready.every(Boolean)) {
        if (s.round === 3) s.finished = true;
        else build(s);
      }
      return;
    }
    if (cmd === "link") {
      const i = idx(p?.i, 25);
      if (!s.tile[i] || s.joined) bad();
      s.link = s.link === i * 2 + seat ? -1 : i * 2 + seat;
      return;
    }
    if (cmd === "align") {
      if (s.used) bad();
      s.helpers[seat] = s.helpers[seat] === s.stop ? -1 : s.stop;
      if (!s.helpers.every((i) => i === s.stop)) return;
      s.tile[s.stop] = s.sol[s.stop]!;
      s.helpers = [-1, -1];
      s.used = true;
      s.synced++;
    } else {
      if (cmd !== "turn") bad();
      const i = idx(p?.i, 25),
        j = Math.floor(s.link / 2);
      if (!s.tile[i]) bad();
      if (p.joint !== undefined) {
        if (
          s.joined ||
          s.link < 0 ||
          s.link % 2 === seat ||
          p.joint !== s.link ||
          Math.abs(Math.floor(i / 5) - Math.floor(j / 5)) +
            Math.abs((i % 5) - (j % 5)) !==
            1
        )
          bad();
        s.tile[j] = p.ccw === true ? rot(s.tile[j]) : rot(rot(rot(s.tile[j])));
        s.joined = true;
        s.link = -1;
      }
      s.tile[i] = p.ccw === true ? rot(rot(rot(s.tile[i]))) : rot(s.tile[i]);
    }
    s.taps++;
  },
  end(s) {
    const { clear } = flow(s);
    if (!s.finished && !lost(s, clear)) return null;
    return together(
      "接水管",
      s.finished ? "三站通关 · 10 盆花全部盛开" : "用完 80 次转动",
      [
        "完成 " +
          (s.round - Number(!clear)) +
          " 站 · 合力校正 " +
          s.synced +
          " 次",
        "共转动 " + s.taps + " 次",
      ],
      { done: Number(s.finished), taps: s.taps },
    );
  },
  bot(s, seat) {
    const { clear } = flow(s);
    if (s.finished || lost(s, clear)) return null;
    if (clear) return s.ready[seat] ? null : ["continue", { r: s.round }];
    const i = s.sol.findIndex((t, i) => t !== null && t !== s.tile[i]);
    return ["turn", { i, ccw: rot(s.sol[i]!) === s.tile[i], r: s.round }];
  },
};
