import { expect, it } from "vitest";
import { emojiguess, twentyq } from "../../shared/mini/games/chat";

it("preserves the remaining guesses until the requested emoji clue arrives", () => {
  const s = emojiguess.init(8);
  emojiguess.act(s, 0, "clue", { text: "🌙" }, 0);
  emojiguess.act(s, 1, "guess", { text: "晚安" }, 0);
  emojiguess.act(s, 1, "request", {}, 0);
  const waiting = structuredClone(s);
  expect(() =>
    emojiguess.act(s, 1, "guess", { text: "月光" }, 0),
  ).toThrow();
  expect(s).toEqual(waiting);
  emojiguess.act(s, 0, "clue", { text: "⭐" }, 0);
  expect(emojiguess.view(s, 1).turn).toBe(1);
  emojiguess.act(s, 1, "guess", { text: "月光" }, 0);
  expect(s.tries).toBe(2);
});

it("explains why fewer questions and missed guesses win a two-case game", () => {
  const s = twentyq.init(2);
  twentyq.act(s, 1, "secret", { i: 0 }, 0);
  twentyq.act(s, 0, "guess", { i: 0 }, 0);
  twentyq.act(s, 0, "secret", { i: 0 }, 0);
  twentyq.act(s, 1, "guess", { i: 1 }, 0);
  twentyq.act(s, 1, "guess", { i: 0 }, 0);
  const result = twentyq.end(s);
  expect(result?.stats).toMatchObject({ winner: 0, score0: 0, score1: 1 });
  expect(result?.highlights.join(" ")).toContain("用点少者胜");
});
