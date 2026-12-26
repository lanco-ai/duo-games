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

const GRASS = 0x83bf87,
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
    if (k.w > 9) {
      b.box(k.x, k.h, k.z, k.w + 0.8, 0.65, k.d + 0.8, k.roof ?? 0x446266);
      for (let x = k.x - k.w / 2 + 1; x < k.x + k.w / 2; x += 3)
        b.box(x, 0.1, k.z, 0.32, k.h - 0.1, k.d + 0.24, 0xfff2d5);
      b.box(k.x, 0, k.z, 3.5, 3.3, k.d + 0.27, 0x4e6868);
      b.box(k.x, 3.3, k.z, 5, 0.45, k.d + 1.7, 0xae6041);
    }
    // Rows of windows: thin dark bands that stand out a little.
    if (k.h >= 9)
      for (let y = 3; y < k.h - 1.5; y += 3.2)
        b.box(k.x, y, k.z, k.w + 0.15, 1.1, k.d + 0.15, WINDOW, k.c);
  }
  // Paved plaza, flowering islands and carved lintels at the south entrance.
  for (let z = 71; z < 95; z += 2)
    for (let x = -12; x < 12; x += 3)
      b.flat(x + 1.5, 0.068, z, 2.94, 1.94, (x + z) % 3 ? 0xead4bc : 0xf6dfc9);
  for (const sign of [-1, 1]) {
    const x = 9 * sign;
    b.box(x, 0, 92, 3.7, 0.55, 3.65, 0x87706b);
    b.box(x, 0.55, 92, 3.3, 0.42, 3.3, 0xffdda1);
    b.box(x, 1, 92, 2, 6.3, 3.2, 0x993333);
    for (const offset of [-0.65, 0, 0.65])
      b.box(x + offset, 1.15, 92, 0.12, 5.8, 3.26, 0xffdc83);
    b.box(x, 6.9, 92, 3.5, 0.66, 3.6, 0xc87d52);
    b.box(x, 7.36, 92, 4, 0.37, 4, 0xffcf78);
    b.box(x, 9.9, 92, 4.2, 0.7, 4.3, 0x8e2e33);
    for (let i = 0; i < 5; i++) {
      const px = sign * (13 + i * 2.5),
        z = 91 + Math.sin(i) * 0.5;
      b.box(px, 0, z, 2.5, 0.5, 1.7, 0xd7ad83);
      b.cone(px, 0.4, z, 1.25, 1.05, 0x3f855c, 8, 0.9);
      b.cone(px, 1.34, z, 0.9, 0.53, 0x7ea658, 8, 0.4);
      for (let j = 0; j < 4; j++)
        b.gem(
          px + Math.sin(j * 1.6) * 0.65,
          1.6,
          z + Math.cos(j * 1.6) * 0.62,
          0.27,
          j % 2 ? 0xff8c7b : 0xffdf85,
        );
    }
  }
  b.box(0, 7.46, 92, 21.8, 0.28, 3.4, 0xffb954);
  b.box(0, 9.65, 92, 22, 0.3, 3.35, 0xffd087);
  b.box(0, 10.25, 92, 23, 0.35, 4.8, 0x255156);
  b.box(0, 10.6, 92, 22, 0.4, 3.7, 0x3d7c77);
  b.box(0, 11, 92, 20, 0.4, 2, 0x417572);
  for (let i = -6; i <= 6; i += 3) {
    b.box(i, 8.35, 92, 1.22, 0.72, 3.2, 0xffe199);
    b.box(i, 8.1, 92, 0.66, 1.2, 3.26, 0xffe199);
    b.box(i, 8.5, 92, 0.34, 0.39, 3.3, 0xc54132);
  }
  for (let i = -2; i <= 2; i++) {
    b.box(i * 3, 6.65, 90.5, 0.08, 0.9, 0.08, 0x804235);
    b.cone(i * 3, 5.45, 90.5, 0.44, 1.2, 0xe94435, 8, 0.52);
    b.cone(i * 3, 5.37, 90.5, 0.4, 0.15, 0xffcb69, 8, 0.4);
    b.box(i * 3, 5.02, 90.5, 0.07, 0.35, 0.07, 0xffbd61);
  }
  // Beyond the gate a second tree line keeps the horizon from ending in a bare plane.
  for (let i = -24; i <= 24; i++) {
    const x = i * 3.7,
      z = 107 + Math.cos(i) * 3,
      h = 4 + 2 * Math.sin(i * 7);
    b.box(x, 0, z, 0.65, h, 0.65, 0x865a40);
    b.cone(x, h * 0.5, z, 3.9, h + 3, i % 2 ? 0x4f9468 : 0x4b816e, 7, 2.2);
    b.cone(x, h * 1.5 + 3, z, 2.2, 2.1, i % 2 ? 0x7bad73 : 0x87a86e, 7);
  }
  for (let i = -7; i <= 7; i++) {
    b.cone(i * 24, 0, 135, 40, 23 + 14 * Math.cos(i * 4), 0x70a19c, 8);
    b.cone(i * 24, 0, 161, 50, 42 + 15 * Math.sin(i * 3), 0x87b6bb, 9);
  }
  for (let j = 0; j <= 9; j++) {
    const z = 10 + j * 8;
    for (const s of [-1, 1]) {
      b.flat(4.75 * s, 0.061, z, 0.25, 7.9, 0xfff0d1);
      for (let i = 0; i < 9; i++)
        b.flat(
          s * (4.4 - Math.sin(i + j) * 2),
          0.075,
          z + 3 * Math.cos(i * 7 + j),
          0.24,
          0.15,
          0xf7adb1,
        );
    }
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
  for (let i = 0; i < 4; i++) {
    const z = Math.cos((i * Math.PI) / 2) * 8.6,
      x = Math.sin((i * Math.PI) / 2) * 8.6;
    b.gem(x, 1.15, z, 0.56, color);
  }
  b.cone(0, 0.12, 0, 2.1, 0.02, 0xfff1c8, 16, 2.1);
  b.cone(0, 0.15, 0, 1.65, 0.02, color, 16, 1.65);
  b.cone(0, 0.18, 0, 1.05, 0.02, 0xfff1c8, 16, 1.05);
  return b;
}
