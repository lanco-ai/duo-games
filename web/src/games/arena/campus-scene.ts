// Builds the static 华科 campus and the two walkers as low-poly meshes.
import {
  BOUNDS,
  BUILDINGS,
  FIELDS,
  HILLS,
  PAVILION,
  ROADS,
  STATUE,
  trees,
} from "../../../../shared/mini/campus-map";
import { Builder } from "./gl";

const GRASS = 0x9fd06c,
  WINDOW = 0x6f8fa6;

export function campusMesh() {
  const b = new Builder();
  const w = BOUNDS.maxX - BOUNDS.minX + 200,
    d = BOUNDS.maxZ - BOUNDS.minZ + 200;
  b.flat(
    (BOUNDS.minX + BOUNDS.maxX) / 2,
    0,
    (BOUNDS.minZ + BOUNDS.maxZ) / 2,
    w,
    d,
    GRASS,
  );
  ROADS.forEach((r, i) => b.flat(r.x, 0.03 + i * 0.002, r.z, r.w, r.d, r.c));
  FIELDS.forEach((f, i) => b.flat(f.x, 0.06 + i * 0.002, f.z, f.w, f.d, f.c));
  for (const k of BUILDINGS) {
    if (k.soft) {
      b.box(k.x, 7.5, k.z, k.w, k.h, k.d, k.c);
      continue;
    }
    b.box(k.x, 0, k.z, k.w, k.h, k.d, k.c, k.roof ?? k.c);
    // Rows of windows: thin dark bands that stand out a little.
    if (k.h >= 9)
      for (let y = 3; y < k.h - 1.5; y += 3.2)
        b.box(k.x, y, k.z, k.w + 0.15, 1.1, k.d + 0.15, WINDOW, k.c);
  }
  // The statue: a figure with one arm raised, on its pedestal.
  const s = STATUE,
    y = s.base,
    stone = 0xe9e6df;
  b.box(s.x, y, s.z, 2.4, 3.4, 1.6, stone);
  b.box(s.x, y + 3.4, s.z, 1.3, 1.3, 1.3, stone);
  b.box(s.x + 1.6, y + 2.6, s.z, 0.6, 3, 0.6, stone);
  b.box(s.x - 0.4, y - 0.01, s.z, 2.8, 0.01, 1.8, stone);
  // 醉晚亭: four red posts and a pointed roof.
  const p = PAVILION;
  for (const [dx, dz] of [
    [-2, -2],
    [2, -2],
    [2, 2],
    [-2, 2],
  ])
    b.box(p.x + dx, 0, p.z + dz, 0.5, 3.2, 0.5, 0xb9312c);
  b.cone(p.x, 3.2, p.z, 4, 2.6, 0x3f6f5a, 4);
  // 喻家山 behind everything.
  for (const [x, z, r, h] of HILLS) {
    b.cone(x, 0, z, r, h, 0x5f9a4a, 9);
    b.cone(x + r * 0.3, 0, z + r * 0.2, r * 0.7, h * 0.7, 0x6aa852, 8);
  }
  // Trees: a trunk and two layers of leaves.
  const greens = [0x4f9a45, 0x5cab4c, 0x3f8a3f, 0x69b257];
  trees().forEach(([x, z, k], i) => {
    if (Math.abs(x) < 13 && z >= 71) return; // Leave both approaches to the gate unobstructed.
    b.cone(x, 0.01, z, 1.8 * k, 0.01, 0x7aad55, 10, 1.8 * k);
    b.box(x, 0, z, 0.5 * k, 2 * k, 0.5 * k, 0x8a6a4a);
    b.cone(x, 1.6 * k, z, 2 * k, 3 * k, greens[i % 4], 6);
    b.cone(x, 3.2 * k, z, 1.4 * k, 2.4 * k, greens[(i + 1) % 4], 6);
  });
  // Flowering avenue and stone lanterns frame the rendezvous without
  // changing the walkable area of the map.
  for (const sign of [-1, 1])
    for (let j = 0; j <= 7; j++) {
      const x = sign * (j === 1 ? 15 : 10.5),
        z = 87 - j * 11;
      b.box(x, 0, z, 0.65, 4, 0.65, 0x704639);
      for (const [dx, h, dz, r, col] of [
        [0, 5.9, 0, 2.6, 0xffafbb],
        [-1.8, 4.8, 0.4, 1.85, 0xffd4d5],
        [1.5, 5.3, -1, 1.9, 0xf98fa4],
        [0.4, 4.9, 1.6, 1.7, 0xffc7ce],
      ]) {
        b.cone(x + dx, h - 1, z + dz, r, 1.5, col, 8, r * 0.6);
        b.cone(x + dx, h + 0.45, z + dz, r * 0.6, 0.9, 0xffdada, 8);
      }
      b.box(x - sign * 2, 0, z, 0.6, 1.9, 0.6, 0x7f6357);
      b.box(x - sign * 2, 1.9, z, 1, 0.9, 1, 0xffed9c);
      b.cone(x - sign * 2, 2.8, z, 1, 0.8, 0x63566b, 4);
    }
  return b;
}

/** A walker facing -z: body, head, hair and two feet. */
export function walkerMesh(color: number, pose = -1) {
  const b = new Builder();
  b.cone(0, 0.075, 0, 1.08, 0.01, 0x867a60, 12, 1.08);
  b.box(-0.35, 0, 0, 0.45, 0.8, 0.5, 0x5a4636);
  b.box(0.35, 0, 0, 0.45, 0.8, 0.5, 0x5a4636);
  b.box(0, 0.7, 0, 1.5, 1.7, 1, color);
  b.box(0, 2.4, 0, 1.3, 1.2, 1.2, 0xffe0c8);
  b.box(0, 3.45, 0.1, 1.45, 0.4, 1.35, 0x4a3426);
  b.box(0, 1.02, 0.62, 1.09, 1.15, 0.54, 0xd29052);
  b.box(0, 1.5, 0.91, 1.05, 0.4, 0.08, 0xf4cf7e);
  b.box(0, 1.26, 0.99, 0.21, 0.3, 0.08, 0x77442d);
  b.cone(0, 3.72, 0.1, 1.2, 0.16, 0xf3d79b, 12, 1.2);
  b.cone(0, 3.87, 0.1, 0.9, 0.48, 0xe1a655, 10, 0.75);
  b.cone(0, 3.91, 0.1, 0.91, 0.14, color, 10, 0.91);
  for (const sign of [-1, 1]) {
    const raised = pose === 2 || (pose === 0 && sign === 1);
    b.box(sign * 0.95, raised ? 2 : 1.3, 0, 0.4, 1, 0.55, color);
    b.box(sign * 0.95, raised ? 3 : 0.95, 0, 0.4, 0.46, 0.48, 0xffdebe);
    if (pose === 1) b.box(sign * 0.95, 1.45, -0.55, 0.43, 0.44, 0.8, 0xffdebe);
  }
  if (pose === 1) b.box(0, 1.88, -0.67, 0.97, 0.74, 0.39, 0x3c414b);
  // eyes on the front (-z) face
  b.box(-0.3, 2.95, -0.61, 0.18, 0.22, 0.02, 0x2b2b2b);
  b.box(0.3, 2.95, -0.61, 0.18, 0.22, 0.02, 0x2b2b2b);
  return b;
}

/** A glowing ring on the ground and a gem above it, marking a spot. */
export function markerMesh(color: number) {
  const b = new Builder();
  // A hollow ring at ground level keeps paths and both walkers visible.
  const point = (i: number, r: number) => [
    r * Math.sin((i * Math.PI) / 24),
    0.1,
    r * Math.cos((i * Math.PI) / 24),
  ];
  for (let i = 0; i < 48; i++) {
    b.quad(
      point(i, 9),
      point(i + 1, 9),
      point(i + 1, 8.25),
      point(i, 8.25),
      color,
    );
    if (i % 3 === 0)
      b.quad(
        point(i, 8),
        point(i + 1, 8),
        point(i + 1, 7.55),
        point(i, 7.55),
        0xfffee5,
      );
  }
  b.gem(0, 6, 0, 1.2, color);
  return b;
}
