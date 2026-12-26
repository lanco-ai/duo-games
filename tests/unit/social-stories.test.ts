import { expect, it } from "vitest";
import {
  predict,
  never,
  compliment,
  wordchain,
  story,
  twentyq,
  madlibs,
  emojiguess,
} from "../../shared/mini/games/chat";
import { packing, meld, dateveto } from "../../shared/mini/games/coop2";
import type { MiniView } from "../../shared/mini/kit";
import type { ChatTable } from "../../shared/mini/games/chat";
import type { TripTable } from "../../shared/mini/games/coop2";
import { MiniEngine } from "../../server/games/mini";

function details<K extends (ChatTable | TripTable)["kind"]>(
  v: MiniView,
  kind: K,
) {
  const d = (v as MiniView & { social: ChatTable | TripTable }).social;
  if (d.kind !== kind) throw Error("Unexpected table");
  return d as Extract<ChatTable | TripTable, { kind: K }>;
}
it("uses read stars only after the opening chapter and keeps both private predictions hidden", () => {
  const s = predict.init(33);
  for (let i = 0; i < 8; i++) {
    const before = JSON.stringify(predict.view(s, 1));
    predict.act(s, 0, "pick", { v: 1, read: true }, 0);
    expect(JSON.stringify(predict.view(s, 1))).toBe(before);
    predict.act(s, 1, "pick", { v: 2, read: false }, 0);
  }
  expect(s.score).toEqual([8, 8]);
  expect(s.stars).toEqual([7, 0]);
  expect(predict.end(s)?.stats.winner).toBe(0);
});
it("makes passes indistinguishable and adds memories only by mutual agreement", () => {
  const s = never.init(52),
    copy = structuredClone(s);
  for (const t of [s, copy]) {
    const before = JSON.stringify(never.view(t, 1));
    never.act(t, 0, "say", { v: t === s ? 1 : 0, keep: t === s }, 0);
    expect(JSON.stringify(never.view(t, 1))).toBe(before);
    never.act(t, 1, "say", { v: 2, keep: true }, 0);
  }
  expect(s).toEqual(copy);
  never.act(s, 0, "say", { v: 0, keep: true }, 0);
  never.act(s, 1, "say", { v: 1 }, 0);
  expect(s.album).toEqual([]);
  never.act(s, 0, "say", { v: 0, keep: true }, 0);
  never.act(s, 1, "say", { v: 1, keep: true }, 0);
  expect(s.album).toHaveLength(1);
  for (let n = 3; n < 10; n++)
    for (const seat of [0, 1] as const) never.act(s, seat, "say", { v: 1 }, 0);
  expect(new Set(s.order.slice(0, 10)).size).toBe(10);
});
it("holds a reply to the word on the gifted stamp, including after a redraw", () => {
  const s = compliment.init(2);
  const topic = details(compliment.view(s, 0), "compliment").topic;
  compliment.act(s, 0, "say", { text: "我喜欢你" + topic, gift: 2 }, 0);
  compliment.act(s, 1, "rate", { v: 2 }, 0);
  compliment.act(s, 1, "redraw", {}, 0);
  const next = details(compliment.view(s, 1), "compliment");
  expect(next.stamp).toBe("因为");
  expect(() =>
    compliment.act(s, 1, "say", { text: "喜欢你" + next.topic }, 0),
  ).toThrow();
  compliment.act(
    s,
    1,
    "say",
    { text: next.stamp + "你" + next.topic + "让人难忘" },
    0,
  );
  expect(s.petals).toEqual([2]);
});
it("refunds the transfer only when vetoing its own move, and raises the word length", () => {
  const s = wordchain.init(4);
  wordchain.act(s, 0, "say", { text: "风景", transfer: 0 }, 0);
  wordchain.act(s, 1, "veto", {}, 0);
  expect(s.transfer[0]).toBe(-1);
  wordchain.act(s, 0, "say", { text: "风景", transfer: 0 }, 0);
  for (const text of ["景色", "色彩", "彩虹"])
    wordchain.act(s, s.turn, "say", { text }, 0);
  expect(() => wordchain.act(s, s.turn, "say", { text: "虹桥" }, 0)).toThrow();
  expect(() =>
    wordchain.act(s, s.turn, "say", { text: "花生米", transfer: 1 }, 0),
  ).toThrow();
  wordchain.act(s, s.turn, "say", { text: "虹桥站" }, 0);
});
it("echoes the partner's selected motif and pays off the two opening clues at the end", () => {
  const s = story.init(2);
  for (let i = 0; i < 8; i++) {
    const d = details(story.view(s, s.turn), "story");
    expect(d.echo).toBe(i < 2 ? "" : i < 6 ? s.motif[i - 1] : s.motif[i - 6]);
    if (i >= 2)
      expect(() =>
        story.act(s, s.turn, "write", { text: d.keys[0] }, 0),
      ).toThrow();
    story.act(
      s,
      s.turn,
      "write",
      { text: d.echo + "和" + d.keys[1], motif: 1 },
      0,
    );
  }
  expect(story.end(s)?.stats.lines).toBe(8);
});
it("scans exactly three distinct legal museum pieces and resets clues on role swap", () => {
  const s = twentyq.init(2);
  twentyq.act(s, 1, "secret", { i: 1 }, 0);
  for (const cards of [
    [1, 1, 1],
    [1, 2],
    [1, 2, 40],
  ])
    expect(() => twentyq.act(s, 0, "scan", { cards }, 0)).toThrow();
  twentyq.act(s, 0, "scan", { cards: [1, 2, 3] }, 0);
  expect(s.excluded).toHaveLength(9);
  expect(() => twentyq.act(s, 0, "guess", { i: 0 }, 0)).toThrow();
  twentyq.act(s, 0, "guess", { i: 1 }, 0);
  expect(s.cost[0]).toBe(1);
  expect(s.board).toHaveLength(16);
  expect(s.scans).toBe(0);
  expect(s.excluded).toEqual([]);
});
it("credits only selected words, never unchosen drafts, across four letters", () => {
  const e = new MiniEngine("m-madlibs", "letters", {}, 5, 0, {} as any);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const seat = e.view(0).mini.turn!;
      e.act(seat, "fill", { text: "同一个词", alt: "候选" + i + j }, 0);
      if (j < i) {
        expect(JSON.stringify(e.view(seat))).not.toContain("候选");
        expect(() => e.act(seat, "pick", { v: 0 }, 0)).toThrow();
        e.act(seat === 0 ? 1 : 0, "pick", { v: 0 }, 0);
      }
    }
  expect(e.result?.stats.unique).toBe(1);
});
it("validates image counts by grapheme and exposes the extra shot to both only after a miss", () => {
  const s = emojiguess.init(8);
  expect(() =>
    emojiguess.act(s, 0, "clue", { text: "❤️".repeat(6) }, 0),
  ).toThrow();
  emojiguess.act(s, 0, "clue", { text: "❤️".repeat(5) }, 0);
  expect(() => emojiguess.act(s, 1, "request", {}, 0)).toThrow();
  emojiguess.act(s, 1, "guess", { text: "猜错" }, 0);
  emojiguess.act(s, 1, "request", {}, 0);
  expect(emojiguess.view(s, 0).turn).toBe(0);
  expect(() => emojiguess.act(s, 0, "clue", { text: "🌙🌙🌙" }, 0)).toThrow();
  emojiguess.act(s, 0, "clue", { text: "🌙" }, 0);
  expect(details(emojiguess.view(s, 1), "emojiguess").extra).toBe("🌙");
  expect(() => emojiguess.act(s, 1, "request", {}, 0)).toThrow();
});
it("replaces one ticket per player and only pairs a second destination in the final", () => {
  const s = dateveto.init(2);
  for (let i = 0; i < 3; i++) dateveto.act(s, s.turn, "veto", { i }, 0);
  const before = structuredClone(s);
  expect(() =>
    dateveto.act(s, 1, "veto", { i: 3, pin: 4, revive: 1 }, 0),
  ).toThrow();
  expect(s).toEqual(before);
  dateveto.act(s, 1, "veto", { i: 3, revive: 0 }, 0);
  expect(s.gone).not.toContain(s.ideas[0]);
  expect(s.gone).toHaveLength(3);
  dateveto.act(s, 0, "veto", { i: 4 }, 0);
  expect(() => dateveto.act(s, 1, "veto", { i: 5, revive: 0 }, 0)).toThrow();
  for (let i = 5; i < 7; i++) dateveto.act(s, s.turn, "veto", { i }, 0);
  dateveto.act(s, s.turn, "veto", { i: 7, pair: 2 }, 0);
  expect(dateveto.end(s)?.stats).toMatchObject({
    idea: s.ideas[0],
    second: s.ideas[2],
  });
});
it("always permits the three team tiers and resets the reward when a bag item is taken out", () => {
  for (let i = 0; i < 60; i++) {
    const s = packing.init(187 * i);
    for (let j = 0; j < 6; j++) {
      packing.act(s, j % 2 === 0 ? 0 : 1, "toggle", { i: j }, 0);
      expect(details(packing.view(s, 0), "packing").bonus).toBe(
        [0, 4, 4, 9, 9, 15][j],
      );
    }
    const d = details(packing.view(s, 0), "packing");
    expect(d.weight).toBeLessThanOrEqual(15);
    expect(d.joy).toBeLessThanOrEqual(s.best);
    packing.act(s, 1, "toggle", { i: 0 }, 0);
    expect(details(packing.view(s, 0), "packing").bonus).toBe(9);
  }
});
it("hides a pilot's choice before reveal and intersects the next beacon with an odd or even route", () => {
  const s = meld.init(42),
    before = JSON.stringify(meld.view(s, 1));
  meld.act(s, 0, "say", { text: "10", guide: 1 }, 0);
  expect(JSON.stringify(meld.view(s, 1))).toBe(before);
  expect(() => meld.act(s, 1, "say", { text: "90", guide: 2 }, 0)).toThrow();
  meld.act(s, 1, "say", { text: "90" }, 0);
  expect(details(meld.view(s, 0), "meld")).toMatchObject({ low: 11, high: 50 });
  expect(() => meld.act(s, 0, "say", { text: "51" }, 0)).toThrow();
  meld.act(s, 0, "say", { text: "30" }, 0);
  meld.act(s, 1, "say", { text: "45", guide: 2 }, 0);
  expect(details(meld.view(s, 0), "meld")).toMatchObject({
    low: 38,
    high: 44,
    parity: 0,
  });
  expect(() => meld.act(s, 0, "say", { text: "39" }, 0)).toThrow();
  expect(() => meld.act(s, 0, "say", { text: "40", guide: 1 }, 0)).toThrow();
});
