import { bad, pick, winner, type MiniDef, type MiniId } from "./kit";
import type { Seat } from "../protocol";

export type Action = number[];
export type Score = [number, number];
export type Table = {
  r: number;
  turn: Seat;
  round: number;
  n: number;
  score: Score;
  last: string;
  win: Seat | -1 | null;
  reason: string;
};
export type Rules<S extends Table> = {
  name: string;
  init: (seed: number) => S;
  status: (s: S, seat: Seat) => string;
  look: (s: S, seat: Seat) => Record<string, unknown>;
  moves: (s: NoInfer<S>, seat: Seat) => Action[];
  play: (s: S, q: Seat, a: Action) => void;
  bot?: (s: S, seat: Seat, list: Action[]) => Action;
  both?: boolean;
  caption?: string;
  max?: number;
};
export const table = (seed: number): Table => ({
  r: seed,
  turn: (seed & 1) as Seat,
  n: 0,
  round: 0,
  score: [0, 0],
  last: "",
  win: null,
  reason: "",
});
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const empty = (n: number) => Array<number>(n).fill(-1);
export const who = (n: number) => (n ? "蓝方" : "红方");
export const coord = (i: number, w: number) =>
  String.fromCharCode(65 + (i % w)) + (1 + Math.floor(i / w));
export const compare = ([a, b]: Score): Seat | -1 =>
  a === b ? -1 : a > b ? 0 : 1;
export function finish(s: Table, w: Seat | -1, why: string) {
  s.win = w;
  s.reason = why;
}
export function duel<S extends Table>(id: MiniId, d: Rules<S>): MiniDef<S> {
  const legal = (s: S, q: Seat) =>
    s.win !== null || (!d.both && q !== s.turn) ? [] : d.moves(s, q);
  const cmd = (a: Action) =>
    id === "m-liar"
      ? a[0] === 0
        ? "bid"
        : a[0] === 1
          ? "call"
          : "next"
      : "go";
  return {
    id,
    init: d.init,
    view(s, q) {
      const options = legal(s, q);
      const fields = { ...d.look(s, q), options, n: s.n, last: s.last };
      return {
        turn: d.both ? null : s.turn,
        round: s.round,
        score: s.score,
        scoreLabel: d.caption || "第 " + (s.n + 1) + " 手",
        status: d.status(s, q),
        expedition: fields,
        blocks: [
          {
            b: "buttons",
            items: [...new Set(options.map(cmd))].map((c) => ({
              cmd: c,
              t: c,
            })),
          },
        ],
      };
    },
    act(s, q, c, p) {
      if (p?.r !== undefined && p.r !== s.round) bad("STALE");
      const a = legal(s, q).find(
        (x) =>
          cmd(x) === c &&
          Array.isArray(p?.a) &&
          x.length === p.a.length &&
          x.every((v, i) => v === p.a[i]),
      );
      if (!a) return bad();
      const tick = s.n;
      d.play(s, q, a);
      // A simultaneous bid must not invalidate a rival submitting the same round.
      if (!d.both || s.n !== tick) s.round++;
      if (s.win === null && s.round >= (d.max ?? 120))
        finish(s, compare(s.score), "到达终局，按比分结算");
    },
    end(s) {
      if (s.win === null) return null;
      // Counts can describe the board (or cards left), not the victory rule.
      // Keep the numeric stats for the journey, and name the measure for players.
      const result = winner(
        d.name,
        s.win < 0 ? null : (s.win as Seat),
        s.score,
      );
      result.highlights = [
        s.reason,
        d.caption
          ? `${d.caption}　玩家 1 ${s.score[0]} · 玩家 2 ${s.score[1]}`
          : `共落子 ${s.n} 手`,
        s.last,
      ].filter(Boolean);
      return result;
    },
    bot(s, q) {
      const list = legal(s, q);
      if (!list.length) return null;
      const a = d.bot ? d.bot(s, q, list) : pick(s, list);
      return [cmd(a), { a, r: s.round }];
    },
  };
}
export const dirs = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
export function shift(i: number, w: number, h: number, dx: number, dy: number) {
  const x = (i % w) + dx,
    y = Math.floor(i / w) + dy;
  return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
}
export function rotate(b: number[], cells: number[], step: number) {
  const vs = cells.map((i) => b[i]);
  vs.forEach(
    (v, i) => (b[cells[(i + cells.length + step) % cells.length]] = v),
  );
}
export function recount(b: number[]): Score {
  return [b.filter((x) => x === 0).length, b.filter((x) => x === 1).length];
}
export function run(b: number[], q: number, w: number, k: number) {
  return b.some(
    (v, i) =>
      v === q &&
      [dirs[0], dirs[2], dirs[4], dirs[5]].some(([dx, dy]) =>
        seq(k).every((d) => b[shift(i, w, b.length / w, dx * d, dy * d)] === q),
      ),
  );
}
export function endTurn<S extends Table>(
  s: S,
  q: Seat,
  options: (s: S, q: Seat) => Action[],
) {
  s.turn = (1 - q) as Seat;
  s.n++;
  if (s.win === null && !options(s, s.turn).length)
    finish(s, q, "对方无路可走");
}
