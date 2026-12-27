import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { games } from "../../shared/catalog";
import { goals, stamp } from "../../shared/postcard";
import { newIsland, apply, HOUR } from "../../shared/island/rules";
import { Store } from "../../server/store";
import { RoomManager } from "../../server/rooms";
it("matches every registered game to a stamp and keeps existing gold", () => {
  expect(games.length).toBe(103);
  expect(Object.keys(goals).sort()).toEqual(games.map((g) => g.id).sort());
  for (const g of games) expect(stamp(g.id, {}, 3).mark).toBe(3);
});
it("unlocks one extra crop for a matching planting only once", () => {
  let s = newIsland(0);
  for (const seat of [0, 1] as const)
    s = apply(s, seat, { cmd: "plant", plot: 0, crop: "berry" }, 1).island;
  const water = { cmd: "water", plot: 0 } as const;
  expect(apply(s, 0, water, 2).island.plots[1][0].twin).toBeUndefined();
  s = apply(s, 0, water, 2, undefined, true).island;
  expect(() => apply(s, 0, water, 3, undefined, true)).toThrow();
  s = apply(s, 1, { cmd: "harvest", plot: 0 }, 3 * HOUR).island;
  expect(s.bags[1].berry).toBe(3);
  expect(s.plots[1][0].twin).toBeUndefined();
});
for (const g of games)
  it(g.id + " starts with two seats and serializable views", () => {
    vi.useFakeTimers();
    const store = new Store(":memory:"),
      m = new RoomManager(store);
    try {
      const a = { nickname: "测试甲", avatar: "🐰", color: "#FF6B6B" };
      const host = m.create(a);
      m.join(host.code, {
        ...a,
        nickname: "测试乙",
        avatar: "🐻",
        color: "#4D9DFF",
      });
      const r = m.require(host.code);
      for (const seat of [0, 1] as const)
        m.connect(r, seat, {
          send: () => {},
          close: () => {},
          rtt: 0,
          lastSeen: Date.now(),
        });
      m.act(r, 0, "propose-1", { type: "propose", gameId: g.id });
      m.act(r, 1, "accept-11", { type: "accept" });
      for (const seat of [0, 1] as const)
        m.act(r, seat, "ready-11" + seat, { type: "ready" });
      vi.advanceTimersByTime(3500);
      expect(r.view.phase).toBe("playing");
      for (const seat of [0, 1] as const)
        expect(JSON.stringify(m.gameView(r, seat)).length).toBeGreaterThan(5);
      if (g.id === "m-connect4") {
        for (let i = 0; i < 7; i++) {
          const seat = r.extra!.view(0, Date.now()).mini.turn as 0 | 1;
          m.act(r, seat, "move-game" + i, {
            type: "game",
            run: r.extra!.run,
            command: "drop",
            payload: { i: seat },
          });
        }
        expect(r.view.phase).toBe("result");
        expect(store.get(host.code)?.stamps?.[g.id]).toBe(3);
        expect(store.get(host.code)?.journeys?.[g.id]).toEqual([1, 1, 0]);
        expect(m.snapshot(r).journeys?.[g.id]).toEqual([1, 1, 0]);
        expect(r.view.series?.wins.slice().sort()).toEqual([0, 1]);
        for (const seat of [0, 1] as const)
          m.act(r, seat, "rematch-" + seat, { type: "rematch" });
        expect(r.view.phase).toBe("intro");
        expect(r.view.series?.rounds).toBe(1);
      }
    } finally {
      vi.clearAllTimers();
      vi.useRealTimers();
      store.db.close();
    }
  });

it("publishes the same gold requirements in the two-player guide", () => {
  const guide = readFileSync("web/public/together.html", "utf8");
  for (const g of games) {
    const card = guide.split(" " + g.name + "</h3>")[1]?.split("</article>")[0];
    expect(card, g.id).toContain("金章 · " + goals[g.id][0] + "</b>");
  }
});
