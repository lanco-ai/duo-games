import { expect, it } from "vitest";
import {
  predict,
  never,
  compliment,
  story,
  wordchain,
  madlibs,
  emojiguess,
  twentyq,
} from "../../shared/mini/games/chat";
import {
  rps,
  flowers,
  auction,
  bulls,
  morra,
  candy,
  samewave,
  pig,
} from "../../shared/mini/games/minds";
import { dateveto, packing, meld } from "../../shared/mini/games/coop2";
import { rand, type MiniDef } from "../../shared/mini/kit";
import { isSocialTable } from "../../web/src/games/SocialTables";

it("provides dedicated tables for both participants in every social activity", () => {
  const defs: MiniDef[] = [
    predict,
    never,
    compliment,
    story,
    wordchain,
    madlibs,
    emojiguess,
    twentyq,
    rps,
    flowers,
    auction,
    bulls,
    morra,
    candy,
    samewave,
    pig,
    dateveto,
    packing,
    meld,
  ];
  expect(new Set(defs.map((d) => d.id)).size).toBe(19);
  for (const g of defs) {
    expect(isSocialTable(g.id)).toBe(true);
    const s = g.init(60);
    for (const seat of [0, 1] as const)
      expect(g.view(s, seat)).toMatchObject({
        social: { kind: g.id.slice(2) },
      });
  }
});

it("shows no pending answers in the other player's view", () => {
  const moves: [MiniDef, string, unknown][] = [
    [predict, "pick", { v: 3 }],
    [never, "say", { v: 2 }],
    [rps, "hand", { v: 1 }],
    [flowers, "bid", { v: 8 }],
    [auction, "bid", { v: 37 }],
    [morra, "hand", { v: 5 }],
    [candy, "pick", { v: 1 }],
    [samewave, "pick", { v: 1 }],
    [meld, "say", { text: "87" }],
    [bulls, "secret", { text: "0685" }],
  ];
  for (const [def, cmd, p] of moves) {
    const s = def.init(23);
    const before = JSON.stringify(def.view(s, 1));
    def.act(s, 0, cmd, p, 0);
    expect(JSON.stringify(def.view(s, 1)), def.id).toBe(before);
  }
});

it("hides both answers on a pass, and labels the correct predicted person", () => {
  const n = never.init(1);
  never.act(n, 0, "say", { v: 1 }, 0);
  never.act(n, 1, "say", { v: 2 }, 0);
  expect(n.both).toBe(0);
  expect(n.log[0]).not.toContain("做过");
  const p = predict.init(6);
  expect(new Set(p.order).size).toBe(8);
  predict.act(p, 0, "pick", { v: 1 }, 0);
  predict.act(p, 1, "pick", { v: 3 }, 0);
  expect(p.score).toEqual([1, 0]);
  expect(p.log[0].split("；")[1]).toContain("被猜中");
});
it("allows one redraw, alternate prompts and one reversible bridge with veto refund", () => {
  const s = compliment.init(5);
  const before = s.topics[0];
  compliment.act(s, s.turn, "redraw", {}, 0);
  expect(s.topics[0]).not.toBe(before);
  expect(() => compliment.act(s, s.turn, "redraw", {}, 0)).toThrow();
  const t = story.init(2);
  t.words[8] = 9;
  story.act(t, t.turn, "write", { text: "信封里只有一根羽毛" }, 0);
  const c = wordchain.init(4);
  c.chain = ["开心"];
  wordchain.act(c, 0, "say", { text: "开花", reverse: true }, 0);
  expect(c.reversed[0]).toBe(1);
  wordchain.act(c, 1, "veto", {}, 0);
  expect(c.reversed[0]).toBe(-1);
});
it("keeps emoji answers secret and reveals hints in stages", () => {
  const s = emojiguess.init(7);
  s.order[0] = 0;
  expect(() => emojiguess.act(s, 0, "clue", { text: "Ω" }, 0)).toThrow();
  emojiguess.act(s, 0, "clue", { text: "👀❤️" }, 0);
  const read = () => JSON.stringify(emojiguess.view(s, 1));
  expect(read()).not.toContain("一见钟情");
  emojiguess.act(s, 1, "guess", { text: "啊" }, 0);
  expect(read()).toContain("4 个字");
  emojiguess.act(s, 1, "guess", { text: "噢" }, 0);
  expect(read()).toContain("4 个字 · 成语");
  expect(read()).not.toContain("一见钟情");
});
it("limits the private peek and rejects impossible finger combinations", () => {
  const f = flowers.init(17);
  const b = JSON.stringify(flowers.view(f, 1));
  flowers.act(f, 0, "peek", {}, 0);
  expect(JSON.stringify(flowers.view(f, 1))).toBe(b);
  expect(flowers.view(f, 0)).toMatchObject({ social: { next: f.prizes[1] } });
  expect(() => flowers.act(f, 0, "peek", {}, 0)).toThrow();
  const m = morra.init(6);
  morra.act(m, 0, "hand", { v: 2 }, 0);
  for (const v of [1, 8])
    expect(() => morra.act(m, 0, "guess", { v }, 0)).toThrow();
  expect(m.guess[0]).toBeNull();
});
it("charges the pig charm only once and banks the rest on a one", () => {
  const s = pig.init(2);
  while (rand({ ...s }) >= 1 / 6) s.r++;
  s.pot = 9;
  pig.act(s, 0, "safe", {}, 0);
  expect(s.bank).toEqual([7, 0]);
  expect(s.turn).toBe(1);
  s.turn = 0;
  s.pot = 9;
  expect(() => pig.act(s, 0, "safe", {}, 0)).toThrow();
  expect(s.pot).toBe(9);
});
it("a date preference protects exactly one reply", () => {
  const s = dateveto.init(2);
  dateveto.act(s, 0, "veto", { i: 0, pin: 1 }, 0);
  expect(() => dateveto.act(s, 1, "veto", { i: 1 }, 0)).toThrow();
  dateveto.act(s, 1, "veto", { i: 2 }, 0);
  expect(s.pin).toBe(-1);
  expect(() => dateveto.act(s, 0, "veto", { i: 4, pin: 3 }, 0)).toThrow();
  dateveto.act(s, 0, "veto", { i: 1 }, 0);
  expect(s.gone).toHaveLength(3);
});
it("an atomic bag exchange prevents overweight and stale confirmations", () => {
  const s = packing.init(7);
  s.items = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  s.bag = [0, 1, 3, 7];
  packing.act(s, 0, "ok", {}, 0);
  const before = structuredClone(s);
  expect(() => packing.act(s, 1, "swap", { out: 1, i: 5 }, 0)).toThrow();
  expect(s).toEqual(before);
  packing.act(s, 1, "swap", { out: 7, i: 9, revision: 0 }, 0);
  expect(s.ok).toEqual([false, false]);
  expect(s.bag).toEqual([0, 1, 3, 9]);
  expect(() => packing.act(s, 0, "ok", { revision: 0 }, 0)).toThrow();
});
