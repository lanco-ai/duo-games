/** Pairs must lie on a single unbroken line. A preview never reads hidden information. */
export function blossom(
  board: number[],
  cell: number,
  seat: number,
  move: number,
) {
  const pairs: number[] = [];
  const x = cell % 15,
    y = Math.floor(cell / 15);
  for (const dx of [-1, 0, 1])
    for (const dy of [-1, 0, 1]) {
      if ((dx === 0 && dy === 0) || (move < 10 && dx * dy !== 0)) continue;
      if (
        x + 3 * dx < 0 ||
        x + 3 * dx >= 15 ||
        y + 3 * dy < 0 ||
        y + 3 * dy >= 15
      )
        continue;
      const step = 15 * dy + dx;
      if (
        board[cell + step] === 1 - seat &&
        board[cell + step * 2] === 1 - seat &&
        board[cell + step * 3] === seat
      )
        pairs.push(cell + step, cell + step * 2);
    }
  return pairs;
}
