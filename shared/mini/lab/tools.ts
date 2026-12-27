import {
  bad,
  other,
  pick,
  shuffle,
  rand,
  together,
  winner,
  type MiniDef,
  type MiniEnd,
  type MiniState,
} from "../kit";
import type { Seat } from "../../protocol";
export {
  bad,
  other,
  pick,
  shuffle,
  rand,
  together,
  winner,
  type MiniDef,
  type MiniEnd,
  type Seat,
};
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function index(i: unknown, n: number) {
  if (typeof i !== "number" || !Number.isInteger(i) || i < 0 || i >= n)
    throw Error("INVALID");
  return i;
}
export const pos = (i: number, n: number) => [i % n, Math.floor(i / n)];
export const dist = (a: number, b: number, n: number) =>
  Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n));
export const zero = (): [number, number] => [0, 0];
export function duel(name: string, score: [number, number], lines: string[]) {
  return winner(
    name,
    score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1,
    score,
    lines,
  );
}
export function finish(
  name: string,
  win: boolean,
  line: string,
  stats: Record<string, number> = {},
) {
  return together(name, win ? "一起过关" : "再试一次", [line], {
    won: +win,
    ...stats,
  });
}
type Summary = {
  turn: Seat | null;
  status: string;
  scoreLabel?: string;
  score?: [number, number];
  lab: object;
};
type Spec<S extends MiniState> = {
  init: (seed: number) => S;
  view: (s: S, q: Seat) => Summary;
  end: (s: S) => MiniEnd | null;
  play: (s: S, q: Seat, p: any, now: number) => void;
  auto: (s: S, q: Seat) => object | null;
  clock?: string[];
  tick?: (s: S, t: number) => boolean;
};
export function game<S extends MiniState>(id: string, d: Spec<S>): MiniDef<S> {
  return {
    id: `m-${id}`,
    init: d.init,
    clock: d.clock,
    tick: d.tick,
    end: d.end,
    view(s, q) {
      const v = d.view(s, q);
      return {
        ...v,
        round: s.round,
        blocks:
          v.turn === null || v.turn === q
            ? [{ b: "buttons", items: [{ cmd: "play", t: v.status }] }]
            : [],
      };
    },
    act(s, q, c, p, now) {
      if (c !== "play" || !p || typeof p !== "object" || d.end(s)) bad();
      if (p.r !== undefined && p.r !== s.round) bad("STALE");
      const { turn } = d.view(s, q);
      if (turn !== null && q !== turn) bad("NOT_YOUR_TURN");
      d.play(s, q, p, now);
    },
    bot(s, q) {
      if (d.end(s)) return null;
      const { turn } = d.view(s, q);
      if (turn !== null && q !== turn) return null;
      const p = d.auto(s, q);
      return p ? ["play", p] : null;
    },
  };
}
