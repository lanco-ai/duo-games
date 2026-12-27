// Each portrait has a first-play stamp and one joint challenge.
type Stats = Record<string, number>;
type Goal = [string, (s: Stats) => boolean];
const data: Record<string, Goal> = {};
function add(ids: string, title: string, test: (s: Stats) => boolean) {
  for (const id of ids.split(" ")) data["m-" + id] = [title, test];
}
function pace(ids: string, limit: number) {
  add(
    ids,
    "速决 · " + limit + " 次操作内分胜负",
    (s) => s.moves <= limit && s.winner >= 0,
  );
}
function rally(ids: string, n: number) {
  add(ids, "你来我往 · 合计撑过 " + n + " 次操作", (s) => s.moves >= n);
}
function close(ids: string, n: number) {
  add(
    ids,
    "旗鼓相当 · 分差不超过 " + n,
    (s) => Math.abs(s.score0 - s.score1) <= n,
  );
}
function share(ids: string, n: number) {
  add(
    ids,
    "双星 · 双方各拿至少 " + n + " 分",
    (s) => Math.min(s.score0, s.score1) >= n,
  );
}
pace("connect4", 14);
pace("ultimate", 48);
pace("treasure", 42);
pace("bulls", 12);
pace("jungle", 60);
pace("darkchess", 90);
pace("checkers", 76);
pace("connect6", 42);
pace("breakthrough", 46);
pace("quarto", 22);
pace("crazy8", 18);
pace("morris", 96);
pace("fadettt", 9);
pace("oldmaid", 12);
rally("liar", 12);
rally("isolation", 25);
add("wordchain","合拢三座桥，双方都得 10 分",(s)=>s.words===24&&Math.min(s.score0,s.score1)>=10);
rally("hotpotato", 22);
rally("tug", 10);
rally("tiles", 25);
close("boxes", 2);
close("reversi", 6);
close("kalah", 6);
close("flowers", 5);
close("auction", 3);
close("gofish", 1);
close("shutbox", 4);
close("yacht", 15);
pace("sevens", 38);
close("numbomb", 1);
share("memory", 4);
share("morra rps blackjack 24 quickdraw stopwatch", 1);
share("candy", 18);
share("pig", 30);
share("capturego", 1);
share("predict", 3);
share("emojiguess", 2);
add("twentyq","双方各用至多 5 点猜中",s=>Math.max(s.score0,s.score1)<=5);
share("mathrace stroop spot hanzi", 3);
share("whack", 5);
share("blockduo", 35);
add("snake", "各吃一颗草莓", (s) => s.berries>=1);
share("melon", 25);
share("stack", 3);
add("cattrap", "轮流拿分 · 各赢一局", (s) => s.score0 >= 1 && s.score1 >= 1);
add("samewave", "同频至少 4 次", (s) => s.hits >= 4);
add("hanoi", "少绕路 · 40 步内复原", (s) => !!s.won && s.ruleMoves <= 40);
add("lights", "15 步内熄灭全部灯", (s) => !!s.won && s.ruleMoves <= 15);
add("onestroke", "按顺序点亮三座岛", (s) => !!s.won);
add("slider", "50 步内拼好", (s) => !!s.won && s.ruleMoves <= 50);
add("lock", "4 次内打开密码锁", (s) => !!s.won && s.tries <= 4);
add("sudoku", "至多错 1 次并填完", (s) => !!s.won && s.mistakes <= 1);
add("sweeper", "不踩雷并完成救援", (s) => !!s.won && !s.hitMine);
add("2048", "合并拿到 1500 分", (s) => s.points >= 1500);
add("compliment", "接力收下 9 颗心", (s) => s.hearts >= 9);
add("madlibs", "合写 4 句情话", (s) => s.lines >= 4);
add("never", "找到 2 次共同经历", (s) => s.both >= 2);
add("story", "把故事写到第 8 句", (s) => s.lines >= 8);
add("taboo", "接力猜词拿到 30 分", (s) => s.score >= 30);
add("pat7", "默契数到 99", (s) => s.n === 99);
add("simon", "记住 5 次闪灯", (s) => s.length >= 5);
add("schulte", "两个人全程不点错", (s) => s.slips === 0);
add("bomb", "一起拆掉 3 个模块", (s) => s.defused >= 3);
add("dateveto", "选出三站约会，双方都用心愿锁", (s) => s.idea >= 0 && s.pins===2);
add("mazeduo", "40 步内一起走出去", (s) => !!s.out && s.steps <= 40);
add("meld", "3 轮内想到同一个数字", (s) => !!s.met && s.rounds <= 3);
add("nonogram", "织完三幅最多拆五针", (s) => !!s.won && s.erased <= 5);
add("packing", "装出九成以上的开心值", (s) => s.joy >= s.best * 0.9);
add("coins", "认出 3 枚假币", (s) => s.solved >= 3);
add("pipes", "三站共 44 次转动内浇开全部花", (s) => !!s.done && (s.taps ?? s.moves) <= 44);
add("pixeltrace", "三幅画合计至多核对错两次", (s) => !!s.done && s.checks <= 3);
add("arrows", "三关合计至多碰撞两次", (s) => !!s.done && s.collisions <= 2);
add("wavelength", "默契刻度拿到 18 分", (s) => s.points >= 18);
add("campus", "一起拍齐 6 张照片", (s) => s.photos >= 6);
export const goals: Record<string, Goal> = {
  ...data,
  "talk-cards": [
    "聊完 3 张，至少收藏 1 张",
    (s) => s.played >= 3 && s.favorites >= 1,
  ],
  "draw-guess": ["交换画笔后连续猜中两题", (s) => s.chain >= 2],
  "mind-meld": ["3 轮内联想到一起", (s) => !!s.success && s.rounds <= 3],
  "know-me": ["默契指数达到 70%", (s) => s.percent >= 70],
  gomoku: [
    "用斜线连成五子",
    (s) => Math.abs(s.win1 - s.win0) === 14 || Math.abs(s.win1 - s.win0) === 16,
  ],
  "red-thread": [
    "带回 2 颗心，至多掉落 1 次",
    (s) => s.hearts >= 2 && s.deaths <= 1,
  ],
  "my-eyes": [
    "收集 8 颗心并连续走对 5 步",
    (s) => s.hearts >= 8 && s.streak >= 5,
  ],
  "love-slots": ["一起完成 2 个甜蜜任务", (s) => s.sweet >= 2],
  "heart-bounce": ["接力连击达到 10 次", (s) => s.best >= 10],
  "puck-sling": [
    "双方各弹射 4 次以上再清台",
    (s) =>
      Math.min(s.shots0, s.shots1) >= 4 && Math.min(s.player0, s.player1) === 0,
  ],
  "puzzle-us": [
    "分工拼图 · 每人至少拼三分之一",
    (s) => Math.min(s.player0, s.player1) * 3 >= s.pieces,
  ],
  heartbeat: [
    "同步率达到 65% 并完成接力",
    (s) => s.sync >= 65 && s.relays >= 1,
  ],
  survival: ["一起拿到 30 分", (s) => s.points >= 30],
  "spot-difference": [
    "不用放大镜，至多点错 1 次并找齐",
    (s) => !!s.clear && !s.hint && s.misses <= 1,
  ],
  "coop-kitchen": ["零超时端出 3 单", (s) => s.served >= 3 && !s.missed],
  "couple-ludo": ["20 回合内抵达终点", (s) => s.moves <= 20],
  "hide-seek": ["双方都拿到 80 分", (s) => Math.min(s.score0, s.score1) >= 80],
  "couple-jump": ["连续 3 次落在中心", (s) => s.chain >= 3],
  "fate-tarot": ["六题里一起猜中至少 4 次", (s) => s.hits >= 4],
  "animal-tavern": ["两人合计叫板猜对至少 2 次", (s) => s.caught0 + s.caught1 >= 2],
  "tide-chess": ["两个人合用至少 4 种牌", (s) => s.variety >= 4],
};
export function stamp(id: string, s: Stats, prior = 0) {
  const star = goals[id]?.[1](s) ?? false;
  return { star, mark: prior | (star ? 3 : 1) };
}
