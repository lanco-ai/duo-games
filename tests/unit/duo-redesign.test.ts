import { it, expect, describe, vi } from "vitest";
import { HeartBounce, RedThread } from "../../server/games/action";
import { PuckSling } from "../../server/games/puck-sling";
import { MyEyes } from "../../server/games/maze";
import { Heartbeat } from "../../server/games/heartbeat";
import * as rope from "../../shared/games/red-thread/sim";
import * as rink from "../../shared/games/puck-sling/sim";
import {
  pat7,
  quickdraw,
  simon,
  stopwatch,
  whack,
  schulte,
  stroop,
} from "../../shared/mini/games/action";
import { stack, tiles } from "../../shared/mini/games/arena";
import { sweeper, lights } from "../../shared/mini/games/coop";
import { bomb, nonogram } from "../../shared/mini/games/coop2";
import { coins, hotpotato, fadettt, cattrap } from "../../shared/mini/games/finale";
import { arrows } from "../../shared/mini/games/trend";
const ctx = () => ({
  custom: [],
  seen: [],
  imageRatio: 1,
  pair: 0,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});
describe("two device expeditions", () => {
  it("reserves the third mask for the two last rounds", () => {
    const s = quickdraw.init(7);
    s.round = 2;
    quickdraw.tick!(s, 1);
    expect(() => quickdraw.act(s, 0, "tap", { i: 2 }, 3)).toThrow();
    s.round = 3;
    s.lane = 2;
    quickdraw.tick!(s, 9000);
    quickdraw.act(s, 1, "tap", { i: 2 }, 9100);
    expect(s.score).toEqual([0, 1]);
  });
  it("brakes have an inclusive 150 ms window and replace normal scoring", () => {
    const s = stopwatch.init(12);
    s.round = 1;
    stopwatch.tick!(s, 0);
    const at = s.start! + s.target * 1000;
    expect(() =>
      stopwatch.act(s, 1, "stop", { exact: true, sync: true }, at),
    ).toThrow();
    stopwatch.act(s, 1, "stop", { exact: true }, at + 151);
    stopwatch.act(s, 0, "stop", { exact: true }, at - 150);
    expect(s.score).toEqual([2, 0]);
  });
  it("the waiting partner can trade the shared shield for one note", () => {
    const s = simon.init(2);
    s.seq = [0, 3, 1];
    s.shield = true;
    simon.act(s, 0, "go", {}, 0);
    expect(() => simon.act(s, 0, "guide", {}, 0)).toThrow();
    simon.act(s, 1, "guide", {}, 0);
    expect(s.beacon).toBe(1);
    simon.act(s, 0, "pad", { i: 1 }, 0);
    expect(s.beacon).toBeUndefined();
    expect(s.shield).toBe(false);
  });
  it("breaks a streak exactly once", () => {
    const s = whack.init(3);
    for (const k of [1, 1, 0, 0] as const) {
      const t = s.next + 1;
      whack.tick!(s, t);
      whack.act(s, k, "whack", { i: s.mole }, t + 10);
    }
    expect(s.score).toEqual([3, 2]);
  });
  it("a tide can be cancelled only once", () => {
    const s = schulte.init(9);
    s.tide[0] = 2;
    schulte.act(s, 0, "anchor", {}, 5);
    expect(s.tide[0]).toBe(0);
    s.tide[0] = 1;
    expect(() => schulte.act(s, 0, "anchor", {}, 9)).toThrow();
  });
  it("rinses a spoiled recipe only once, back to its first layer", () => {
    const s = stroop.init(3);
    s.round = 6;
    s.steps[0] = 1;
    s.locked[0] = true;
    stroop.act(s, 0, "rinse", {}, 0);
    expect(s.steps[0]).toBe(0);
    s.locked[0] = true;
    expect(() => stroop.act(s, 0, "rinse", {}, 1)).toThrow();
  });
  it("can hand off a number but cannot split the two strokes", () => {
    const s = pat7.init(0);
    s.n = 63;
    pat7.act(s, 0, "pass", {}, 0);
    pat7.act(s, 1, "say", { v: 1 }, 10);
    expect(() => pat7.act(s, 1, "pass", {}, 20)).toThrow();
    expect(s.n).toBe(63);
  });
  it("consumes a cable only after a missed signal", () => {
    const s = stack.init(2);
    stack.tick!(s, 10);
    s.since = 10;
    const q = s.turn === 0 ? 1 : 0;
    expect(() => stack.act(s, q, "brace", { level: 1 }, 11)).toThrow();
    stack.act(s, q, "signal", { level: 1, t: 0 }, 11);
    stack.act(s, q, "brace", { level: 1 }, 11);
    expect(s.beacon).toBe("ready");
    expect(s.cables[q]).toBe(false);
  });
  it("mirrors one tray face, without taking the rival's own tile", () => {
    const s = tiles.init(3);
    const i = s.tiles.length - 1;
    expect(() => tiles.act(s, 1, "copy", { i }, 0)).toThrow();
    tiles.act(s, 0, "pick", { i }, 0);
    tiles.act(s, 1, "copy", { i }, 0);
    expect(s.tray).toEqual([[i], [i]]);
    expect(s.copies).toEqual([true, false]);
  });
  it("reverses a move with the previous player's mask, once per stage", () => {
    const s = lights.init(1),
      base = s.on.slice();
    lights.act(s, 1, "press", { i: s.path[0] }, 0);
    lights.act(s, 0, "rewind", {}, 0);
    expect(s.on).toEqual(base);
    expect(s.turn).toBe(1);
    expect(() => lights.act(s, 1, "rewind", {}, 0)).toThrow();
  });
  it("trades sonar for one rescue and then risks a mine again", () => {
    const s = sweeper.init(1);
    s.mines = [0, 1];
    s.open = Array.from({ length: 20 }, (_, i) => i + 10);
    sweeper.act(s, 0, "guard", {}, 1);
    sweeper.act(s, 1, "dig", { i: 0 }, 2);
    expect(s.flags).toEqual([0]);
    expect(s.boom).toBe(-1);
    sweeper.act(s, 0, "dig", { i: 1 }, 3);
    expect(s.boom).toBe(1);
  });
  it("a sample sends just one lead, once, to the reader", () => {
    const s = bomb.init(1);
    expect(() => bomb.act(s, 1, "sample", { i: 0 }, 1)).toThrow();
    bomb.act(s, 0, "sample", { i: 1 }, 1);
    expect(s.sample).toContain("第 2 根");
    expect(() => bomb.act(s, 0, "sample", { i: 0 }, 3)).toThrow();
  });
  it("only reveals one intersection after both selections", () => {
    const s = nonogram.init(2);
    nonogram.act(s, 0, "focus", { i: 3 }, 0);
    expect(s.reveal).toBe(-1);
    nonogram.act(s, 1, "focus", { i: 1 }, 1);
    expect(s.reveal).toBe(8);
    expect(() => nonogram.act(s, 0, "focus", { i: 0 }, 2)).toThrow();
  });
  it("requires partner nomination for joint guesses", () => {
    const s = coins.init(0);
    coins.act(s, 1, "place", { i: 2, pan: 2 }, 0);
    expect(s.pan[2]).toBe(2);
    expect(() =>
      coins.act(s, 0, "guess", { v: s.fake, joint: true }, 0),
    ).toThrow();
    coins.act(s, 1, "vote", { i: s.fake }, 0);
    coins.act(s, 0, "guess", { v: s.fake, joint: true }, 0);
    expect(s.solved).toBe(1);
    expect(s.votes).toEqual([-1, -1]);
  });
  it("limits one subsequent word without resetting the fuse", () => {
    const s = hotpotato.init(0);
    s.said = ["a", "b", "c", "d"];
    s.fuse = 500;
    hotpotato.act(s, 1, "dare", { length: 3 }, 0);
    expect(() => hotpotato.act(s, 0, "say", { text: "苹果" }, 10)).toThrow();
    hotpotato.act(s, 0, "say", { text: "猕猴桃" }, 20);
    expect(s.fuse).toBe(500);
    expect(s.length).toBeUndefined();
  });
  it("a shuttle charge cannot be invented", () => {
    const s = arrows.init(0),
      i = s.arrow.findIndex((x) => !!x);
    expect(() => arrows.act(s, s.arrow[i]!.s, "boost", { i }, 0)).toThrow();
  });
  it("keeps boosted shots deterministic and limited to one per rink stage", () => {
    const g = new PuckSling("r", { minutes: 2 }, 2, 0, ctx());
    const p = { epoch: 0, id: 0, tick: 0, dx: 0, dy: 48, power: true };
    g.act(0, "shot", p, 0);
    expect(() => g.act(0, "shot", { ...p, id: 1, tick: 60 }, 1000)).toThrow();
    const normal = rink.advance(g.base, [{ ...g.shots[0], power: false }], 1);
    expect(rink.advance(g.base, g.shots, 1).pucks[0].y).toBeLessThan(
      normal.pucks[0].y,
    );
  });
  it("nets only protect the current catch and must be laid by the partner", () => {
    const g = new HeartBounce("r", {}, 2, 0, ctx());
    g.hoops = 1;
    const p = { epoch: g.epoch, n: g.hit.n };
    expect(() => g.act(g.owner, "net", p, 1)).toThrow();
    g.act(g.owner ? 0 : 1, "net", p, 1);
    g.miss(100);
    expect(g.lives).toBe(3);
    g.miss(200);
    expect(g.lives).toBe(2);
  });
  it("trades a ward for local terrain only", () => {
    const g = new MyEyes("r", {}, 2, 0, ctx());
    g.ward = true;
    g.act(0, "flare", { round: 0 }, 0);
    expect(g.ward).toBe(false);
    expect(g.flare.length).toBeLessThanOrEqual(13);
    expect(g.flare).toContain(g.pos);
    expect(() => g.act(0, "flare", { round: 0 }, 0)).toThrow();
  });
  it("requires two actual synchronized hits for the shared encore", () => {
    const g = new Heartbeat("r", { track: "heart" }, 2, 0, ctx());
    const star = g.song.notes.find((n) => n.crossing)!;
    for (const seat of [0, 1] as const)
      g.act(seat, "encore", { id: star.id }, 0);
    for (const seat of [0, 1] as const)
      g.act(seat, "results", { entries: [[star.id, 2, 0]] }, star.ms);
    expect(g.bonus).toBe(30);
  });
  it("a tied, grounded anchor helps the other climber take off", () => {
    const g = new RedThread("r", { level: "1" }, 9, 0, ctx()),
      s = rope.init(g.level);
    for (let i = 0; i < 40; i++) rope.step(s, [16, 16], g.level);
    const solo = s.slice();
    rope.step(s, [4, 16], g.level);
    rope.step(solo, [4, 0], g.level);
    expect(rope.read(s).players[0].vy).toBeLessThan(
      rope.read(solo).players[0].vy,
    );
  });
});

it("prevents in-flight loom taps crossing into the next pattern", () => {
  const s = nonogram.init(1);
  const r = nonogram.view(s, 1).round;
  expect(r).toBe(0);
  for (let k = 0; k < 25 && s.round === 0; k++) {
    if (s.pic[k]) nonogram.act(s, 0, "fill", {i: 7 + k % 5 + 6 * Math.floor(k / 5), r}, k);
  }
  expect(s.round).toBe(1);
  const next = structuredClone(s);
  for (const cmd of ["focus", "fill", "cross"]) {
    expect(() => nonogram.act(s, 1, cmd, {i: cmd === "focus" ? 1 : 8, prev: 0, r}, 33)).toThrow("STALE");
    expect(s).toEqual(next);
  }
});
it("an hourglass seals the retired tile for exactly one enemy turn", () => {
  const s = fadettt.init(0);
  for(const i of [0,3,1,4,8,6]) fadettt.act(s, s.turn, "tap", {i}, 0);
  fadettt.act(s, 0, "tap", {i:5,retire:8}, 0);
  expect(() => fadettt.act(s, 1, "tap", {i:8}, 0)).toThrow();
  fadettt.act(s, 1, "tap", {i:7}, 0);
  fadettt.act(s, 0, "tap", {i:8}, 0);
  expect(s.last).toBe(8);
});
it("fish can be covered or eaten and only stop one double planting", () => {
  const s = cattrap.init(0);
  s.wall.fill(false);
  const alt = structuredClone(s);
  cattrap.act(alt, 1, "tap", {i:alt.fish[0]}, 0);
  expect(alt.fish).toEqual([]);
  cattrap.act(s, 1, "tap", {i:1}, 0);
  cattrap.act(s, 0, "tap", {i:s.fish[0]}, 0);
  expect(s.fish).toEqual([]);
  expect(() => cattrap.act(s, 1, "tap", {i:2,pair:3}, 0)).toThrow();
  cattrap.act(s, 1, "tap", {i:4}, 0);
  cattrap.act(s, 0, "tap", {i:40}, 0);
  cattrap.act(s, 1, "tap", {i:2,pair:3}, 0);
  expect(s.pairs).toBe(0);
});

it.each([[-91,0],[-90,30],[90,30],[91,0],[120,0]])("caps heartbeat encore for matching %d ms offsets", (delta, bonus) => {
  const g = new Heartbeat("r", {track: "heart"}, 2, 0, ctx());
  const star = g.song.notes.find((n) => n.crossing)!;
  for (const seat of [0,1] as const) g.act(seat,"encore",{id:star.id},0);
  for (const seat of [0,1] as const) g.act(seat,"results",{entries:[[star.id,3,delta]]},star.ms + delta);
  expect(g.bonus).toBe(bonus);
  expect(g.grades[0].get(star.id)).toBe(bonus ? 2 : 1);
});
