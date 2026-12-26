import { describe, expect, it } from "vitest";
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
import type { MiniDef } from "../../shared/mini/kit";
describe("minds arcade", () => {
  it("hides pending special moves and only charges them on reveal", () => {
    const moves: [MiniDef, string, unknown][] = [
      [rps, "hand", { v: 1, flip: true }],
      [flowers, "bid", { v: 4, boost: true }],
      [auction, "bid", { v: 14, bonus: true }],
      [candy, "pick", { v: 2 }],
    ];
    for (const [def, cmd, p] of moves) {
      const s = def.init(8),
        before = JSON.stringify(def.view(s, 1));
      def.act(s, 0, cmd, p, 0);
      expect(JSON.stringify(def.view(s, 1))).toBe(before);
      const locked = structuredClone(s);
      expect(() => def.act(s, 0, cmd, p, 0)).toThrow();
      expect(s).toEqual(locked);
    }
  });
  it("follows reverse rounds, secret inversions and cancellation", () => {
    for (const [a, b, w] of [
      [false, false, 1],
      [true, false, 0],
      [false, true, 0],
      [true, true, 1],
    ] as const) {
      const s = rps.init(11);
      s.round = 2;
      s.shield = [false, false];
      rps.act(s, 0, "hand", { v: 0, flip: a }, 0);
      rps.act(s, 1, "hand", { v: 1, flip: b }, 0);
      expect(s.score[w]).toBe(1);
      expect(s.flips).toEqual([!a, !b]);
      if (a)
        expect(() => rps.act(s, 0, "hand", { v: 0, flip: true }, 0)).toThrow();
    }
  });
  it("awards low cards and closest flowers, resolves equidistant ties and limits nectar", () => {
    const s = flowers.init(3);
    s.round = 3;
    flowers.act(s, 0, "bid", { v: 4, boost: true }, 0);
    flowers.act(s, 1, "bid", { v: 3 }, 0);
    expect(s.score[0]).toBe(s.prizes[3]);
    expect(s.hands[0]).not.toContain(4);
    expect(() => flowers.act(s, 0, "bid", { v: 2, boost: true }, 0)).toThrow();
    s.prizes = [1, 2, 3, 4, 6, 9, 5, 7, 8];
    s.round = 6;
    flowers.act(s, 0, "bid", { v: 2 }, 0);
    flowers.act(s, 1, "bid", { v: 8 }, 0);
    expect(s.pot).toBe(5);
    flowers.act(s, 0, "bid", { v: 8 }, 0);
    flowers.act(s, 1, "bid", { v: 7 }, 0);
    expect(s.score[1]).toBe(12);
  });
  it("caps second prices, applies one coupon, and grants positive recovery bids only", () => {
    const s = auction.init(4);
    s.round = 2;
    const pair = (a: number, b: number, bonus = false) => {
      auction.act(s, 0, "bid", { v: a, bonus }, 0);
      auction.act(s, 1, "bid", { v: b }, 0);
    };
    pair(14, 20, true);
    expect(s.purse).toEqual([86, 100]);
    expect(() => auction.act(s, 0, "bid", { v: 1, bonus: true }, 0)).toThrow();
    pair(25, 4);
    expect(s.purse[0]).toBe(81);
    pair(13, 9);
    expect(s.purse[1]).toBe(91);
    pair(2, 0);
    expect(s.purse[0]).toBe(79);
  });
  it("earns two distinct private clues, even when the first clue is saved", () => {
    const s = bulls.init(2);
    bulls.act(s, 0, "secret", { text: "1234" }, 0);
    bulls.act(s, 1, "secret", { text: "0345" }, 0);
    const scan = (v: number) => bulls.act(s, 0, "scan", { v }, 0);
    expect(() => scan(4)).toThrow();
    for (let i = 0; i < 5; i++)
      for (const seat of [0, 1] as const)
        bulls.act(s, seat, "guess", { text: "0987" }, 0);
    const before = JSON.stringify(bulls.view(s, 1));
    scan(4);
    expect(s.notes[0][0]).toBe("4 在数字中");
    expect(() => scan(9)).toThrow();
    scan(0);
    expect(s.notes[0][1]).toBe("第 1 位是 0");
    expect(JSON.stringify(bulls.view(s, 1))).toBe(before);
    expect(() => scan(0)).toThrow();
  });
  it("the number bot only sees A/B feedback", () => {
    const run = (text: string) => {
      const s = bulls.init(2);
      bulls.act(s, 0, "secret", { text: "0123" }, 0);
      bulls.act(s, 1, "secret", { text }, 0);
      s.guesses[0].push("0987");
      return bulls.bot(s, 0);
    };
    expect(run("1234")).toEqual(run("4561"));
  });
  it("limits guesses to reachable differences and alternating weighted sums", () => {
    const s = morra.init(2);
    s.round = 1;
    const legal = (round: number, seat: 0 | 1, values: number[]) => {
      s.round = round;
      s.hand = [null, null];
      s.guess = [null, null];
      morra.act(s, seat, "hand", { v: 2 }, 0);
      for (let v = 0; v <= 15; v++) {
        const submit = () =>
          morra.act(structuredClone(s), seat, "guess", { v }, 0);
        if (values.includes(v)) expect(submit).not.toThrow();
        else expect(submit).toThrow();
      }
    };
    legal(1, 0, [0, 1, 2, 3]);
    legal(2, 0, [4, 5, 6, 7, 8, 9]);
    legal(2, 1, [2, 4, 6, 8, 10, 12]);
    legal(5, 0, [2, 4, 6, 8, 10, 12]);
  });
  it("requires a double share to collect the jar and limits boiling", () => {
    const s = candy.init(30);
    const choose = (a: number, b: number) => {
      candy.act(s, 0, "pick", { v: a }, 0);
      candy.act(s, 1, "pick", { v: b }, 0);
    };
    choose(2, 2);
    choose(2, 1);
    expect(s.jar).toBe(6);
    expect(() => candy.act(s, 0, "pick", { v: 2 }, 0)).toThrow();
    choose(1, 0);
    expect(s.jar).toBe(6);
    const before = s.score;
    choose(1, 1);
    expect(s.score).toEqual(before.map((n) => n + 9));
    expect(s.jar).toBe(0);
    expect(s.both).toBe(1);
  });
  it("keeps predictions secret, final boost requires both forecasts, caps signal at 20", () => {
    const s = samewave.init(2);
    for (let n = 0; n < 8; n++) {
      const other = JSON.stringify(samewave.view(s, 1));
      if (n === 3)
        expect(() => samewave.act(s, 0, "pick", { v: 0 }, 0)).toThrow();
      samewave.act(s, 0, "pick", { v: 0, forecast: 0 }, 0);
      expect(JSON.stringify(samewave.view(s, 1))).toBe(other);
      if (n === 6) {
        const alt = structuredClone(s);
        samewave.act(alt, 1, "pick", { v: 0, forecast: 1 }, 0);
        expect(alt.track[6]).toBe(1);
      }
      samewave.act(s, 1, "pick", { v: 0, forecast: 0 }, 0);
    }
    expect(s.signal).toBe(20);
    expect(s.best).toBe(8);
  });
  it("resolves a pig challenge on the next deposit, honours the initial cap, and handles simultaneous finishes", () => {
    for (const amount of [11, 12]) {
      const s = pig.init(2);
      s.pot = 17;
      pig.act(s, 0, "duel", {}, 0);
      expect(s.contest).toBe(12);
      s.pot = amount;
      expect(() => pig.act(s, 1, "duel", {}, 0)).toThrow();
      pig.act(s, 1, "hold", {}, 0);
      expect(s.contest).toBe(0);
      expect(s.bank).toEqual(amount === 12 ? [17, 16] : [21, 11]);
      s.pot = 8;
      expect(() => pig.act(s, 0, "duel", {}, 0)).toThrow();
    }
    const s = pig.init(2);
    s.bank = [46, 47];
    s.pot = 6;
    s.contest = 10;
    pig.act(s, 0, "hold", {}, 0);
    expect(s.bank).toEqual([52, 51]);
    expect(pig.end(s)?.value).toContain("玩家 1");
  });
});
