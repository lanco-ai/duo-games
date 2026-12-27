import { range } from "./Tables57";

const hues: Record<string, string[]> = {
  morris: ["#398ba9", "#ffe4a2", "#497b7d", "#275143"],
  jungle: ["#76b59b", "#fbe87e", "#53996c", "#215f46"],
  breakthrough: ["#588abc", "#ffe0b4", "#9ebfda", "#406185"],
  reversi: ["#141744", "#88efd1", "#34658b", "#102a50"],
  capturego: ["#82c3c3", "#fff4a0", "#a1af4d", "#657629"],
  oldmaid: ["#240f35", "#c76582", "#864077", "#511d4f"],
  sevens: ["#82b4ca", "#ffeeca", "#77a793", "#306969"],
  crazy8: ["#1c1043", "#fd638a", "#753483", "#242355"],
  fadettt: ["#321752", "#f09687", "#563563", "#2b2052"],
};

function Pines({
  x,
  y,
  size,
  color,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
}) {
  return (
    <g transform={"translate(" + x + " " + y + ")scale(" + size + ")"}>
      <path d="M-2 1V-11H2V1" fill="#56384b" />
      <path
        d="M0 -38L-8 -23H-5L-10 -15H-6L-12 -5H12L6 -15H10L5 -23H8Z"
        fill={color}
      />
      <path d="M0 -38L-8 -23H-5L-10 -15H-6L-12 -5H0Z" fill="#ffffff33" />
    </g>
  );
}
function Castle({ x, y, blue }: { x: number; y: number; blue?: boolean }) {
  const tint = blue ? "#245e8a" : "#a9342d";
  return (
    <g
      transform={"translate(" + x + " " + y + ")"}
      stroke="#4a2f3b"
      stroke-width="1.2"
    >
      <path d="M0-38V-62" />
      <path d="M0 -60L22 -55L15 -52L24 -50L0 -49Z" fill={tint} />
      {[-1, 0, 1].map((i) => (
        <g transform={"translate(" + i * 17 + " " + (i ? 0 : -10) + ")"}>
          <path d="M-9 2H9V-23H-9Z" fill="#f0ba78" />
          <path d="M-9 -23V1H-4V-23" fill="#b67256" stroke="none" />
          <path d="M-12 -22H12L0 -41Z" fill={tint} />
          <path d="M-8 -23L0 -39L-4 -23Z" fill="#ffe2a680" stroke="none" />
          <path d="M-2 -10V-16A2 2 0 0 1 2 -16V-10Z" fill="#39263d" />
        </g>
      ))}
      <path
        d="M-16 1V-17H-11V-13H-7V-17H-2V-13H2V-17H7V-13H11V-17H16V1Z"
        fill="#f8d488"
      />
      <path d="M-5 1V-5Q0 -13 5 -5V2" fill="#573449" />
    </g>
  );
}
function MaskStage() {
  return (
    <>
      <g fill="#ffce674a">
        <path d="M31 0L211 80H84ZM315 0L135 80H260Z" />
      </g>
      {[0, 1].map((i) => (
        <g transform={i ? "translate(340) scale(-1 1)" : ""}>
          <path
            d="M0 0H176Q143 35 77 20Q71 48 27 56L46 80H0Z"
            fill="#c02b46"
            stroke="#f6be57"
            stroke-width="3"
          />
          <path
            d="M2 9Q24 22 65 21Q38 42 2 48M58 0Q83 12 145 9Q99 24 58 0"
            fill="#771333"
          />
          <path d="M4 54L31 52M5 60L27 56" stroke="#fcd460" stroke-width="4" />
          <path d="M105 22V44" stroke="#ffe49b" />
          <path
            d="M105 30L108 39L118 40L110 46L113 55L105 50L96 55L99 46L92 40L102 39Z"
            fill="#ffdd86"
          />
        </g>
      ))}
      <ellipse cx="170" cy="75" rx="46" ry="5" fill="#ffcb73" />
      <g class="t57-ghost">
        <path
          d="M139 65Q146 54 146 37A24 24 0 0 1 194 37Q194 55 201 65L185 59L178 68L164 61L153 67Z"
          fill="#fff9de"
          stroke="#481b3f"
          stroke-width="2"
        />
        <path
          d="M145 28Q173 27 195 28L190 44Q179 51 170 39Q160 51 150 43Z"
          fill="#642653"
        />
        <g fill="#fff6c2">
          <ellipse cx="158" cy="36" rx="5" ry="3" />
          <ellipse cx="182" cy="36" rx="5" ry="3" />
        </g>
        <path
          d="M164 49Q170 56 176 49"
          stroke="#531739"
          stroke-width="2.5"
          fill="none"
        />
      </g>
    </>
  );
}
function Metro({ step }: { step: number }) {
  return (
    <>
      <g fill="#553853">
        <path d="M0 58H340V65H0Z" />
        {range(12).map((i) => (
          <path d={"M" + i * 30 + " 64h23q-15 3 -18 21h-6Z"} />
        ))}
      </g>
      <g
        transform={"translate(" + (step * 4 + 4) + ",54)"}
        stroke="#382339"
        stroke-width="1.5"
      >
        {[0, 1, 2].map((i) => (
          <g transform={"translate(" + i * 38 + ")"}>
            <rect
              x="0"
              y="-20"
              width="36"
              height="18"
              rx="3"
              fill={["#d6583c", "#519e88", "#f59e39"][i]}
            />
            <path d="M-2 -20H38V-24H-2Z" fill="#284556" />
            {[5, 15, 25].map((x) => (
              <rect x={x} y="-17" width="6" height="9" rx="1" fill="#fff6ce" />
            ))}
            <circle cx="7" cy="0" r="4" fill="#413646" />
            <circle cx="30" cy="0" r="4" fill="#413646" />
          </g>
        ))}
        <path
          d="M112 -4V-29H133V-20H143V-32H153V-20H161L166 -5Z"
          fill="#c7382d"
        />
        <path d="M109 -27V-32H136V-27ZM141 -31V-36H155V-31Z" fill="#ffc964" />
        <path d="M116 -23H128V-12H116Z" fill="#c1f2fe" />
        <circle cx="122" cy="-3" r="7" fill="#422937" />
        <circle cx="151" cy="-2" r="6" fill="#422937" />
        {[0, 1, 2, 3].map((i) => (
          <ellipse
            cx={142 - i * 15}
            cy={13 - i * 2 - 54}
            rx={7 + i * 3}
            ry={5 + i}
            fill="#fffdf4b5"
            stroke="none"
          />
        ))}
      </g>
    </>
  );
}
function SpeedCar({ i, y }: { i: number; y: number }) {
  const c = i ? "#37b6ee" : "#ff4a63";
  return (
    <g
      transform={"translate(" + (i ? 266 : 74) + " " + y + ")"}
      stroke="#160f3d"
      stroke-width="2"
    >
      <path
        d="M-31 0L-34 -16Q-34 -23 -26 -26L-17 -37H17L26 -26Q34 -21 34 -16L31 0Z"
        fill={c}
      />
      <path d="M-22 -25L-15 -34H15L22 -25Z" fill="#2f1e4d" />
      <path
        d="M-29 -16L-12 -12L-16 -8H-28ZM29 -16L12 -12L16 -8H28Z"
        fill="#ffeb97"
      />
      <path d="M-19 0H19L15 -7H-15Z" fill="#1a1134" />
      <path d="M-4 -10L-8 -21H8L4 -10Z" fill="#fff7cd" stroke="none" />
    </g>
  );
}
export function Panorama({
  id,
  step = 0,
  metric = [0, 0],
}: {
  id: string;
  step?: number;
  metric?: number[];
}) {
  const palette = hues[id];
  if (!palette) return null;
  const [sky, haze, ridge, front] = palette;
  const night = ["reversi", "fadettt", "oldmaid", "crazy8"].includes(id);
  const snow = ["reversi", "breakthrough", "sevens", "isolation"].includes(id);
  return (
    <svg
      aria-hidden="true"
      class="t57-panorama"
      viewBox="0 0 340 80"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={"sky-" + id} x2="0" y2="1">
          <stop stop-color={sky} />
          <stop offset=".88" stop-color={haze} />
        </linearGradient>
      </defs>
      <rect width="340" height="80" fill={"url(#sky-" + id + ")"} />
      {night
        ? range(42).map((i) => (
            <circle
              cx={(i * 83) % 338}
              cy={(i * i * 17) % 60}
              r={i % 6 ? 0.65 : 1.4}
              fill="#ffe6b3"
            />
          ))
        : [0, 1, 2].map((i) => (
            <path
              d={
                "M" +
                (i * 121 + 9) +
                " " +
                (8 + (i % 2) * 12) +
                "q8 -7 16 0q15 -11 27 1q12 -6 18 3h-67Z"
              }
              fill="#fff9d199"
            />
          ))}
      <circle
        cx={id === "crazy8" ? 170 : 229}
        cy="28"
        r={id === "crazy8" ? 25 : 19}
        fill="#ffe9a3"
      />
      {id === "reversi" &&
        range(68).map((i) => (
          <path
            d={"M" + i * 5 + " 0v" + (23 + 17 * Math.sin(i / 9))}
            stroke="#52ffcf"
            stroke-width="5"
            opacity={0.13 + 0.12 * Math.sin(i / 3)}
          />
        ))}
      <path
        d="M0 47L35 22L89 47L137 13L180 41L198 32L241 49L282 18L340 38V80H0Z"
        fill={ridge}
      />
      {snow && (
        <path
          fill="#edf6ff"
          d="M18 34L35 22L58 33L40 31L38 34L32 29ZM107 34L137 13L167 33L143 27L140 33L132 23L124 32L123 28ZM261 34L282 18L319 31L286 28L285 33L281 26Z"
        />
      )}
      <path d="M0 48Q42 27 116 53Q158 70 233 48T340 42V80H0Z" fill={front} />
      {(snow || id === "morris") &&
        range(19).map((i) => (
          <Pines
            x={i * 20}
            y={(i % 4) * 5 + 68}
            size={(i % 4) * 0.21 + 0.61}
            color={i % 3 ? "#123844" : "#22625c"}
          />
        ))}
      {id === "morris" && (
        <>
          <Castle x={62} y={74} />
          <Castle x={278} y={74} blue />
          <path
            d="M96 71Q169 41 244 71"
            fill="none"
            stroke="#774247"
            stroke-width="11"
          />
          <g>
            <path
              d="M150 73L161 22H179L190 73Z"
              fill="#f9d997"
              stroke="#6b322a"
              stroke-width="2"
            />
            <path fill="#9e3528" d="M149 27L170 5L191 27Z" />
            <path fill="#502334" d="M162 73V58A8 8 0 0 1 178 58V73Z" />
            <g transform={"rotate(" + (step * 30 + 16) + " 170 35)"}>
              {range(4).map((i) => (
                <path
                  transform={"rotate(" + 90 * i + " 170 35)"}
                  stroke="#643022"
                  stroke-width="2"
                  d="M170 35V1H181V26H170"
                  fill="#ffffdc"
                />
              ))}
            </g>
            <circle cx="170" cy="35" r="5" fill="#ac4226" />
          </g>{" "}
        </>
      )}
      {id === "sevens" && <Metro step={step} />}
      {id === "oldmaid" && <MaskStage />}
      {id === "crazy8" && (
        <>
          {range(24).map((i) => (
            <g
              transform={
                "translate(" + 15 * i + " " + ((((i % 7) * 7) % 28) + 22) + ")"
              }
            >
              <rect
                width="15"
                height="51"
                fill={i % 2 ? "#442358" : "#26305a"}
              />
              <path
                d="M4 8H11M4 15H11M4 22H11"
                stroke={i % 4 ? "#ae67ff" : "#5bd5fd"}
                stroke-width="3"
              />
            </g>
          ))}
          <path
            d="M0 80L148 42H192L340 80Z"
            fill="#261447"
            stroke="#fd758b"
            stroke-width="3"
          />
          <path
            d="M170 42V80"
            stroke="#fff48c"
            stroke-dasharray="8 4"
            stroke-width="2"
          />
          <SpeedCar i={0} y={65 + Math.min(10, metric[0])} />
          <SpeedCar i={1} y={65 + Math.min(10, metric[1])} />
        </>
      )}
      {id === "jungle" && (
        <>
          <path d="M127 80L140 19H212L220 80Z" fill="#98e8d6" />
          <path
            d="M156 19L141 74M196 19L203 79"
            stroke="#e7fff5"
            stroke-width="6"
          />
          {[0, 1].map((i) => (
            <g transform={i ? "translate(340)scale(-1 1)" : ""}>
              <path
                d="M-2 67Q25 38 53 52Q90 36 128 56L155 80H0Z"
                fill="#15492e"
              />
              <path
                d="M66 71Q75 35 49 20"
                stroke="#8d4f31"
                stroke-width="10"
                fill="none"
              />
              <path
                d="M55 24Q12 -7 0 12Q36 16 47 22Q13 13 3 46Q24 29 47 28Q27 38 40 65Q42 42 56 30Q65 51 91 46Q86 30 62 24Q90 24 112 37Q90 2 60 17Q59 3 34 0Q50 9 55 24Z"
                fill="#1b6644"
              />
              <path
                d="M0 80Q0 57 15 42L21 67L34 54L36 80M99 80Q94 55 101 51L110 71L120 53L121 80"
                fill="#8eb842"
              />
            </g>
          ))}
          <g transform="translate(168 53)scale(.72)">
            <Cub />
          </g>
        </>
      )}
      {id === "breakthrough" && (
        <>
          <path
            d="M0 80V61Q60 53 120 68Q164 53 220 67Q282 49 340 63V80Z"
            fill="#e6f8ff"
          />
          {[0, 1].map((i) => (
            <g transform={i ? "translate(340)scale(-1 1)" : ""}>
              <path d="M56 70V14" stroke="#633531" stroke-width="4" />
              <path
                d="M58 15Q70 9 81 13Q96 16 110 10L100 26L110 40Q94 46 80 41Q69 37 58 42Z"
                fill={i ? "#0b60a8" : "#c13136"}
              />
              <path d="M77 20L84 28L77 35L70 28Z" fill="#ffe5a7" />
            </g>
          ))}
          {range(28).map((i) => (
            <circle
              cx={(i * 59) % 340}
              cy={(i * i + step * 6) % 74}
              r="1.6"
              fill="white"
            />
          ))}
        </>
      )}
      {id === "capturego" && (
        <>
          {range(11).map((i) => (
            <g
              transform={
                "translate(" + (15 + i * 33) + " " + ((i % 3) * 8 + 43) + ")"
              }
            >
              <path d="M0 0V42" stroke="#336444" stroke-width="4" />
              {range(6).map((k) => (
                <ellipse
                  rx="11"
                  ry="5"
                  cx="9"
                  fill={i % 3 ? "#ffe874" : "#fffdf0"}
                  transform={"rotate(" + k * 60 + ")"}
                />
              ))}
              <circle r="6" fill="#b36c23" />
            </g>
          ))}
        </>
      )}
      {id === "fadettt" && (
        <>
          <path d="M46 27L28 79H312L294 27Z" fill="#592b62" />
          {range(7).map((i) => (
            <g transform={"translate(" + (i * 39 + 34) + " 0)"}>
              <path d="M0 35V79" stroke="#ffbb64" stroke-width="5" />
              <path
                d={"M" + (136 - i * 39) + " 1L-20 27Q-20 48 0 48Q20 48 20 27Z"}
                fill={i % 2 ? "#fff6d0" : "#dc4e57"}
              />
              <circle cy="62" r="6" fill="#ffe697" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

export function Cub() {
  return (
    <g stroke="#613920" stroke-width="3">
      <g fill="#f5b644">
        <circle cx="-22" cy="-17" r="12" />
        <circle cx="22" cy="-17" r="12" />
        <ellipse rx="30" ry="25" />
      </g>
      <ellipse rx="15" ry="10" cy="11" fill="#fff6d8" stroke="none" />
      <path
        stroke-width="5"
        stroke-linecap="round"
        d="M-12 -6V-3M12 -6V-3M-3 6H3"
      />
      <path
        stroke="#97511e"
        fill="none"
        d="M-9 -22V-14M0 -23V-12M9 -22V-14M-28 3L-21 5M28 3L21 5"
      />
    </g>
  );
}
export function Reef() {
  return (
    <svg
      class="tb-reef"
      viewBox="0 0 320 320"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 0H74L162 320H117ZM83 0H124L191 320H183ZM201 0H242L213 320H192Z"
        fill="#c0fff233"
      />
      {range(30).map((i) => (
        <circle
          cx={(i * 37) % 320}
          cy={(i * 59) % 320}
          r={1 + (i % 6)}
          fill="#ffffff0d"
          stroke="#dffaea88"
        />
      ))}
      {range(12).map((i) => (
        <g
          transform={
            "translate(" +
            ((i * 207) % 299) +
            " " +
            (((i * 51) % 237) + 30) +
            ")scale(" +
            ((i % 3) * 0.22 + 0.56) +
            ")"
          }
          fill={i % 2 ? "#ffca5d" : "#ff9272"}
        >
          <path d="M-32 -12L-17 -4Q1 -25 19 0Q8 23 -17 3L-32 11Z" />
          <path d="M-9 -10V10M1 -10V10" stroke="#fff9d3" stroke-width="4" />
          <circle cx="10" r="2" fill="#30303a" />
        </g>
      ))}
      <path d="M0 276Q55 248 119 285Q204 311 320 264V320H0Z" fill="#b4ab70" />
      {range(11).map((i) => (
        <g
          transform={
            "translate(" +
            (i * 31 + 5) +
            " 316)scale(" +
            ((i % 4) * 0.25 + 0.55) +
            ")"
          }
        >
          <path
            d="M0 6Q-8 -38 -22 -53Q11 -41 0 6Q3 -23 22 -29Q22 1 0 6"
            fill={i % 2 ? "#53b487" : "#235573"}
          />
          <path
            d="M0 6V-45M0 -19Q-17 -12 -17 -38M0 -31Q12 -26 12 -45"
            stroke={i % 2 ? "#dd7359" : "#feae6a"}
            stroke-width="6"
            stroke-linecap="round"
            fill="none"
          />
        </g>
      ))}
    </svg>
  );
}
