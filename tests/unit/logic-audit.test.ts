import { PuckSling } from "../../server/games/puck-sling";
import { CoupleJump } from "../../server/games/jump";
import { CoopKitchen } from "../../server/games/kitchen";
import { expect, it, vi } from "vitest";
import { MiniEngine } from "../../server/games/mini";
import { Survival } from "../../server/games/survival";
import { CoupleLudo } from "../../server/games/ludo";
import { HideSeek } from "../../server/games/hide-seek";
import { makeMaze } from "../../server/games/maze";
import { HeartBounce } from "../../server/games/action";
import { quests } from "../../shared/quests";
import { stamp } from "../../shared/postcard";
import type { MiniId } from "../../shared/mini/kit";

const ctx = () => ({
  custom: [],
  seen: [],
  imageRatio: 1,
  pair: 0,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});
const mini = (id: MiniId, seed = 1) =>
  new MiniEngine(id, "r", {}, seed, 0, ctx());
it("no ratings or stars for unanswered questions", () => {
  const c = ctx(),
    g = new Survival("r", {}, 1, 0, c);
  g.tick(g.deadline);
  expect(() =>
    g.act(g.asker, "rate", { idx: 0, value: 1 }, g.deadline - 1),
  ).toThrow();
  for (let i = 0; i < 20 && !g.result; i++) g.tick(g.deadline);
  expect(g.result?.stats).toMatchObject({ stars: 0, passed: 0 });
  expect(c.gallery).not.toHaveBeenCalled();
});
it("missing the hiding deadline is not a successful search", () => {
  const c = ctx(),
    g = new HideSeek("r", {}, 1, 0, c);
  for (let i = 0; i < 10 && !g.result; i++) g.tick(g.deadline);
  expect(g.result?.stats).toMatchObject({
    score0: 0,
    score1: 0,
    found: 0,
    stars: 0,
  });
  expect(c.gallery).not.toHaveBeenCalled();
});
it("only the partner clearing the flight path earns a relay", () => {
  const g = mini("m-arrows");
  g.act(1, "link", { i: 15 }, 1);
  g.act(1, "pull", { i: 14 }, 2);
  g.act(0, "pull", { i: 21 }, 3);
  expect(g.state.chains).toBe(0);
  expect(g.state.arrow[15]).toBeTruthy();
});
it("a star cannot substitute for a berry", () => {
  const g = mini("m-snake", 16448);
  g.act(0, "turn", { d: 1 }, 0);
  g.act(1, "turn", { d: 3 }, 0);
  g.tick(1);
  g.tick(90010);
  expect(g.result?.stats.berries).toBe(0);
  expect(stamp(g.id, g.result!.stats).star).toBe(false);
});
it("credits each shared hand only once", () => {
  const g = mini("m-24");
  Object.assign(g.state, { score: [3, 3], combos: 3, round: 5 });
  g.finish();
  expect(g.result?.stats.solved).toBe(3);
  expect(quests[g.id][1](g.result!.stats)).toBe(false);
});
it("prediction bonuses are not extra correct guesses", () => {
  const g = mini("m-predict");
  for (let i = 0; i < 8; i++)
    for (const q of [0, 1] as const)
      g.act(q, "pick", { v: i < 4 ? 0 : 1, allIn: i === 0 }, i);
  expect(g.result?.stats).toMatchObject({ score0: 5, score1: 5, correct: 4 });
  expect(quests[g.id][1](g.result!.stats)).toBe(false);
});
it("counts claimed boxes without the field bonuses", () => {
  const g = mini("m-boxes"),
    s = g.state;
  for (let i = 0; i < 60 && !g.result; i++) {
    const [cmd, p] = g.def.bot(s, s.turn)!;
    g.act(s.turn, cmd, p, i);
  }
  expect(g.result?.stats.boxes).toBe(6);
  expect(quests[g.id][1](g.result!.stats)).toBe(false);
});
it("a private peek is not a flip", () => {
  const g = mini("m-memory"),
    s = g.state,
    cards: string[] = s.cards;
  const flip = (i: number) => g.act(s.turn, "flip", { i }, 0);
  g.act(s.turn, "peek", { i: 0 }, 0);
  for (let j = 0; j < 5; j++) {
    flip(0);
    flip(cards.findIndex((x) => x !== cards[0]));
  }
  for (const face of new Set(cards)) {
    flip(cards.indexOf(face));
    flip(cards.lastIndexOf(face));
  }
  expect(g.result?.stats).toMatchObject({ flips: 30, moves: 31 });
  expect(quests[g.id][1](g.result!.stats)).toBe(true);
});
it("a rescue still counts as hitting a mine", () => {
  const g = mini("m-sweeper"),
    s = g.state,
    dig = (i: number) => g.act(s.turn, "dig", { i }, 0);
  function safe() {
    dig(
      Array.from({ length: 64 }, (_, i) => i).find(
        (i) => !s.mines.includes(i) && !s.open.includes(i),
      )!,
    );
  }
  dig(27);
  while (s.open.length < 18) safe();
  g.act(s.turn ? 0 : 1, "guard", {}, 0);
  dig(s.mines[0]);
  for (let i = 0; i < 64 && !g.result; i++) safe();
  expect(g.result?.stats).toMatchObject({ won: 1, hitMine: 1 });
  expect(stamp(g.id, g.result!.stats).star).toBe(false);
});
it("does not waste a gift on a finished or fully banked partner", () => {
  const g = new CoupleLudo("r", {}, 1, 0, ctx());
  Object.assign(g, { turn: 0, phase: "choose", positions: [12, 35] });
  expect(g.canGift()).toBe(false);
  g.positions[1] = 18;
  expect(g.canGift()).toBe(true);
  g.bank[1] = 24;
  expect(g.canGift()).toBe(false);
});
it("does not declare player one the leader on a tie", () => {
  const g = new HeartBounce("r", {}, 1, 0, ctx());
  for (let i = 1; i <= 20 && !g.result; i++) g.tick(i * 20000);
  expect(JSON.stringify(g.result)).toContain("双方各接 0 次");
});
it("all hearts are reachable without tripping a trap or finishing early", () => {
  for (let round = 0; round < 6; round++)
    for (let seed = 1; seed <= 120; seed++) {
      const m = makeMaze(round, seed),
        seen = new Set([m.start]);
      for (const i of seen)
        for (const j of [i - 1, i + 1, i - m.w, i + m.w])
          if (m.grid[j] === 0 && j !== m.exit && !m.traps.includes(j))
            seen.add(j);
      expect(m.hearts.length).toBe(Math.min(3, round + 1));
      expect(m.hearts.every((i) => seen.has(i))).toBe(true);
    }
});

it("judges each moving platform at that player's release", () => {
  const g = new CoupleJump("r", { mode: "sync", level: "4" }, 5, 1000, {
    ...ctx(),
    seen: ["level:couple-jump:4"],
  });
  g.act(0, "press", {}, 2035);
  g.act(1, "press", {}, 2417);
  g.act(0, "release", {}, 3000);
  g.act(1, "release", {}, 3290);
  expect(g.level).toBe(3);
  expect(g.lives).toBe(3);
  expect(g.step).toBe(1);
});
it("can return a plate across the full counter without losing either item", () => {
  const g = new CoopKitchen("r", { level: "2" }, 23, 1000, {
    ...ctx(),
    seen: ["level:coop-kitchen:6"],
  });
  const plate = g.plates[1]!;
  g.plates[1] = null;
  g.players[0] = { x: 3, y: 2, held: plate };
  g.players[1] = { x: 5, y: 2, held: { kind: "bread", stage: "raw", cuts: 0 } };
  g.handoffs = [
    { kind: "bread", stage: "raw", cuts: 0 },
    { kind: "bread", stage: "raw", cuts: 0 },
  ];
  const bread = g.handoffs[0];
  g.act(0, "interact", { station: "handoff0" }, 2000);
  expect(g.players[0].held).toBe(bread);
  g.act(1, "interact", { station: "handoff0" }, 2200);
  expect(g.players[1].held).toBe(plate);
  expect(g.handoffs[0]?.kind).toBe("bread");
});

it("a half-second puck clear wins at every room tick offset", () => {
  const shots = [
    [30, 0, 3, 22, 61],
    [60, 0, 2, 0, 97],
    [90, 0, 4, 33, 66],
    [120, 0, 1, -30, 84],
    [150, 0, 0, -44, 88],
    [184, 1, 4, -24, -78],
    [214, 0, 4, 21, 75],
    [242, 1, 2, 0, -70],
    [265, 1, 0, 0, -40],
    [290, 1, 0, 0, -40],
  ] as const;
  for (let offset = 0; offset < 6; offset++) {
    const g = new PuckSling("r", { minutes: "1" }, 1, 0, ctx());
    for (let t = 0; t <= 350 && !g.result; t++) {
      const now = Math.ceil((t * 1000) / 60);
      for (const [tick, q, id, dx, dy] of shots)
        if (t === tick) g.act(q, "shot", { tick, id, dx, dy, epoch: 0 }, now);
      if (t % 6 === offset) g.tick(now);
    }
    expect(g.result?.stats.winner).toBe(0);
    expect(g.base.tick).toBe(259);
    expect(g.result?.stats.shots1).toBe(2);
    expect(stamp(g.id, g.result!.stats).star).toBe(false);
  }
});

it("uses the true 30-second boundary for the fast-clear quest", () => {
  for (const tick of [1800, 1801]) {
    const g = new PuckSling("r", { minutes: "1" }, 1, 0, ctx());
    g.base.tick = tick;
    for (const puck of g.base.pucks) puck.y = 0;
    g.finish(g.base);
    expect(quests[g.id][1](g.result!.stats)).toBe(tick === 1800);
  }
});
