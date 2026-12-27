// Journey challenges are independent of the original gold seals. Both can be earned on a single run.
type Stats = Record<string, number>;
type Quest = [string, (s: Stats) => boolean];
export type Journeys = Record<
  string,
  [plays: number, stars: number, gems: number]
>;
const duel = (title: string, limit: number): Quest => [
  title,
  (s) => s.winner >= 0 && s.moves <= limit,
];
const rally = (title: string, n: number): Quest => [title, (s) => s.moves >= n];
const both = (title: string, n: number): Quest => [
  title,
  (s) => Math.min(s.score0, s.score1) >= n,
];
const close = (title: string, n: number): Quest => [
  title,
  (s) => Math.abs(s.score0 - s.score1) <= n,
];
const sum = (title: string, n: number): Quest => [
  title,
  (s) => s.score0 + s.score1 >= n,
];
const mini: Record<string, Quest> = {
  connect4: ["封堵拉锯 · 下满 20 子",s=>s.primaryMoves>=20],
  ultimate: both("双线作战 · 各赢两宫", 2),
  reversi: ["角王 · 终局四角同色", (s) => s.corners === 4],
  boxes: ["平分秋色 · 各围 8 格", (s) => s.boxes >= 8],
  memory: ["过目不忘 · 30 次翻牌内收齐", (s) => s.flips <= 30],
  kalah: ["丰收 · 一方收满 32 粒", (s) => Math.max(s.score0, s.score1) >= 32],
  treasure: [
    "神射手 · 一方 15 发内获胜",
    (s) => s.winner >= 0 && s.shots <= 15,
  ],
  rps: both("决胜拳 · 两人各赢至少两拳", 2),
  flowers: both("双花束 · 各得至少 20 分", 20),
  auction: ["心愿清单 · 各拍到两件", (s) => s.lots >= 2],
  bulls: ["精准推理 · 一方 5 猜内破题", (s) => s.winner >= 0 && s.guesses <= 5],
  morra: both("终局猜拳 · 两人各得两分", 2),
  liar: ["虚实交锋 · 叫点和开骰共 18 次",s=>s.primaryMoves>=18],
  candy: ["分享糖果 · 双方一起分享 6 次", (s) => s.shared >= 6],
  samewave: ["同一频道 · 连续 3 次同频", (s) => s.streak >= 3],
  pig: both("双突破 · 各攒到 40 分", 40),
  sweeper: [
    "排雷员 · 获胜且正确标雷 5 颗",
    (s) => !!s.won && s.flagged >= 5,
  ],
  lights: ["省电高手 · 三关共 21 步内", (s) => !!s.won && s.ruleMoves <= 21],
  "24": ["全解 · 五轮都算出 24",s=>s.solved===5],
  lock: ["三次定位 · 最多试 3 次", (s) => !!s.won && s.tries <= 3],
  sudoku: ["一次写对 · 全程零失误", (s) => !!s.won && s.mistakes === 0],
  "2048": ["大合并 · 拼出 256", (s) => !!s.won],
  hanoi: ["最短路线 · 一步不绕", (s) => !!s.won && s.ruleMoves === s.minimum],
  slider: ["小小复原师 · 30 步内拼好", (s) => !!s.won && s.ruleMoves <= 30],
  onestroke: ["领航员 · 通关且末岛不用重走", (s) => !!s.won && s.fresh === 1],
  jungle: rally("持久战 · 行动满 80 次", 80),
  darkchess: duel("明牌快攻 · 60 次操作内分胜负", 60),
  checkers: duel("跳吃闪击 · 56 次操作内分胜负", 56),
  capturego: [
    "零封 · 一方没丢过子并获胜",
    (s) => s.winner >= 0 && Math.min(s.score0, s.score1) === 0,
  ],
  connect6: rally("双线牵制 · 落下 50 子", 50),
  breakthrough: duel("直取底线 · 34 次操作内获胜", 34),
  isolation: duel("提前包围 · 18 步内分胜负", 18),
  quarto: rally("小心送子 · 共操作 26 次", 26),
  blackjack: both("追到决胜 · 各赢至少两局", 2),
  oldmaid: rally("长夜 · 抽牌与布置金面合计 12 次", 12),
  gofish: ["大渔获 · 一方凑出 6 组", (s) => Math.max(s.score0, s.score1) >= 6],
  yacht: sum("顺风启航 · 合计 110 分", 110),
  shutbox: [
    "清箱 · 一方关上所有木牌",
    (s) => Math.min(s.score0, s.score1) === 0,
  ],
  sevens: duel("顺势而出 · 35 次操作内决胜", 35),
  crazy8: rally("轮转换色 · 对抗 30 次操作", 30),
  predict: ["猜心高手 · 各猜对 5 次", (s) => s.correct >= 5],
  never: ["回忆簿 · 找到 4 次共同经历", (s) => s.both >= 4],
  compliment: ["真挚回应 · 两人各收 6 颗心", (s) => s.received >= 6],
  wordchain: ["接龙长卷 · 拼好三座桥且最多错两次", (s) => s.words === 24 && s.mistakes <= 2],
  taboo: ["禁词达人 · 六题累计 40 分", (s) => s.score >= 40],
  story: [
    "微小说 · 每句话至少写 10 个字",
    (s) => s.lines === 8 && s.shortest >= 10,
  ],
  twentyq: [
    "直击要害 · 各用至多 3 点猜中",
    (s) => Math.max(s.score0, s.score1) <= 3,
  ],
  madlibs: ["灵感爆发 · 填入 8 个不同的答案", (s) => s.unique >= 8],
  emojiguess: sum("心领神会 · 六题全部猜中", 6),
  quickdraw: both("最后一拍 · 双方各得两分", 2),
  stopwatch: ["精准停表 · 误差小于 0.2 秒共 3 次", (s) => s.precise >= 3],
  tug: ["金色节拍 · 共打出 4 次三格拉动", (s) => s.perfect >= 4],
  simon: ["超强记忆 · 记住 9 盏灯", (s) => s.length >= 9],
  whack: ["围捕高手 · 抓到 13 只",s=>s.caught>=13],
  schulte: ["势均力敌 · 双方各得 20 分", (s) => s.trailing >= 20],
  stroop: ["调色师 · 混对 10 瓶",s=>s.correct>=10],
  mathrace: sum("口算无漏 · 十题全答对", 10),
  pat7: ["稳住节拍 · 连过 49 个数字", (s) => s.passed >= 49],
  dateveto: ["精打细算 · 约会三站花费不超过四枚", (s) => s.spent <= 4],
  packing: ["零浪费 · 开心值达到最优", (s) => s.best > 0 && s.joy === s.best],
  mazeduo: ["无碰撞 · 不撞墙走出去", (s) => !!s.out && s.bumps === 0],
  meld: ["第一直觉 · 首轮选中同一数字", (s) => !!s.met && s.rounds === 1],
  nonogram: ["一笔不改 · 不擦除画完", (s) => s.clean === 1],
  bomb: ["安全拆解 · 三关零剪错", (s) => s.defused === 3 && s.strikes === 0],
  pixeltrace: [
    "听声画画 · 三幅均一次通过",
    (s) => !!s.done && s.checks === 1,
  ],
  hotpotato: ["词汇接力 · 传出 12 个有效词", (s) => s.words >= 12],
  morris: duel("闪电成磨 · 68 次操作内决胜", 68),
  cattrap: ["双重围堵 · 两局都困住猫", (s) => s.traps === 2],
  numbomb: [
    "拆弹王 · 连赢两局",
    (s) =>
      Math.max(s.score0, s.score1) === 2 && Math.min(s.score0, s.score1) === 0,
  ],
  fadettt: rally("坚持轮换 · 落满 15 子", 15),
  coins: [
    "天平高手 · 三题全对且最多称 5 次",
    (s) => s.solved === 3 && s.weighs <= 5,
  ],
  spot: ["眼疾手快 · 找到 8 对", s=>s.pairs>=8],
  pipes: ["一气呵成 · 三站共 34 次内接通", (s) => !!s.done && (s.taps ?? s.moves) <= 34],
  hanzi: ["明察秋毫 · 校对 8 首",s=>s.correct>=8],
  blockduo: sum("连片消除 · 总分达到 100", 100),
  arrows: ["畅行无阻 · 零碰撞清空", (s) => !!s.done && s.collisions === 0],
  snake: [
    "果园丰收 · 两条蛇都长到 6 格",
    (s) => Math.min(s.score0, s.score1) >= 6,
  ],
  wavelength: ["极致默契 · 共得 21 分", (s) => s.points >= 21],
  stack: ["云端高塔 · 接住 12 层", (s) => s.layers >= 12],
  melon: ["双刃 · 两人各连切至少 3 个", (s) => s.combo >= 3],
  tiles: ["一气清空 · 胜方没用撤回且清空", (s) => s.clean === 1],
  campus: [
    "校园快游 · 4 分钟内拍齐 6 张",
    (s) => s.photos === 6 && s.elapsed <= 240,
  ],
};
export const quests: Record<string, Quest> = {
  ...Object.fromEntries(Object.entries(mini).map(([id, q]) => ["m-" + id, q])),
  "talk-cards": ["深夜长谈 · 聊完 6 张卡", (s) => s.played >= 6],
  "draw-guess": [
    "闪电画师 · 15 秒内猜中一次",
    (s) => s.fastest > 0 && s.fastest <= 15,
  ],
  "mind-meld": ["灵光一闪 · 两轮内相遇", (s) => !!s.success && s.rounds <= 2],
  "know-me": ["心有灵犀 · 默契达到 90%", (s) => s.percent >= 90],
  gomoku: duel("快攻 · 23 手内胜出", 23),
  "red-thread": ["绝处逢生 · 相互救援两次", (s) => s.rescues >= 2],
  "my-eyes": ["完美指路 · 连续走对 9 步", (s) => s.streak >= 9],
  "love-slots": ["心愿满载 · 完成 3 个甜蜜任务", (s) => s.sweet >= 3],
  "heart-bounce": [
    "接力高手 · 各接到 10 次",
    (s) => Math.min(s.player0, s.player1) >= 10,
  ],
  "puck-sling": [
    "闪击 · 30 秒内清台",
    (s) => Math.min(s.player0, s.player1) === 0 && s.seconds <= 30,
  ],
  "puzzle-us": ["争分夺秒 · 90 秒内拼完", (s) => s.seconds <= 90],
  heartbeat: [
    "精准合奏 · 双方准确率达 80%",
    (s) => Math.min(s.accuracy0, s.accuracy1) >= 80,
  ],
  survival: [
    "满心过关 · 五题后保留三颗心",
    (s) => s.passed === 5 && s.stars >= 3,
  ],
  "spot-difference": ["观察达人 · 三星通关", (s) => !!s.clear && s.stars === 3],
  "coop-kitchen": ["金牌厨房 · 一起拿到三星", (s) => s.stars === 3],
  "couple-ludo": ["旅行手记 · 留下 3 条回忆", (s) => s.memories >= 3],
  "hide-seek": ["追踪高手 · 四轮至少找出两次", (s) => s.found >= 2],
  "couple-jump": ["跳台达人 · 一局拿到三星", (s) => s.stars === 3],
  "fate-tarot": ["星轨相连 · 连续猜中 3 次", (s) => s.best >= 3],
  "animal-tavern": [
    "藏一手 · 叫板猜对和虚报得手各至少 1 次",
    (s) => s.caught0 + s.caught1 >= 1 && s.bluff0 + s.bluff1 >= 1,
  ],
  "tide-chess": ["千变万化 · 合用至少 6 种牌", (s) => s.variety >= 6],
};
export function award(log: Journeys, id: string, stats: Stats, star: boolean) {
  const gem = !!quests[id]?.[1](stats);
  const [plays, gold, gems] = log[id] || [0, 0, 0];
  log[id] = [plays + 1, gold + Number(star), gems + Number(gem)];
  return { gem: Number(gem), newGem: Number(gem && !gems), visits: plays + 1 };
}
