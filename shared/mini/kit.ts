// Toolkit for the small two-player games ("mini" games). Each game is a
// plain rules module: a serialisable state, an act() that changes it, and
// a view() that describes the screen with a handful of generic blocks.
// One engine (server/games/mini.ts) and one stage (web MiniStage) serve
// them all, so adding a game means writing its rules and tests only.
import type { Seat } from "../protocol";

export type MiniId = `m-${string}`;

/** A board square. k picks a piece style, t is the text or emoji on it. */
export interface Cell {
  /** Size hint for boards of dots and lines. */
  s?: "dot" | "h" | "v";
  k?: "a" | "b" | "c" | "d" | "w" | "x" | "y" | "z";
  t?: string;
  bg?: string;
  on?: 1;
  hl?: 1;
  dim?: 1;
}
export type Block =
  | { b: "text"; text: string; size?: "big" | "small" }
  | {
      b: "grid";
      cols: number;
      cells: Cell[];
      cmd: string;
      shape?: "round" | "square" | "card";
      /** CSS grid track list, for boards whose columns differ in width. */
      tpl?: string;
      title?: string;
    }
  | {
      b: "choices";
      cmd: string;
      title?: string;
      items: { t: string; v: string | number; on?: boolean; hl?: boolean }[];
    }
  | { b: "input"; cmd: string; hint: string; max: number; num?: boolean }
  | {
      b: "buttons";
      items: { t: string; cmd: string; p?: any; on?: boolean }[];
    }
  | { b: "log"; title?: string; lines: string[] }
  /** Two rows, labelled with the two players' names unless names is set. */
  | {
      b: "pair";
      title?: string;
      left: string;
      right: string;
      names?: [string, string];
    }
  /** A game with a screen of its own (canvas or layered board). The stage
   * draws it by kind and sends only the listed commands. */
  | {
      b: "arena";
      kind: "stack" | "melon" | "tiles" | "campus";
      cmds: string[];
      data: any;
    };

export interface SnakeTable {
  sun:number; wave:number; growth:number[];
  size: number;
  body: [number[], number[]];
  dir: [number, number];
  food: number;
  deadline: number | null;
}
export interface DiceReveal {
  dice: [number[], number[]];
  loser: Seat;
  bid: [number, number];
  have: number;
}
export interface DiceTable {
  hand: number[];
  bid: [number, number] | null;
  bidder: Seat | null;
  reveal: DiceReveal | null;
}
export interface WordTable {
  word?: string;
  banned?: string[];
  limit: number;
  category: string;
  level: number;
  streak: number;
  award: number;
  cards: number;
  skips: number;
  exchange: { clue: string; guess?: string }[];
  last?: string;
}
export interface MiniView {
  weave?:{focus:number[];reveal:number;round:number;axis:number;ink:number[];clues:{target:string;fit:boolean}[]};
  panel?:{sample?:string;defuser:boolean;module:number;advise:number;strikes:number};
  mosaic?:{stripe:number;lights:boolean[];phase:number;guide:Seat;marks:number[];left:number};
  fuseGame?:{dare:boolean;length:number;level:number;topic:string;passed:number;switches:number;next:string};
  charge?:{split:boolean;cap:number;double:boolean;otherDouble:boolean;attempts:number};
  mint?:{vote:number;peer:number;heavy:boolean;tilt:number;marks:number[];mate:number[];canGroup:boolean};
  safari?:{album:string[];streak:number;focus:number;masked:number[];rivalUsed:boolean;used:boolean};
  works?:{targets:number[];bloom:number[];ready:boolean[];clear:boolean;spent:number;link:number;joined:boolean;stage:number;helpers:number[];used:boolean;need:number;done:number};
  dive?:{rescue:number;depth:number; scans:number; area:number[]; count:number; ping:boolean};
  lantern?:{undo:boolean;stage:number; mode:number; hint:number; invite:boolean; spent:number; total:number};
  voyage?:{step:number;undo:boolean;last:number;stage:number;route:number[];offer:number;boost:number};
  workbench?:{given:string;sent:string;band:number;last:number};
  ink?:{wash:boolean;row:number;need:number;found:number[];rival:number;miss:number};
  cargo?:{bend:boolean;round:number;stars:number[];loan:boolean;shapes:number[][][];carry:number};
  flock?:{boost:boolean;wave:number;waiting:number[];chains:number;remaining:number};
  radio?:{canProbe:boolean;probe:{index:number;side:number}|null;trial:number|null; echo:string|null; chances:number; band:number; limit:number};
  scene?: number;
  scan?:number;
  probe?:number;
  snake?: SnakeTable;
  dice?: DiceTable;
  taboo?: WordTable;
  status: string;
  /** Whose move it is, for turn games; null when both act at once. */
  turn?: Seat | null;
  /** Scores by seat. */
  score?: [number, number];
  scoreLabel?: string;
  round?: number;
  blocks: Block[];
}
export interface MiniState {
  r: number;
  round?: number;
}
export interface MiniEnd {
  label: string;
  value: string;
  highlights: string[];
  stats: Record<string, number>;
}
export interface MiniDef<S extends MiniState = any> {
  id: MiniId;
  init(seed: number): S;
  view(s: S, seat: Seat): MiniView;
  /** Throws Error("INVALID") or Error("NOT_YOUR_TURN") on a bad move. */
  act(s: S, seat: Seat, cmd: string, p: any, now: number): void;
  tick?(s: S, now: number): boolean;
  /** State fields that hold server times; a pause moves them forward. */
  clock?: string[];
  end(s: S): MiniEnd | null;
  /** A legal move for this seat, or null if it has none right now. Used
   * by tests to play every game to the end. */
  bot(s: S, seat: Seat): [string, any] | null;
}

export const bad = (code = "INVALID"): never => {
  throw new Error(code);
};
export const other = (seat: Seat) => (1 - seat) as Seat;

/** Seeded generator kept inside the state, so a game can be replayed. */
export function rand(s: { r: number }) {
  let t = (s.r = (s.r + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: { r: number }, list: readonly T[]) =>
  list[Math.floor(rand(s) * list.length)];
export function shuffle<T>(s: { r: number }, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** Index taken from a payload, or a thrown INVALID. */
export function idx(value: unknown, max: number) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n >= max) bad();
  return n;
}
export function words(value: unknown, max: number) {
  if (typeof value !== "string") bad();
  // Chinese keyboards may type full-width digits; read them as plain ones.
  const t = (value as string)
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .trim()
    .replace(/\s+/g, " ");
  if (!t || [...t].length > max) bad();
  return t;
}
/** A typed answer without spaces or punctuation, for comparing guesses. */
export const bare = (t: string) => t.replace(/[\s\p{P}\p{S}]/gu, "");
export const you = (seat: Seat, who: Seat) => (seat === who ? "你" : "TA");
export const turnText = (seat: Seat, turn: Seat) =>
  seat === turn ? "轮到你了" : "等 TA 想一想…";
/** Result for a game with one winner, or a draw when winner is null. */
export function winner(
  label: string,
  w: Seat | null,
  score: [number, number] | null,
  highlights: string[] = [],
): MiniEnd {
  return {
    label,
    value: w === null ? "平局" : `玩家 ${w + 1} 获胜`,
    highlights: [
      ...(score ? [`比分 ${score[0]} : ${score[1]}`] : []),
      ...highlights,
    ],
    stats: {
      winner: w === null ? -1 : w,
      ...(score ? { score0: score[0], score1: score[1] } : {}),
    },
  };
}
/** Result for a cooperative game. */
export function together(
  label: string,
  value: string,
  highlights: string[],
  stats: Record<string, number> = {},
): MiniEnd {
  return { label, value, highlights, stats: { coop: 1, ...stats } };
}
/** Straight lines of `len` through a rows x cols board, as index lists. */
export function lines(rows: number, cols: number, len: number) {
  const out: number[][] = [];
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      for (const [dr, dc] of dirs) {
        const line: number[] = [];
        for (let k = 0; k < len; k++) {
          const rr = r + dr * k,
            cc = c + dc * k;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) break;
          line.push(rr * cols + cc);
        }
        if (line.length === len) out.push(line);
      }
  return out;
}
