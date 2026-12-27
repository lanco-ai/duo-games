import { miniMeta } from "./mini/meta";
export interface GameMeta {
  devices?: "pair" | "both";
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  intro: string;
  rules: string[];
  tags: string[];
  duration: string;
  net: string;
  gradient: string;
  milestone: string;
}
export const games: GameMeta[] = [
  {
    id: "tide-chess",
    devices: "pair",
    name: "潮汐棋",
    emoji: "🌊",
    tagline: "实时对局中每一手都要争夺航线",
    intro: "实时对局中每一手都要争夺航线",
    rules: [
      "十二回合暗选牌，干地的灯和水下的珊瑚得分",
      "实时局选港，有得分棋收两分。撞港比得分棋数，平手落空",
      "第五回合起不能连走同港，第九回合起运费为得分棋数加一，最多四分。异步桌不争港",
    ],
    tags: ["较量"],
    duration: "15 分钟",
    net: "实时",
    gradient: "#7FD4F5,#2F8FCF",
    milestone: "P1",
  },
  ...(
    [
      [
        "survival",
        "求生欲·双人版",
        "💌",
        "暗选同款装备，再接话救场",
        [
          "先暗选装备，同款才生效。帐篷保护失误，燃料补能，烟花加分",
          "轮换问答，提问者评分，猜方可开护盾或封锁提示冲刺",
        ],
        "默契",
      ],
      [
        "spot-difference",
        "各看一半",
        "🔍",
        "一人圈位置，一人鉴定变化",
        [
          "拖动滑块比对，一人点图圈出不同，搭档限时选出变化类型",
          "首关同图，之后分图交流。五关鉴定时间从十二秒减到六秒",
        ],
        "合作",
      ],
      [
        "coop-kitchen",
        "双人厨房",
        "🍳",
        "你配料，TA 加工，再取盘出餐",
        [
          "选订单发食材，搭档限时加工装盘。再走到餐盘取菜，送到出餐口",
          "按住方向移动，面向工作台操作。传错会扣时间，完成订单才能补货",
        ],
        "合作",
      ],
      [
        "couple-ludo",
        "心动棋",
        "🎲",
        "选一颗骰子，或让一步，和 TA 一起走到承诺",
        [
          "投两颗骰子自选一颗，或让一步，把大骰子送给 TA 存着用。每人每区还可邀请一次接力",
          "接力时由旅伴分配两颗骰子，两人一起走，只有领队使用存步并触发事件。旅伴上限从 2 格升至 6 格，可互调上限的一半向下取整，双方至少各留一步，存步不能转",
          "回答、评分、合作挑战、记回忆或选岔路，合作模式两人都到终点通关，较量模式先到者胜",
        ],
        "较量",
      ],
      [
        "hide-seek",
        "房间里的秘密",
        "🔦",
        "布门铃、听脚步，在屋里捉迷藏",
        [
          "一人布置藏点和干扰，另一人选房监听。四轮轮换身份",
          "首个干扰会挂门铃。搜查者点门换房，跨房扣时，轻行能避铃一次",
        ],
        "较量",
      ],
      [
        "couple-jump",
        "双人跳一跳",
        "🧊",
        "你选航线，TA 蓄力穿环",
        [
          "领航选飞行高度，起跳者按住蓄力松开落台。穿环集三颗宝石可跳级",
          "按风向定高度，落在中心加分。接力轮流跳，同步要一起松手",
        ],
        "动作",
      ],
    ] as [string, string, string, string, string[], string][]
  ).map(([id, name, emoji, tagline, rules, tag]) => ({
    id,
    name,
    emoji,
    tagline,
    intro: id === "survival" ? "需要两台设备。" + tagline : tagline,
    devices: ["survival", "spot-difference"].includes(id)
      ? ("pair" as const)
      : ("both" as const),
    rules,
    tags: [tag],
    duration: "5–10 分钟",
    net: "一般网络即可",
    gradient: "#FFD3BA,#FF87A5",
    milestone: "M5",
  })),
  {
    id: "talk-cards",
    devices: "both",
    name: "深夜聊天卡",
    emoji: "🌙",
    tagline: "抽一张卡，聊一个平时不会问的问题",
    intro:
      "从轻松、走心、未来、小挑战四套牌中轮流抽题。喜欢的卡可以收藏，回答可以写进问答本。",
    rules: [
      "常规模式可选择剩余牌组，再点卡片抽题，也可以随机翻开。聊完换人，不想聊可由抽卡人换一张",
      "抽卡人选一个角度追问，对方讲完点亮一盏星灯。也可以再选另一个角度回问，等抽卡人回答后一起点亮两盏",
      "每两盏解锁一组新角度，共三组。大冒险按限时挑战的规则结算，不开放追问",
    ],
    tags: ["默契"],
    duration: "不限",
    net: "延迟友好",
    gradient: "#3B3F8C,#1E2140",
    milestone: "M0",
  },
  {
    id: "draw-guess",
    devices: "pair",
    name: "你画我猜",
    emoji: "🎨",
    tagline: "猜的人先画一笔，搭档接着画",
    intro: "猜的人先画一笔，搭档接着画",
    rules: [
      "猜方先选蓝线，画手挑一个词，从蓝线两端续画",
      "双方轮换，限笔内猜中和接上两端有额外奖励，后段接笔要更准",
    ],
    tags: ["合作"],
    duration: "10 分钟",
    net: "延迟友好",
    gradient: "#FFB86B,#FF6B6B",
    milestone: "M1",
  },
  {
    id: "mind-meld",
    devices: "pair",
    name: "心有灵犀",
    emoji: "🔮",
    tagline: "各选一枚词贝，联想同一个词",
    intro: "各选一枚词贝，联想同一个词",
    rules: [
      "暗选词贝，揭开后各写一个联想词，相同即通关",
      "选同一枚词贝能补充一次字数探测",
    ],
    tags: ["默契"],
    duration: "5 分钟",
    net: "延迟友好",
    gradient: "#B79BFF,#7B5CFF",
    milestone: "M1",
  },
  {
    id: "know-me",
    devices: "both",
    name: "你懂我吗",
    emoji: "💌",
    tagline: "轮流选展厅，猜 TA 的答案",
    intro: "轮流选展厅，猜 TA 的答案",
    rules: [
      "轮流挑展厅，主角如实答，搭档来猜",
      "选得越远，奖惩越大。同屏时背靠背答题",
    ],
    tags: ["默契"],
    duration: "8 分钟",
    net: "延迟友好",
    gradient: "#FF9AB5,#FF4D6A",
    milestone: "M1",
  },
  {
    id: "gomoku",
    devices: "pair",
    name: "爱心五子棋",
    emoji: "♟️",
    tagline: "五连或夹取三对，樱花棋院双路线",
    intro: "五连或夹取三对，樱花棋院双路线",
    rules: [
      "连五或夹取三对就赢。两子夹住对方连续两子即可取走，横竖起步，满十手开放斜夹",
      "满六手可移星，也可以夹取。悔棋须双方同意，会归还棋子和对数",
    ],
    tags: ["较量"],
    duration: "10 分钟",
    net: "延迟友好",
    gradient: "#8FD3C7,#2EC4A6",
    milestone: "M1",
  },
  {
    id: "red-thread",
    devices: "pair",
    name: "一线牵",
    emoji: "🧶",
    tagline: "双人合跃，抓绳救援，登上鹊桥",
    intro: "双人合跃，抓绳救援，登上鹊桥",
    rules: [
      "左右移动，跳上高台。按住抓绳让搭档攀爬，双人站上鹊桥通关",
      "两人同高站稳后一起长按合跃或 F，左右调落点。继续爬升可充能",
    ],
    tags: ["合作", "动作"],
    duration: "15 分钟",
    net: "需稳定网络",
    gradient: "#FF7A7A,#D7263D",
    milestone: "M2",
  },
  {
    id: "my-eyes",
    devices: "pair",
    name: "你是我的眼",
    emoji: "🔦",
    tagline: "看灯号过渡口，领 TA 走出迷雾",
    intro: "看灯号过渡口，领 TA 走出迷雾",
    rules: [
      "引路人看地图，行者在雾中移动。每关可以画一次路线，过关换手",
      "引路人选金边灯号，行者跟着点同一符号，再走进紫色渡口抄近路",
    ],
    tags: ["合作"],
    duration: "10 分钟",
    net: "延迟友好",
    gradient: "#5A6378,#2B2F3F",
    milestone: "M3",
  },
  {
    id: "love-slots",
    devices: "both",
    name: "心动老虎机",
    emoji: "🎰",
    tagline: "你拉拉杆，TA 握着第三个转轮的命运",
    intro:
      "投入爱心币拉下拉杆，前两轮自动停，第三轮由 TA 喊停。一起完成转出的命运卡。",
    rules: [
      "拉杆方先点外圈选心愿，再选爱心币数并拉杆。前两轮停稳后由搭档按停，绿框是当前格",
      "每人一次半速，让第三轮从按下起以一半速度转动，九秒时限不变。自动停轮不算命中心愿",
      "三站依次顺转、逆转、极速逆转。手动停中心愿按站额外得二到四枚币，并点亮该站星星。任务完成加一币，跳过减二币",
    ],
    tags: ["默契"],
    duration: "10 分钟",
    net: "一般网络即可",
    gradient: "#FFB3C7,#E8436D",
    milestone: "M6",
  },
  {
    id: "heart-bounce",
    devices: "pair",
    name: "颠颠爱心",
    emoji: "💗",
    tagline: "轮流把爱心颠起来，别让它落地",
    intro: "同一个人不能连续接两次。把这一颗小爱心，好好交到 TA 手里。",
    rules: [
      "轮流接球。左右拖动托板或用方向键移动，球落到板上会自动反弹，板心接球也会向侧面传出",
      "移动托板看回球弧线，圆环变绿代表瞄准。穿环还需搭档接稳才能得奖，连续成功依次加 8、16、24 分，之后每次加 24 分",
      "连续接球越多，金环越窄，后段还有风。每 15 连击出一颗星，碰到后托板加宽十秒。穿环接稳可存网，轮空时给 TA 铺网只保护当前球。无网掉球三次结束",
    ],
    tags: ["合作", "动作"],
    duration: "5 分钟",
    net: "一般网络即可",
    gradient: "#FFD36E,#FF9A3C",
    milestone: "M3",
  },
  {
    id: "puck-sling",
    name: "桌上弹射冰球",
    emoji: "🏒",
    tagline: "把冰球弹过中间的小门，先清空自己半场的人赢",
    intro:
      "冰场中央的球门会左右滑动。盯住橙色光圈，在它消失前反击，把冰球加速打回去。",
    rules: [
      "按住自己半场的冰球，往后拉再松手。每个阶段可用一次强击，球速提升 25%",
      "第 18 秒球门开始横移，第 40 秒加速。过门的球在 3 秒内回击可加速两成",
      "先清空自己半场获胜；时间到时剩得少的赢",
    ],
    tags: ["较量", "动作"],
    duration: "3 分钟",
    net: "一般网络即可",
    gradient: "#92E5F8,#2260A4",
    milestone: "M6",
  },
  {
    id: "puzzle-us",
    devices: "pair",
    name: "拼出我们",
    emoji: "🧩",
    tagline: "用你们的合照做拼图，一起拼回来",
    intro: "从一张合照出发，两个人在同一张桌子上，把记忆一点点拼回来。",
    rules: [
      "选图片和拼图块数",
      "从四角、边线到中心，可直接拖动，也可在拼片盘选片再点格。放错需等片刻",
      "传一片给对方接手，成功后可抵一次错放。连续轮换三次可点亮底图，完成的照片留在画廊",
    ],
    tags: ["合作"],
    duration: "15 分钟",
    net: "延迟友好",
    gradient: "#8EC5FF,#4D7CFF",
    milestone: "M4",
  },
  {
    id: "heartbeat",
    devices: "pair",
    name: "心跳节拍",
    emoji: "🎶",
    tagline: "左右分拍，中鼓合击点花灯",
    intro: "左右分拍，中鼓合击点花灯",
    rules: [
      "普通音符敲对应侧，长条按到尾",
      "爱心和星星同时敲中鼓，每段合拍达标点灯加分",
      "对准拍线，两人相差不超过 60 毫秒才算合拍",
    ],
    tags: ["默契", "动作"],
    duration: "3 分钟",
    net: "延迟友好",
    gradient: "#FF6FB5,#9B3CFF",
    milestone: "M4",
  },
  {
    id: "fate-tarot",
    devices: "pair",
    name: "命运塔罗",
    emoji: "🔮",
    tagline: "三张牌里，哪张藏着 TA 的选择？",
    intro: "从初遇聊到未来，看看你们有多懂彼此。",
    rules: [
      "一人按心意选牌，另一人猜 TA。选好再锁定，下一题交换身份。",
      "猜牌时等 TA 锁定，就能用星光排除一张错牌。整局有两次机会。",
      "一起翻牌，看牌意、聊故事。六题猜中三次就通关。",
    ],
    tags: ["默契"],
    duration: "5 分钟",
    net: "延迟友好",
    gradient: "#303C64,#95674B",
    milestone: "M5",
  },
  {
    id: "animal-tavern",
    devices: "pair",
    name: "动物酒馆",
    emoji: "🦊",
    tagline: "偷偷多倒一格，TA 会接杯吗？",
    intro: "选一位动物客人，轮流往八格杯里倒果汁。六杯之后，得分高的人赢。",
    rules: [
      "暗倒 1 至 4 格，再报一个数。可以说真话，也能多报或少报一格。",
      "对方递杯时，选「叫板」猜会溢出。猜对你得分，猜错 TA 得分。",
      "选「接杯」，正好八格你得分，溢出则 TA 得分。没满就轮到你倒。",
      "整局可用一次技能。只剩两种可能时，技能能直接看出实倒量。",
    ],
    tags: ["较量"],
    duration: "6 分钟",
    net: "延迟友好",
    gradient: "#693D30,#BB823C",
    milestone: "M5",
  },
  ...miniMeta.map(
    (m): GameMeta => ({
      id: m.id,
      devices: m.devices,
      name: m.name,
      emoji: m.emoji,
      tagline: m.tagline,
      intro: m.tagline,
      rules: [],
      tags: [m.group],
      duration: m.duration,
      net: "延迟友好",
      gradient: "#FFE9B8,#FFB38A",
      milestone: "mini",
    }),
  ),
];

export const gameGroups = ["聊天", "合作", "较量", "动作"] as const;
export function gameGroup(game: GameMeta) {
  const mini = miniMeta.find((m) => m.id === game.id);
  if (mini) return mini.group;
  if (
    [
      "fate-tarot",
      "talk-cards",
      "mind-meld",
      "know-me",
      "survival",
      "love-slots",
    ].includes(game.id)
  )
    return "聊天";
  if (["heartbeat", "couple-jump", "heart-bounce"].includes(game.id))
    return "动作";
  if (
    [
      "animal-tavern",
      "gomoku",
      "couple-ludo",
      "hide-seek",
      "tide-chess",
    ].includes(game.id)
  )
    return "较量";
  return "合作";
}
