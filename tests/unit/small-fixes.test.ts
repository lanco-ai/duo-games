import { describe, it, expect, vi } from "vitest";
import { unplayed } from "../../server/tide-async";
import { depositCards, newIsland } from "../../shared/island/rules";
import { HideSeek } from "../../server/games/hide-seek";
import { Survival } from "../../server/games/survival";
import { together } from "../../server/games/heartbeat";
import { survivalQuestions } from "../../shared/content/survival";
import type { EngineContext } from "../../shared/games/types";

const ctx = (): EngineContext => ({
  custom: [],
  seen: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  seenQuestion: vi.fn(),
  gallery: vi.fn(),
});

describe("four small fixes", () => {
  it("tide: an abandoned match hands back only the island cards not yet played", () => {
    expect(unplayed(["lamp", "lamp", "boat"], ["lamp", "net"])).toEqual([
      "lamp",
    ]);
    expect(unplayed(["boat"], [])).toEqual([]);
    expect(unplayed([], ["lamp"])).toEqual([]);
  });
  it("tide: returned cards go back into the right seat's bag", () => {
    const before = newIsland(0);
    const after = depositCards(before, 1, ["lamp", "lamp"]);
    const count = (s: any, seat: 0 | 1) =>
      Object.values(s.bags[seat] as Record<string, number>).reduce(
        (a, b) => a + b,
        0,
      );
    expect(count(after, 1)).toBe(count(before, 1) + 2);
    expect(count(after, 0)).toBe(count(before, 0));
  });
  it("hide-seek: a real move's creak is not always the hider's room", () => {
    let elsewhere = 0,
      home = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const g = new HideSeek("r", { map: "1" }, seed, 1000, ctx());
      g.act(g.hider, "hide", { round: 0, id: 8, decoys: [0, 3] }, 2000);
      g.act(g.hider, "move", { round: 0, id: 7 }, 2600);
      const room = g.view(g.seeker, 2601).sound!.room;
      expect([0, 1, 2, 3]).toContain(room);
      if (room === g.map.spots[7].room) home++;
      else elsewhere++;
    }
    expect(elsewhere).toBeGreaterThan(5);
    expect(home).toBeGreaterThan(elsewhere);
  });
  it("survival: every option has its own hint object", () => {
    for (const q of survivalQuestions)
      expect(q.objects.length).toBeGreaterThanOrEqual(q.options.length);
    const g = new Survival("r", {}, 3, 0, ctx());
    g.act(g.asker, "hint", { idx: 0, item: 2 }, 10);
    expect(g.view(0).highlight).toBe(2);
  });
  it("heartbeat: a shared beat only counts when both hit it well and close together", () => {
    expect(together(1, 3, null, null)).toBe(false);
    expect(together(2, 3, null, null)).toBe(true);
    expect(together(3, 3, -40, 40)).toBe(false);
    expect(together(3, 2, -20, 30)).toBe(true);
  });
});
