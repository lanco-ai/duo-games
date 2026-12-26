import { describe, it, expect, vi } from "vitest";
import { HeartBounce, RedThread } from "../../server/games/action";
import { Heartbeat } from "../../server/games/heartbeat";
import { CoupleJump } from "../../server/games/jump";
import * as flight from "../../shared/games/heart-bounce/sim";
import * as rope from "../../shared/games/red-thread/sim";
import { createLevel } from "../../shared/games/red-thread/levels";
import { padFor, chart } from "../../shared/games/heartbeat/chart";
const ctx = () => ({
  custom: [],
  seen: ["level:couple-jump:5"],
  imageRatio: 1,
  pair: 0,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});
describe("motion journeys", () => {
  it("places four unambiguous mirrored stars on each chart", () => {
    for (const pace of ["easy", "normal", "hard"] as const)
      for (const title of ["meet", "date", "heart"] as const) {
        const notes = chart(title, pace).notes.filter((n) => n.crossing);
        expect(notes.map((n) => n.crossing)).toEqual([1, 2, 3, 4]);
        for (const note of notes) {
          expect(note.sync).toBe(true);
          expect(note.seats).toEqual([0, 1]);
          expect(padFor(note, 0)).not.toBe(padFor(note, 1));
        }
      }
  });
  it("requires near simultaneous taps and awards a crossing only once", () => {
    const h = new Heartbeat("h", { track: "heart" }, 42, 0, ctx());
    const [a, b] = h.song.notes.filter((n) => n.crossing);
    for (const n of [a, b]) {
      h.act(0, "results", { entries: [[n.id, 2, -55]] }, n.ms);
      h.act(1, "results", { entries: [[n.id, 2, n === a ? -49 : 55]] }, n.ms);
      h.act(1, "results", { entries: [[n.id, 2, -49]] }, n.ms);
    }
    expect(h.view(0).stars).toEqual([1]);
    h.tick(h.song.duration + 5000);
    expect(h.result?.stats.score).toBe(21);
  });
  it("only pays for the previous hoop if the partner catches it", () => {
    const game = new HeartBounce("s", {}, 15, 0, ctx());
    const shoot = () => {
      const tick = flight.paddleTick(game.hit),
        hoop = flight.hoopFor(game.hit, game.combo, game.seed);
      for (let x = 0; x <= 360; x++) {
        const shot = flight.makeHit(
          game.hit,
          tick,
          x,
          game.combo + 1,
          game.seed,
        );
        if (shot && flight.throughHoop(shot, hoop)) {
          game.act(
            game.owner,
            "hit",
            { tick, n: game.hit.n, x, epoch: game.epoch },
            (tick / 60) * 1000,
          );
          return;
        }
      }
      throw Error("unreachable hoop");
    };
    shoot();
    expect(game.passing).toBe(true);
    expect(game.hoops).toBe(0);
    shoot();
    expect(game.hoops).toBe(1);
    expect(game.score).toBe(11);
    shoot();
    expect(game.link).toBe(2);
    expect(game.score).toBe(30);
    game.miss(flight.missTick(game.hit));
    expect(game.passing).toBe(false);
    expect(game.link).toBe(0);
    expect(game.hoops).toBe(2);
  });
  it("keeps hoops reachable near walls and changes the centre return", () => {
    const serve = flight.serve(0, 0),
      tick = flight.paddleTick(serve);
    expect(Math.abs(flight.makeHit(serve, tick, 180, 1)!.vx)).toBeGreaterThan(
      0,
    );
    for (const width of [76, 122])
      for (const combo of [0, 10, 30, 50])
        for (const x of [10, 180, 350]) {
          const hit = { ...serve, x: x * 256 };
          const hoop = flight.hoopFor(hit, combo, 10, width);
          expect(
            Array.from({ length: 361 }, (_, i) => i).some((pos) => {
              const v = flight.makeHit(hit, tick, pos, combo + 1, 10, width);
              return !!v && flight.throughHoop(v, hoop);
            }),
          ).toBe(true);
        }
  });
  it("requires grounded co-grip and does not refund grip or farm a second guard", () => {
    const l = createLevel("2"),
      s = rope.init(l);
    for (let t = 0; t < 24; t++) rope.step(s, [rope.GRAB, 0], l);
    expect(rope.read(s).knots).toBe(0);
    for (let t = 0; t < 24; t++) rope.step(s, [rope.GRAB, rope.GRAB], l);
    expect(rope.read(s)).toMatchObject({ knots: 1, guard: true, nextKnot: 12 });
    expect(rope.read(s).players[0].stamina).toBe(rope.STAMINA - 48);
    for (let i = 0; i < 2; i++)
      s[rope.playerIndex(i, rope.P.Y)] += rope.TILE * 15;
    rope.step(s, [0, 0], l);
    expect(rope.read(s)).toMatchObject({ guard: false, deaths: 0, saves: 1 });
    for (let t = 0; t < 100; t++) rope.step(s, [rope.GRAB, rope.GRAB], l);
    expect(rope.read(s).knots).toBe(1);
  });
  it("includes the new guard in deterministic server replays", () => {
    const g = new RedThread("r", { level: "1" }, 9, 0, ctx()),
      s = rope.init(g.level);
    for (let i = 0; i < 48; i++) {
      const t = g.inputDelay + i;
      for (const seat of [0, 1] as const)
        g.stream(seat, "rt", { epoch: 0, frames: [[t, 16]] }, (t / 60) * 1000);
    }
    const replay = g.data(0, "replay");
    for (let i = 0; i < replay.tick; i++)
      rope.step(s, [g.logs[0].get(i)!, g.logs[1].get(i)!], g.level);
    expect(Array.from(s)).toEqual(replay.state);
    expect(g.view().stats.guard).toBe(true);
  });
  it("requires the non-jumping navigator, freezes the route during a hold, and awards a gold medal", () => {
    const j = new CoupleJump("j", { mode: "relay", level: "1" }, 42, 0, ctx());
    const w = j.platforms[0].width;
    expect(() =>
      j.act(0, "trail", { attempt: 0, choice: "gold" }, 0),
    ).toThrow();
    j.act(1, "trail", { attempt: 0, choice: "gold" }, 0);
    expect(j.platforms[0].width).toBeLessThan(w);
    expect(() =>
      j.act(1, "trail", { attempt: 0, choice: "wide" }, 0),
    ).toThrow();
    j.act(0, "press", {}, 120);
    j.act(0, "release", {}, 120 + j.platforms[0].x * 4);
    expect(j.view()).toMatchObject({
      points: 5,
      medals: 1,
      planks: 3,
      navigator: 0,
      trail: null,
    });
    expect(() =>
      j.act(0, "trail", { attempt: 0, choice: "wide" }, 1500),
    ).toThrow();
    j.act(1, "press", {}, 1500);
    expect(() =>
      j.act(0, "trail", { attempt: 1, choice: "wide" }, 1501),
    ).toThrow();
  });
  it("widens both moving pads in sync mode, retaining spent planks on pause", () => {
    const j = new CoupleJump("j", { mode: "sync", level: "3" }, 4, 0, ctx());
    j.act(1, "trail", { choice: "wide", attempt: 0 }, 10);
    j.pause();
    j.shift(1700);
    expect(j.planks).toBe(1);
    for (const p of j.platforms) {
      expect(p.width).toBe(100);
      expect(p.amplitude).toBe(18);
    }
    expect(() =>
      j.act(1, "trail", { attempt: 1, choice: "wide" }, 1900),
    ).toThrow();
  });
});
