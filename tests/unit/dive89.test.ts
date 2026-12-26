import { expect, it } from "vitest";
import {
  sweeper,
  lights,
  slider,
  twentyfour,
} from "../../shared/mini/games/coop";
it("alternating 3/5/7 lantern courses all admit a solution from a fresh board", () => {
  for (let k = 0; k < 60; k++) {
    const s = lights.init(k);
    for (let stage = 1; stage <= 3; stage++) {
      expect(s.stage).toBe(stage);
      lights.act(s, s.turn === 0 ? 1 : 0, "guide", {}, 0);
      expect(s.path.includes(s.hint)).toBe(true);
      expect(() => lights.act(s, s.turn, "guide", {}, 0)).toThrow();
      const path = s.path.slice();
      for (const i of path) {
        if (lights.end(s) || s.stage !== stage) break;
        lights.act(s, s.turn, "press", { i }, 0);
      }
    }
    expect(lights.end(s)?.stats.won).toBe(1);
    expect(s.moves).toBeLessThanOrEqual(15);
  }
});
it("keeps the sonar in the supporting seat and scans the exact advertised area", () => {
  const s = sweeper.init(123);
  expect(() => sweeper.act(s, 0, "ping", { i: 1 }, 0)).toThrow();
  sweeper.act(s, 1, "dig", { i: 28 }, 0);
  expect(() => sweeper.act(s, 0, "ping", { i: 1 }, 0)).toThrow();
  for (const [n, w] of [
    [12, 8],
    [23, 9],
    [40, 1],
  ]) {
    s.open = Array.from({ length: n }, (_, i) => i);
    s.scans = 1;
    sweeper.act(s, 1, "ping", { i: 27 }, 0);
    expect(s.area).toHaveLength(w);
    expect(s.count).toBe(s.mines.filter((i) => s.area.includes(i)).length);
    expect(() => sweeper.act(s, 1, "ping", { i: 8 }, 0)).toThrow();
  }
});
it("links two slides only after partner confirmation and visits three locations", () => {
  const s = slider.init(2);
  expect(new Set(s.route).size).toBe(3);
  for (let i = 1; i <= 3; i++) {
    s.tiles = [1, 2, 3, 4, 5, 6, 0, 7, 8];
    expect(() => slider.act(s, s.turn, "ride", { i: 8 }, 0)).toThrow();
    slider.act(s, s.turn === 0 ? 1 : 0, "tow", { i: 8 }, 0);
    slider.act(s, s.turn, "ride", { i: 8 }, 0);
    expect(s.moves).toBe(i);
    expect(!!slider.end(s)).toBe(i === 3);
  }
});
it("credits both seats for using a valid pair once and refuses to reuse cards", () => {
  const s = twentyfour.init(21);
  s.hand = [8, 2, 4, 1];
  expect(() => twentyfour.act(s, 1, "offer", { text: "8+8" }, 0)).toThrow();
  twentyfour.act(s, 1, "offer", { text: "8-2" }, 0);
  expect(() => twentyfour.act(s, 1, "offer", { text: "4+2" }, 0)).toThrow();
  twentyfour.act(s, 0, "answer", { text: "(8-2)×4×1" }, 0);
  expect(s.score).toEqual([1, 1]);
  expect(s.combos).toBe(1);
  expect(s.offer).toEqual(["", ""]);
  for (let round = 1; round < 5; round++) {
    if (round >= 2 && round < 4) expect(new Set(s.hand).size).toBeLessThan(4);
    for (let attempts = 0; s.round === round && attempts < 40; attempts++) {
      const move = twentyfour.bot(s, 0)!;
      twentyfour.act(s, 0, ...move, 0);
    }
    expect(s.round).toBe(round + 1);
  }
});
