// Catalog entries for the mini games. Their how-to-play lines live in
// rules-text.ts, loaded only when someone opens a game, so the home page
// stays small with a hundred games listed.
export type MiniGroup = "聊天" | "合作" | "较量" | "动作";
export interface MiniMeta {
  id: `m-${string}`;
  name: string;
  emoji: string;
  group: MiniGroup;
  /** "both": one shared screen works; "pair": each needs a device. */
  devices: "both" | "pair";
  tagline: string;
  duration: string;
}
type Row = [string, string, string, MiniGroup, "both" | "pair", string, string?];
const rows: Row[] = [
  ["connect4", "四子连珠", "🔴", "较量", "both", "轮流投子，先连成四个的人赢"],
  ["ultimate", "九宫井字棋", "⭕", "较量", "both", "井字棋里套井字棋，每一步都在给 TA 指路"],
  ["reversi", "黑白棋", "⚫", "较量", "both", "夹住对方的子就能翻过来"],
  ["boxes", "点格棋", "✏️", "较量", "both", "一人一笔连线，谁围出格子归谁", "5–10 分钟"],
  ["nim", "取石子", "🪨", "较量", "both", "几行石子轮流拿，算准最后一颗", "3 分钟"],
  ["memory", "翻牌配对", "🃏", "较量", "both", "比比谁的记性更好"],
  ["kalah", "播种棋", "🌱", "较量", "both", "非洲古老的播种游戏，种子落进仓里才算数"],
  ["race", "抢数字", "🔢", "较量", "both", "轮流报数，谁抢到终点数字谁赢", "3 分钟"],
  ["treasure", "海底寻宝", "💎", "较量", "pair", "在 TA 的海底挖出四个宝箱"],
];
export const miniMeta: MiniMeta[] = rows.map(
  ([id, name, emoji, group, devices, tagline, duration]) => ({
    id: `m-${id}`,
    name,
    emoji,
    group,
    devices,
    tagline,
    duration: duration || "5 分钟",
  }),
);
export const miniIds = miniMeta.map((m) => m.id);
export const isMini = (id: string): id is `m-${string}` =>
  miniIds.includes(id as `m-${string}`);
