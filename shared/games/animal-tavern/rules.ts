import type { Seat } from "../../protocol";

export const tavernAnimals = [
  { name: "狐狸", skill: "闻香", description: "闻出对方有没有少报一格" },
  { name: "橘猫", skill: "听泡", description: "听出实倒是奇数还是偶数" },
  {
    name: "棕熊",
    skill: "尝甜",
    description: "分辨实倒有没有超过两格",
  },
  { name: "水獭", skill: "试味", description: "圈出两个值，其中一个是真数" },
] as const;

export const tavernRounds = 6;
export const tavernCapacity = 8;
export const tavernMeasures = [1, 2, 3, 4] as const;

/** Report and real pour can differ by one at most. Works both ways. */
export function possiblePours(claim: number): number[] {
  return tavernMeasures.filter((n) => Math.abs(n - claim) <= 1);
}

export interface TavernPlay {
  seat: Seat;
  actual: number;
  claim: number;
  challenge: boolean;
  total: number;
  winner: Seat | null;
}

export interface TavernView {
  phase: "role" | "pour" | "judge" | "reveal";
  round: number;
  step: number;
  turn: Seat;
  roles: [number | null, number | null];
  locked: [boolean, boolean];
  spent: [boolean, boolean];
  scores: [number, number];
  /** Only confirmed pours contribute to level. After a spill it may exceed 8. */
  level: number;
  capacity: number;
  claim: number | null;
  actual: number | null;
  clue: string | null;
  log: TavernPlay[];
  winner: Seat | null;
  ready: [boolean, boolean];
  history: Seat[];
}

/** The caller must be right to win a challenge. When accepting, a spill
 * rewards the pourer, an exact fill rewards the receiver, else play continues. */
export function judgePour(
  seat: Seat,
  total: number,
  challenge: boolean,
): Seat | null {
  const receiver = (1 - seat) as Seat;
  if (challenge) return total > tavernCapacity ? receiver : seat;
  if (total > tavernCapacity) return seat;
  return total === tavernCapacity ? receiver : null;
}
