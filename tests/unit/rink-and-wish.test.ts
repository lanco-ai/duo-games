import { it, expect, vi } from "vitest";
import * as ice from "../../shared/games/puck-sling/sim";
import { stripAt, strip, STOP2 } from "../../shared/games/love-slots/rules";
import { LoveSlots } from "../../server/games/slots";
it("changes the gate and replays a boosted return only once", () => {
  expect(ice.rink(1079).left).toBe(150);
  expect(ice.rink(1080 + 165).right).toBe(264);
  expect(ice.rink(2400 + 90).right).toBe(290);
  const s = ice.initial(),
    shot = { id: 2, tick: 0, seat: 0 as const, dx: 0, dy: 95 };
  const a = ice.advance(s, [shot], 30);
  expect(a.pucks[2].returnUntil).toBeGreaterThan(180);
  const b = ice.clone(a);
  b.pucks[2].returnUntil = 0;
  const reply = { ...shot, seat: 1 as const, dy: -75, tick: 30 };
  ice.step(a, [reply]);
  ice.step(b, [reply]);
  expect(a.pucks[2].vy).toBeGreaterThan(b.pucks[2].vy);
  expect(a.pucks[2].returnUntil).toBe(0);
});
it("only pays for a manual stop on the selected lamp across three speeds", () => {
  expect(stripAt(0, 170, 1)).toBe(strip[7]);
  expect(stripAt(0, 270, 2)).toBe(strip[6]);
  for (const stage of [0, 1, 2]) {
    const e = new LoveSlots("t", { pulls: 6 }, 2, 0, { emit: vi.fn() } as any);
    e.pull = 2 * stage;
    expect(() =>
      e.act(0, "spin", { pull: e.pull, bet: 1, marked: "other" }, 0),
    ).toThrow();
    e.act(0, "spin", { pull: e.pull, bet: 1, marked: strip[0] }, 0);
    let t = STOP2;
    while (stripAt(e.offset, t, stage) !== strip[0]) t++;
    e.act(1, "stop", { pull: e.pull, at: t }, t);
    expect(e.bonus).toBe(2 + stage);
  }
});
