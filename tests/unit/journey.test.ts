import { pat7 } from "../../shared/mini/games/action";
import { expect, it, vi } from "vitest";
import { games } from "../../shared/catalog";
import { quests, award, type Journeys } from "../../shared/quests";
import { trails, onward } from "../../shared/trails";
import { transition } from "../../shared/room";
import type { RoomView } from "../../shared/protocol";
import { miniDefs } from "../../shared/mini/registry";
import { animals, landscapes } from "../../shared/mini/album";
import { validOptions } from "../../shared/games/types";
import { spot } from "../../shared/mini/games/finale";
import { tiles } from "../../shared/mini/games/arena";
import { slider } from "../../shared/mini/games/coop";
import { MiniEngine } from "../../server/games/mini";
import { existsSync } from "node:fs";

it("has one route stop and one separate gem goal for every game", () => {
  const expected = games.map((g) => g.id).sort();
  expect(Object.keys(quests).sort()).toEqual(expected);
  expect(trails.flatMap((t) => t.stops.map((g) => g.id)).sort()).toEqual(
    expected,
  );
  const marks = Object.fromEntries(games.map((g) => [g.id, 3]));
  for (const { id } of games) {
    const next = onward(id, {}, {}, true)!;
    expect(next.next.devices).toBe("both");
    expect(next.next.id).not.toBe(id);
    expect(onward(id, marks, {})?.mode).toBe("gem");
  }
  const log: Journeys = {};
  for (const id of expected) log[id] = [1, 1, 1];
  expect(onward("m-hanoi", marks, log)).toBeUndefined();
});

it("tracks repeat gem wins, gold and plays independently", () => {
  const log: Journeys = {};
  const run = (layers: number, star: boolean) =>
    award(log, "m-stack", { layers, score0: 6, score1: 6 }, star);
  expect(run(6, true).gem).toBe(0);
  expect(run(12, false).newGem).toBe(1);
  expect(run(13, true).newGem).toBe(0);
  expect(log["m-stack"]).toEqual([3, 2, 2]);
});
it("ties next invitations to the last completed match and still requires the other seat", () => {
  const r = {
    phase: "result",
    profiles: [{}, {}],
    result: { endedAt: 330, stats: { postmark: 1 } },
  } as unknown as RoomView;
  const invite = { type: "nextStop" as const, endedAt: 330, gameId: "m-pipes" };
  expect(transition(r, 0, { ...invite, endedAt: 100 }, 400).error).toBe(
    "STALE",
  );
  const first = transition(r, 0, invite, 400).room;
  expect(first.phase).toBe("proposed");
  expect(
    transition(first, 1, { ...invite, gameId: "m-slider" }, 401).error,
  ).toBe("STALE");
  expect(transition(first, 0, { type: "accept" }, 403).error).toBe("INVALID");
  expect(transition(first, 1, { type: "accept" }, 404).room.phase).toBe(
    "intro",
  );
});

const ctx = {
  custom: [],
  seen: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  seenQuestion: vi.fn(),
  gallery: vi.fn(),
};

it("persists only finite result counters for every mini game played end to end", () => {
  for (const def of miniDefs) {
    const engine = new MiniEngine(def.id, "test", {}, 7919, 0, ctx);
    let now = 0;
    for (let step = 0; step < 4000 && !engine.result; step++) {
      let acted = false;
      now += 1000;
      for (const seat of [0, 1] as const) {
        if (engine.result) break;
        const move = def.bot(engine.state, seat);
        if (!move) continue;
        engine.act(seat, move[0], move[1], now);
        acted = true;
      }
      if (!acted) engine.tick((now += 60000));
    }
    expect(engine.result, def.id).toBeTruthy();
    const stats = engine.result!.stats;
    for (const [name, val] of Object.entries(stats))
      expect(Number.isFinite(val), def.id + " " + name).toBe(true);
    expect(typeof quests[def.id][1](stats), def.id).toBe("boolean");
  }
}, 30000);
it("shares landscape changes without moving tiles or losing a turn", () => {
  const s = slider.init(49),
    before = structuredClone(s);
  for (const [i, slug] of Object.values(landscapes).entries()) {
    expect(
      validOptions("puzzle-us", { image: "scene:" + slug, pieces: 24 }),
    ).toBe(true);
    slider.act(s, s.turn, "scene", { i }, 0);
    expect(slider.view(s, 0).scene).toBe(i);
    expect(slider.view(s, 1).scene).toBe(i);
    expect(s.tiles).toEqual(before.tiles);
    expect(s.moves).toBe(0);
  }
  expect(() => slider.act(s, 0, "scene", { i: 0 }, 0)).toThrow();
  expect(() => slider.act(s, 1, "scene", { i: 9 }, 0)).toThrow();
  expect(
    validOptions("puzzle-us", { image: "scene:../../README", pieces: 24 }),
  ).toBe(false);
});
it("always deals one shared photograph through all three difficulties", () => {
  for (const slug of [...Object.values(animals), ...Object.values(landscapes)])
    expect(existsSync("web/src/games/album/" + slug + ".webp"), slug).toBe(
      true,
    );
  const s = spot.init(7);
  for (let r = 1; r <= 9; r++) {
    expect(s.top).toHaveLength(r < 3 ? 4 : r < 6 ? 6 : 9);
    expect(s.top.filter((t) => s.bottom.includes(t))).toEqual([s.same]);
    expect(Object.keys(animals)).toContain(s.same);
    spot.act(s, r % 2 ? 1 : 0, "tap", { i: s.bottom.indexOf(s.same) }, r);
  }
  expect(s.score).toEqual([4, 5]);
});
it("mix changes only the current seat's pile once and leaves its tray intact", () => {
  const s = tiles.init(37);
  const last = s.tiles.length - 1;
  tiles.act(s, 0, "pick", { i: last }, 0);
  const before = structuredClone(s);
  tiles.act(s, 0, "mix", {}, 1);
  expect(s.faces[1]).toEqual(before.faces[1]);
  expect(s.faces[0]).not.toEqual(before.faces[0]);
  expect(s.faces[0][last]).toEqual(before.faces[0][last]);
  expect([...s.faces[0]].sort()).toEqual([...before.faces[0]].sort());
  expect(() => tiles.act(s, 0, "mix", {}, 2)).toThrow();
});

it("allows a clean sevens win to earn its gem in the minimum 35 actions", () => {
  const g = new MiniEngine("m-sevens", "test", {}, 1, 0, ctx);
  for (let n = 0; n < 35; n++) {
    const seat = g.state.turn;
    const [cmd, payload] = g.def.bot(g.state, seat)!;
    g.act(seat, cmd, payload, n);
  }
  expect(g.result?.stats.moves).toBe(35);
  expect(quests["m-sevens"][1](g.result!.stats)).toBe(true);
});
it("awards shared candy by mutual choices even in the shortest games", () => {
  const lengths = new Set<number>();
  for (let i = 1; i <= 24; i++) {
    const g = new MiniEngine("m-candy", "test", {}, i * 7919, 0, ctx);
    lengths.add(g.state.rounds);
    for (let round = 0; round < g.state.rounds; round++) {
      for (const seat of [0, 1] as const) g.act(seat, "pick", { v: 1 }, round);
    }
    expect(quests["m-candy"][1](g.result!.stats)).toBe(true);
  }
  expect(lengths.size).toBe(4);
});

it.each([
  [1, 6000],
  [29, 6000],
  [30, 4500],
  [59, 4500],
  [60, 3000],
])("uses one authoritative deadline for number %i", (n, ms) => {
  const s = pat7.init(0);
  s.n = n;
  pat7.tick!(s, 1000);
  expect(s.deadline).toBe(1000 + ms);
  const earlier = structuredClone(s),
    byTick = structuredClone(s);
  pat7.act(earlier, 0, "say", { v: 0 }, 999 + ms);
  expect(earlier.n).toBe(n + 1);
  expect(earlier.deadline).toBe(
    999 + ms + (n + 1 >= 60 ? 3000 : n + 1 >= 30 ? 4500 : 6000),
  );
  pat7.act(s, 0, "say", { v: 0 }, 1000 + ms);
  pat7.tick!(byTick, 1001 + ms);
  expect(s).toEqual(byTick);
  expect(s.loser).toBe(0);
});
