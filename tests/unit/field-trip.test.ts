import { it, expect, vi } from "vitest";
import { SpotDifference } from "../../server/games/difference";
import { Puzzle } from "../../server/games/puzzle";
const ctx = { seen: [], seenQuestion: vi.fn(), gallery: vi.fn() } as any;
it("requires the second player to confirm a live investigation", () => {
  const e = new SpotDifference("t", {}, 32, 0, ctx);
  for (const [i, who] of [0, 1].entries()) {
    const pos = e.scene.objects.find((o) => o.id === e.selected[i])!;
    e.act(0, "pin", pos, i * 15000 + 1);
    e.act(who as 0 | 1, "inspect", pos, i * 15000 + 5);
    e.act(
      (1 - who) as 0 | 1,
      "verify",
      { seq: e.probe!.seq, kind: (pos.id + e.seed) % 6 },
      i * 15000 + 5,
    );
    expect(e.links).toBe(i);
  }
});
it("hands a piece to a partner, prevents grabs mid-drag and tracks the chain", () => {
  const e = new Puzzle("p", { pieces: 24 }, 13, 0, ctx);
  const p = { piece: 0, cell: 0, gid: 0 };
  e.act(0, "pass", p, 0);
  e.act(1, "fit", { ...p, cell: 1 }, 1);
  expect(e.counts[1]).toBe(0);
  expect(() => e.act(1, "fit", p, 1000)).toThrow();
  e.act(1, "fit", p, 2000);
  expect(e.assists).toBe(1);
  e.act(0, "grab", { gid: 3 }, 2200);
  expect(() => e.act(1, "fit", { piece: 3, gid: 3, cell: 3 }, 2600)).toThrow();
  e.act(0, "drop", { gid: 3, x: 0, y: 0 }, 2800);
  expect(e.links).toBe(2);
});
