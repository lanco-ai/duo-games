// Client-only guidance based on what the player can already see.
export function stoneRun(board: number[], at: number, seat: number) {
  const runs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [-1, 1],
  ].map(([dy, dx]) => {
    const group = [at];
    for (const sign of [-1, 1]) {
      let x = (at % 15) + dx * sign,
        y = Math.floor(at / 15) + dy * sign;
      while (
        x >= 0 &&
        y >= 0 &&
        x < 15 &&
        y < 15 &&
        board[y * 15 + x] === seat
      ) {
        group.push(y * 15 + x);
        x += dx * sign;
        y += dy * sign;
      }
    }
    return group;
  });
  return runs.sort((a, b) => b.length - a.length)[0];
}

// Only the guide uses this, and only for their unsent stroke. Interpolate
// straight strokes on small phone screens without ever skipping through walls.
export function extendRoute(
  grid: number[],
  width: number,
  start: number,
  trail: number[],
  cell: number,
) {
  if (!trail.length) return cell === start ? [start] : trail;
  const previous = trail.at(-1)!;
  const dx = (cell % width) - (previous % width);
  const dy = Math.floor(cell / width) - Math.floor(previous / width);
  if ((dx && dy) || (!dx && !dy)) return trail;
  const step = dx ? Math.sign(dx) : Math.sign(dy) * width;
  const next = trail.slice();
  for (let i = previous + step; ; i += step) {
    if (i < 0 || i >= grid.length || grid[i]) break;
    if (i === next.at(-2)) next.pop();
    else if (next.includes(i)) break;
    else next.push(i);
    if (i === cell) break;
  }
  return next;
}

export function landingAdvice(
  last: {
    landings?: { landed: boolean; distance: number }[];
    platforms?: { x: number }[];
    landed: boolean;
    seats?: number[];
  },
  seat: number,
) {
  if (!last.landings || last.landed) return "";
  if (last.landings.every((x) => x.landed))
    return "两人距离都对，松手要相差 0.3 秒以内";
  const i = last.seats?.indexOf(seat) ?? 0;
  if (i < 0 || !last.platforms?.[i]) return "下次看准平台边缘再松手";
  const result = last.landings[i];
  if (result.landed) return "你落稳了，再给 TA 一个口令";
  return result.distance < last.platforms[i].x
    ? "差一点，下一跳蓄力久一些"
    : "跳过头了，下一跳早点松手";
}
