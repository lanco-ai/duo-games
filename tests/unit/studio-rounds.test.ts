import { it, expect, vi } from "vitest";
import { DrawGuess } from "../../server/games/draw";
import { CoopKitchen } from "../../server/games/kitchen";
import { defaults } from "../../shared/games/types";
const ctx = { emit: vi.fn(), custom: [], seen: [], gallery: vi.fn() } as any;
it("trades five seconds for the ink challenge, never refunds undo and only rewards the actual quota", () => {
  const e = new DrawGuess("r", defaults["draw-guess"], 7, 0, ctx);
  e.choose(0, 1);
  const t = e.deadline;
  expect(() => e.act(0, "aid", { round: 0, choice: "bet" }, 10)).toThrow();
  e.act(1, "aid", { round: 0, choice: "bet" }, 11);
  expect(e.deadline).toBe(t - 5000);
  expect(() => e.act(1, "aid", { round: 0, choice: "hint" }, 12)).toThrow();
  e.strokesUsed = e.quota + 1;
  e.act(0, "clear", { round: 0 }, 13);
  e.endRound(1000, true);
  expect(e.inkBonus).toBe(0);
});
it("requires two chefs to sign, then awards the agreed rush ticket even for duplicate recipes", () => {
  const e = new CoopKitchen("k", {}, 1, 0, ctx);
  e.orders = [0, 1].map((id) => ({ id, kind: "sandwich", deadline: 60000 }));
  e.act(0, "rush", { id: 1 }, 1);
  expect(() => e.act(0, "rush", { id: 1 }, 2)).toThrow();
  // Other orders can move the kitchen up a tier between proposing,
  // accepting and finally serving the featured dish.
  e.served = 2;
  expect(e.view().cost).toBe(8);
  e.act(1, "rush", { id: 1 }, 3);
  e.served = 4;
  expect(e.view().bonus).toBe(35);
  expect(e.orders[1].deadline).toBe(52000);
  e.players[0] = {
    x: 6,
    y: 1,
    held: {
      kind: "plate",
      dirty: false,
      foods: [
        { kind: "bread", stage: "raw", cuts: 0 },
        { kind: "tomato", stage: "chopped", cuts: 3 },
      ],
    },
  };
  e.act(0, "interact", { station: "serve" }, 2000);
  expect(e.score).toBe(135);
  expect(e.rushWon).toBe(1);
  expect(e.orders[0].id).toBe(0);
  expect(e.rush).toBeNull();
  expect(e.view().bonus).toBe(65);
});
