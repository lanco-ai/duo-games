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
  ["rps", "心动猜拳", "✊", "较量", "pair", "石头剪刀布，还有一次爱心盾", "3 分钟"],
  ["flowers", "抢花牌", "🌸", "较量", "pair", "两人同时出牌，大的拿走这朵花"],
  ["auction", "心动拍卖", "💝", "较量", "pair", "一人一百颗心，拍下想一起做的事"],
  ["bulls", "猜数字", "🔐", "较量", "pair", "猜中 TA 心里的四位数", "5–10 分钟"],
  ["morra", "猜拳数", "🖐️", "较量", "pair", "伸手指再猜总数，古老的酒桌游戏", "3 分钟"],
  ["liar", "吹牛骰", "🎲", "较量", "pair", "喊点数还是开？看你信不信 TA"],
  ["candy", "糖果分享", "🍬", "较量", "pair", "分享还是自己留着？考验信任的小游戏", "3 分钟"],
  ["samewave", "心有同频", "📻", "聊天", "pair", "同一道题各选一个，看你们有多同频"],
  ["pig", "猪猪骰", "🐷", "较量", "both", "一直掷还是见好就收，先到 50 分赢", "5 分钟"],
  ["sweeper", "合作扫雷", "💣", "合作", "both", "轮流挖格子，一起避开十颗雷"],
  ["lights", "双人关灯", "💡", "合作", "both", "你按一半格子，TA 按另一半，一起把灯关掉"],
  ["24", "算 24 点", "🧮", "较量", "pair", "四个数加减乘除，谁先算出 24"],
  ["lock", "合作密码锁", "🔒", "合作", "pair", "两人看到的提示不一样，合起来才能开锁", "5–10 分钟"],
  ["sudoku", "双人数独", "🔢", "合作", "pair", "6×6 数独，一人负责一半"],
  ["2048", "一起 2048", "🧩", "合作", "both", "轮流滑一步，一起拼出 256"],
  ["hanoi", "双人汉诺塔", "🗼", "合作", "both", "轮流搬一块，把整座塔搬过去"],
  ["slider", "双人滑块", "🏝️", "合作", "both", "轮流挪一块，把海边的画拼回来"],
  ["onestroke", "一笔画", "🐾", "合作", "both", "轮流走一步，每个格子都走到"],
  ["jungle", "斗兽棋", "🦁", "较量", "both", "象狮虎豹狼狗猫鼠，老鼠专克大象", "10 分钟"],
  ["darkchess", "翻翻棋", "🀄", "较量", "both", "象棋子全扣着，翻到什么用什么", "10 分钟"],
  ["checkers", "西洋跳棋", "👑", "较量", "both", "斜着跳吃，冲到底线就封王", "10 分钟"],
  ["capturego", "吃子棋", "⚪", "较量", "both", "围棋入门玩法，先吃三颗子的人赢"],
  ["connect6", "六子棋", "🎯", "较量", "both", "每次下两颗，先连成六颗的人赢"],
  ["achi", "走三棋", "🔺", "较量", "both", "四颗子放完还能挪，连成三颗就赢", "3 分钟"],
  ["breakthrough", "冲锋棋", "🐰", "较量", "both", "小兵一路往前冲，先到对面的人赢"],
  ["isolation", "孤岛跳跳", "🐧", "较量", "both", "跳过的浮冰会沉，把 TA 困在原地"],
  ["quarto", "四相棋", "🔷", "较量", "both", "你挑子给 TA 下，四颗有共同点就赢"],
  ["blackjack", "二十一点", "♠️", "较量", "pair", "要牌还是停牌，比 TA 更接近 21", "5 分钟"],
  ["oldmaid", "抽鬼牌", "👻", "较量", "pair", "互相抽牌凑对子，别让鬼留在手里"],
  ["gofish", "钓鱼", "🎣", "较量", "pair", "问 TA 要水果牌，凑齐四张算一组"],
  ["hilo", "猜大小", "🔼", "较量", "both", "下一张更大还是更小？见好就收", "5 分钟"],
  ["yacht", "快艇骰子", "🎲", "较量", "both", "摇三次骰子，凑葫芦、顺子和快艇"],
  ["shutbox", "关箱子", "📦", "较量", "both", "按骰子点数关上木牌，剩得少的人赢"],
  ["sevens", "接龙", "🐉", "较量", "pair", "从 5 往两边接牌，先出完的人赢"],
  ["crazy8", "疯狂八点", "8️⃣", "较量", "pair", "跟花色跟点数，8 能随时换花色"],
  ["shipcaptain", "船长与船员", "🚢", "较量", "both", "先摇出船、船长、船员，再比谁的货多", "5 分钟"],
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
