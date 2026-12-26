import { describe, expect, it } from "vitest";
import { melon } from "../../shared/mini/games/arena";
import { rand } from "../../shared/mini/kit";
import { localStore } from "../../web/src/storage";
import {
  confirmMerges,
  loadJar,
  mergeBatch,
  receiveJunk,
  saveJar,
} from "../../web/src/games/arena/melon-save";
import { starterFruit } from "../../web/src/games/arena/melon-sim";

const room = (code: string) => ({
  code,
  run: "first",
  seat: 0,
  seed: 42,
  cuts: 0,
  junk: 0,
  mergeSeq: 0,
});

describe("melon reconnect", () => {
  it("restores the simulation, drop cooldown and supply only for the same run and seat", () => {
    const d = room("reload");
    const jar = loadJar(d);
    jar.fruit.pop();
    jar.fruit[0].vy = -18;
    Object.assign(jar, {
      clock: 18.35,
      lastDrop: 18,
      danger: 1.95,
      high: 7,
      held: 4,
      next: 1,
    });
    rand(jar);
    saveJar(d, jar);
    const resumed = loadJar(d);
    expect(resumed).toEqual(jar);
    expect(rand(resumed)).toEqual(rand(jar));
    for (const other of [
      { run: "second" },
      { seat: 1 },
      { code: "elsewhere" },
    ]) {
      expect(loadJar({ ...d, ...other }).fruit).toEqual(starterFruit());
    }
  });

  it("replays only unprocessed attacks, including backlog beyond one delivery", () => {
    const d = { ...room("junk"), junk: 18 };
    const jar = loadJar(d);
    expect(receiveJunk(jar, d.junk)).toBe(12);
    saveJar(d, jar);
    const resumed = loadJar(d);
    expect(receiveJunk(resumed, d.junk)).toBe(6);
    expect(receiveJunk(resumed, d.junk)).toBe(0);
    expect(resumed.fruit).toHaveLength(starterFruit().length + 18);
    expect(receiveJunk(resumed, d.junk + 1)).toBe(1);
  });

  it("uses room cut count to reconcile a slice interrupted before its acknowledgement", () => {
    const d = room("slice");
    const jar = loadJar(d);
    jar.cut = { seq: 0, hits: jar.fruit.splice(-3) };
    saveJar(d, jar);
    expect(loadJar(d).fruit).toEqual(starterFruit());
    const confirmed = loadJar({ ...d, cuts: 1 });
    expect(confirmed.fruit).toEqual(jar.fruit);
    expect(confirmed.cut).toBeNull();
  });

  it("recovers from corrupted storage and works without a browser storage API", () => {
    const d = { ...room("damaged"), mergeSeq: 4, junk: 3 };
    for (const value of [
      "{",
      JSON.stringify({ ...loadJar(d), fruit: [{ lv: 15 }] }),
    ]) {
      localStore.setItem("duo.melon.v1.damaged.0", value);
      const jar = loadJar(d);
      expect(jar.seq).toBe(4);
      expect(jar.fruit).toEqual(starterFruit());
      expect(receiveJunk(jar, d.junk)).toBe(3);
      saveJar(d, jar);
      expect(loadJar(d)).toEqual(jar);
    }
  });

  it("keeps a pending batch stable and skips only confirmed merges on reconnect", () => {
    const d = room("retry");
    const jar = loadJar(d);
    jar.queue.push(2, 3, 5);
    const batch = mergeBatch(jar);
    jar.queue.push(6);
    saveJar(d, jar);
    expect(mergeBatch(loadJar(d))).toEqual(batch);
    const confirmed = loadJar({ ...d, mergeSeq: 1 });
    expect(mergeBatch(confirmed)).toEqual({ seq: 1, lvs: [6] });
    confirmMerges(confirmed, 1);
    expect(confirmed.queue).toEqual([6]);
    confirmMerges(confirmed, 2);
    expect(mergeBatch(confirmed)).toBeNull();
  });

  it("rejects repeated, missing and out-of-order sequences without score, charge, order or attack changes", () => {
    const s = melon.init(42);
    melon.tick!(s, 0);
    melon.tick!(s, 1500);
    const batch = { seq: 0, lvs: [2, 3, 5] };
    melon.act(s, 0, "merge", batch, 1700);
    const after = structuredClone(s);
    for (const seq of [0, undefined, 2, "1", null]) {
      expect(() => melon.act(s, 0, "merge", { ...batch, seq }, 1800)).toThrow();
      expect(s).toEqual(after);
    }
    const block = melon.view(s, 0).blocks[0];
    expect(block.b === "arena" && block.data.mergeSeq).toBe(1);
    melon.act(s, 1, "merge", batch, 1900);
    melon.act(s, 0, "merge", { ...batch, seq: 1 }, 2000);
    expect(s.mergeSeq).toEqual([2, 1]);
    expect(s.score).toEqual([48, 24]);
    expect(s.junk).toEqual([1, 2]);
  });
});
