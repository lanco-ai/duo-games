import type { Cell } from "../../../shared/mini/kit";

// Use only the public position, never the deck or unrevealed pieces.
// Enumerate legal counterattacks after a candidate flip, including shield refunds.
export function replies(
  cells: Cell[],
  at: number,
  turned: number[],
  seat: number,
  shield: boolean,
) {
  if (at < 0) return { moves: [], refunded: false };
  const board = cells.map((c, i) =>
    i === at || turned.includes(i) ? (seat ? "b" : "a") : c.k,
  );
  const foe = seat ? "a" : "b";
  const scan = (block: boolean) =>
    board.flatMap((k, i) => {
      if (k) return [];
      const rays = [-9, -8, -7, -1, 1, 7, 8, 9];
      for (const d of rays) {
        let j = i;
        for (let count = 0; ; count++) {
          const prev = j;
          j += d;
          if (
            !board[j] ||
            Math.abs((prev % 8) - (j % 8)) > 1 ||
            (block && j === at)
          )
            break;
          if (board[j] === foe) {
            if (count) return [i];
            break;
          }
        }
      }
      return [];
    });
  const moves = scan(shield);
  if (!moves.length && shield) {
    const fallback = scan(false);
    return { moves: fallback, refunded: !!fallback.length };
  }
  return { moves, refunded: false };
}

// Highlight the actual breathing points of the connected group after capture.
export function breaths(
  cells: Cell[],
  at: number,
  seat: number,
  removed: number[],
  w: number,
) {
  const empty = new Set<number>(),
    joined = new Set<number>();
  if (at < 0) return { empty, joined };
  joined.add(at);
  for (const i of joined) {
    for (const j of [i - w, i + w, i - 1, i + 1]) {
      if (!cells[j] || Math.abs((j % w) - (i % w)) > 1 || joined.has(j))
        continue;
      if (removed.includes(j) || !cells[j].k) empty.add(j);
      else if (cells[j].k === (seat ? "b" : "a")) joined.add(j);
    }
  }
  return { empty, joined };
}
