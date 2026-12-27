import { describe, it, expect, vi } from "vitest";
import { dateveto, packing, mazeduo } from "../../shared/mini/games/coop2";
import { tug } from "../../shared/mini/games/action";
import { MindMeld } from "../../server/games/conversation";
import { CoupleJump } from "../../server/games/jump";
import { SpotDifference } from "../../server/games/difference";
import { Survival } from "../../server/games/survival";
const ctx = () => ({
  custom: [],
  seen: [],
  imageRatio: 1,
  pair: 0,
  emit: vi.fn(),
  gallery: vi.fn(),
  seenQuestion: vi.fn(),
});
describe("shared route choices", () => {
  it("rejects routes through walls or starting at a stale position", () => {
    const s = mazeduo.init(10),
      i = mazeduo.bot(s, 1)![1].i;
    expect(() =>
      mazeduo.act(s, 0, "route", { from: s.pos, trail: [1] }, 1),
    ).toThrow();
    expect(() =>
      mazeduo.act(s, 1, "route", { from: s.pos, trail: [i] }, 1),
    ).toThrow();
    expect(() =>
      mazeduo.act(s, 0, "route", { from: 2, trail: [i] }, 1),
    ).toThrow();
    mazeduo.act(s, 0, "route", { from: s.pos, trail: [i] }, 1);
    expect(() => mazeduo.act(s, 0, "hint", { v: 4 }, 1)).toThrow();
    expect(s.route).toEqual([i]);
    expect(s.hint).toBe("按编号走");
    mazeduo.act(s, 1, "step", { i }, 1);
    expect(s.chain).toBe(1);
    while (!mazeduo.end(s))
      mazeduo.act(s, 1, "step", { i: mazeduo.bot(s, 1)![1].i }, 2);
    expect(s.collected).toBe(2);
  });
  it("a planted stance absorbs exactly one pull", () => {
    const s = tug.init(1);
    tug.tick!(s, 0);
    tug.act(s, 0, "brace", {}, 1);
    tug.act(s, 1, "pull", {}, 600);
    expect(s.rope).toBe(0);
    tug.act(s, 1, "pull", {}, 601);
    expect(s.rope).toBe(1);
  });
  it("replaces a date only once per player without eliminating a stop", () => {
    const s = dateveto.init(0),
      k = s.surprises[0];
    dateveto.act(s, 0, "veto", { reroute: true, i: 0 }, 1);
    expect(s.ideas[0]).toBe(k);
    expect(s.gone.length).toBe(0);
    dateveto.act(s, 1, "veto", { i: 1 }, 2);
    expect(() =>
      dateveto.act(s, 0, "veto", { reroute: true, i: 0 }, 3),
    ).toThrow();
  });
  it("cannot transfer the other player's luggage", () => {
    const s = packing.init(0);
    packing.act(s, 0, "toggle", { i: 2 }, 1);
    packing.act(s, 0, "ok", {}, 1);
    expect(() => packing.act(s, 1, "pass", { i: 2 }, 1)).toThrow();
    packing.act(s, 0, "pass", { i: 2 }, 1);
    expect(s.owners[2]).toBe(1);
    expect(s.ok).toEqual([false, false]);
  });
  it("each partner leads one side of a word prompt", () => {
    const g = new MindMeld("r", {}, 1, 0, ctx());
    g.act(0, "axis", { round: 0, i: 1 }, 1);
    expect(() => g.act(0, "lens", { round: 0, i: 0 }, 1)).toThrow();
    g.act(1, "lens", { round: 0, i: 0 }, 1);
    expect(g.view(0).lens).toBe(0);
  });
  it("a rescue net is spent even on a short jump", () => {
    const g = new CoupleJump("r", { mode: "relay" }, 1, 0, ctx());
    g.act(1, "trail", { choice: "net", attempt: 0 }, 1);
    g.act(0, "press", {}, 10);
    g.act(0, "release", {}, 15);
    expect(g.lives).toBe(3);
    expect(g.net).toBe(false);
    expect(() =>
      g.act(1, "trail", { choice: "net", attempt: 1 }, 20),
    ).toThrow();
  });
  it("only the first miss after a successful joint search is free", () => {
    const g = new SpotDifference("r", {}, 1, 0, ctx());
    const obj = g.scene.objects.find((x) => x.id === g.selected[0])!;
    g.act(0, "pin", obj, 1);
    g.act(1, "inspect", obj, 2);
    g.act(0, "verify", { seq: g.probe!.seq, kind: (obj.id + g.seed) % 6 }, 2);
    const t = g.deadline;
    g.act(0, "inspect", { x: 0, y: 0 }, 3);
    g.act(1, "verify", { seq: g.probe!.seq, kind: 0 }, 3);
    expect(g.deadline).toBe(t);
    g.act(0, "inspect", { x: 0, y: 0 }, 4);
    g.act(1, "verify", { seq: g.probe!.seq, kind: 0 }, 4);
    expect(g.deadline).toBe(t - 3000);
  });
  it("discards late answers from the replaced question at the same station", () => {
    const g = new Survival("r", {}, 1, 0, ctx());
    for (const seat of [0, 1] as const)
      g.act(seat, "supply", { idx: 0, i: seat }, 1);
    g.act(0, "submit", { idx: 0, choice: 0 }, 1);
    g.tick(40000);
    g.act(0, "retry", { idx: 0 }, 40001);
    for (const payload of [{ choice: 1 }, { text: "旧答案", revision: 0 }]) {
      expect(() => g.act(1, "submit", { idx: 0, ...payload }, 40002)).toThrow(
        "STALE",
      );
    }
    expect(g.view(1).submitted).toEqual([false, false]);
    for (const q of [0, 1] as const) {
      g.act(
        q,
        "submit",
        { idx: 0, choice: q, revision: g.view(q).revision },
        40003 + q,
      );
    }
    expect(g.view(0).phase).toBe("rate");
  });
  it("a retry switches questions without exposing answers or awarding points", () => {
    const g = new Survival("r", {}, 1, 0, ctx()),
      old = g.level;
    for (const seat of [0, 1] as const)
      g.act(seat, "supply", { idx: 0, i: seat }, 1);
    g.act(0, "submit", { idx: 0, choice: 0 }, 1);
    g.act(1, "submit", { idx: 0, choice: 1 }, 2);
    g.act(0, "retry", { idx: 0 }, 3);
    expect(g.level).not.toBe(old);
    expect(g.view(1).answers).toBeNull();
    expect([g.points, g.fuel, g.deadline]).toEqual([0, 0, 25003]);
  });
});
