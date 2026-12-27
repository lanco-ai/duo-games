import { expect, it } from "vitest";
import { games } from "../../shared/catalog";
import type { GameResult } from "../../shared/protocol";
import { ending } from "../../web/src/ui/ending";

function result(stats: GameResult["stats"], label = ""): GameResult {
  return { primary: { label, value: "" }, highlights: [], stats };
}

function pair(id: string, r: GameResult) {
  return [ending(id, r, 0), ending(id, r, 1)];
}

it("uses the official winner from each seat even for tied or inverted scores", () => {
  expect(
    pair("tide-chess", result({ winner: 1, score0: 7, score1: 7 })),
  ).toEqual(["loss", "win"]);
  expect(pair("m-crazy8", result({ winner: 0, score0: 0, score1: 4 }))).toEqual(
    ["win", "loss"],
  );
  expect(pair("hide-seek", result({ winner: -1, stars: 0 }))).toEqual([
    "draw",
    "draw",
  ]);
});

it("distinguishes Ludo races from reaching the finish together", () => {
  expect(pair("couple-ludo", result({ winner: 0, stars: 3 }))).toEqual([
    "win",
    "loss",
  ]);
  expect(pair("couple-ludo", result({ winner: -1, stars: 1 }))).toEqual([
    "win",
    "win",
  ]);
});

it("prioritizes an interruption in every game", () => {
  const stopped = { ...result({ winner: 1, won: 1 }), aborted: true };
  for (const { id } of games)
    expect(pair(id, stopped), id).toEqual(["aborted", "aborted"]);
});

it.each([
  ["m-24", "won", 1],
  ["m-sweeper", "won", 1],
  ["m-pixeltrace", "done", 1],
  ["m-pipes", "done", 1],
  ["m-arrows", "done", 1],
  ["m-mazeduo", "out", 1],
  ["m-meld", "met", 1],
  ["mind-meld", "success", 1],
  ["spot-difference", "clear", 1],
  ["coop-kitchen", "stars", 1],
  ["couple-jump", "stars", 1],
  ["survival", "stars", 1],
  ["m-bomb", "defused", 3],
  ["m-campus", "photos", 6],
  ["m-simon", "length", 20],
] as const)(
  "%s uses the team condition, independent of awards",
  (id, key, target) => {
    const pass = result({ [key]: target, challenge: 0, gem: 0 });
    const miss = result({ [key]: target - 1, challenge: 1, gem: 1 });
    expect(pair(id, pass)).toEqual(["win", "win"]);
    expect(pair(id, miss)).toEqual(["loss", "loss"]);
  },
);

it.each(["my-eyes", "puzzle-us", "red-thread", "m-packing"])(
  "%s finishes only on completion, even without bonus stars",
  (id) => {
    expect(pair(id, result({ stars: 0 }))).toEqual(["win", "win"]);
  },
);

it.each([
  "talk-cards",
  "know-me",
  "draw-guess",
  "love-slots",
  "heartbeat",
  "heart-bounce",
  "m-story",
  "m-madlibs",
  "m-dateveto",
  "m-compliment",
  "m-never",
  "m-samewave",
  "m-taboo",
  "m-wavelength",
])("%s has no pass threshold", (id) => {
  for (const stars of [0, 3])
    expect(pair(id, result({ stars, score: 0, challenge: 1 }))).toEqual([
      "complete",
      "complete",
    ]);
});

it("keeps endless scores separate from level results, including legacy titles", () => {
  expect(
    ending("couple-jump", result({ level: 4, steps: 14, stars: 0 }), 0),
  ).toBe("complete");
  expect(
    ending("couple-jump", result({ level: 4, steps: 14, stars: 1 }), 0),
  ).toBe("win");
  expect(
    ending("couple-jump", result({ level: 4, steps: 13, stars: 0 }), 0),
  ).toBe("loss");
  for (const id of ["red-thread", "coop-kitchen", "couple-jump"])
    expect(ending(id, result({ endless: 1, stars: 0 }), 0)).toBe("complete");
  expect(ending("red-thread", result({}, "一起攀登的高度"), 0)).toBe(
    "complete",
  );
  expect(ending("coop-kitchen", result({ stars: 3 }, "厨房打烊"), 0)).toBe(
    "complete",
  );
  expect(
    ending("coop-kitchen", result({ endless: 0, stars: 0 }, "厨房打烊"), 0),
  ).toBe("loss");
});
