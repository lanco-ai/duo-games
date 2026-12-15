// A stylised, low-poly take on Huazhong University of Science and
// Technology's main campus (喻家山). Positions follow the rough layout in
// public descriptions: 南一门 on 珞喻路 to the south, the main avenue north
// past the Mao statue and 南一楼 to the main library, 东九 to the east,
// 西十二 to the west, dorms at both ends and 喻家山 along the north edge.
// It is a game map, not a survey: distances are squeezed so a walk across
// takes under a minute.
//
// x runs west (-) to east (+), z runs north (-) to south (+); 1 unit ≈ 4 m.

export interface Box {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** Wall and roof colours as hex numbers. */
  c: number;
  roof?: number;
  /** Walk-through decorations (no collision). */
  soft?: boolean;
}
export interface Flat {
  x: number;
  z: number;
  w: number;
  d: number;
  c: number;
}
export interface Landmark {
  id: string;
  name: string;
  x: number;
  z: number;
  /** A riddle-style hint shown on the check-in list. */
  hint: string;
}

export const BOUNDS = { minX: -160, maxX: 160, minZ: -112, maxZ: 104 };

const WHITE = 0xf3efe6,
  BRICK = 0xc9765a,
  GREY = 0xc8c3ba,
  CREAM = 0xf2dfb6,
  BLUEGLASS = 0x9cc3d8,
  ROOF = 0x8a6a52,
  DORM = 0xe8c9a0,
  DORM2 = 0xd9b48e;

export const ROADS: Flat[] = [
  { x: 0, z: 100, w: 340, d: 10, c: 0x8b8b88 }, // 珞喻路
  { x: 0, z: 40, w: 10, d: 110, c: 0xd9cdb5 }, // south gate to the library
  { x: 0, z: 12, w: 300, d: 9, c: 0xd9cdb5 }, // 喻园大道, east-west
  { x: -60, z: -40, w: 8, d: 110, c: 0xd9cdb5 }, // 紫菘路
  { x: 60, z: -30, w: 8, d: 130, c: 0xd9cdb5 },
  { x: 0, z: -62, w: 220, d: 7, c: 0xd9cdb5 }, // under 喻家山
  { x: 0, z: 70, w: 34, d: 26, c: 0xe4d8bf }, // the plaza in front of the statue
];
export const FIELDS: Flat[] = [
  { x: -100, z: -28, w: 46, d: 30, c: 0xc0603e }, // 西边操场 track
  { x: -100, z: -28, w: 34, d: 18, c: 0x6fb24a },
  { x: 100, z: -30, w: 46, d: 30, c: 0xc0603e }, // 东边操场 track
  { x: 100, z: -30, w: 34, d: 18, c: 0x6fb24a },
  { x: -32, z: 30, w: 34, d: 26, c: 0x7cc35a }, // 青年园
  { x: 30, z: -32, w: 26, d: 18, c: 0x5f9fc9 }, // 喻家湖-ish pond by the library
];

export const BUILDINGS: Box[] = [
  // 南一门: two pillars and a beam
  { x: -9, z: 92, w: 3, d: 3, h: 10, c: WHITE, soft: false },
  { x: 9, z: 92, w: 3, d: 3, h: 10, c: WHITE },
  { x: 0, z: 92, w: 22, d: 3, h: 2.5, c: 0xb9312c, soft: true },
  // 毛主席像: pedestal (statue drawn on top by the scene)
  { x: 0, z: 62, w: 6, d: 6, h: 5, c: GREY },
  // 南一楼: long white building with a darker roof
  { x: 0, z: 44, w: 46, d: 12, h: 13, c: WHITE, roof: ROOF },
  { x: 0, z: 50.5, w: 12, d: 2, h: 15, c: WHITE, roof: ROOF },
  // 主图书馆
  { x: 0, z: -28, w: 36, d: 22, h: 18, c: CREAM, roof: 0xa77d55 },
  { x: 0, z: -16, w: 14, d: 4, h: 12, c: BLUEGLASS },
  // 东九楼: one very long teaching block
  { x: 84, z: 34, w: 58, d: 20, h: 12, c: GREY, roof: 0x7f7f86 },
  // 西十二楼
  { x: -96, z: 40, w: 34, d: 26, h: 16, c: 0xe7e2d6, roof: 0x7f7f86 },
  // a few other teaching blocks along the avenue
  { x: -40, z: -4, w: 20, d: 12, h: 10, c: BRICK },
  { x: 36, z: 30, w: 22, d: 12, h: 10, c: BRICK },
  { x: 36, z: -4, w: 20, d: 12, h: 9, c: BRICK },
  // 光谷体育馆, east by the dorms
  { x: 132, z: -32, w: 24, d: 22, h: 12, c: 0xdfe7ef, roof: 0x93b4d0 },
  // 沁苑 dorms, north-west of the library
  ...[0, 1, 2].map((i) => ({ x: -46 + i * 14, z: -50, w: 10, d: 7, h: 9, c: DORM, roof: ROOF })),
  // 紫菘 dorms on the west edge
  ...[0, 1, 2, 3].map((i) => ({ x: -142, z: -40 + i * 16, w: 14, d: 8, h: 10, c: DORM2, roof: ROOF })),
  // 韵苑 dorms on the east edge
  ...[0, 1, 2, 3].map((i) => ({ x: 142, z: 2 + i * 16, w: 14, d: 8, h: 10, c: DORM, roof: ROOF })),
];

/** 醉晚亭 in 青年园: drawn as a little pavilion (no collision). */
export const PAVILION = { x: -36, z: 30 };
/** The statue on top of the pedestal at 毛主席像. */
export const STATUE = { x: 0, z: 62, base: 5 };

export const LANDMARKS: Landmark[] = [
  { id: "gate", name: "南一门", x: 0, z: 86, hint: "进校的第一张合影，背后是珞喻路" },
  { id: "statue", name: "毛主席像", x: 0, z: 70, hint: "挥手的雕像，华科最有名的打卡点" },
  { id: "nanyi", name: "南一楼", x: 0, z: 36, hint: "雕像身后那栋白色老楼" },
  { id: "library", name: "主图书馆", x: 0, z: -12, hint: "大道尽头，考研人的第二个家" },
  { id: "dongjiu", name: "东九楼", x: 84, z: 20, hint: "东边那栋特别长的教学楼" },
  { id: "xishier", name: "西十二楼", x: -96, z: 24, hint: "西边考试最多的那栋楼" },
  { id: "youth", name: "青年园 · 醉晚亭", x: -36, z: 30, hint: "绿地里的小亭子，适合坐着聊天" },
  { id: "westfield", name: "西边操场", x: -100, z: -28, hint: "西边的红色跑道" },
  { id: "eastfield", name: "东边操场", x: 100, z: -30, hint: "东边的红色跑道" },
  { id: "yunyuan", name: "韵苑", x: 126, z: 26, hint: "东头的宿舍区" },
  { id: "zisong", name: "紫菘", x: -126, z: -16, hint: "西头的宿舍区" },
  { id: "yujia", name: "喻家山脚", x: -10, z: -72, hint: "最北边，学校后面那座山" },
];

/** Hills of 喻家山 along the north edge, as [x, z, radius, height]. */
export const HILLS: [number, number, number, number][] = [
  [-120, -100, 40, 34],
  [-70, -102, 36, 44],
  [-20, -104, 42, 52],
  [34, -100, 38, 40],
  [90, -102, 40, 36],
  [140, -98, 30, 26],
];

/** Trees as [x, z, size]: plane trees along the roads and woods elsewhere,
 * placed by a fixed pattern so every phone draws the same campus. */
export function trees(): [number, number, number][] {
  const out: [number, number, number][] = [];
  let seed = 20260601;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let z = -54; z <= 86; z += 9) if (Math.abs(z - 62) > 8 && Math.abs(z - 44) > 10 && Math.abs(z + 28) > 14) out.push([-8, z, 1], [8, z, 1]);
  for (let x = -146; x <= 146; x += 10) if (Math.abs(x) > 12) out.push([x, 5.5, 1], [x, 18.5, 1]);
  for (let n = 0; n < 160; n++) {
    const x = BOUNDS.minX + 6 + r() * (BOUNDS.maxX - BOUNDS.minX - 12),
      z = BOUNDS.minZ + 30 + r() * (BOUNDS.maxZ - BOUNDS.minZ - 42),
      s = 0.8 + r() * 0.6;
    if (blocked(x, z, 4) || nearFlat(x, z)) continue;
    out.push([x, z, s]);
  }
  return out;
}
function nearFlat(x: number, z: number) {
  return [...ROADS, ...FIELDS].some((f) => Math.abs(x - f.x) < f.w / 2 + 3 && Math.abs(z - f.z) < f.d / 2 + 3);
}

/** Is a walker of radius r at (x, z) inside a building or off the map? */
export function blocked(x: number, z: number, r = 1.2) {
  if (x < BOUNDS.minX + r || x > BOUNDS.maxX - r || z < BOUNDS.minZ + 30 + r || z > BOUNDS.maxZ - 8 - r) return true;
  return BUILDINGS.some((b) => !b.soft && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
}

/** Just inside the gate, either side of the axis road, facing the gate. */
export const START: [number, number][] = [
  [-10, 78],
  [10, 78],
];
