import { localStore } from "../../storage";
import { rand } from "../../../../shared/mini/kit";
import { LEFT, RIGHT, RAD, starterFruit, type Fruit } from "./melon-sim";

interface Room {
  code: string;
  run: string;
  seat: number;
  seed: number;
  mergeSeq: number;
  cuts: number;
  junk: number;
}

export interface Jar {
  run: string;
  fruit: Fruit[];
  clock: number;
  danger: number;
  lastDrop: number;
  held: number;
  next: number;
  high: number;
  r: number;
  junkSeen: number;
  seq: number;
  batch: number;
  queue: number[];
  cut: { seq: number; hits: Fruit[] } | null;
}

// Keep at most one game per room and seat. The run ID survives pause/resume,
// while the room's start timestamp shifts by the duration of the pause.
const key = (d: Room) => `duo.melon.v1.${d.code}.${d.seat}`;

export function saveJar(d: Room, jar: Jar) {
  localStore.setItem(key(d), JSON.stringify(jar));
}

const inRange = (n: number, max: number) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
const validFruit = (f: Fruit) =>
  f &&
  inRange(f.lv, RAD.length - 1) &&
  [f.x, f.y, f.vx, f.vy, f.born].every(Number.isFinite);

function valid(j: Jar, d: Room) {
  return (
    j?.run === d.run &&
    [j.clock, j.lastDrop, j.danger].every(Number.isFinite) &&
    Number.isSafeInteger(j.r) &&
    inRange(j.held, 4) &&
    inRange(j.next, 4) &&
    inRange(j.high, 11) &&
    inRange(j.junkSeen, d.junk) &&
    Array.isArray(j.fruit) &&
    j.fruit.every(validFruit) &&
    Array.isArray(j.queue) &&
    j.queue.every((lv) => inRange(lv - 1, 10) && typeof lv === "number") &&
    inRange(j.seq, d.mergeSeq) &&
    inRange(j.batch, Math.min(j.queue.length, 40)) &&
    (j.cut === null ||
      (inRange(j.cut.seq, d.cuts) &&
        Array.isArray(j.cut.hits) &&
        j.cut.hits.every(validFruit)))
  );
}

// Keep the unacknowledged prefix intact until the room advances its sequence.
// A retry must not include later merges that occurred while awaiting the ACK.
export function mergeBatch(j: Jar) {
  if (!j.queue.length) return null;
  j.batch ||= Math.min(j.queue.length, 40);
  return { seq: j.seq, lvs: j.queue.slice(0, j.batch) };
}

export function confirmMerges(j: Jar, seq: number) {
  if (seq <= j.seq) return;
  j.queue.splice(0, j.batch);
  j.batch = 0;
  j.seq = seq;
}

export function loadJar(d: Room): Jar {
  const raw = localStore.getItem(key(d));
  if (raw) {
    try {
      const j: Jar = JSON.parse(raw);
      if (valid(j, d)) {
        confirmMerges(j, d.mergeSeq);
        // An optimistic cut only removed these fruit if the room accepted it.
        if (j.cut?.seq === d.cuts) j.fruit.push(...j.cut.hits);
        j.cut = null;
        return j;
      }
    } catch {
      // Ignore damaged storage. Room-side scores and attacks still apply.
    }
  }
  const supply = { r: d.seed };
  return {
    run: d.run,
    fruit: starterFruit(),
    clock: 0,
    danger: 0,
    lastDrop: -1,
    held: Math.floor(rand(supply) * 3),
    next: Math.floor(rand(supply) * 4),
    high: 0,
    r: supply.r,
    junkSeen: 0,
    seq: d.mergeSeq,
    batch: 0,
    queue: [],
    cut: null,
  };
}

export function receiveJunk(j: Jar, total: number) {
  const count = Math.min(12, total - j.junkSeen);
  if (count <= 0) return 0;
  for (let k = 0; k < count; k++) {
    j.fruit.push({
      x: LEFT + 30 + Math.random() * (RIGHT - LEFT - 60),
      y: 10 - k * 30,
      vx: 0,
      vy: 0,
      lv: Math.floor(Math.random() * 3),
      born: j.clock,
    });
  }
  j.junkSeen += count;
  return count;
}
