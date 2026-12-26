import { describe, it, expect } from "vitest";
import {
  stoneRun,
  landingAdvice,
  extendRoute,
} from "../../web/src/games/play-assist";
import { prepGuide } from "../../web/src/games/kitchen-assist";
import { aimPath, aimPull } from "../../web/src/games/sling-aim";
import * as sim from "../../shared/games/puck-sling/sim";

describe("local play aids", () => {
  it("measures a tentative diagonal through both ends without joining opposite edges", () => {
    const board = Array(225).fill(-1);
    for (const cell of [80, 96, 128, 144, 14, 16]) board[cell] = 1;
    expect(stoneRun(board, 112, 1).sort((a, b) => a - b)).toEqual([
      80, 96, 112, 128, 144,
    ]);
    expect(stoneRun(board, 15, 1)).toEqual([15, 16]);
    expect(board[112]).toBe(-1);
  });
  it("interpolates route strokes only up to the wall and erases on backtrack", () => {
    const grid = Array(25).fill(0);
    grid[3] = 1;
    const path = extendRoute(grid, 5, 0, [0], 4);
    expect(path).toEqual([0, 1, 2]);
    expect(extendRoute(grid, 5, 0, path, 6)).toEqual(path);
    expect(extendRoute(grid, 5, 0, path, 0)).toEqual([0]);
    expect(extendRoute(grid, 5, 0, path, 17)).toEqual([0, 1, 2, 7, 12, 17]);
    expect(extendRoute(grid, 5, 0, [], 17)).toEqual([]);
  });
  it("distinguishes a late partner release from a missed platform and handles relay seating", () => {
    const last = {
      landed: false,
      seats: [1],
      platforms: [{ x: 200 }],
      landings: [{ landed: false, distance: 180 }],
    };
    expect(landingAdvice(last, 1)).toContain("久一些");
    last.landings[0].distance = 240;
    expect(landingAdvice(last, 1)).toContain("早点");
    last.landings[0].landed = true;
    expect(landingAdvice(last, 1)).toContain("0.3");
  });
  it("does not count food on separate plates as a finished meal", () => {
    const left = {
      kind: "plate",
      dirty: false,
      foods: [{ kind: "tomato", stage: "chopped" }],
    } as const;
    const right = {
      kind: "plate",
      dirty: false,
      foods: [{ kind: "bread", stage: "raw" }],
    } as const;
    const plates = [
      { ...left, foods: [...left.foods] },
      { ...right, foods: [...right.foods] },
    ];
    const guide = prepGuide("sandwich", plates, null, [], []);
    expect(guide.done).toBe(1);
    expect(guide.stations).toEqual(["bread"]);
    expect(
      prepGuide("sandwich", plates, right.foods[0], [], []).stations,
    ).toContain("plate0");
    expect(
      prepGuide(
        "sandwich",
        plates,
        { ...left, foods: [...left.foods, ...right.foods] },
        [],
        [],
      ).stations,
    ).toEqual(["serve"]);
  });
  it("distinguishes hotpot and burger cooking stations and a dirty plate", () => {
    const meat = { kind: "meat", stage: "chopped" } as const;
    expect(prepGuide("burger", [], meat, [], []).stations).toContain("pan0");
    expect(prepGuide("hotpot", [], meat, [], []).stations).toEqual(["pot"]);
    expect(
      prepGuide("hotpot", [], { kind: "plate", dirty: true, foods: [] }, [], [])
        .stations,
    ).toEqual(["sink"]);
  });
  it("directs a left-side chef to hand over chopped burger meat instead of crossing the bar", () => {
    const meat = { kind: "meat", stage: "chopped" } as const;
    expect(prepGuide("burger", [], meat, [], [], "left").stations).toEqual([
      "handoff0",
      "handoff1",
    ]);
    expect(prepGuide("burger", [], meat, [], [], "right").stations).toEqual([
      "pan0",
      "pan1",
    ]);
  });
  it("keeps full diagonal pulls valid without permitting reverse shots", () => {
    for (const seat of [0, 1] as const) {
      for (let dx = -160; dx <= 160; dx++) {
        const pull = aimPull(seat, dx, seat ? -160 : 160)!;
        expect(sim.validPull(seat, pull.dx, pull.dy)).toBe(true);
      }
      expect(aimPull(seat, 30, seat ? 160 : -160)).toBeNull();
    }
  });
  it("previews use actual physics for both players and never mutate the table", () => {
    for (const seat of [0, 1] as const)
      for (const offset of [0, 2]) {
        const state = sim.initial(),
          id = seat * 5 + offset;
        const shot = { seat, tick: 0, id, dx: 0, dy: seat ? -100 : 100 };
        const path = aimPath(state, shot);
        const puck = sim.advance(state, [shot], path.length).pucks[id];
        expect(path.at(-1)).toEqual({
          x: puck.x / sim.Q,
          y: puck.y / sim.Q,
          crossed: offset === 2,
        });
        expect(state).toEqual(sim.initial());
      }
  });
});
