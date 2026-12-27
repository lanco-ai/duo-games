import { expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { games } from "../../shared/catalog";
import { artwork, keepsake } from "../../web/src/ui/album";

it("keeps the ending on equal-length mind meld cards and the winner on tiebreaks", () => {
  const fillText = vi.fn();
  const context = {
    fillText,
    measureText: () => ({ width: 400 }),
    beginPath() {},
    roundRect() {},
    clip() {},
    fillRect() {},
    stroke() {},
    drawImage() {},
    save() {},
    restore() {},
  };
  vi.stubGlobal("document", {
    createElement: () => ({ getContext: () => context, toDataURL: () => "" }),
  });
  try {
    for (const [label, success] of [
      ["心有灵犀", 1],
      ["这一轮先歇一歇", 0],
      ["差一点点，但聊得很开心", 0],
    ] as const) {
      const result = {
        primary: { label, value: "2 轮" },
        stats: { success },
        highlights: [],
      };
      const art = artwork("mind-meld", result);
      expect(art.missed).toBe(!success);
      fillText.mockClear();
      keepsake(
        { naturalWidth: 1536, naturalHeight: 1024 } as HTMLImageElement,
        "心有灵犀",
        result,
        ["A", "B"],
        art,
      );
      const strings = fillText.mock.calls.map(([text]) => text);
      expect(strings[0]).toContain("心有灵犀");
      expect(strings[0]).toContain(label);
      expect(strings[1]).toBe("2 轮");
    }
    const tieBreak = {
      primary: { label: "潮水退去", value: "7 : 7" },
      highlights: [],
      stats: { winner: 1, score0: 7, score1: 7 },
    };
    for (const seat of [0, 1] as const) {
      fillText.mockClear();
      keepsake(
        {} as HTMLImageElement,
        "潮汐棋",
        tieBreak,
        ["橘子", "鹿角"],
        artwork("tide-chess", tieBreak, seat),
      );
      expect(fillText.mock.calls[2][0]).toContain("鹿角（胜）");
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it("does not render collectible counts as three-star ratings", () => {
  const r = {
    primary: { label: "一起走出迷雾", value: "18 / 18 星" },
    stats: { stars: 18 },
    highlights: [],
  };
  expect(artwork("my-eyes", r).stars).toBeNull();
  expect(artwork("hide-seek", { ...r, stats: { stars: 1 } }).stars).toBe(1);
});

it("gives every game three distinct illustrations and resolves the player's own seat", () => {
  const dir = "web/src/assets/album";
  const actual = readdirSync(dir)
    .filter((file) => file.endsWith(".webp"))
    .sort();
  const expected = games
    .flatMap((g) =>
      ["win", "loss", "draw"].map((outcome) => g.id + "-" + outcome + ".webp"),
    )
    .sort();
  expect(actual).toEqual(expected);
  // Reject shared copies even if they have different filenames.
  const files = new Set(
    actual.map((name) => readFileSync(dir + "/" + name, "base64")),
  );
  expect(files.size).toBe(expected.length);
  const round = {
    primary: { label: "", value: "" },
    highlights: [],
    stats: { winner: 0 },
  };
  for (const { id } of games) {
    const win = artwork(id, round, 0);
    const loss = artwork(id, round, 1);
    expect([win.outcome, loss.outcome]).toEqual(["win", "loss"]);
    for (const art of [win, loss]) {
      expect(art.src, id).toContain(id + "-" + art.outcome + ".webp");
    }
    // Ludo winner -1 means both made it. Its draw illustration is a design
    // variant only, and must never be surfaced for that result.
    const tie = artwork(id, { ...round, stats: { winner: -1 } }, 0);
    if (id === "couple-ludo") expect(tie.src).toBe(win.src);
    else {
      expect(tie.src, id).toContain(id + "-draw.webp");
    }
  }
});
it("never decorates an interrupted game as a victory or a tie", () => {
  const state = {
    primary: { label: "本局中止", value: "" },
    highlights: [],
    aborted: true,
    stats: { winner: 0, stars: 3 },
  };
  expect(artwork("coop-kitchen", state, 0)).toMatchObject({
    outcome: "aborted",
    label: "已中止",
    missed: true,
    stars: null,
  });
});

it("uses a neutral victory caption and winning scene on a single shared screen", () => {
  const game = "m-connect4";
  const r = {
    primary: { label: "四子连珠", value: "同屏玩家 获胜" },
    highlights: [],
    stats: { winner: 1 },
  };
  const both = artwork(game, r, 0, true);
  expect(both).toMatchObject({
    outcome: "win",
    label: "胜负已分",
    src: artwork(game, r, 1).src,
  });
  expect(artwork(game, r, 0).outcome).toBe("loss");
  expect(artwork(game, { ...r, stats: { winner: -1 } }, 0, true).outcome).toBe(
    "draw",
  );
  expect(artwork(game, { ...r, aborted: true }, 0, true).outcome).toBe(
    "aborted",
  );
});
