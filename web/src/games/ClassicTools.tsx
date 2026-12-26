import { normalize } from "../../../shared/text";

export type DrawTool = "pen" | "line" | "box" | "oval";
type Pair = [number, number];
// Points repeat at box corners so the existing smoothing brush
// draws sharp corners. Even the closed ellipse fits one 128-value packet.
export function outlinePoints(
  kind: Exclude<DrawTool, "pen">,
  [x, y]: Pair,
  [a, b]: Pair,
): number[] {
  if (x === a && y === b) return [x, y];
  if (kind === "line" || x === a || y === b) return [x, y, a, b];
  if (kind === "box") return [x, y, a, y, a, y, a, b, a, b, x, b, x, b, x, y];
  const path: number[] = [];
  for (let i = 0; i < 40; i++) {
    const theta = (i * Math.PI) / 20;
    path.push(
      Math.round((a + x + (a - x) * Math.cos(theta)) / 2),
      Math.round((b + y + (b - y) * Math.sin(theta)) / 2),
    );
  }
  path.push(path[0], path[1]);
  return path;
}
export function wordIssue(raw: string, history: string[][]) {
  if (!raw.trim()) return "";
  const value = normalize(raw);
  if (
    !(/^[\p{Script=Han}]{1,8}$/u.test(value) || /^[a-z0-9]{1,16}$/.test(value))
  )
    return "用 1–8 个汉字，或 1–16 个英文字母、数字";
  if (history.some((pair) => pair.some((w) => normalize(w) === value)))
    return "这个词用过了，换个角度想想";
  return "";
}
export function tileBand(id: number, cols: number, rows: number) {
  const x = id % cols,
    y = Math.floor(id / cols);
  const side = x === 0 || x === cols - 1,
    rim = y === 0 || y === rows - 1;
  return side && rim ? "corner" : side || rim ? "edge" : "inside";
}
export function spotPoint(
  x: number,
  y: number,
  note?: { x: number; y: number },
) {
  const size = note ? 50 : 100,
    left = note ? Math.max(0, Math.min(50, note.x - 25)) : 0,
    top = note ? Math.max(0, Math.min(50, note.y - 25)) : 0;
  return {
    x: Math.max(0, Math.min(100, left + x * size)),
    y: Math.max(0, Math.min(100, top + y * size)),
    viewBox: [left, top, size, size].join(" "),
  };
}
