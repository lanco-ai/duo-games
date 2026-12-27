import { seq, shift } from "./table-engine";
export const starStage = (n: number) => (n < 9 ? 0 : n < 23 ? 1 : 2);
export function beamOptions(s: {
  first: number;
  board: number[];
  n: number;
  shadow: number[];
}) {
  const free = seq(121).filter((i) => s.board[i] < 0);
  if (s.first < 0) {
    const a = free.filter((i) => !s.shadow.includes(i));
    return a.length ? a : free;
  }
  const valid = free.filter((i) => {
    const x = Math.abs((i % 11) - (s.first % 11)),
      y = Math.abs(Math.floor(i / 11) - Math.floor(s.first / 11));
    return starStage(s.n) === 0
      ? !x || !y
      : starStage(s.n) === 1
        ? x === y
        : Math.max(x, y) <= 2;
  });
  return valid.length ? valid : free;
}

export function beamShadow(board: number[], first: number, i: number) {
  const x = (i % 11) - (first % 11),
    y = Math.floor(i / 11) - Math.floor(first / 11),
    n = Math.max(Math.abs(x), Math.abs(y)),
    shadow: number[] = [];
  for (let d = 1; d < n; d++) {
    const j = shift(
      first,
      11,
      11,
      Math.round((x * d) / n),
      Math.round((y * d) / n),
    );
    if (board[j] < 0) shadow.push(j);
  }
  return shadow;
}
