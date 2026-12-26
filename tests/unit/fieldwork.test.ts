import { it, expect } from "vitest";
import {
  arrows,
  blockduo,
  hanzi,
  wavelength,
} from "../../shared/mini/games/trend";
it("flies the armed dart after the second pilot opens its lane, without skipping courses", () => {
  const s = arrows.init(24);
  s.arrow.fill(null);
  s.total = 2;
  s.arrow[6] = { s: 0, d: 1 };
  s.arrow[7] = { s: 1, d: 0 };
  expect(() => arrows.act(s, 1, "link", { i: 6 }, 0)).toThrow();
  expect(() => arrows.act(s, 1, "link", { i: 7 }, 0)).toThrow();
  arrows.act(s, 0, "link", { i: 6 }, 0);
  expect(s.gone).toBe(0);
  arrows.act(s, 1, "pull", { i: 7 }, 0);
  expect(s.chains).toBe(1);
  expect(s.gone).toBe(2);
  expect(s.wave).toBe(2);
  expect(s.waiting).toEqual([-1, -1]);
  expect(arrows.end(s)).toBeNull();
});
it("offers a real piece to the other pilot and splits relay points", () => {
  const s = blockduo.init(2);
  s.offer = [0, 4, 2];
  blockduo.act(s, 0, "pick", { v: 0 }, 0);
  expect(() => blockduo.act(s, 0, "pass", { v: 0 }, 0)).toThrow();
  blockduo.act(s, 0, "pass", { v: 1 }, 0);
  blockduo.act(s, 0, "place", { i: s.stars[0] }, 0);
  expect(s.offer[2]).toBe(4);
  expect(s.score).toEqual([3, 0]);
  const col = Array.from({ length: 8 }, (_, i) => i).find(
    (i) =>
      ![i, i + 8, i + 16].some(
        (k) => s.board[k] !== null || s.stars.includes(k),
      ),
  )!;
  blockduo.act(s, 1, "pick", { v: 2 }, 0);
  blockduo.act(s, 1, "place", { i: col }, 0);
  expect(s.score).toEqual([5, 6]);
  expect(s.pass).toBe(1);
});
it("keeps each stamp book separate and counts each glyph once", () => {
  const s = hanzi.init(10);
  for (const seat of [0, 1] as const)
    hanzi.act(s, seat, "tap", { i: s.odd }, 0);
  hanzi.act(s, 0, "tap", { i: s.odd }, 0);
  expect(() => hanzi.act(s, 0, "tap", { i: s.odd }, 0)).toThrow();
  expect(hanzi.view(s, 1).ink).toMatchObject({ rival: 1, found: [], need: 2 });
  hanzi.act(s, 1, "tap", { i: s.odd }, 0);
  hanzi.act(s, 1, "tap", { i: s.extras[0] }, 0);
  expect(s.score).toEqual([1, 2]);
  expect(s.found).toEqual([[], []]);
});
it("requires a second distinct clue after a trial without exposing the frequency", () => {
  const s = wavelength.init(19);
  s.target = 78;
  wavelength.act(s, 0, "clue", { text: "流星" }, 0);
  wavelength.act(s, 1, "tune", { text: "６６" }, 0);
  expect(wavelength.view(s, 0).turn).toBe(0);
  expect(() => wavelength.act(s, 1, "guess", { text: "75" }, 0)).toThrow();
  expect(() => wavelength.act(s, 0, "echo", { text: "流星" }, 0)).toThrow();
  wavelength.act(s, 0, "echo", { text: "晚霞" }, 0);
  expect(JSON.stringify(wavelength.view(s, 1))).not.toContain("78");
  expect(() => wavelength.act(s, 1, "tune", { text: "75" }, 0)).toThrow();
  wavelength.act(s, 1, "guess", { text: "75" }, 0);
  expect(s.points).toBe(4);
  expect(s.chances).toBe(1);
  s.round = 5;
  expect(() => wavelength.act(s, 0, "clue", { text: "太长了哦" }, 0)).toThrow();
});
