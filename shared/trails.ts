import { games, type GameMeta } from "./catalog";

// Short, ordered playlists. A stage uses both seats' existing room stamp,
// so reconnects, replays and switching from one trail to another cost no progress.
const routes = [
  [
    "果园大作战",
    "先学精准落点，再练连续进攻",
    "stack snake melon tiles blockduo arrows puck-sling",
  ],
  [
    "双人解谜社",
    "从轮流指路到分头破译",
    "mazeduo lock lights slider hanoi sudoku onestroke bomb",
  ],
  [
    "节拍运动会",
    "看清信号，再追求速度",
    "quickdraw whack tug stopwatch schulte stroop mathrace pat7 simon heartbeat",
  ],
  [
    "夜市骰局",
    "算出风险，再藏住底牌",
    "rps morra pig liar shutbox yacht blackjack",
  ],
  [
    "偷偷画给你",
    "由图到词，一点点减少提示",
    "emojiguess draw-guess wordchain twentyq taboo madlibs story",
  ],
  [
    "晚风散步",
    "从简单的选择聊到彼此的故事",
    "dateveto compliment talk-cards never predict know-me survival couple-ludo campus",
  ],
  [
    "默契实验室",
    "从同一数字猜到同一心思",
    "candy meld samewave wavelength mind-meld love-slots packing coop-kitchen",
  ],
  [
    "棋盘小镇",
    "先抢连线，再争夺地盘",
    "connect4 fadettt gomoku boxes connect6 capturego ultimate morris",
  ],
  [
    "策略海湾",
    "预判走位，规划多步连招",
    "jungle darkchess breakthrough checkers isolation kalah reversi quarto tide-chess",
  ],
  [
    "藏宝码头",
    "记住位置，用排除法锁定目标",
    "memory cattrap treasure numbomb bulls coins sweeper hide-seek",
  ],
  [
    "纸牌列车",
    "从凑对到精细管理手牌",
    "oldmaid gofish flowers auction sevens crazy8 hotpotato",
  ],
  [
    "星空画室",
    "先找细节，再拼出完整图案",
    "spot hanzi spot-difference pixeltrace nonogram puzzle-us pipes",
  ],
  [
    "云端接力",
    "从合并数字到配合跳跃和攀爬",
    "2048 24 couple-jump heart-bounce my-eyes red-thread",
  ],
];
const byId = new Map<string, GameMeta>(games.map((g) => [g.id, g]));
export const trails = routes.map(([title, description, ids]) => ({
  title,
  description,
  stops: ids.split(" ").map((id) => byId.get(id) ?? byId.get("m-" + id)!),
}));
export function trailProgress(
  stops: GameMeta[],
  marks: Record<string, number>,
) {
  const done = stops.filter((g) => marks[g.id]).length;
  const gold = stops.filter((g) => marks[g.id] === 3).length;
  const next =
    stops.find((g) => !marks[g.id]) ?? stops.find((g) => marks[g.id] !== 3);
  return { done, gold, next };
}
