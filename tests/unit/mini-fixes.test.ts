import { describe, expect, it } from "vitest";
import { MiniEngine } from "../../server/games/mini";
import { wordchain, emojiguess } from "../../shared/mini/games/chat";
import { crazy8, yacht } from "../../shared/mini/games/cards";
import { jungle, achi } from "../../shared/mini/games/board3";
import { hotpotato } from "../../shared/mini/games/finale";
import { words } from "../../shared/mini/kit";

const ctx: any = { emit() {}, gallery() {} };

describe("fixes from the review", () => {
  it("a pause moves the game's own deadlines too", () => {
    const e = new MiniEngine("m-pat7", "r", {} as any, 1, 0, ctx);
    e.tick(1000);
    const due = e.state.deadline as number;
    e.shift(30000);
    expect(e.state.deadline).toBe(due + 30000);
    expect(e.tick(due + 1000)).toBe(false);
    expect(e.result).toBeNull();
  });
  it("full-width digits read as digits", () => {
    expect(words("１２３４", 4)).toBe("1234");
  });
  it("word chain drops trailing punctuation and keeps answered words safe", () => {
    const s = wordchain.init(1);
    s.chain = ["星星"];
    s.turn = 0;
    wordchain.act(s, 0, "say", { text: "星光。" }, 0);
    expect(s.chain[1]).toBe("星光");
    expect(() => wordchain.act(s, 1, "say", { text: "光😀" }, 0)).toThrow();
    wordchain.act(s, 1, "say", { text: "光明" }, 0);
    wordchain.act(s, 0, "veto", {}, 0); // A rejects 光明
    expect(s.chain).toEqual(["星星", "星光"]);
    expect(() => wordchain.act(s, 1, "veto", {}, 0)).toThrow(); // B already built on 星光
  });
  it("emoji clues may use keycaps but not full-width letters", () => {
    const e = emojiguess.init(3);
    const teller = e.done % 2;
    emojiguess.act(e, teller as 0 | 1, "clue", { text: "7️⃣⬆️8️⃣⬇️" }, 0);
    expect(e.clue).toBe("7️⃣⬆️8️⃣⬇️");
    expect(() => emojiguess.act(e, teller as 0 | 1, "clue", { text: "ｓｈｏｕ" }, 0)).toThrow();
  });
  it("crazy eights keeps going while the deck has cards", () => {
    let early = 0;
    for (let seed = 0; seed < 300; seed++) {
      const s = crazy8.init(seed);
      for (let k = 0; k < 2000 && !crazy8.end(s); k++) {
        const m = crazy8.bot(s, s.turn) as [string, any];
        crazy8.act(s, s.turn, m[0], m[1], 0);
      }
      if (s.deck.length > 0 && s.hands.every((h: number[]) => h.length)) early++;
    }
    expect(early).toBe(0);
  });
  it("yacht shows your own score sheet on your side", () => {
    const s = yacht.init(1);
    s.cats[0][0] = 20;
    const pair = yacht.view(s, 1).blocks.find((b) => b.b === "pair");
    expect(pair && pair.b === "pair" && pair.right).toContain("20");
  });
  it("jungle: elephant eats a rat in its trap; rats can't fight across the bank", () => {
    const s = jungle.init(0);
    s.board = Array(63).fill(null);
    s.board[57] = { s: 0, k: 8 };
    s.board[58] = { s: 1, k: 1 };
    s.turn = 0;
    jungle.act(s, 0, "tap", { i: 57 }, 0);
    jungle.act(s, 0, "tap", { i: 58 }, 0);
    expect(s.board[58]).toEqual({ s: 0, k: 8 });
    const t = jungle.init(0);
    t.board = Array(63).fill(null);
    t.board[28] = { s: 0, k: 1 };
    t.board[29] = { s: 1, k: 1 };
    t.board[0] = { s: 1, k: 2 };
    t.turn = 0;
    jungle.act(t, 0, "tap", { i: 28 }, 0);
    expect(() => jungle.act(t, 0, "tap", { i: 29 }, 0)).toThrow();
  });
  it("achi: edge midpoints are not joined diagonally", () => {
    const s = achi.init(0);
    s.board = [-1, 0, -1, -1, 1, 1, 0, 1, 0];
    s.placed = [4, 4];
    s.turn = 0;
    achi.act(s, 0, "tap", { i: 1 }, 0);
    expect(() => achi.act(s, 0, "tap", { i: 3 }, 0)).toThrow();
  });
  it("hot potato: the holder can send a made-up word back once it's fresh", () => {
    const s = hotpotato.init(1);
    s.turn = 0;
    hotpotato.act(s, 0, "say", { text: "随便乱说" }, 0);
    hotpotato.act(s, 1, "foul", {}, 1);
    expect(s.turn).toBe(0);
    expect(s.said).toEqual([]);
    expect(() => hotpotato.act(s, 0, "foul", {}, 2)).toThrow();
  });
});
