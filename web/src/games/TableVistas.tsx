import type { ComponentChildren } from "preact";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export function Vista({
  sky,
  sun = "#ffecac",
  children,
}: {
  sky: string;
  sun?: string;
  children?: ComponentChildren;
}) {
  return (
    <svg
      viewBox="0 0 360 72"
      class="tv-horizon"
      style={{ background: sky }}
      aria-hidden="true"
    >
      {[34, 23, 15].map((r, i) => (
        <circle cx="265" cy="28" r={r} opacity={[0.11, 0.2, 1][i]} fill={sun} />
      ))}
      {children}
    </svg>
  );
}
function Cloudbank() {
  return (
    <g fill="#fff9e6" opacity=".88">
      {[12, 120, 311].map((x, i) => (
        <path
          transform={
            "translate(" +
            x +
            " " +
            (17 + (i % 2) * 6) +
            ") scale(" +
            [0.97, 0.6, 0.8][i] +
            ")"
          }
          d="M0 11Q4 3 13 5Q24 -13 36 3Q45 -1 52 7Q62 7 65 11Z"
        />
      ))}
    </g>
  );
}
function Mill() {
  return (
    <g transform="translate(76 31)">
      <path d="M-13 29L-9 0H9L13 29Z" fill="#fff3c3" />
      <path d="M-13 0L0 -12L13 0Z" fill="#be5137" />
      <path d="M-3 29V20Q0 15 3 20V29" fill="#62412b" />
      {[26, 116, 206, 296].map((r) => (
        <g transform={"rotate(" + r + ")"}>
          <path stroke="#884932" stroke-width="2" d="M0 0V-29" />
          <path d="M0 -8H-6V-29H0" fill="#fffbec" stroke="#884932" />
        </g>
      ))}
      <circle r="3" fill="#7f4333" />
    </g>
  );
}
export function Fields({
  yard = false,
  stage = 0,
}: {
  yard?: boolean;
  stage?: number;
}) {
  return (
    <Vista sky={["#70cadd", "#70b4db", "#eda995"][stage]}>
      <Cloudbank />
      <path
        d="M0 38Q16 26 65 42T154 36T218 42T292 40T360 33V72H0"
        fill="#538f74"
      />
      <path
        d="M0 58Q100 34 202 50T360 37V72H0"
        fill={["#b0cd59", "#f3d772", "#ecac50"][stage]}
      />
      {yard ? (
        <g>
          {[28, 63, 153, 219, 324].map((x, i) => (
            <g
              transform={"translate(" + x + " " + [21, 27, 25, 34, 22][i] + ")"}
            >
              <path
                d="M-16 13H16V39H-16Z"
                fill={i % 2 ? "#fae1b7" : "#fff3d7"}
              />
              <path
                d="M-20 14L0 -3L20 14Z"
                fill={i % 2 ? "#6c6374" : "#c15944"}
              />
              <path d="M-11 18H-4V25H-11ZM4 18H11V25H4Z" fill="#796361" />
            </g>
          ))}
          <g fill="#594037">
            <path d="M256 66Q251 57 257 48L254 39L261 42L269 38L268 48Q275 54 273 66" />
            <path
              d="M268 66Q287 59 286 47"
              fill="none"
              stroke="#594037"
              stroke-linecap="round"
              stroke-width="4"
            />
          </g>
          {seq(44).map((i) => (
            <path d={"M" + i * 8.5 + " 70v-14l3 -4l3 4v14"} fill="#fff3da" />
          ))}
          <path d="M0 60H360M0 66H360" stroke="#dbab76" stroke-width="2" />
        </g>
      ) : (
        <>
          <Mill />
          {seq(15).map((i) => (
            <path
              d={"M150 48L" + (i * 42 - 110) + " 76"}
              stroke="#9b813d"
              stroke-width="2"
              opacity=".53"
            />
          ))}
          <g transform="translate(295 43)">
            <path d="M-19 0H19V18H-19Z" fill="#aa402c" />
            <path d="M-24 1L-12 -12H12L24 1Z" fill="#683e3b" />
            <path
              d="M-7 3H7V18H-7ZM-7 3L7 18M-7 18L7 3"
              fill="#82322b"
              stroke="#ffdbb4"
              stroke-width="1.6"
            />
          </g>
        </>
      )}
      {[5, 18, 42, 96, 116, 132, 239, 310, 327, 351].map((x, i) => (
        <g transform={"translate(" + x + " " + [60, 66, 70][i % 3] + ")"}>
          <circle
            r={i % 2 ? 9 : 15}
            fill={stage === 2 ? "#ae643d" : "#478656"}
          />
          <circle
            cy="-3"
            cx="-2"
            r={i % 2 ? 7 : 11}
            fill={stage === 2 ? "#e99246" : "#82b642"}
          />
          <circle cx="1" cy="-4" r="2.3" fill="#fff2b3" />
        </g>
      ))}
      <path
        d="M0 68Q65 58 159 68T360 62V74H0"
        fill={stage === 2 ? "#b97c34" : "#648c3f"}
      />
    </Vista>
  );
}
export function Midnight({
  space = false,
  phase = 0,
}: {
  space?: boolean;
  phase?: number;
}) {
  return (
    <Vista
      sky={
        space ? "#0c1636" : ["#34285b", "#5b376b", "#462550", "#2a194b"][phase]
      }
      sun={space ? "#ffa881" : "#ffe6a6"}
    >
      {seq(54).map((i) => (
        <circle
          cx={(i * 57) % 361}
          cy={(i * i * 73) % 67}
          r={i % 9 === 0 ? 1.3 : 0.65}
          fill="#ffe9cd"
        />
      ))}
      {space ? (
        <>
          <g transform="translate(265 28) rotate(-23)">
            <path d="M-13 -8Q4 -2 15 -1L15 6Q-6 4 -15 -2" fill="#ea7358" />
            <ellipse
              rx="36"
              ry="7"
              stroke-width="4"
              stroke="#ffdeaa"
              fill="none"
            />
            <path d="M-13 -7Q-7 -16 5 -14L11 -9L14 -3L-14 -5Z" fill="#ffbc97" />
          </g>
          <path
            d="M0 58 Q142 6 298 73H0"
            fill="#456bb9"
            stroke="#64caca"
            stroke-width="3"
          />
          <path d="M0 64L70 45L112 54L100 59L129 72H0" fill="#3fada0" />
          <path
            d="M138 55Q181 20 231 17"
            stroke="#9ed8f3"
            fill="none"
            stroke-dasharray="3 3"
          />
          <g transform="translate(148 43) rotate(-29)">
            <path d="M-16 -4L-25 0L-16 4" fill="#ffb652" />
            <path d="M-13 -5L-17 -13L-5 -7H7L-17 14L-12 5Z" fill="#e55b63" />
            <path d="M-15 -5Q8 -10 19 0Q8 10 -15 5Z" fill="#fcf7e4" />
            <circle cx="5" r="4" fill="#24658b" />
          </g>
        </>
      ) : (
        <>
          <path
            d="M0 58Q57 16 114 39T224 45T333 44L360 27V72H0"
            fill="#85659c"
          />
          <path d="M0 49Q105 21 236 64L360 41V72H0" fill="#543e79" />
          {[7, 32, 66, 89, 115, 282, 318, 347].map((x, i) => (
            <path
              transform={"translate(" + x + " " + (49 + (i % 3) * 6) + ")"}
              fill="#221933"
              d="M-15 19L0 -20L15 19Z"
            />
          ))}
          {[168, 184, 202].map((x, i) => (
            <g transform={"translate(" + x + " " + (i === 1 ? 25 : 39) + ")"}>
              <path d="M-13 0L0 -20L12 0H9V28H-9V0Z" fill="#251d45" />
              <path d="M-3 6H1V13H-3Z" fill="#ffd488" />
            </g>
          ))}
          <path d="M0 62Q80 75 146 59T266 60T360 53V72H0" fill="#251d45" />
          {seq(3).map((i) => (
            <path
              d="M-10 0Q-2 -1 0 5Q2 -1 10 0L5 2L0 9L-5 2Z"
              transform={
                "translate(" +
                (209 + i * 18) +
                " " +
                (15 + (i % 2) * 8) +
                ") scale(.7)"
              }
              fill="#251d45"
            />
          ))}
        </>
      )}
    </Vista>
  );
}
export function Brook() {
  return (
    <svg
      class="tv-brook"
      viewBox="0 0 100 116"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {["#347460", "#edd899", "#32989e", "#54c7c4"].map((stroke, i) => (
        <path
          d="M50 -5Q75 27 49 54T50 124"
          fill="none"
          stroke={stroke}
          stroke-width={[22, 19, 16, 13][i]}
        />
      ))}
      {seq(32).map((i) => (
        <path
          transform={
            "translate(" +
            (48 + 11 * Math.sin(i * 0.2) + (i % 2 ? 4 : -4)) +
            " " +
            i * 3.7 +
            ")"
          }
          d="M0 0L1.1 2"
          stroke="#f9f9d2"
          opacity=".7"
          stroke-width=".7"
        />
      ))}
    </svg>
  );
}
export function Constellation({ from, to }: { from: number; to: number }) {
  if (from < 0 || to < 0) return null;
  const x = (i: number) => 18 + (i % 3) * 32,
    y = (i: number) => 18 + Math.floor(i / 3) * 32;
  return (
    <svg viewBox="0 0 100 100" class="tv-trace" aria-hidden="true">
      <path
        d={
          "M" +
          x(from) +
          " " +
          y(from) +
          "Q" +
          ((x(from) + x(to)) / 2 - 12) +
          " " +
          (Math.min(y(from), y(to)) - 9) +
          " " +
          x(to) +
          " " +
          y(to)
        }
        stroke="#ffee82"
        fill="none"
        stroke-width=".85"
        stroke-dasharray="1 1"
      />
      <circle
        cx={x(to)}
        cy={y(to)}
        r="14"
        stroke="#ffee82"
        fill="none"
        stroke-width=".55"
      />
    </svg>
  );
}
// A single panorama spans twenty independent covers. Revealing a photo hides
// its portion of the panorama, so previously seen cards keep a spatial cue.
export function AlbumCover({ sea, picnic }: { sea: boolean; picnic: boolean }) {
  return (
    <svg
      class="tv-panorama"
      viewBox="0 0 360 360"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path fill={sea ? "#287ea0" : "#83cee0"} d="M0 0H360V360H0Z" />
      {sea ? (
        <>
          <path
            d="M0 0H240L0 295M290 0H320L172 290"
            fill="#a8f7ec"
            opacity=".25"
          />
          <path d="M0 0H360V22Q164 2 0 42Z" fill="#7ceddc" />
          {seq(34).map((i) => (
            <circle
              cx={(i * 31) % 355}
              cy={(i * i * 47) % 359}
              r={2 + (i % 5)}
              fill="#e7fffa"
              opacity=".53"
            />
          ))}
          <g transform="translate(182 134) rotate(-9)">
            <path
              d="M-83 11Q-32 -57 24 -17Q68 6 102 -24L91 3L111 29Q84 26 76 14Q-2 77 -83 11Z"
              fill="#87d9dc"
            />
            <path d="M-83 11Q-54 55 30 25Q-10 75 -83 11" fill="#fff3cd" />
            <circle cx="-56" cy="-2" r="4.5" fill="#174459" />
            <path d="M-18 21Q38 23 39 47Q-2 57 -18 21" fill="#4ca9c5" />
          </g>
          {seq(8).map((i) => (
            <g
              transform={
                "translate(" +
                (24 + 43 * i) +
                " " +
                (i % 2 ? 78 : 222) +
                ") scale(.78)"
              }
              fill={i % 2 ? "#ff996b" : "#ffd675"}
            >
              <path d="M-19 0Q-3 -22 13 -2L23 -13V11L13 1Q-1 20 -19 0" />
              <circle cx="-8" r="2.2" fill="#2e4055" />
            </g>
          ))}
          <path d="M0 278Q111 321 214 280T360 280V360H0" fill="#fdd897" />
          {seq(20).map((i) => (
            <path
              transform={
                "translate(" +
                i * 19 +
                " " +
                (310 + (i % 4) * 14) +
                ") scale(" +
                ((i % 3) * 0.25 + 0.6) +
                ")"
              }
              d="M0 0Q-10 -16 -7 -43M-7 -18L-23 -29V-49M-4 -9L15 -25V-52"
              stroke={i % 2 ? "#ff887e" : "#19827c"}
              stroke-width="7"
              fill="none"
              stroke-linecap="round"
            />
          ))}
        </>
      ) : (
        <>
          <circle cx="242" cy="68" r="36" fill="#fff1a5" />
          <g transform="translate(0 41)">
            <Cloudbank />
          </g>
          <path
            d="M0 169L68 68L118 111L181 49L280 138L338 94L360 123V256H0"
            fill="#5b9b91"
          />
          <path
            d="M39 110L68 68L101 96L65 89L62 101ZM132 97L181 49L236 98L190 78L177 91L164 78"
            fill="#fffcea"
          />
          <path d="M0 152Q90 190 231 149T360 164V360H0" fill="#8cbe68" />
          <path d="M0 208Q180 155 360 214V360H0" fill="#bbd465" />
          {seq(12).map((i) => (
            <path
              transform={
                "translate(" + i * 34 + " " + (147 + (i % 2) * 35) + ")"
              }
              d="M-21 34L0 -51L22 34Z"
              fill={i % 2 ? "#3f885c" : "#387565"}
            />
          ))}
          {picnic ? (
            <g transform="translate(186 255) rotate(-10)">
              <path d="M-122 -51H122V67H-122Z" fill="#fff1d7" />
              {seq(9).map((i) => (
                <path
                  d={"M" + (i * 28 - 110) + " -51V67"}
                  stroke="#ff7772"
                  opacity=".5"
                  stroke-width="13"
                />
              ))}
              {seq(4).map((i) => (
                <path
                  d={"M-122 " + (i * 29 - 39) + "h244"}
                  stroke="#ff7772"
                  opacity=".5"
                  stroke-width="13"
                />
              ))}
              <path
                d="M-36 0Q-35 -91 36 0"
                stroke="#884129"
                stroke-width="8"
                fill="none"
              />
              <path d="M-51 -10H51L41 36H-41Z" fill="#c87537" />
              <path
                d="M-51 -5H51M-46 9H46M-42 23H42"
                stroke="#f6be69"
                stroke-width="7"
              />
            </g>
          ) : (
            <>
              <path
                d="M190 164Q67 199 186 221T73 360H223Q395 242 221 212T193 164"
                fill="#6ec8c3"
              />
              <g transform="translate(118 179) scale(1.65)">
                <Mill />
              </g>
            </>
          )}
          {seq(49).map((i) => (
            <circle
              cx={(i * 37) % 353}
              cy={((i * i * 43) % 143) + 208}
              r={(i % 4) + 1}
              fill={i % 2 ? "#fff4d3" : "#ffd675"}
            />
          ))}
        </>
      )}
    </svg>
  );
}
