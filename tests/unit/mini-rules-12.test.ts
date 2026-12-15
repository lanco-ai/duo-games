import { describe, it, expect } from "vitest";
import { campus, CAMPUS_TIME, PHOTO_R } from "../../shared/mini/games/campus";
import { BOUNDS, LANDMARKS, START, blocked } from "../../shared/mini/campus-map";

describe("华科打卡", () => {
  it("every landmark can be walked to from the gate", () => {
    const step = 2,
      key = (x: number, z: number) => `${x},${z}`,
      seen = new Set<string>(),
      queue: [number, number][] = [];
    const sx = Math.round(START[0][0] / step) * step,
      sz = Math.round(START[0][1] / step) * step;
    expect(blocked(sx, sz, 1.2)).toBe(false);
    queue.push([sx, sz]);
    seen.add(key(sx, sz));
    while (queue.length) {
      const [x, z] = queue.shift()!;
      for (const [dx, dz] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ]) {
        const nx = x + dx,
          nz = z + dz;
        if (nx < BOUNDS.minX || nx > BOUNDS.maxX || nz < BOUNDS.minZ || nz > BOUNDS.maxZ) continue;
        if (seen.has(key(nx, nz)) || blocked(nx, nz, 1.2)) continue;
        seen.add(key(nx, nz));
        queue.push([nx, nz]);
      }
    }
    for (const l of LANDMARKS) {
      const reach = [...seen].some((k) => {
        const [x, z] = k.split(",").map(Number);
        return Math.hypot(x - l.x, z - l.z) < PHOTO_R - 2;
      });
      expect(reach, l.name).toBe(true);
    }
  });
  it("a photo needs both of you at the spot; speed is held to walking pace", () => {
    const s = campus.init(3);
    expect(s.list[0]).toBe("gate");
    expect(new Set(s.list).size).toBe(s.list.length);
    campus.tick!(s, 0);
    const gate = LANDMARKS[0];
    for (const l of LANDMARKS) expect(Math.hypot(START[0][0] - l.x, START[0][1] - l.z)).toBeGreaterThan(PHOTO_R);
    campus.act(s, 0, "move", { x: gate.x - 2, z: gate.z, a: 0 }, 1000);
    expect(s.done).toEqual([]);
    campus.act(s, 1, "move", { x: gate.x + 2, z: gate.z, a: 0 }, 1200);
    expect(s.done).toEqual(["gate"]);
    // A jump across campus is cut down to what a walker could cover.
    campus.act(s, 0, "move", { x: 0, z: -70, a: 0 }, 1100);
    expect(Math.hypot(s.pos[0][0] - (gate.x - 2), s.pos[0][1] - gate.z)).toBeLessThan(8);
    // Walls are walls.
    expect(() => campus.act(s, 1, "move", { x: 0, z: 44, a: 0 }, 2000)).toThrow();
    campus.act(s, 1, "move", { x: 2, z: 84, a: 0 }, 2000);
    campus.tick!(s, 1500 + CAMPUS_TIME);
    expect(campus.end(s)?.value).toBe(`打卡 1 / ${s.list.length}`);
  });
});

describe("华科打卡 bots", () => {
  it("two bots walking together check in at landmarks before time runs out", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = campus.init(seed);
      let now = 0;
      campus.tick!(s, now);
      now = s.start!;
      while (!campus.end(s) && now < s.start! + CAMPUS_TIME + 1000) {
        for (const seat of [0, 1] as const) {
          const m = campus.bot!(s, seat);
          if (m && !campus.end(s)) campus.act(s, seat, m[0], m[1], now);
        }
        now += 1000;
        campus.tick!(s, now);
      }
      expect(s.done.length, `seed ${seed}`).toBeGreaterThanOrEqual(3);
    }
  });
});
