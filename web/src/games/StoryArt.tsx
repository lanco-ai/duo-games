import { memo } from "preact/compat";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { TripTable } from "../../../shared/mini/games/coop2";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const outline = "#403348",
  rose = "#ef785c",
  sun = "#ffce5c",
  water = "#76d9dc",
  milk = "#fff3d1",
  leaf = "#56b47a";
function Flower({
  x,
  y,
  n = 1,
  color,
}: {
  x: number;
  y: number;
  n?: number;
  color: string;
}) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + n + ")"}>
      {seq(6).map((i) => (
        <circle
          cy="-6"
          r="5"
          transform={"rotate(" + 60 * i + ")"}
          fill={color}
        />
      ))}
      <circle r="4.5" fill={sun} />
    </g>
  );
}
function Shot({
  scene,
  meter: m,
}: {
  scene: (ChatTable | TripTable)["kind"];
  meter: number;
}) {
  switch (scene) {
    case "dateveto":
      return (
        <>
          <rect width="320" height="88" fill="#a5d9dc" />
          <path d="M0 61 80 24 165 55 238 15 320 45V88H0Z" fill="#87c277" />
          <path
            d="M0 27 105 88M162 88 320 13M0 72 133 42 320 70"
            stroke="#ffedc0"
            stroke-width="10"
            fill="none"
          />
          <path
            d="M41 61Q91 26 163 44T283 40"
            stroke="#79546a"
            stroke-dasharray="7 5"
            stroke-width="3"
            fill="none"
          />
          {[47, 146, 268].map((x, i) => (
            <g transform={"translate(" + x + " " + (i === 1 ? 24 : 37) + ")"}>
              <path
                d="M0 24Q-21 4-17-8A18 18 0 0 1 17-8Q23 4 0 24"
                fill={i === m % 3 ? "#d53e52" : "#35798e"}
                stroke={outline}
                stroke-width="2"
              />
              <circle cy="-4" r="8" fill={milk} />
            </g>
          ))}
        </>
      );
    case "packing":
      return (
        <>
          <rect width="320" height="88" fill="#9ed9ea" />
          <circle cx="271" cy="37" r="24" fill="#ffe59d" />
          <path d="M0 60 80 18 137 63 239 24 320 67V88H0Z" fill="#47788e" />
          <path d="M0 64Q109 37 190 68T320 49V88H0Z" fill="#7da86e" />
          <g stroke={outline} stroke-width="3">
            <rect x="137" y="8" width="45" height="20" rx="7" fill="none" />
            <rect
              x="89"
              y="18"
              width="142"
              height="61"
              rx="10"
              fill="#e88b49"
            />
            <path d="M90 44H230M117 19V78M203 19V78" />
            <rect x="151" y="37" width="19" height="15" rx="4" fill="#ffd76c" />
          </g>
          {seq(3).map((i) => (
            <circle
              cx={130 + i * 29}
              cy="61"
              r="8"
              fill={m / 4 > i ? "#8bffc7" : "#ffd9a0"}
              stroke="#744236"
              stroke-width="2"
            />
          ))}
        </>
      );
  }
}
export const Backdrop = memo(function Backdrop(
  props: Parameters<typeof Shot>[0],
) {
  return (
    <svg viewBox="0 0 320 88" class="se-art" aria-hidden="true">
      <Shot {...props} />
    </svg>
  );
});

const shapes: Record<string, [string, string, string?]> = {
  猫: [
    sun,
    "M4 20 3 6 12 10Q16 8 20 10L29 6 28 20Q27 28 16 28Q5 28 4 20Z",
    "M10 16v2m12-2v2m-9 2 3 2 3-2m-13 3h5m10 0h5",
  ],
  大象: [
    "#a1b6da",
    "M13 10Q2-2 2 14Q2 28 10 22L13 26Q15 32 22 28L20 24Q18 26 18 22Q29 28 30 14Q29-1 19 10Z",
    "M11 14v2M21 14v2M14 19h4m-3 4h2",
  ],
  西瓜: [
    rose,
    "M2 12H30A14 14 0 0 1 2 12Z",
    "M10 16l1 1m4-1 1 2m5-2v1M6 20Q16 29 26 20",
  ],
  自行车: [
    water,
    "M2 22a6 6 0 1 1 12 0a6 6 0 1 1-12 0M19 22a6 6 0 1 1 12 0a6 6 0 1 1-12 0",
    "M8 22 14 12H22L16 22H8M16 22 11 9H8M19 6H21L25 22",
  ],
  手机: [
    water,
    "M10 2H22Q25 2 25 6V26Q25 30 22 30H10Q7 30 7 26V6Q7 2 10 2Z",
    "M12 5h8M14 26h4M11 16l8-7m-5 10 6-5",
  ],
  月亮: [
    sun,
    "M21 3A14 14 0 1 0 29 22Q8 23 21 3Z",
    "M10 14v2m-1 4q3 3 5 0M26 8v7m-3-3h6",
  ],
  披萨: [
    sun,
    "M3 8Q16-2 29 8L16 30Z",
    "M6 11Q16 5 26 11M13 13h2v2h-2zM18 20h1M21 11v2",
  ],
  吉他: [
    "#d8875a",
    "M3 24Q1 17 9 16Q11 9 16 13L25 3 30 7 19 17Q22 22 16 23Q13 33 3 24Z",
    "M11 18a3 3 0 1 1-1 0M15 17 26 6",
  ],
  雨伞: [
    rose,
    "M2 17A14 14 0 0 1 30 17Q24 13 21 17Q16 12 11 17Q8 13 2 17Z",
    "M16 16V26Q17 32 21 26M11 16Q9 8 16 4Q23 9 21 16",
  ],
  小熊: [
    "#d79667",
    "M5 14Q-1 1 12 7H20Q33 1 27 14Q34 29 16 29Q-2 29 5 14Z",
    "M10 15v1m12-1v1m-8 4 2 2 2-2m-5 4h6",
  ],
  火箭: [
    milk,
    "M6 20Q13 3 29 3Q30 17 12 26ZM7 20 2 18 10 11 14 11M12 26 14 30 21 23V20",
    "M15 12a3 3 0 1 1 6 1a3 3 0 1 1-6-1M2 29l5-5M2 25l2-2M7 30l2-2",
  ],
  仙人掌: [
    leaf,
    "M11 30V19Q2 20 2 12V8Q5 5 8 8V12Q8 15 12 14V6Q17-1 21 6V18Q25 20 25 15V11Q29 8 30 11V17Q31 24 21 23V30Z",
    "M16 8V22",
  ],
  鱼: [
    water,
    "M1 16Q12 1 23 13L30 8V24L23 19Q12 30 1 16Z",
    "M7 14v1M13 10Q18 16 13 22M18 16h2",
  ],
  闹钟: [
    rose,
    "M4 18a12 12 0 1 1 24 0a12 12 0 1 1-24 0M3 11Q0 0 12 4ZM20 4Q32 0 29 11Z",
    "M16 10v8l6 3M7 27l-2 3M25 27l2 3",
  ],
  冰淇淋: [
    "#ffa9b8",
    "M6 17Q1 15 6 10Q7 2 16 2Q25 2 26 10Q32 16 24 17L16 31Z",
    "M6 17H24M12 20l6 6M19 20l-4 4",
  ],
  书: [
    sun,
    "M2 6Q9 4 16 9Q23 4 30 6V26Q21 25 16 28Q10 25 2 26Z",
    "M16 9V27M5 11l6 2m-6 3 6 2m10-5 6-2m-6 7 6-2",
  ],
  游乐园: [
    sun,
    "M4 14a12 12 0 1 1 24 0a12 12 0 1 1-24 0",
    "M16 2V15M16 14 5 10M16 14 27 10M8 30 16 14 24 30M5 30H27M4 19H8M24 19H28",
  ],
  火锅: [
    rose,
    "M4 14H28L24 26H8ZM1 14H31",
    "M11 9Q7 5 11 2M17 9Q13 6 17 3M23 9Q19 6 23 3M10 28H22",
  ],
  电影: [
    "#9b9ed7",
    "M3 12H29V28H3ZM3 12 1 7 26 2 28 8Z",
    "M8 6l4 4m4-6 4 4M13 16v8l8-4Z",
  ],
  海边散步: [
    water,
    "M2 19Q10 10 17 18T30 17V28H2Z M5 8a5 5 0 1 1 10 0a5 5 0 1 1-10 0",
    "M5 22q6-4 12 0t11 0",
  ],
  保龄球: [
    "#a188cf",
    "M4 16a12 12 0 1 1 24 0a12 12 0 1 1-24 0",
    "M10 10v1m6-2v1m-3 5v1",
  ],
  看展: [water, "M2 5H30V27H2Z", "M5 22 11 14 17 20 22 11 28 23H5M11 9h1"],
  公园野餐: [
    "#f6be7d",
    "M2 12H30L25 27H7Z",
    "M9 12Q16-7 23 12M6 17H26M7 22H25M12 13V27M20 13V27",
  ],
  "唱 K": [
    "#ad95d8",
    "M14 8Q21-3 29 8Q35 18 21 21L8 30 2 25 11 13Z",
    "M12 13 21 21M18 6 27 15M7 25l4-4",
  ],
  在家做饭: [
    sun,
    "M3 17Q14 13 19 11L25 21 13 28 5 26ZM19 12 28 3 30 6 22 15Z",
    "M9 20h7M13 17v6",
  ],
  逛夜市: [
    rose,
    "M4 13H28V29H4ZM2 13 6 3H26L30 13Q28 18 23 14Q20 18 16 14Q12 18 9 14Q5 18 2 13Z",
    "M10 28V20H17V28M21 20h3v3h-3ZM11 4 9 14M20 4l3 10",
  ],
  泡温泉: [
    water,
    "M2 21Q16 14 30 21Q28 30 16 29Q4 30 2 21Z",
    "M8 14Q3 10 9 5M16 13Q10 7 17 2M23 14Q18 10 23 5M9 22H23",
  ],
  宅家打游戏: [
    "#a0d4ff",
    "M3 13Q6 5 13 9H19Q27 5 29 14L31 25Q30 31 22 22H10Q1 31 1 25Z",
    "M7 15h6m-3-3v6m11-3h1m3 2h1",
  ],
  看星星: [
    sun,
    "M16 2 21 11 31 13 23 21 25 30 16 25 7 30 9 21 1 13 11 11Z",
    "M11 15v2m10-2v2m-7 3h4",
  ],
  探店甜品: [
    "#f8a4aa",
    "M4 12H28V28H4ZM4 12 23 5 28 12Z",
    "M4 17Q8 20 12 17Q16 21 20 17Q24 20 28 17M4 23H28M21 4v2",
  ],
  攀岩: [
    "#95bf91",
    "M1 27 12 4 18 14 23 8 31 27Z",
    "M8 12 12 15 15 10M16 26 19 21 22 24 25 19",
  ],
  手作课: [
    "#ffa980",
    "M16 3Q0 6 2 20Q4 31 17 28L14 23Q15 19 23 20Q33 18 28 9Q24 2 16 3Z",
    "M9 12h1m5-4h1m6 3h1m-15 8h1",
  ],
  露营: [sun, "M2 26 14 4H19L30 26Z", "M17 5 22 26M7 26 14 12 16 26"],
  相机: [
    water,
    "M2 9H10L13 5H21L24 9H30V27H2Z",
    "M10 18a6 6 0 1 1 12 0a6 6 0 1 1-12 0M25 12h2",
  ],
  泳衣: [
    rose,
    "M8 3H11Q16 16 21 3H24L27 13 22 17 26 24Q19 22 18 29H14Q10 23 6 24L10 17 5 13Z",
    "M11 18H21",
  ],
  防晒: [
    sun,
    "M8 3H24L21 25V29H11V25Z",
    "M11 25H21M13 14a3 3 0 1 1 6 0a3 3 0 1 1-6 0",
  ],
  抱枕: [
    "#f3a1c4",
    "M4 3Q16 7 28 3Q25 16 28 29Q16 25 4 29Q7 16 4 3Z",
    "M10 14q3-4 6 0q4-4 6 0l-6 7Z",
  ],
  桌游: [
    milk,
    "M6 4H26Q29 4 29 8V24Q29 28 26 28H6Q3 28 3 25V7Q3 4 6 4Z",
    "M9 9h1m12 0h1m-8 7h2m-8 7h1m12 0h1",
  ],
  登山鞋: [
    "#d4996a",
    "M4 5H16V13L28 18V26H4Z",
    "M5 22H28M12 9h5m-5 5h6M5 28H28",
  ],
  零食: [
    "#bc7f53",
    "M12 2 28 7 20 30 4 25Z",
    "M7 16 22 21M12 9l13 5M19 5l-7 22",
  ],
  充电宝: [leaf, "M8 5H24V29H8ZM13 2H19V5H13Z", "M16 10 12 18H20L16 24"],
  外套: [
    "#6cb2e6",
    "M11 4 16 8 21 4 28 9 31 22 25 24 22 16V29H10V16L7 24 1 22 4 9Z",
    "M16 8V29M8 6 16 15 24 6",
  ],
  耳机: [
    "#a6a2e8",
    "M3 15Q4 1 16 2Q28 1 29 15V25H22V14H26Q24 5 16 6Q8 5 6 14H10V25H3Z",
    "M6 15V24M26 15V24",
  ],
  红酒: [
    "#c94663",
    "M9 9H23Q27 22 16 22Q5 22 9 9Z",
    "M16 23V29M10 29H22M9 4H23M9 4V9M23 4V9",
  ],
  气球: [rose, "M16 2A9 10 0 1 1 15.9 2Z", "M16 22Q22 26 14 30M12 10l2-3"],
};
const lookup: Record<string, string> = {
  骑车兜风: "自行车",
  动物园: "小熊",
  书店: "书",
  小说: "书",
  遮阳伞: "雨伞",
};
export const Token = memo(function Token({ name }: { name: string }) {
  const label = name.slice(name.indexOf(" ") + 1);
  const [fill, body, marks] =
    shapes[lookup[label] ?? label] ?? shapes["看星星"];
  return (
    <svg
      class="se-token"
      viewBox="0 0 32 32"
      aria-hidden="true"
      stroke={outline}
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.8"
    >
      <path d={body} fill={fill} />
      <path d={marks} fill="none" />
    </svg>
  );
});
export const Postcard = memo(function Postcard({ sky = 0 }: { sky: number }) {
  const night = sky % 2 === 1,
    key = "spHorizon" + sky,
    ink = night ? "#293455" : "#72464b";
  const palette = [
    ["#79d5ec", "#ffde8e", "#d9925d", "#ae5653"],
    ["#251e4e", "#b894cb", "#615393", "#3b3762"],
    ["#6cbbcf", "#fff1c3", "#7fa4a0", "#346779"],
    ["#282945", "#e1789d", "#9b5680", "#663156"],
  ][sky % 4];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 119"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={key} x2="0" y2="1">
          <stop stop-color={palette[0]} />
          <stop offset=".8" stop-color={palette[1]} />
        </linearGradient>
      </defs>
      <rect width="160" height="119" fill={"url(#" + key + ")"} />
      {night ? (
        <>
          <path fill="#ffe7ab" d="M77 13a23 23 0 1 0 26 25A23 23 0 0 1 77 13" />
          {seq(15).map((i) => (
            <path
              transform={
                "translate(" +
                (6 + ((i * 31) % 146)) +
                " " +
                (8 + ((i * 17) % 53)) +
                ") scale(" +
                (i % 2 ? 0.6 : 1) +
                ")"
              }
              fill="#fff8d6"
              d="M0 -4Q1 0 4 0Q0 1 0 4Q-1 0 -4 0Q0 -1 0 -4"
            />
          ))}
        </>
      ) : (
        <>
          <circle cx="80" cy="35" r="29" fill="#fff2a6" opacity=".46" />
          <circle cx="80" cy="35" r="22" fill="#fff3ba" />
          <path
            d="M10 37Q12 30 19 32Q24 14 38 29Q45 27 48 37M99 48Q100 42 109 43Q114 29 124 40Q135 36 138 48"
            fill="#fffbde"
          />
          <path
            d="M119 21l5 3l4-4M132 15l4 3l3 -4"
            stroke={ink}
            fill="none"
            stroke-width="1.6"
          />
        </>
      )}
      <path
        d="M0 75Q6 62 31 51L50 62L76 53L114 68L143 44L165 59V82H0"
        fill={palette[2]}
      />
      <path
        d="M0 58Q27 64 45 74Q66 80 92 70Q126 53 160 63V119H0Z"
        fill={palette[3]}
      />
      <path
        d="M55 119L104 119Q47 103 101 91Q147 78 72 76Q126 84 83 90Q17 105 55 119Z"
        fill={palette[1]}
      />
      {[9, 18, 30, 119, 148, 155].map((x, i) => (
        <g
          transform={
            "translate(" +
            x +
            " " +
            (69 + ((i * 5) % 15)) +
            ") scale(" +
            (i % 2 ? 0.92 : 0.6) +
            ")"
          }
        >
          <path d="M0 -23L13 5H8L17 19H-17L-8 5H-13Z" fill={ink} />
          <path d="M0 15v13" stroke={ink} stroke-width="4" />
        </g>
      ))}
      <path d="M14 119L35 86L54 119ZM108 116L127 88L146 116Z" fill={ink} />
      <path fill="#ffbf76" d="M26 117l8 -18l7 18M119 114l8 -16l8 16" />
    </svg>
  );
});

export const roseColors = ["#ef706b", "#ffca5d", "#b89de4"];
export function Bouquet({
  colors,
  current,
  petals,
}: {
  colors: number[];
  current: number;
  petals: number[];
}) {
  return (
    <svg viewBox="0 0 300 132" class="se-art" aria-hidden="true">
      <defs>
        <linearGradient id="paperLeaf" x2="0" y2="1">
          <stop stop-color="#f8edc8" />
          <stop offset="1" stop-color="#f3b1a5" />
        </linearGradient>
      </defs>
      <rect width="300" height="132" fill="url(#paperLeaf)" />
      {seq(6).map((i) => (
        <g
          transform={"translate(" + (35 + 46 * i) + " 0)"}
          opacity={i <= colors.length ? 1 : 0.55}
        >
          <path
            d="M-14 106Q-33 62 -19 55L-3 93L11 65L23 83L14 106"
            fill="#498d72"
          />
          <path d="M0 92V43" stroke="#325f54" stroke-width="3" />
          {i <= colors.length ? (
            <>
              <Flower
                x={0}
                y={40}
                n={1.35 + (petals[i] ?? 3) * 0.22}
                color={roseColors[colors[i] ?? current] ?? "#f27b87"}
              />
              <circle cy="40" r="7" fill="#fff2be" />
              <circle cy="40" r="4" fill="#ad5a3d" />
            </>
          ) : (
            <path d="M0 52Q-21 47 -5 25Q21 38 0 52" fill="#d18186" />
          )}
          <path
            d="M-18 83H18L13 117H-12Z"
            fill={i === colors.length ? "#336d68" : "#bc5950"}
            stroke="#733c38"
            stroke-width="1.8"
          />
          <rect
            x="-21"
            y="79"
            rx="3"
            width="42"
            height="10"
            fill="#ec9861"
            stroke="#743839"
            stroke-width="1.8"
          />
          <text
            y="109"
            text-anchor="middle"
            fill="#fff8d5"
            font-size="14"
            font-weight="bold"
          >
            {i + 1}
          </text>
        </g>
      ))}
      <path d="M0 121H300" stroke="#945349" stroke-width="9" />
    </svg>
  );
}

export function TrainMap({ stop }: { stop: number }) {
  const n = (stop - 1) % 10;
  const x = (i: number) => (i < 5 ? 28 + 58 * i : 260 - (i - 5) * 58),
    y = (i: number) => (i < 5 ? 39 : 103);
  const theme = Math.min(2, Math.floor((stop - 1) / 10));
  return (
    <svg
      class="se-art"
      viewBox="0 0 320 140"
      aria-label={["青山线", "落日线", "星夜线"][theme]}
    >
      <rect
        width="320"
        height="140"
        fill={["#99dde2", "#fab48e", "#545680"][theme]}
      />
      <circle cx="278" cy="18" r="14" fill="#fff1be" />
      <path
        fill={["#67b08b", "#bf6f60", "#46426e"][theme]}
        d="M0 58L49 9L84 39L166 4L207 43L243 24L320 52V140H0Z"
      />
      <path
        d="M0 105Q86 38 136 67T320 45V140H0Z"
        fill={["#458878", "#8d515b", "#2d3a58"][theme]}
      />
      {seq(7).map((i) => (
        <g
          transform={
            "translate(" + (24 + i * 40) + " " + (79 - (i % 2) * 8) + ")"
          }
        >
          <path d="M0 0V12H16V0L8 -9Z" fill={milk} />
          <path
            d="M-3 1L8 -10L19 1"
            stroke="#ab4951"
            stroke-width="4"
            fill="none"
          />
          <rect x="5" y="3" width="5" height="8" fill="#92644e" />
        </g>
      ))}
      <path
        d="M5 39H260A32 32 0 0 1 260 103H4"
        stroke="#343b47"
        stroke-width="11"
        fill="none"
      />
      <path
        d="M5 39H260A32 32 0 0 1 260 103H4"
        stroke="#ffe9b8"
        stroke-width="7"
        stroke-dasharray="3 4"
        fill="none"
      />
      {seq(10).map((i) => (
        <g transform={"translate(" + x(i) + " " + y(i) + ")"}>
          <circle
            r="13"
            fill={i < n ? "#ffe28a" : i % 5 === 4 ? "#fdb28c" : "#fffdef"}
            stroke="#373a46"
            stroke-width="2"
          />
          <text
            text-anchor="middle"
            y="5"
            font-weight="bold"
            font-size="13"
            fill="#363646"
          >
            {theme * 10 + i + 1}
          </text>
        </g>
      ))}
      <g
        transform={
          "translate(" +
          x(n) +
          " " +
          y(n) +
          ") scale(" +
          (n < 5 ? 1 : -1) +
          " 1)"
        }
        stroke="#582b34"
        stroke-width="2"
      >
        <path
          d="M-24 -35H0V-21H7V-30H15V-21H19Q23 -17 21 -8H-23Z"
          fill={rose}
        />
        <path d="M-26 -36H3" stroke-width="4" stroke-linecap="round" />
        <rect x="-20" y="-31" width="14" height="12" rx="2" fill="#b7edff" />
        {[-15, -2, 12].map((a) => (
          <circle cx={a} cy="-8" r="5" fill="#ffd471" />
        ))}
      </g>
    </svg>
  );
}

export function CoralSea({
  first,
  last,
  reefs,
  value,
  found,
}: {
  first: number;
  last: number;
  reefs: number[];
  value: number;
  found: number;
}) {
  const x = (n: number) =>
    last === first ? 160 : 25 + (270 * (n - first)) / (last - first);
  return (
    <svg
      viewBox="0 0 320 165"
      class="se-art"
      aria-label={"已收集 " + found + " 颗珍珠"}
    >
      <defs>
        <linearGradient id="reefSea" x2="0" y2="1">
          <stop stop-color="#84dfdb" />
          <stop offset=".27" stop-color="#2694b0" />
          <stop offset="1" stop-color="#183d67" />
        </linearGradient>
        <radialGradient id="reefPearl" cx=".25" cy=".25" r=".78">
          <stop stop-color="white" />
          <stop offset=".45" stop-color="#e4fcff" />
          <stop offset="1" stop-color="#c9a9ef" />
        </radialGradient>
      </defs>
      <rect x="-240" width="800" height="165" fill="url(#reefSea)" />
      {seq(7).map((i) => (
        <path
          d={"M" + i * 55 + " 0l-60 136h33l43 -136"}
          opacity=".09"
          fill="white"
        />
      ))}
      {seq(16).map((i) => (
        <circle
          cx={8 + ((i * 157) % 301)}
          cy={17 + ((i * 73) % 96)}
          r={2 + (i % 3)}
          stroke="white"
          opacity=".35"
          fill="none"
        />
      ))}
      <path
        d="M-240 138Q-180 133 -100 139T0 138Q60 122 116 136T220 132T320 142Q390 126 480 136T560 142V165H-240Z"
        fill="#dcac78"
      />
      {[15, 304, 40, 272].map((x, i) => (
        <path
          transform={
            "translate(" + x + " 142) scale(" + (i < 2 ? 1 : 0.61) + ")"
          }
          stroke-linecap="round"
          fill="none"
          stroke-width="7"
          stroke={i < 2 ? rose : leaf}
          d="M0 0V-38M0 -14Q13 -15 10 -27M0 -25Q-10 -25 -9 -43"
        />
      ))}
      {reefs.map((n) => (
        <g transform={"translate(" + x(n) + " 104)"}>
          <path
            d="M-5 32Q-34 23 -22 11Q-25 -6 -9 -5Q0 -20 9 -5Q24 -5 22 12Q30 23 5 32Z"
            fill="#f794ad"
            stroke="#632e55"
            stroke-width="2"
          />
          <circle
            r="18"
            fill="url(#reefPearl)"
            stroke="#ad7cb9"
            stroke-width="2"
          />
          <text text-anchor="middle" y="5" font-size="15" fill="#373260">
            {n}
          </text>
        </g>
      ))}
      <g
        style={{
          transform: "translate(" + x(value) + "px,39px)",
          transition: "transform .2s ease-out",
        }}
      >
        <path
          d="M0 17V44"
          stroke="#ffde97"
          stroke-dasharray="4 4"
          stroke-width="3"
        />
        <path d="M-15 0L-24 -7V9Z" fill="#db7140" />
        <path d="M0 -11V-21H9" stroke="#543f55" stroke-width="6" fill="none" />
        <rect
          x="-20"
          y="-15"
          width="42"
          height="31"
          rx="15"
          fill={sun}
          stroke="#7e4033"
          stroke-width="2"
        />
        <circle
          cx="1"
          cy="0"
          r="12"
          fill="#fefbf0"
          stroke="#70483d"
          stroke-width="2"
        />
        <text x="1" text-anchor="middle" y="4" font-size="12" fill="#542e55">
          {value}
        </text>
      </g>
    </svg>
  );
}

export function Castle({ page }: { page: number }) {
  const night = page >= 4,
    color = ["#c84963", "#e98539", "#8688d9", "#cb738a"][Math.floor(page / 2)];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 138 185"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sa-fable" x2="0" y2="1">
          <stop stop-color={night ? "#292755" : "#6fc9dc"} />
          <stop offset=".8" stop-color={night ? "#d599a5" : "#ffe9ac"} />
        </linearGradient>
      </defs>
      <rect width="138" height="185" fill="url(#sa-fable)" />
      <circle cx="98" cy="41" r="22" fill="#ffeba8" />
      <path
        fill="#f8efe5"
        opacity=".86"
        d="M4 62Q8 53 15 55Q22 38 36 55Q44 55 48 62ZM72 67Q75 57 85 60Q97 38 111 58Q129 50 139 67Z"
      />
      <path fill="#477b81" d="M0 109L45 62L62 94L101 81L138 115V185H0Z" />
      <path fill="#2e5864" d="M0 157Q12 100 65 111Q108 93 138 129V185H0Z" />
      <g stroke="#5a3f54" stroke-width="1.6" stroke-linejoin="round">
        {[0, 1, 2].map((i) => (
          <g
            transform={
              "translate(" + (38 + 29 * i) + " " + (i === 1 ? 41 : 74) + ")"
            }
          >
            <path
              fill="#fff1c2"
              d={"M-13 16H13V" + (132 - (i === 1 ? 41 : 74)) + "H-13Z"}
            />
            <path fill={color} d="M-19 19L0 -16L19 19Z" />
            <path
              fill={night ? "#ffda7d" : "#755567"}
              d="M-4 41V32Q0 22 4 32V41Z"
            />
            <path d="M0 -14V-33" strokeWidth="2" />
            <path fill="#e77b59" d="M0 -33L14 -29L0 -25Z" />
          </g>
        ))}
        <path
          fill="#f6c692"
          d="M35 135V114H42V118H49V114H56V118H63V114H70V118H77V114H84V118H91V114H98V135Z"
        />
        <path fill="#654256" d="M60 135V127Q66 117 73 127V135Z" />
      </g>
      <path fill="#5d936e" d="M0 153Q64 118 138 149V188H0Z" />
      <path
        d="M60 134Q89 139 52 153T16 185H55Q34 164 75 155T72 134"
        fill="#fff1bc"
      />
      {seq(page + 1).map((i) => (
        <Flower
          x={83 + ((i * 17) % 40)}
          y={150 + ((i * 11) % 31)}
          color={i % 2 ? rose : milk}
          n={0.5}
        />
      ))}
    </svg>
  );
}

export function Theatre({
  show,
  tries,
  playing,
}: {
  show: number;
  tries: number;
  playing: boolean;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 340 203" class="sa-venue">
      <defs>
        <linearGradient id="velvet">
          <stop stop-color="#671537" />
          <stop offset=".23" stop-color="#f46a60" />
          <stop offset=".48" stop-color="#8f1a3b" />
          <stop offset=".62" stop-color="#ca2844" />
          <stop offset=".9" stop-color="#73132b" />
          <stop offset="1" stop-color="#f84b52" />
        </linearGradient>
        <linearGradient id="spotlight" x2="0" y2="1">
          <stop stop-color="#fffde9" stop-opacity=".94" />
          <stop offset=".4" stop-color="#ffe692" stop-opacity=".4" />
          <stop offset="1" stop-color="#fff4d9" stop-opacity=".07" />
        </linearGradient>
        <radialGradient id="bigScreen">
          <stop stop-color="#fffefa" />
          <stop offset="1" stop-color="#ffd99a" />
        </radialGradient>
        <linearGradient id="cinema-seat" x2="0" y2="1">
          <stop stop-color="#d94f64" />
          <stop offset=".18" stop-color="#b93b50" />
          <stop offset="1" stop-color="#62163c" />
        </linearGradient>
      </defs>
      <rect width="340" height="203" fill="#341930" />
      <rect
        x="24"
        y="41"
        width="292"
        height="110"
        rx="7"
        fill="url(#bigScreen)"
        stroke="#d1964f"
        stroke-width="5"
      />
      <path
        d="M30 51H310M30 141H310"
        stroke="#a76c46"
        opacity=".55"
        stroke-width="1.5"
      />
      {[0, 1].map((n) => (
        <g transform={n ? "translate(340 0) scale(-1 1)" : ""}>
          <path
            d="M0 3H77Q69 68 24 101Q50 141 37 161H0Z"
            fill="url(#velvet)"
            stroke="#86263c"
            stroke-width="2"
          />
          <path
            d="M9 30Q34 63 9 99M51 29Q48 69 16 102Q29 121 22 159"
            fill="none"
            stroke="#ff9b71"
            opacity=".7"
            stroke-width="2"
          />
          <path
            d="M68 28Q65 75 21 101Q45 130 36 160M0 101L24 98"
            stroke="#fac26f"
            fill="none"
            stroke-width="5"
          />
          <path d="M22 100L31 124" stroke="#ffdf8b" stroke-width="2" />
          <circle cx="31" cy="124" r="4" fill="#ffcf66" />
        </g>
      ))}
      {seq(5).map((i) => (
        <path
          d="M-7 0H75V12Q34 65 -7 12Z"
          fill="url(#velvet)"
          stroke="#faab5b"
          stroke-width="2"
          transform={"translate(" + 68 * i + " -3)"}
        />
      ))}
      <rect width="340" height="21" fill="#481b34" />
      {seq(19).map((i) => (
        <circle
          cx={8 + i * 18}
          cy="10"
          r="3.3"
          fill={i % 3 === 0 ? "#ffae52" : "#fff7b0"}
        />
      ))}
      <path
        d="M73 0H268L255 35H86Z"
        fill="#421e39"
        stroke="#ebb55c"
        stroke-width="2"
      />
      <text
        x="170"
        y="22"
        fill="#ffedb2"
        font-size="15"
        font-weight="bold"
        text-anchor="middle"
      >
        第 {show} 场　·　剩 {tries} 次
      </text>
      <path d="M0 153H340V166H0Z" fill="#bc6c54" />
      <path d="M0 156H340" stroke="#ffd88d" stroke-width="2" />
      {[0, 1].map((row) =>
        seq(10).map((i) => (
          <g
            transform={
              "translate(" + (36 * i - 14 * row) + " " + (183 + 21 * row) + ")"
            }
          >
            <rect
              x="1"
              y="-18"
              width="33"
              height="32"
              rx="10"
              fill="url(#cinema-seat)"
              stroke="#591938"
              stroke-width="2"
            />
            <path
              d="M6 -9Q10 -15 22 -14"
              stroke="#f48379"
              fill="none"
              stroke-width="1.9"
            />
          </g>
        )),
      )}
      <g opacity={playing ? 1 : 0.74}>
        <path d="M159 164L40 55H306L177 164Z" fill="url(#spotlight)" />
        <path d="M162 162L80 56H140L168 162Z" fill="#fffce1" opacity=".36" />
        {seq(14).map((i) => (
          <circle
            cx={120 + ((i * 71) % 97)}
            cy={66 + ((i * 23) % 58)}
            r={(i % 2) + 1}
            fill="white"
            opacity=".7"
          />
        ))}
      </g>
      <g fill="#332039" stroke="#8b5263" stroke-width="2">
        <rect x="156" y="164" width="28" height="15" rx="4" fill="#ffd690" />
        <path d="M137 206V186Q137 176 147 176H193Q202 176 202 184V206" />
        <rect x="127" y="192" width="86" height="17" rx="5" />
        <path
          d="M146 185H164M175 185H193"
          stroke="#f08c74"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>
    </svg>
  );
}

// Coordinates match the grid tracks, not the identities of the hidden objects.
// Keep the same diagram on both seats until a public elimination has occurred.
export function Evidence({
  count,
  sector,
  red,
  chain,
  dim,
}: {
  count: number;
  sector: number;
  red: (i: number) => boolean;
  chain: number[];
  dim: number[];
}) {
  const h = (count / 4) * 100;
  const key = (i: number) => (sector < 0 ? i % 4 < 2 : red(i));
  const path = (side: boolean) => {
    const ids = seq(count).filter((i) => key(i) === side && !dim.includes(i));
    const pin = (i: number) => 50 + 100 * (i % 4);
    let d = "";
    for (let k = 1; k < ids.length; k++) {
      const a = ids[k - 1],
        b = ids[k],
        x = pin(a),
        y = Math.floor(a / 4) * 100 + 10,
        xx = pin(b),
        yy = Math.floor(b / 4) * 100 + 10;
      d += "M" + x + " " + y;
      if (y === yy)
        d += "Q" + (x + xx) / 2 + " " + (y + 16) + " " + xx + " " + yy;
      else
        d +=
          "L" +
          (x + (xx >= x ? 45 : -45)) +
          " " +
          (y + 10) +
          "L" +
          (xx + (xx > x ? -45 : 45)) +
          " " +
          (yy - 12) +
          "L" +
          xx +
          " " +
          yy;
    }
    return d;
  };
  return (
    <svg
      aria-hidden="true"
      class="sa-cord"
      viewBox={"0 0 400 " + h}
      preserveAspectRatio="none"
    >
      {sector === 0 && (
        <path
          stroke="#ffe6ba"
          stroke-width="4"
          stroke-dasharray="7 6"
          d={"M200 0V" + h}
        />
      )}
      {sector === 1 && (
        <path
          stroke="#fff2ca"
          stroke-width="4"
          stroke-dasharray="6 5"
          d={"M0 " + h / 2 + "H400"}
        />
      )}
      {[true, false].map((side) => (
        <g stroke-linecap="round" fill="none" stroke-linejoin="round">
          <path d={path(side)} stroke="#63233680" stroke-width="7" />
          <path
            d={path(side)}
            stroke={side ? "#df3c39" : "#185393"}
            stroke-width="4"
          />
        </g>
      ))}
      {chain.length > 1 && (
        <polyline
          fill="none"
          stroke="#ffe27d"
          stroke-width="5"
          points={chain
            .map(
              (i) => 50 + 100 * (i % 4) + "," + (Math.floor(i / 4) * 100 + 10),
            )
            .join(" ")}
        />
      )}
    </svg>
  );
}
