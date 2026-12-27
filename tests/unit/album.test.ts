import { expect, it, vi } from "vitest";
import { artwork, keepsake } from "../../web/src/ui/album";

it("keeps the actual ending on equal-length mind meld cards", () => {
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
