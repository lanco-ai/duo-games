// Silhouettes are drawn in 24 × 24 local coordinates. Every object has an
// asymmetric glint so even the round props can visibly change direction.
const props: [string, string, string?][] = [
  [
    "咖啡杯",
    "M2 6H17V13Q17 20 10 20Q2 20 2 13ZM17 8Q25 7 20 14L17 15",
    "M3 7Q10 3 16 7Q10 11 3 7M3 21H20",
  ],
  [
    "咖啡壶 水壶",
    "M6 8H17Q26 22 12 22Q3 22 5 15L1 8L6 11ZM8 5Q12 0 16 5ZM17 9Q25 4 21 15",
    "M9 3H14M9 12v5",
  ],
  ["柜台", "M2 9L16 4L22 9V21H2ZM13 4Q12 0 17 2L18 5Z", "M2 10H22M2 15H22"],
  ["挂钟 时钟 闹钟", "M12 2a10 10 0 1 0 .1 0Z", "M12 5V12L17 15"],
  [
    "鲜花 绿植 盆栽",
    "M7 14H18L16 22H9ZM12 14Q0 12 3 5Q12 5 12 14Q12 3 22 7Q21 13 12 14M12 8Q3 1 12 3Q21 1 12 8Z",
  ],
  ["椅子 座椅 长椅 沙滩椅", "M3 4H18V12H22V16H2ZM6 16V22M18 16V22", "M4 11H18"],
  [
    "面包",
    "M3 19Q-1 0 15 4Q24 5 22 18Q12 22 3 19Z",
    "M7 6L9 11M12 5L14 10M17 6L19 11",
  ],
  [
    "窗边猫 猫窝 小熊 玩具熊",
    "M4 9Q-2-1 8 4L12 5L16 4Q25-1 20 10Q25 22 12 22Q0 22 4 9Z",
    "M8 11v2M16 11v2M10 16l2 2 2-2",
  ],
  [
    "唱片 排球 救生圈 摩天轮 棒棒糖",
    "M12 2a9 9 0 1 0 .1 0ZM12 8a3 3 0 1 0 .1 0ZM12 20V23",
    "M7 5L10 8M18 17L14 14",
  ],
  ["台灯 路灯 铃铛", "M8 3H16L22 14H2ZM12 14V21M6 21H18"],
  ["雨伞 沙滩伞", "M2 12Q12-7 22 12ZM12 11V19Q12 24 7 20", "M8 11L12 4L16 11"],
  [
    "收音机 音箱 相机 放映机",
    "M2 6H22V20H2ZM5 6L13 1",
    "M9 9a4 4 0 1 0 .1 0ZM16 11H20M16 15H20",
  ],
  ["气球 冰淇淋", "M12 2a8 8 0 1 0 .1 0ZM9 18L12 23L15 18Z"],
  [
    "爆米花 汽水",
    "M3 7Q2 1 8 4Q11-1 15 4Q22 0 21 8L18 22H6Z",
    "M4 8H20M9 9L10 20M15 9L14 20",
  ],
  [
    "糖罐 香薰 漂流瓶",
    "M8 2H16V7L20 11V22H4V11L8 7Z",
    "M7 5H17M5 13H19M5 18H19",
  ],
  [
    "眼镜 太阳镜",
    "M2 8H10Q11 17 6 17Q1 16 2 8M14 8H22Q23 17 17 17Q13 16 14 8M10 10H14",
  ],
  [
    "小火车 小车",
    "M1 11L6 5H17L20 11H23V18H1Z",
    "M6 15a3 3 0 1 0 .1 0ZM17 15a3 3 0 1 0 .1 0ZM6 10H18M12 6V10",
  ],
  [
    "售票亭 帐篷 旋转木马 沙堡 灯塔",
    "M1 10L12 1L23 10H20V22H4V10Z",
    "M10 22V14H15V22M3 10H21",
  ],
  ["彩旗 路牌", "M4 22V2M4 4H21L16 9L21 14H4"],
  [
    "喷泉 海浪",
    "M1 14Q7 16 11 13Q11 5 3 8Q5 0 12 8Q20 0 21 8Q13 5 13 13L23 14Q12 29 1 14Z",
  ],
  ["帽子", "M2 15H5Q4 3 12 4Q20 4 19 15H22V19H2Z", "M6 12H18"],
  ["床铺 枕头", "M2 4V21M22 21V11H10Q4 7 3 12L3 17H22"],
  ["衣柜 入口门 窗帘", "M3 2H21V22H3Z", "M12 3V21M9 11V13M15 11V13"],
  ["睡衣 背包", "M8 2Q12 8 16 2L23 7L19 13L17 10V22H7V10L5 13L1 7Z"],
  ["小船", "M1 15H23L18 21H7ZM11 2V13H3ZM14 5L21 13H14Z"],
  ["鱼 软糖", "M1 7L7 10Q15 0 23 12Q15 24 7 14L1 17Z", "M17 10v2"],
  ["海星", "M12 1L15 8L23 9L17 15L19 22L12 18L4 22L7 15L1 9L9 8Z"],
  [
    "椰子树",
    "M8 22L12 9Q5 8 2 14Q0 4 10 6Q9 1 5 1Q16-1 14 6Q23 2 23 13L15 9L13 22Z",
  ],
  ["海鸥", "M1 6L12 10L23 6L12 17Z"],
  [
    "螃蟹",
    "M4 12Q12 5 20 12Q20 23 12 22Q4 23 4 12M4 14L1 5L5 7L7 3L7 10M18 11L17 3L21 7L23 5L20 15",
    "M9 12V14M15 12V14",
  ],
  [
    "贝壳",
    "M9 21Q-7 8 7 5Q12-1 17 5Q31 8 15 21Z",
    "M6 8L11 20M12 6V20M18 8L13 20",
  ],
  ["冲浪板 镜子 拖鞋", "M4 22Q-1 8 21 2Q22 19 4 22Z", "M6 19L18 6"],
  [
    "梳子 野餐篮",
    "M2 9H22L19 21H5ZM6 9Q11-5 18 9",
    "M8 11V18M12 11V18M16 11V18",
  ],
  [
    "菜单 便签 书本 手账 电影票 银幕 海报 纪念照 相框",
    "M3 3H21V21H3Z",
    "M6 7H18M6 12H13M6 16H16",
  ],
];
const paths = new Map(
  props.flatMap((r) => r[0].split(" ").map((n) => [n, r] as const)),
);
export function Prop({ o, i }: { o: any; i: number }) {
  const [, d, detail] = paths.get(o.name) ?? props[0],
    scale = (o.size / 18) * (o.count > 1 ? 0.72 : 1);
  const color =
    o.color === "#284ddf"
      ? o.color
      : ["#faad4b", "#56c7b5", "#f67561", "#ffda78", "#81c969", "#c790ce"][
          o.id % 6
        ];
  const x = o.x + (o.count === 1 ? 0 : (i - 1) * o.size * 0.68),
    y = o.y + (o.count === 1 ? 0 : i % 2 ? -2 : 1);
  return (
    <g
      transform={
        "translate(" +
        x +
        " " +
        y +
        ") scale(" +
        scale * o.direction +
        " " +
        scale +
        ") translate(-12 -12)"
      }
      stroke="#532e37"
      stroke-width="1.75"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <ellipse
        cx="12"
        cy="22"
        rx="10"
        ry="2.2"
        fill="#48282744"
        stroke="none"
      />
      <path d={d} fill={color} fill-rule="evenodd" />
      {detail && <path d={detail} fill="#fff6d3" />}
      <path d="M6 6L9 4" stroke="white" stroke-width="2.8" />
      <circle cx="19" cy="17" r="2.5" fill="#ffefba" />
    </g>
  );
}
