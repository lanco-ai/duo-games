import { describe, it, expect, vi } from "vitest";
import { DrawGuess } from "../../server/games/draw";
import { MyEyes, makeMaze } from "../../server/games/maze";
import { CoopKitchen } from "../../server/games/kitchen";
import { MindMeld } from "../../server/games/conversation";
import { CoupleLudo } from "../../server/games/ludo";
import { defaults, type EngineContext } from "../../shared/games/types";
import type { Seat } from "../../shared/protocol";

const ctx = (extra: Partial<EngineContext> = {}): EngineContext => ({
  custom: [],
  seen: [],
  pair: 0,
  imageRatio: 1,
  emit: vi.fn(),
  seenQuestion: vi.fn(),
  gallery: vi.fn(),
  ...extra,
});

describe("overall polish pass", () => {
  it("draw-guess never offers a word that was already drawn", () => {
    const custom = ([0, 1] as Seat[]).flatMap((author) =>
      ["甲", "乙", "丙"].map((w, i) => ({
        id: author + "-" + i,
        kind: "word",
        author,
        data: { word: w + author },
      })),
    );
    const g = new DrawGuess(
      "r",
      { ...defaults["draw-guess"], libraries: ["我们的回忆"], rounds: 6 },
      7,
      0,
      ctx({ custom } as any),
    );
    const drawn: string[] = [];
    for (let round = 0; round < 6; round++) {
      for (const c of g.choice) expect(drawn).not.toContain(c.w);
      g.choose(0, round * 1000);
      drawn.push(g.answer!.w);
      g.round++;
      g.drawer = (g.round % 2) as Seat;
      g.choices();
    }
  });

  it("a maze trap knocks the walker a few steps back instead of to the start", () => {
    const g = new MyEyes("r", {}, 3, 0, ctx());
    g.round = 2;
    g.maze = makeMaze(2, 99);
    const trap = g.maze.traps[0];
    const w = g.maze.w;
    const from = [trap - 1, trap + 1, trap - w, trap + w].find(
      (c) => g.maze.grid[c] === 0 && !g.maze.traps.includes(c),
    )!;
    g.pos = from;
    g.trail = [1, 2, 3, 4, 5, 6, 7, 8];
    g.safeUntil = Infinity;
    const dir = [-w, 1, w, -1].indexOf(trap - from);
    g.act(0, "move", { round: 2, n: 0, dir }, 0);
    expect(g.falls).toBe(1);
    expect(g.pos).toBe(4);
    expect(g.pos).not.toBe(g.maze.start);
  });

  it("kitchen keeps adding tickets and endless mode closes after five misses", () => {
    const g = new CoopKitchen("r", { level: "1" }, 23, 1000, ctx());
    expect(g.orders).toHaveLength(2);
    g.orders.forEach((o) => (o.deadline = Infinity));
    g.tick(1000 + 35000);
    expect(g.orders).toHaveLength(3);
    const e = new CoopKitchen(
      "r",
      { level: "endless" },
      23,
      1000,
      ctx({ seen: ["level:coop-kitchen:6"] }),
    );
    expect(e.endless).toBe(true);
    let now = 1000;
    while (!e.result && now < 1000 + 30 * 60000) e.tick((now += 5000));
    expect(e.result).toBeDefined();
    expect(e.missed).toBeGreaterThanOrEqual(5);
    expect(e.result!.highlights.join()).toContain("玩家 1");
  });

  it("mind-meld gives a late word one more turn of the clock", () => {
    const g = new MindMeld(
      "r",
      { ...defaults["mind-meld"], seconds: 30 },
      1,
      0,
      ctx(),
    );
    g.deadline = 30000;
    for (const seat of [0, 1] as const)
      g.act(seat, "chord", { round: 0, i: seat }, 0);
    g.act(0, "submit", { round: 0, word: "海边" }, 1000);
    expect(g.tick(31000)).toBe(true);
    expect(g.result).toBeNull();
    expect(g.deadline).toBe(61000);
    g.tick(62000);
    expect(g.result?.primary.label).toBe("这一轮先歇一歇");
  });

  it("ludo gift hands over the bigger die", () => {
    const g = new CoupleLudo("r", defaults["couple-ludo"], 5, 1000, ctx());
    g.act(g.turn, "roll", {}, 1000);
    const giver = g.turn,
      big = Math.max(...g.dice);
    g.act(giver, "gift", {}, 1100);
    expect(g.bank[(1 - giver) as Seat]).toBe(big);
  });
});
