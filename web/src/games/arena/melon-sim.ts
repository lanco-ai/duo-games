// The fruit jar's physics, kept apart from drawing so it can be tested.
export const W = 300,
  H = 440,
  LEFT = 8,
  RIGHT = W - 8,
  FLOOR = H - 8,
  DANGER = 92,
  GRAVITY = 1400,
  RAD = [13, 17, 22, 27, 32, 38, 45, 52, 60, 69, 79];

export interface Fruit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lv: number;
  born: number;
}

export function stepJar(fs: Fruit[], dt: number, clock: number, merged: (lv: number) => void) {
  // Position-based: move, push overlaps apart, then take the velocity from
  // how far each fruit really moved. Piles stay still this way.
  const px = fs.map((f) => f.x),
    py = fs.map((f) => f.y);
  for (const f of fs) {
    f.vy += GRAVITY * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
  }
  for (let it = 0; it < 6; it++) {
    for (let i = 0; i < fs.length; i++) {
      const a = fs[i];
      for (let j = i + 1; j < fs.length; j++) {
        const b = fs[j],
          dx = b.x - a.x,
          dy = b.y - a.y,
          ra = RAD[a.lv],
          rb = RAD[b.lv],
          dist = Math.hypot(dx, dy) || 0.01,
          gap = ra + rb - dist;
        if (gap <= 0) continue;
        if (a.lv === b.lv) {
          // Two alike become one bigger fruit (two melons simply vanish).
          const lv = a.lv + 1,
            mx = (a.x + b.x) / 2,
            my = (a.y + b.y) / 2;
          fs.splice(j, 1);
          px.splice(j, 1);
          py.splice(j, 1);
          fs.splice(i, 1);
          px.splice(i, 1);
          py.splice(i, 1);
          merged(lv);
          if (lv <= 10) {
            fs.push({ x: mx, y: my, vx: 0, vy: 0, lv, born: clock });
            px.push(mx);
            py.push(my);
          }
          i = -1;
          break;
        }
        const nx = dx / dist,
          ny = dy / dist,
          ma = ra * ra,
          mb = rb * rb,
          sa = mb / (ma + mb),
          sb = ma / (ma + mb);
        a.x -= nx * gap * sa;
        a.y -= ny * gap * sa;
        b.x += nx * gap * sb;
        b.y += ny * gap * sb;
      }
    }
    for (const f of fs) {
      const r = RAD[f.lv];
      f.x = Math.max(LEFT + r, Math.min(RIGHT - r, f.x));
      if (f.y > FLOOR - r) f.y = FLOOR - r;
    }
  }
  fs.forEach((f, k) => {
    f.vx = ((f.x - px[k]) / dt) * 0.98;
    f.vy = ((f.y - py[k]) / dt) * 0.98;
  });
}

/** A fruit that has sat above the line for a while: the jar is full. */
export const overflowing = (fs: Fruit[], clock: number) =>
  fs.some((f) => clock - f.born > 1.5 && f.y - RAD[f.lv] < DANGER && Math.abs(f.vy) < 60);
