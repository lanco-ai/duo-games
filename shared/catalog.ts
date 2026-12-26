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
    tagline: "同时出牌，在涨落的潮水里抢分",
    intro:
      "12 回合，每回合两人同时暗选一张牌。灯怕水，珊瑚要水，潮汐表开局就摆在那里。",
    rules: [
      "每回合暗选一张牌，双方都提交后揭晓。干地上的灯和水下的珊瑚各得 1 分，石挡水，船移子，网收子，浪抬高 TA 的潮位",
      "实时局每 4 回合换海湾，每人每段能用一次风帆，让本岸潮位升或降一级。12 回合总分高者赢",
      "每回合金标奖励最多一次。首段在金标上得分另加 1 分，第二段还需己方邻子同时得分，另加 2 分，末段要在金标上得分且灯与珊瑚都得分，另加 3 分",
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
        "秘密选好最想听的话，猜猜 TA 的心意",
        [
          "需两台设备，轮流提问和猜心意",
          "猜的人可消耗能量开护盾，或封锁提示冲刺赚能量。护盾挡一次扣心，末题耗两格",
          "提问者为不同的答案打分。冲刺成功多得 5 分，最后一题多得 15 分，失败扣一格能量",
        ],
        "默契",
      ],
      [
        "spot-difference",
        "各看一半",
        "🔍",
        "你看原图，TA 看修改图，把发现说给对方听",
        [
          "第一关同屏教学，之后各看一张图",
          "用协查圈标出位置，对方在圈内找到不同加三秒。五关协查时间从十二秒缩到六秒",
          "五个独立场景，点错扣三秒，按剩余时间评星",
        ],
        "合作",
      ],
      [
        "coop-kitchen",
        "双人厨房",
        "🍳",
        "五间厨房，分工传菜与同步做蛋糕",
        [
          "按住方向连续移动，面向工作台按住操作",
          "点单提议加急，搭档确认后时间缩短 8 至 16 秒，送达多得 35 至 65 分。也能分工传菜、洗盘、做蛋糕",
          "按得分获得星级，解锁五个厨房关卡",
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
          "接力时由旅伴分配两颗骰子，两人一起走，只有领队使用存步并触发事件。旅伴上限从相遇区的 2 格逐区增至承诺区的 6 格",
          "回答、评分、合作挑战、记回忆或选岔路，合作模式两人都到终点通关，较量模式先到者胜",
        ],
        "较量",
      ],
      [
        "hide-seek",
        "房间里的秘密",
        "🔦",
        "听一声吱呀，在小房子里和 TA 斗智",
        [
          "一人布置藏点与干扰，另一人提前选一间房监听。感应器只记录是否有人藏入",
          "六次搜查对两次换位。第三轮密道通邻室，第四轮通全屋，穿行消耗一次换位",
          "四轮交换身份，各躲两次；解锁三张地图；同屏交接遮挡",
        ],
        "较量",
      ],
      [
        "couple-jump",
        "双人跳一跳",
        "🧊",
        "看平台距离蓄力，牵手走过四段旅程",
        [
          "按住蓄力，指针进入绿带后放开，黄色中心加分。接力模式轮流跳，同步模式各自瞄准并在 0.3 秒内一起松手",
          "蓄力前，领航员可任选改道。接力时由未起跳的搭档选，同步时轮流选。加宽板初始两块，能缩短距离、扩大落点，金章路线更远更窄",
          "金章路线落地额外得 3 分并补一块板，最多三块，每三枚金章再补一颗心。掉落扣心，三颗耗尽结束。通关后解锁下一段旅程",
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
      "四套卡组：轻松、走心、未来、小挑战。轮流抽卡，被问到的人认真回答；喜欢的卡可以收藏，想留下的回答可以写进你们的问答本。这里没有输赢，只有更懂彼此。",
    rules: [
      "选好卡组，轮到谁，谁来抽卡",
      "两边同时翻开；问题问对方，小挑战由抽卡人完成",
      "抽卡人可发起追问，另一人讲完点亮营火。聊完换对方抽，接力越多话题越深",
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
    tagline: "你画 TA 猜，画得越抽象笑得越大声",
    intro:
      "两人轮流当画手。猜中了，两个人一起得分。词库里藏着恋爱专属词，也可以写下只有你们才懂的回忆词。",
    rules: [
      "轮流当画手，从三个词里挑一个",
      "限笔目标从十二笔降到六笔。限笔内猜中额外得一分，撤销和清屏不退笔数",
      "首次猜词前可用五秒挑战更多限笔分，或放弃限笔奖励提前看提示。超笔仍可继续画",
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
    tagline: "同时说一个词，直到你们说出同一个",
    intro:
      "从两个不同的词出发，一起寻找它们的联系。海和猫，也许会在鱼这里相遇。",
    rules: [
      "各自写一个词，同时揭晓",
      "轮流选联想方向。对方提交后，每人有两次机会探测字数",
      "写出同一个词就成功",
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
    tagline: "TA 最爱吃什么？最怕什么？答错了要解释哦",
    intro: "主角如实回答，另一半来猜。猜错了正好聊一聊：原来你是这么想的。",
    rules: [
      "轮流当主角，回答自己的情况",
      "每人两次押星机会。满分按阶段得 1 至 3 星，押一枚翻倍、两枚五倍，没满分每枚扣一星",
      "看看默契指数与五维雷达；一台设备请选择背靠背模式",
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
    tagline: "五子连珠，输的人请奶茶",
    intro: "经典五子棋，配上一点小赌约。想悔棋得 TA 同意，让不让就看感情啦。",
    rules: [
      "轮流在交叉点落子，横、竖、斜五子连成线就赢",
      "满 6 手后可改为把己子移到相邻八格之一，算一手。每人一次，满 20、36 手后各补满一次",
      "可选黑棋三三、四四禁手，连五优先。悔棋和求和需 TA 同意，撤回移星会恢复次数",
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
    tagline: "一根红线绑住你们，一个掉下去，另一个得拉住",
    intro:
      "月老的红线把你们绑在一起，向上爬，到鹊桥上相会。喊出来，等一等，拉一把。",
    rules: [
      "用左右键走，跳上高台，一人按住抓当锚点，搭档可沿绳攀爬。键盘支持 A、D、空格和 Shift",
      "在灯线高度或以上同高站稳，两人一起抓住 0.4 秒可结绳。再向上十二米才可重结，护绳最多保留一根，不能补抓力",
      "护绳挡一次坠落计数，两人仍回最近检查点。一起站上鹊桥半秒即可通关，无尽模式可以主动记录高度",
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
    tagline: "一个看得见地图，一个走在迷雾里",
    intro: "一个看地图指挥，一个在迷雾中前进。放心把方向交给 TA。",
    rules: [
      "引路人看全图，行者看附近",
      "点亮未走过的安全路。行者限步接灯可恢复一次照明并挡一次幽灵，每两关从五步减到四步、三步",
      "每关可画一次路线，TA 能看两秒；过关交换身份",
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
      "游乐园深处藏着一台月老留下的老虎机。投入爱心币，拉下拉杆：前两个转轮自己停，第三个由 TA 喊停——帮你凑三连，还是故意让你心碎？每次转出的命运卡，都要两个人一起完成。",
    rules: [
      "选一盏心愿灯，投入 1–3 枚爱心币。搭档亲手停中它，多拿 2–4 枚",
      "前两轮自动停，第三轮由 TA 喊停。每过约三分之一，转轮从顺转变为逆转，再提速",
      "三个💗 中大奖并获得心愿券；转出💔 要哄 TA",
      "命运卡完成了由对方确认 +1 币，耍赖 -2 币",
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
      "连续接球越多，金环越窄，后段还有风。每 15 连击出一颗星，碰到后托板加宽十秒。掉球三次结束",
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
      "按住自己半场的冰球，往后拉再松手",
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
      "传一片给对方接手。连续轮换三次可点亮底图，完成的照片留在画廊",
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
    tagline: "跟着节拍一起点，你们的心跳同步了吗",
    intro:
      "在各自的节奏里，寻找一起合拍的瞬间。坐在一起时，记得只开一台的声音。",
    rules: [
      "音符落到白线时点对应轨道或下方鼓面，长条按到尾，箭头交替接力。键盘可用 F 和 J",
      "普通爱心同轨合拍，四颗交叉星分到两人相反的轨道，按自己画面上的位置敲击",
      "双方都在拍点前后 90 毫秒内、彼此相差不超过 60 毫秒才计合拍。每次合拍加 3 分，交叉星再加 10 分，完成接力加 4 分",
    ],
    tags: ["默契", "动作"],
    duration: "3 分钟",
    net: "延迟友好",
    gradient: "#FF6FB5,#9B3CFF",
    milestone: "M4",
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
    ["talk-cards", "mind-meld", "know-me", "survival", "love-slots"].includes(
      game.id,
    )
  )
    return "聊天";
  if (["heartbeat", "couple-jump", "heart-bounce"].includes(game.id))
    return "动作";
  if (["gomoku", "couple-ludo", "hide-seek", "tide-chess"].includes(game.id))
    return "较量";
  return "合作";
}
