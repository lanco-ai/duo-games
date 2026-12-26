import { describe, it, expect } from "vitest";
import {
  predict, never, compliment, wordchain, taboo, story, twentyq, madlibs, emojiguess,
} from "../../shared/mini/games/chat";

describe("mini games, batch 6 rules", () => {
  it("would-you-rather scores a correct guess of TA's own pick", () => {
    const s = predict.init(1);
    predict.act(s, 0, "pick", { v: 0b01 }, 0); // I pick A, guess TA picks B
    predict.act(s, 1, "pick", { v: 0b10 }, 0); // TA picks B, guesses I pick A
    expect(s.score).toEqual([1, 1]);
    expect(s.round).toBe(1);
  });
  it("never have I ever reveals only when both answered", () => {
    const s = never.init(2);
    never.act(s, 0, "say", { v: 1 }, 0);
    expect(s.log).toHaveLength(0);
    expect(() => never.act(s, 0, "say", { v: 0 }, 0)).toThrow();
    never.act(s, 1, "say", { v: 1 }, 0);
    expect(s.both).toBe(1);
  });
  it("a compliment must use its word, and TA rates it", () => {
    const s = compliment.init(3);
    const writer = s.turn;
    expect(() => compliment.act(s, writer, "say", { text: "你真好" }, 0)).toThrow();
    compliment.act(s, writer, "say", { text: `你的${["笑起来", "做饭", "穿搭", "声音", "脾气", "眼睛", "手", "认真的时候", "睡相", "说晚安", "照顾人", "生气的时候", "唱歌", "记性", "品味", "幽默"][s.topics[0]]}最棒` }, 0);
    expect(() => compliment.act(s, writer, "rate", { v: 3 }, 0)).toThrow();
    compliment.act(s, (1 - writer) as 0 | 1, "rate", { v: 3 }, 0);
    expect(s.hearts[writer]).toBe(3);
  });
  it("word chain checks the first character, repeats and vetoes", () => {
    const s = wordchain.init(4);
    s.chain = ["开心"];
    s.by = [-1];
    s.turn = 0;
    expect(() => wordchain.act(s, 0, "say", { text: "快乐" }, 0)).toThrow();
    wordchain.act(s, 0, "say", { text: "心情" }, 0);
    expect(() => wordchain.act(s, 1, "say", { text: "情心" }, 0)).not.toThrow();
    expect(() => wordchain.act(s, 0, "say", { text: "心情" }, 0)).toThrow(); // used already
    wordchain.act(s, 0, "veto", {}, 0);
    expect(s.chain).toEqual(["开心", "心情"]);
    expect(s.turn).toBe(1);
    wordchain.act(s, 1, "give", {}, 0);
    expect(wordchain.end(s)?.stats.winner).toBe(0);
  });
  it("taboo rejects clues with banned characters and rewards fast guesses", () => {
    const s = taboo.init(5);
    s.order[0] = [0, 1, 2, 3, 4, 5]; // 电影院 first
    expect(() => taboo.act(s, 0, "clue", { text: "去看电影的地方" }, 0)).toThrow();
    taboo.act(s, 0, "clue", { text: "黑黑的大屋子，大家一起坐着" }, 0);
    expect(() => taboo.act(s, 0, "clue", { text: "再来一条" }, 0)).toThrow();
    taboo.act(s, 1, "guess", { text: "电影院" }, 0);
    expect(s.score).toEqual([3, 3]);
    expect(s.round).toBe(1);
  });
  it("story lines must use the keyword", () => {
    const s = story.init(6);
    const key = ["猫", "雨", "钥匙", "火车", "月亮", "蛋糕", "秘密", "海", "雪", "信", "伞", "气球", "小狗", "灯", "地图", "糖", "星星", "花", "镜子", "帽子"][s.words[0]];
    expect(() => story.act(s, s.turn, "write", { text: "从前有座山" }, 0)).toThrow();
    story.act(s, s.turn, "write", { text: `从前有一个${key}` }, 0);
    expect(s.lines).toHaveLength(1);
  });
  it("twenty questions: pick, ask, answer and guess", () => {
    const s = twentyq.init(7);
    expect(() => twentyq.act(s, 0, "ask", { text: "会动吗" }, 0)).toThrow();
    twentyq.act(s, 1, "secret", { i: 2 }, 0);
    twentyq.act(s, 0, "ask", { text: "会动吗" }, 0);
    expect(() => twentyq.act(s, 0, "guess", { i: 2 }, 0)).toThrow(); // wait for the answer
    twentyq.act(s, 1, "answer", { v: 1 }, 0);
    twentyq.act(s, 0, "guess", { i: 2 }, 0);
    expect(s.cost[0]).toBe(1);
    expect(s.part).toBe(1);
  });
  it("mad libs fills the blanks into the sentence", () => {
    const s = madlibs.init(8);
    s.order = [0, 1, 2, 3];
    madlibs.act(s, 0, "fill", { text: "公园" }, 0);
    madlibs.act(s, 1, "fill", { text: "跳舞" }, 0);
    madlibs.act(s, 0, "fill", { text: "企鹅" }, 0);
    expect(s.stories[0]).toBe("今天我想带你去公园，一起跳舞，然后送你一只企鹅。");
  });
  it("emoji clues may not contain words", () => {
    const s = emojiguess.init(9);
    expect(() => emojiguess.act(s, 0, "clue", { text: "一见🐱" }, 0)).toThrow();
    emojiguess.act(s, 0, "clue", { text: "👀❤️⚡" }, 0);
    emojiguess.act(s, 1, "guess", { text: "不知道" }, 0);
    expect(s.tries).toBe(1);
  });
});
