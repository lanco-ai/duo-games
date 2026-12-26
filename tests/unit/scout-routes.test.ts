import { it, expect, vi } from "vitest";
import { MyEyes } from "../../server/games/maze";
import { HideSeek } from "../../server/games/hide-seek";
const ctx = { seen: [], emit: vi.fn(), gallery: vi.fn() } as any;
it("keeps the sensor private and limits adjacent tunnels to one", () => {
  const e = new HideSeek("x", {}, 1, 0, ctx);
  e.round = 2;
  e.act(0, "watch", { round: 2, room: 1 }, 2);
  expect(e.view(1)).not.toHaveProperty("watch");
  e.act(1, "hide", { round: 2, id: 0, decoys: [1, 2] }, 3);
  expect(() => e.act(1, "vent", { round: 2, room: 3 }, 4)).toThrow();
  e.act(1, "vent", { round: 2, room: 1 }, 5);
  expect(e.view(0)).toHaveProperty("alarm", true);
  expect(e.view(0)).not.toHaveProperty("ownHide");
  expect(() => e.act(1, "vent", { round: 2, room: 0 }, 6)).toThrow();
});
it("recharges only on a new lantern and consumes a single ward", () => {
  const e = new MyEyes("m", {}, 11, 0, ctx);
  const m = e.maze,
    dir = !m.grid[e.pos + 1] ? 1 : 2,
    cell = e.pos + (dir === 1 ? 1 : m.w);
  e.act(1, "light", { cell, round: 0 }, 1);
  e.act(0, "move", { round: 0, n: 0, dir }, 2);
  expect(e.lights).toBe(3);
  e.act(1, "light", { cell, round: 0 }, 3);
  expect(e.lantern).toBe(-1);
  expect(e.ward).toBe(true);
  e.ghostCells = () => [e.pos];
  e.scare(10);
  expect(e.ward).toBe(false);
  expect(e.scare(3000)).toBe(true);
});
