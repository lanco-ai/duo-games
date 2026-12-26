import { describe, it, expect } from "vitest";
import {
  outlinePoints,
  spotPoint,
  tileBand,
  wordIssue,
} from "../../web/src/games/ClassicTools";

describe("画板形状", () => {
  it("反向拖框也闭合，重复拐点抵消画笔圆角", () => {
    expect(outlinePoints("box", [200, 400], [50, 100])).toEqual([
      200, 400, 50, 400, 50, 400, 50, 100, 50, 100, 200, 100, 200, 100, 200,
      400,
    ]);
  });
  it("椭圆坐标可直接用一包传输", () => {
    const pts = outlinePoints("oval", [1000, 0], [3, 999]);
    expect(pts.length).toBeLessThanOrEqual(128);
    expect(pts.slice(0, 2)).toEqual(pts.slice(-2));
    expect(
      pts.every(
        (v, i) =>
          Number.isInteger(v) &&
          (i % 2 ? v >= 0 && v <= 999 : v >= 3 && v <= 1000),
      ),
    ).toBe(true);
  });
  it("点按和单边拖动不发送空路径", () => {
    expect(outlinePoints("line", [5, 10], [5, 10])).toEqual([5, 10]);
    expect(outlinePoints("oval", [5, 10], [50, 10])).toEqual([5, 10, 50, 10]);
  });
});
describe("找不同的局部放大", () => {
  it("不放大时保留原坐标，放大后使用相同的图片坐标", () => {
    expect(spotPoint(0.2, 0.8)).toEqual({
      x: 20,
      y: 80,
      viewBox: "0 0 100 100",
    });
    expect(spotPoint(0.4, 0.6, { x: 40, y: 60 })).toEqual({
      x: 35,
      y: 65,
      viewBox: "15 35 50 50",
    });
  });
  it("贴边选点时两图共享同一视窗，越界位置被裁到图内", () => {
    expect(spotPoint(-0.1, 1.1, { x: 2, y: 96 })).toEqual({
      x: 0,
      y: 100,
      viewBox: "0 50 50 50",
    });
  });
});
it("拼图按原始编号区分角、边、内片，支持横竖版", () => {
  for (const [cols, rows] of [
    [4, 6],
    [6, 4],
    [3, 3],
  ]) {
    const kinds = Array.from({ length: rows * cols }, (_, id) =>
      tileBand(id, cols, rows),
    );
    expect(kinds.filter((v) => v === "corner")).toHaveLength(4);
    expect(kinds.filter((v) => v === "inside")).toHaveLength(
      (cols - 2) * (rows - 2),
    );
    expect(kinds.filter((v) => v === "edge")).toHaveLength(
      2 * (rows + cols - 4),
    );
  }
});
it("默契词过滤标点、全角和大小写差异，检查双方历史", () => {
  const h = [["苹果", "Kiwi"]];
  expect(wordIssue("ｋＩｗI!", h)).toContain("用过");
  expect(wordIssue("苹 果", h)).toContain("用过");
  expect(wordIssue("小熊3", h)).toBeTruthy();
  expect(wordIssue("新".repeat(9), h)).toBeTruthy();
  expect(wordIssue("橘子", h)).toBe("");
});
