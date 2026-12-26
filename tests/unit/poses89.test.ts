import { it, expect } from "vitest";
import { campus } from "../../shared/mini/games/campus";
import { LANDMARKS } from "../../shared/mini/campus-map";
it("collects matching and complementary shots, with both players on site", () => {
  const s = campus.init(137);
  campus.tick!(s, 0);
  for (const n of [2, 4]) {
    s.done = s.list.slice(0, n);
    const l = LANDMARKS.find((x) => x.id === s.list[n])!;
    s.pos = [
      [l.x, l.z, 0],
      [l.x, l.z, 0],
    ];
    campus.act(s, 0, "pose", { n, v: 1 }, 1500);
    campus.act(s, 1, "pose", { n, v: n === 2 ? 2 : 1 }, 1500);
    expect(s.done).toHaveLength(n);
    campus.act(s, 1, "pose", { n, v: n === 2 ? 1 : 2 }, 1600);
    expect(s.done.at(-1)).toBe(l.id);
    expect(s.poses).toEqual([-1, -1]);
    expect(() => campus.act(s, 0, "pose", { n, v: 1 }, 1700)).toThrow();
  }
});
