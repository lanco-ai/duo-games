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
    case "predict":
      return (
        <>
          <path d="M0 0H160V88H0Z" fill="#ffc777" />
          <path d="M160 0H320V88H160Z" fill="#53417e" />
          <g transform="translate(77 42)">
            {seq(12).map((i) => (
              <path
                d="M0-26v-8"
                transform={"rotate(" + 30 * i + ")"}
                stroke="#fff2aa"
                stroke-width="4"
                stroke-linecap="round"
              />
            ))}
            <circle r="21" fill="#fff5aa" />
            <path
              d="M-9-3v1M9-3v1M-4 6Q0 10 4 6"
              fill="none"
              stroke="#98573a"
              stroke-linecap="round"
              stroke-width="3"
            />
          </g>
          <path d="M253 14a29 29 0 1 0 18 45q-49 3-18-45" fill="#ffe798" />
          <path
            d="M231 43q4 5 8 0"
            fill="none"
            stroke={outline}
            stroke-width="2.4"
          />
          <path d="M0 75Q40 56 90 70Q125 78 160 60V88H0" fill="#f7a375" />
          <path d="M320 78Q271 54 231 71Q178 75 160 58V88H320" fill="#7f70ab" />
          {seq(8).map((i) => (
            <path
              transform={
                "translate(160 42) rotate(" + i * 45 + ") translate(0 -31)"
              }
              d="M0-5 4 0 0 5-4 0Z"
              fill={i < m ? rose : milk}
            />
          ))}
          <circle cx="160" cy="42" r="22" fill={outline} />
          <path d="M143 42Q160 22 177 42Q160 62 143 42" fill={milk} />
          <circle cx="160" cy="42" r="7" fill="#33a898" />
          <circle cx="160" cy="42" r="3" fill={outline} />
        </>
      );
    case "never":
      return (
        <>
          <rect width="320" height="88" fill="#359988" />
          <g fill="#247e73">
            {seq(15).map((i) => (
              <path d={"M" + (i * 25 - 30) + " 88l60-88h10l-60 88"} />
            ))}
          </g>
          <g
            transform="translate(15 14) rotate(-7 40 30)"
            stroke={outline}
            stroke-width="2.3"
          >
            <rect width="80" height="59" rx="9" fill={milk} />
            <path d="M1 18H79V44H1Z" fill={rose} />
            <rect x="51" y="4" width="21" height="9" rx="3" fill={water} />
            <circle cx="35" cy="30" r="22" fill="#e7b477" />
            <circle cx="35" cy="30" r="16" fill="#313054" />
            <circle cx="31" cy="25" r="5" stroke="none" fill="white" />
          </g>
          {[0, 1, 2].map((i) => (
            <g
              transform={
                "translate(" +
                (104 + 66 * i) +
                " " +
                (10 + (i % 2) * 3) +
                ") rotate(" +
                (i % 2 ? 6 : -4) +
                " 29 31)"
              }
            >
              <rect width="59" height="66" rx="4" fill={milk} />
              <rect
                x="5"
                y="6"
                width="49"
                height="46"
                fill={["#73c8e7", "#f39589", "#57578c"][i]}
              />
              <circle cx={14 + i * 12} cy="21" r="8" fill="#ffdb7d" />
              <path
                d="M5 37 23 23 32 35 45 25 54 35V52H5"
                fill={["#57985e", "#8e7185", "#473957"][i]}
              />
              <path
                d="M5 42Q26 35 54 45V52H5Z"
                fill={["#b8d875", "#fcb786", "#6c5b9e"][i]}
              />
              <path d="M19 2H41" stroke="#ffe59e" stroke-width="8" />
              <path d="M15 58h29" stroke="#c79681" stroke-width="2.5" />
            </g>
          ))}
          {seq(m).map((i) => (
            <circle cx={103 + 21 * i} cy="81" r="3" fill="#ffdc6d" />
          ))}
        </>
      );
    case "compliment":
      return (
        <>
          <rect width="320" height="88" fill="#f6b5ae" />
          {seq(8).map((i) => (
            <path
              d={"M" + i * 45 + " 88q-13-31 1-51q19 27 0 51"}
              fill="#e78580"
            />
          ))}
          <path
            d="M80 14 135 88H186L239 14 179 48 152 6 129 41Z"
            fill="#fff2bd"
            stroke="#ad6058"
            stroke-width="2"
          />
          {seq(13).map((i) => (
            <g transform={"translate(160 86) rotate(" + (i * 9 - 54) + ")"}>
              <path
                d="M0 0V-63M0-20Q-17-23-13-44Q-2-43 0-20"
                stroke="#407865"
                stroke-width="2"
                fill="#519b77"
              />
            </g>
          ))}
          {seq(8).map((i) => (
            <Flower
              x={85 + i * 21}
              y={32 - (i % 3) * 7}
              n={1.15}
              color={[rose, milk, "#ff93b2"][i % 3]}
            />
          ))}
          {seq(m).map((i) => (
            <Flower
              x={95 + ((i * 37) % 139)}
              y={34 + ((i * 23) % 20)}
              n={0.75}
              color={[milk, "#d83961", "#fd9956"][i % 3]}
            />
          ))}
          <path
            d="M137 85 152 69 130 60Q112 52 124 75L154 69 184 61Q197 66 179 78L157 69 170 87"
            fill="#cd3657"
            stroke="#963956"
            stroke-width="2"
          />
          <circle cx="157" cy="69" r="7" fill={rose} />
        </>
      );
    case "wordchain":
      return (
        <>
          <rect width="320" height="88" fill="#bfe2eb" />
          <path
            d="M0 50 51 16 100 41 163 7 216 48 264 15 320 56V88H0Z"
            fill="#6eb79c"
          />
          <path d="M0 51Q89 30 141 53T320 39V88H0Z" fill="#a0cb75" />
          <path d="M0 74H320" stroke="#564052" stroke-width="5" />
          <path
            d="M0 80H320"
            stroke="#785043"
            stroke-width="5"
            stroke-dasharray="7 8"
          />
          <g
            stroke={outline}
            stroke-width="2.4"
            transform={"translate(" + (((m * 5) % 36) - 30) + " 0)"}
          >
            {[0, 1, 2, 3].map((i) => (
              <g transform={"translate(" + (9 + 60 * i) + " 43)"}>
                <path d="M0 10H62" />
                <rect
                  width="54"
                  height="21"
                  y="-6"
                  fill={i % 2 ? water : sun}
                  rx="4"
                />
                <path d="M-3-7H56" stroke-linecap="round" stroke-width="5" />
                {seq(3).map((j) => (
                  <rect
                    x={5 + j * 16}
                    y="-2"
                    width="11"
                    height="10"
                    rx="2"
                    fill="#fff3da"
                  />
                ))}
                <circle cx="11" cy="21" r="6" fill="#6a5870" />
                <circle cx="43" cy="21" r="6" fill="#6a5870" />
              </g>
            ))}
            <path
              d="M249 59V25H278V40H294V24H306V40H314V54L324 64H247Z"
              fill={rose}
            />
            <rect x="255" y="31" width="15" height="13" rx="2" fill={milk} />
            <path
              d="M244 25h38m10-2h17"
              stroke-width="5"
              stroke-linecap="round"
            />
            {[261, 285, 305].map((x) => (
              <circle cx={x} cy="63" r="9" fill={sun} />
            ))}
          </g>
          <path
            d="M273 11q-7-11-16-4Q246 0 226 6Q214 11 224 15H272Z"
            fill="white"
          />
        </>
      );
    case "story":
      return (
        <>
          <rect width="320" height="88" fill={m >= 6 ? "#f29a7b" : "#495683"} />
          {seq(24).map((i) => (
            <circle
              cx={(13 + i * 29) % 320}
              cy={(i * 31) % 76}
              r={i % 3 ? 1 : 2}
              fill={milk}
            />
          ))}
          <path d="M0 88 0 66Q99 35 160 63Q227 39 320 60V88Z" fill="#314362" />
          <path
            d="M29 53Q108 36 160 60Q218 34 291 53V79Q223 59 160 83Q73 58 29 79Z"
            fill="#ffa97e"
            stroke={outline}
            stroke-width="2"
          />
          <path
            d="M36 34Q106 14 160 50Q215 16 284 34V69Q214 53 160 77Q87 55 36 69Z"
            fill={milk}
            stroke="#be845f"
            stroke-width="1.6"
          />
          <path
            d="M160 50V77M64 42Q114 36 142 53M64 51Q114 45 142 62M182 54Q224 36 261 44M182 63Q226 46 261 53"
            stroke="#caa171"
            stroke-width="2"
            fill="none"
          />
          <path d="M221 27 239 26 235 72 226 65 217 75Z" fill={rose} />
          <g transform={"translate(" + (64 + 26 * m) + " 25) rotate(25)"}>
            <path
              d="M-5 18V-8Q0-24 8-6V19L0 30Z"
              fill="#fbd26f"
              stroke={outline}
              stroke-width="2"
            />
            <path d="M-4 15H8" stroke={outline} stroke-width="2" />
          </g>
        </>
      );
    case "twentyq":
      return (
        <>
          <rect width="320" height="88" fill="#956446" />
          <path d="M0 11H320M0 68H320" stroke="#704036" stroke-width="4" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g
              transform={
                "translate(" +
                (17 + i * 63) +
                " 14) rotate(" +
                (i % 2 ? 6 : -8) +
                " 20 30)"
              }
            >
              <rect width="41" height="57" rx="3" fill="#ffebb1" />
              <path
                d="M8 34H33M8 41H23M8 48H29"
                stroke="#966958"
                stroke-width="3"
              />
              <circle cx="21" cy="19" r="9" fill="#cf9f64" />
              <circle cx="21" cy="4" r="4" fill={rose} />
            </g>
          ))}
          <path
            d="M38 16 226 23 105 55 288 20"
            fill="none"
            stroke="#bf4242"
            stroke-width="2.5"
          />
          <g transform={"translate(" + (95 + 11 * m) + " 37)"}>
            <path
              d="M19 18 44 43"
              stroke={outline}
              stroke-width="13"
              stroke-linecap="round"
            />
            <circle r="29" fill="#afe6df" stroke={outline} stroke-width="6" />
            <path
              d="M-21-4Q-17-17-6-18"
              fill="none"
              stroke="white"
              stroke-width="4"
            />
            <text
              x="0"
              y="12"
              font-size="30"
              text-anchor="middle"
              fill={outline}
            >
              ?
            </text>
          </g>
        </>
      );
    case "madlibs":
      return (
        <>
          <rect width="320" height="88" fill="#78bac8" />
          <path d="M0 71Q104 16 180 62T320 43V88H0" fill="#389695" />
          {seq(3).map((i) => (
            <g
              transform={
                "translate(" +
                (17 + i * 100) +
                " " +
                (i % 2 ? 23 : 16) +
                ") rotate(" +
                (i % 2 ? 5 : -7) +
                " 40 22)"
              }
              stroke="#813d4f"
              stroke-width="2.2"
              stroke-linejoin="round"
            >
              <rect
                width="80"
                height="50"
                rx="6"
                fill={i < m ? "#ffbb73" : milk}
              />
              <path d="M1 46 40 19 79 46" fill="none" />
              <path d="M0 3 40 31 80 3Z" fill={i < m ? rose : "#ffdaa6"} />
              <circle
                cx="40"
                cy="29"
                r="8"
                fill={i < m ? "#489c7a" : "#d64466"}
              />
            </g>
          ))}
        </>
      );
    case "emojiguess":
      return (
        <>
          <rect width="320" height="88" fill="#33294c" />
          <path
            d="M0 0H320M0 88H320"
            stroke="#ffe7ae"
            stroke-width="14"
            stroke-dasharray="10 6"
          />
          <path d="M60 36 306 11V76L60 62Z" fill="#524573" />
          <g stroke="#14152b" stroke-width="2">
            {[28, 61].map((x) => (
              <g>
                <circle cx={x} cy="28" r="17" fill="#ffb86f" />
                <circle cx={x} cy="28" r="6" fill="#492d41" />
              </g>
            ))}
            <rect x="18" width="62" y="45" height="28" rx="4" fill="#ff806a" />
            <path d="M80 52 95 43V72L80 64Z" fill={water} />
          </g>
          {[139, 204, 269].map((x, i) => (
            <g
              transform={
                "translate(" + x + " 43) rotate(" + (i % 2 ? 10 : -10) + ")"
              }
            >
              <circle r="24" fill={i === 1 ? "#f39b7c" : "#ffd469"} />
              <path
                d="M-9-6V-3M9-6V-3"
                stroke={outline}
                stroke-width="5"
                stroke-linecap="round"
              />
              <path
                d={i === 1 ? "M-6 11Q0-4 6 11Z" : "M-10 5Q0 21 10 5Z"}
                stroke={outline}
                stroke-width="3"
                fill={milk}
              />
            </g>
          ))}
        </>
      );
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
    case "meld":
      return (
        <>
          <rect width="320" height="88" fill="#56558d" />
          <circle cx="253" cy="25" r="18" fill="#ffe9b4" />
          <path d="M0 66Q69 52 149 64T320 53V88H0Z" fill="#347597" />
          <path
            d="M0 78Q118 60 167 76T320 65"
            fill="none"
            stroke="#68b5c7"
            stroke-width="4"
          />
          <path d="M161 21 7 5 8 52Z" fill="#ffe598" opacity=".4" />
          <path
            d="M138 68 148 19H172L182 68Z"
            fill="#fff1c1"
            stroke={outline}
            stroke-width="2"
          />
          <path d="M143 41 173 29 175 41 141 55" fill={rose} />
          <rect
            x="147"
            y="12"
            width="26"
            height="14"
            fill={sun}
            stroke={outline}
            stroke-width="3"
          />
          <path d="M137 12 160 0 183 12Z" fill={rose} />
          {[31 + m, 289 - m].map((x, i) => (
            <g transform={"translate(" + x + " 64)"}>
              <path
                d="M-22 0H22L14 11H-13Z"
                fill={i ? sun : rose}
                stroke={outline}
                stroke-width="2"
              />
              <path
                d="M-3-27V-3H17Z"
                fill={milk}
                stroke={outline}
                stroke-width="2"
              />
            </g>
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
