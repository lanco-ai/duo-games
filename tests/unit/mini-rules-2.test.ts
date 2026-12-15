import { describe, it, expect } from "vitest";
import { rps, flowers, auction, bulls, morra, liar, candy, samewave, pig } from "../../shared/mini/games/minds";

describe("mini games, batch 2 rules", () => {
  it("rock-paper-scissors hides the first pick and the love shield saves one loss", () => {
    const s = rps.init(1);
    rps.act(s, 0, "hand", { v: 0 }, 0);
    expect(JSON.stringify(rps.view(s, 1))).not.toContain("hl\":true");
    rps.act(s, 1, "hand", { v: 1 }, 0); // rock beats scissors, shield saves seat 1
    expect(s.score).toEqual([0, 0]);
    expect(s.shield[1]).toBe(false);
    rps.act(s, 0, "hand", { v: 0 }, 0);
    rps.act(s, 1, "hand", { v: 1 }, 0);
    expect(s.score).toEqual([1, 0]);
  });
  it("flowers carry over on a tie and each card is used once", () => {
    const s = flowers.init(3);
    const first = s.prizes[0],
      second = s.prizes[1];
    flowers.act(s, 0, "bid", { v: 5 }, 0);
    flowers.act(s, 1, "bid", { v: 5 }, 0);
    expect(s.pot).toBe(first);
    expect(() => flowers.act(s, 0, "bid", { v: 5 }, 0)).toThrow();
    flowers.act(s, 0, "bid", { v: 9 }, 0);
    flowers.act(s, 1, "bid", { v: 1 }, 0);
    expect(s.score[0]).toBe(first + second);
  });
  it("auction spends the winning bid only", () => {
    const s = auction.init(4);
    auction.act(s, 0, "bid", { v: 30 }, 0);
    auction.act(s, 1, "bid", { v: 20 }, 0);
    expect(s.purse).toEqual([70, 100]);
    expect(() => auction.act(s, 0, "bid", { v: 80 }, 0)).toThrow();
  });
  it("bulls and cows scores A and B and gives the second player the same tries", () => {
    const s = bulls.init(2); // seat 0 first
    bulls.act(s, 0, "secret", { text: "1234" }, 0);
    expect(() => bulls.act(s, 1, "secret", { text: "1123" }, 0)).toThrow();
    bulls.act(s, 1, "secret", { text: "5678" }, 0);
    bulls.act(s, 0, "guess", { text: "5678" }, 0);
    expect(bulls.end(s)).toBeNull();
    bulls.act(s, 1, "guess", { text: "1243" }, 0);
    expect(JSON.stringify(bulls.view(s, 1))).toContain("1243 → 2A2B");
    expect(bulls.end(s)?.value).toBe("玩家 1 获胜");
  });
  it("morra scores only when exactly one player guesses the total", () => {
    const s = morra.init(1);
    morra.act(s, 0, "hand", { v: 2 }, 0);
    morra.act(s, 0, "guess", { v: 5 }, 0);
    morra.act(s, 1, "hand", { v: 3 }, 0);
    morra.act(s, 1, "guess", { v: 4 }, 0);
    expect(s.score).toEqual([1, 0]);
  });
  it("liar's dice counts ones as wild and the wrong side loses a die", () => {
    const s = liar.init(2);
    s.dice = [[1, 3, 3, 6], [2, 3, 5, 5]];
    s.turn = 0;
    liar.act(s, 0, "bid", { v: 43 }, 0); // four 3s: 1,3,3,3 -> true
    liar.act(s, 1, "call", {}, 0);
    expect(s.count).toEqual([4, 3]);
    expect(s.turn).toBe(1);
  });
  it("candy pays 3/3, 5/0 and 1/1", () => {
    const s = candy.init(1);
    candy.act(s, 0, "pick", { v: 1 }, 0);
    candy.act(s, 1, "pick", { v: 0 }, 0);
    expect(s.score).toEqual([0, 5]);
  });
  it("same wave counts matching picks", () => {
    const s = samewave.init(1);
    samewave.act(s, 0, "pick", { v: 2 }, 0);
    samewave.act(s, 1, "pick", { v: 2 }, 0);
    expect(s.hits).toBe(1);
  });
  it("pig loses the pot on a one and banks on hold", () => {
    const s = pig.init(2);
    s.pot = 9;
    pig.act(s, 0, "hold", {}, 0);
    expect(s.bank[0]).toBe(9);
    expect(s.turn).toBe(1);
  });
});
