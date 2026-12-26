import * as sim from "../../../shared/games/puck-sling/sim";

// Component rounding can push a diagonal, maximum-strength pull outside
// the integer circle. Back off a pixel and use the same validator again.
export function aimPull(seat: 0 | 1, dx: number, dy: number) {
  const pull = sim.clampPull(seat, dx, dy),
    len = Math.hypot(dx, dy);
  if (pull || len < sim.MAX_PULL - 1) return pull;
  const k = (sim.MAX_PULL - 1) / len;
  return sim.clampPull(seat, dx * k, dy * k);
}

export function aimPath(state: sim.State, shot: sim.Shot) {
  const copy = sim.clone(state);
  const points = [];
  for (let t = 0; t < 28; t++) {
    sim.step(copy, [shot]);
    const q = copy.pucks[shot.id];
    points.push({
      x: q.x / sim.Q,
      y: q.y / sim.Q,
      crossed: sim.sideOf(q) !== shot.seat,
    });
    if (points[t].crossed) break;
  }
  return points;
}
