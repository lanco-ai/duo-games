import { expect, it } from "vitest";
import {
  coins,
  pipes,
  spot,
  pixeltrace,
  numbomb,
  hotpotato,
} from "../../shared/mini/games/finale";
it("requires both hands before straightening the shared valve", () => {
  const s = pipes.init(7);
  const i = s.stop;
  pipes.act(s, 0, "align", {}, 1);
  expect(s.tile[i]).not.toBe(s.sol[i]);
  pipes.act(s, 1, "align", {}, 2);
  expect(s.tile[i]).toBe(s.sol[i]);
  expect(() => pipes.act(s, 0, "align", {}, 3)).toThrow();
});
it("shares marks but keeps the original out of the painter view", () => {
  const s = pixeltrace.init(10);
  for (const i of [3, 2, 1]) pixeltrace.act(s, 0, "mark", { i }, 0);
  expect(() => pixeltrace.act(s, 0, "mark", { i: 10 }, 0)).toThrow();
  const v = pixeltrace.view(s, 1);
  expect(v.mosaic?.marks).toEqual([3, 2, 1]);
  expect(v.blocks.filter((b) => b.b === "grid")).toHaveLength(1);
});
it("focus helps both players without masking the animal", () => {
  const s = spot.init(4);
  spot.act(s, 0, "focus", {}, 1);
  expect(s.masked.map((m) => m.length)).toEqual([2, 1]);
  expect(s.masked.flat()).not.toContain(s.bottom.indexOf(s.same));
  expect(() => spot.act(s, 0, "focus", {}, 1)).toThrow();
  expect(() => spot.act(s, 1, "tap", { i: s.masked[1][0] }, 1)).toThrow();
});
it("uses the lighter pan for case two and shares crossed-out coins", () => {
  const s = coins.init(43);
  coins.act(s, 0, "guess", { v: s.fake }, 0);
  coins.act(s, 1, "group", {}, 0);
  s.fake = 0;
  coins.act(s, 0, "weigh", {}, 0);
  expect(s.log[0]).toContain("右边重");
  expect(s.cand.slice(0, 3)).toEqual([true, true, true]);
  coins.act(s, 0, "exclude", { i: 6 }, 0);
  expect(coins.view(s, 1).mint?.mate).toEqual([6]);
});
it("locks the second number to the same interval and increases stakes after a loss", () => {
  const s = numbomb.init(22);
  s.bomb = 43;
  expect(() => numbomb.act(s, 0, "duo", { text: "100" }, 0)).toThrow();
  numbomb.act(s, 0, "duo", { text: "42" }, 0);
  expect(s.score).toEqual([0, 1]);
  expect(s.hi).toBe(151);
});
it("topic swaps do not restart a fuse and short words stop working as it heats up", () => {
  const s = hotpotato.init(24);
  hotpotato.tick!(s, 0);
  const start = s.fuse;
  hotpotato.act(s, 0, "switch", {}, 1);
  expect(s.fuse).toBe(start);
  expect(() => hotpotato.act(s, 0, "switch", {}, 2)).toThrow();
  for (let i = 0; i < 8; i++)
    hotpotato.act(s, s.turn, "say", { text: "词" + i }, i * 100);
  for (const text of ["光", "一二三四"])
    expect(() => hotpotato.act(s, s.turn, "say", { text }, 1500)).toThrow();
});
