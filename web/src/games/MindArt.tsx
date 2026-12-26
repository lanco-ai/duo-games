import type { ComponentChildren } from "preact";

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function Panel({
  children,
  fill,
}: {
  children: ComponentChildren;
  fill: string;
}) {
  return (
    <svg
      class="mi-scene"
      viewBox="0 0 320 108"
      aria-hidden="true"
      style={{ background: fill }}
    >
      {children}
    </svg>
  );
}
function Sparks({ color = "#fff0ac" }: { color?: string }) {
  return (
    <g fill={color}>
      {[
        [15, 25],
        [90, 14],
        [301, 64],
        [267, 17],
        [136, 70],
        [29, 82],
        [237, 85],
      ].map(([x, y], i) => (
        <path
          transform={
            "translate(" + x + " " + y + ") scale(" + ((i % 3) + 1) * 0.42 + ")"
          }
          d="M0 -6Q1 0 6 0Q1 1 0 6Q-1 1 -6 0Q-1 0 0 -6"
        />
      ))}
    </g>
  );
}
// Palm, four individually folded fingers and a thumb. Open fingers count from the index.
function Palm({
  n,
  tone = "#ffad70",
  band = "#e25148",
}: {
  n: number;
  tone?: string;
  band?: string;
}) {
  const thumb = n === 5;
  return (
    <g
      fill={tone}
      stroke="#462938"
      stroke-width="2.2"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <path d="M26 64Q14 57 15 43V31Q34 23 57 31L57 47L60 52L48 64V71H26Z" />
      {seq(4).map((i) => {
        const base = 15 + 10.5 * i,
          up = 4 - i <= n,
          length = [17, 25, 31, 27][i];
        return (
          <g
            transform={
              "translate(" +
              base +
              " 31) rotate(" +
              (up ? (i - 1) * 5 : 0) +
              " 4 4)"
            }
          >
            <path
              d={
                up
                  ? "M0 4V-" + length + "a5.25 5.25 0 0 1 10.5 0V4"
                  : "M0 7V-2a5.25 5.25 0 0 1 10.5 0V7a5.25 5.25 0 0 1 -10.5 0Z"
              }
            />
            <path
              stroke="#ffdbad"
              stroke-width="2.8"
              d={
                "M3 " + (up ? -length + 1 : -2) + "v" + (up ? length * 0.6 : 4)
              }
            />
          </g>
        );
      })}
      <path
        d={
          thumb
            ? "M49 48L62 31Q70 24 72 31L59 55L48 65"
            : "M35 47Q43 43 46 42L34 40Q27 36 33 31L52 31Q61 32 61 43V49Q61 56 48 64"
        }
      />
      <path fill="none" stroke="#b56247" d="M30 56Q31 51 34 50" />
      <rect x="21" y="63" width="32" height="12" rx="4" fill={band} />
      <path d="M28 68h16" stroke="white" stroke-width="2" />
    </g>
  );
}
export function Hand({ n }: { n: number }) {
  return (
    <svg class="mi-hand" viewBox="0 0 80 84" aria-hidden="true">
      <g transform="translate(-2 7)">
        <Palm n={n} />
      </g>
    </svg>
  );
}
export function Gavel({ name, value }: { name: string; value: number }) {
  return (
    <Panel fill="#29132b">
      {[0, 1].map((i) => (
        <g transform={i ? "translate(320 0) scale(-1 1)" : ""}>
          <path d="M9 0H44L156 108H70Z" fill="#ffdd9460" />
          <path d="M0 0H91Q74 35 28 62L45 108H0Z" fill="#962240" />
          <path d="M0 0H59Q44 47 21 53L26 108H0Z" fill="#c0434b" />
          <path d="M0 0H28Q16 41 11 50L9 108H0Z" fill="#6a1739" />
          <path d="M0 53L30 58" stroke="#f9ca68" stroke-width="6" />
        </g>
      ))}
      {seq(11).map((i) => (
        <circle
          cx={60 + i * 20}
          cy={7 + 6 * Math.sin((i * Math.PI) / 10)}
          r="3"
          fill="#fff9be"
        />
      ))}
      <ellipse cx="160" cy="102" rx="118" ry="11" fill="#c1803c" />
      <path
        d="M90 25H230V89H90Z"
        fill="#ffffd5"
        stroke="#e5a93c"
        stroke-width="4"
      />
      <path d="M90 62H230" stroke="#b36147" stroke-dasharray="4 4" />
      <text
        x="160"
        y="50"
        font-size={name.length > 7 ? 14 : 17}
        font-weight="900"
        text-anchor="middle"
        fill="#5d1830"
      >
        {name || "落槌"}
      </text>
      <text
        x="160"
        y="81"
        font-size="14"
        font-weight="900"
        text-anchor="middle"
        fill="#b82f48"
      >
        ♥ 心动值 {value}
      </text>
      {[0, 1].map((i) => (
        <g transform={"translate(" + (i ? 263 : 57) + " 72)"}>
          <circle
            cy="-14"
            r="14"
            fill={i ? "#59d3dc" : "#ff7f79"}
            stroke="#49183c"
            stroke-width="3"
          />
          <path
            d="M-18 20V11A18 14 0 0 1 18 11V20Z"
            fill={i ? "#389cba" : "#d04b6d"}
          />
          <path
            d="M-6 -16V-12M6 -16V-12"
            stroke="#43193b"
            stroke-width="3"
            stroke-linecap="round"
          />
        </g>
      ))}
    </Panel>
  );
}

export function Monitor({ code, label }: { code: string; label: string }) {
  return (
    <Panel fill="#283655">
      <rect
        x="6"
        y="6"
        width="308"
        height="96"
        rx="13"
        fill="#111f36"
        stroke="#49668c"
        stroke-width="2"
      />
      {[17, 301].map((x) => (
        <g>
          {seq(11).map((i) => (
            <rect
              x={x}
              y={20 + i * 6}
              width="3"
              height="3"
              fill={i % 3 === 0 ? "#f89a72" : "#687da4"}
            />
          ))}
        </g>
      ))}
      <text x="160" y="25" text-anchor="middle" fill="#90e4d3" font-size="13">
        {label}
      </text>
      {seq(4).map((i) => (
        <g transform={"translate(" + (37 + 63 * i) + " 34)"}>
          <rect width="56" height="56" rx="8" fill="#1c4654" stroke="#37817d" />
          {seq(11).map((y) => (
            <path
              d={"M3 " + (3 + y * 5) + "h50"}
              stroke="#9fffc8"
              opacity=".08"
            />
          ))}
          <text
            x="28"
            y="41"
            text-anchor="middle"
            font-family="monospace"
            font-size="37"
            font-weight="800"
            fill="#adffdc"
          >
            {code[i] ?? "·"}
          </text>
        </g>
      ))}
    </Panel>
  );
}

export function Bonbon({ n }: { n: number }) {
  return (
    <svg class="mi-sweet" viewBox="0 0 80 60" aria-hidden="true">
      <g stroke="#612e46" stroke-width="2.4" stroke-linejoin="round">
        {n === 0 ? (
          <g transform="rotate(-16 40 30)">
            <path
              d="M22 28L6 15V45L23 35M57 27L74 15V45L55 36"
              fill="#e88464"
            />
            <rect x="19" y="13" rx="16" width="42" height="37" fill="#ffab65" />
            <path
              d="M25 32Q27 19 38 19"
              stroke="#fff2be"
              stroke-width="5"
              fill="none"
              stroke-linecap="round"
            />
          </g>
        ) : n === 1 ? (
          <g>
            <path d="M26 18L45 55M55 19L32 55" stroke-width="5" />
            {[25, 54].map((x, i) => (
              <g transform={"translate(" + x + " " + (24 - i * 5) + ")"}>
                <circle r="17" fill={i ? "#68dac8" : "#ff6a96"} />
                <path
                  stroke="#fff8d3"
                  stroke-width="4"
                  fill="none"
                  d="M0 1C8 -4 -2 -9 -6 -3C-11 7 3 12 8 6Q18 -7 1 -14"
                />
              </g>
            ))}
          </g>
        ) : (
          <g>
            <path d="M41 33L60 7Q62 5 65 8L68 11L50 41" fill="#ffa85e" />
            <path d="M18 26Q28 13 42 25T61 25V39H18Z" fill="#ff5292" />
            <path
              d="M7 28H72L70 34H65Q65 52 53 54H28Q15 53 15 34H7Z"
              fill="#56bcc7"
            />
            <path
              d="M21 38Q20 47 30 48M21 16Q17 9 24 5M36 12Q33 8 38 3"
              stroke="#ffead5"
              fill="none"
              stroke-linecap="round"
              stroke-width="4"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
export function Die({ value }: { value: number }) {
  return (
    <svg class="mi-cube" viewBox="0 0 60 60" aria-hidden="true">
      <rect
        x="3"
        y="7"
        width="54"
        height="50"
        rx="10"
        fill="#b16b47"
        stroke="#663647"
        stroke-width="2"
      />
      <rect
        x="3"
        y="2"
        width="54"
        height="50"
        rx="10"
        fill="#fff9e5"
        stroke="#663647"
        stroke-width="2"
      />
      {[
        [],
        [4],
        [0, 8],
        [0, 4, 8],
        [0, 2, 6, 8],
        [0, 2, 4, 6, 8],
        [0, 2, 3, 5, 6, 8],
      ][value].map((i) => (
        <circle
          cx={16 + 14 * (i % 3)}
          cy={13 + 14 * Math.floor(i / 3)}
          r={value === 1 ? 8 : 5}
          fill={value === 1 ? "#d33b4c" : "#5d3747"}
        />
      ))}
    </svg>
  );
}
export function Bloom({ n }: { n: number }) {
  const petals = n % 3 === 1 ? 6 : n % 3 === 2 ? 9 : 5,
    c = ["#ec7897", "#ffc34f", "#a594ef"][n % 3];
  return (
    <svg aria-hidden="true" viewBox="0 0 80 80">
      <ellipse cx="40" cy="50" rx="32" ry="25" fill="#174b4648" />
      <path
        fill="#6db778"
        stroke="#215540"
        stroke-width="1.7"
        d="M40 40Q17 20 3 42Q7 70 40 40Q64 56 76 29Q46 19 40 40Z"
      />
      {seq(petals).map((i) => (
        <g transform={"rotate(" + (i * 360) / petals + " 40 40)"}>
          <path
            fill={c}
            stroke="#704352"
            stroke-width="1.7"
            d={
              n % 3 === 0
                ? "M40 42Q9 12 35 6L40 10L45 6Q70 12 40 42"
                : "M40 42C9 1 68 -7 40 42"
            }
          />
          <path
            fill="none"
            d="M33 18Q33 11 39 10"
            stroke="#fff8d7"
            stroke-width="3"
            stroke-linecap="round"
          />
        </g>
      ))}
      <circle
        cx="40"
        cy="40"
        r="19"
        fill="#fffae4"
        stroke="#813e43"
        stroke-width="1.7"
      />
    </svg>
  );
}

export function Raceway({
  bank,
  stage,
  turn,
  pot,
}: {
  bank: number[];
  stage: number;
  turn: number | null;
  pot: number;
}) {
  const x = (n: number) => 29 + 5.2 * Math.min(50, n);
  return (
    <svg
      class="mi-scene"
      viewBox="0 0 320 170"
      role="img"
      aria-label={"赛程 " + bank.join(" 比 ") + "，未存 " + pot + " 分"}
    >
      <defs>
        <linearGradient id="pigSky" x2="0" y2="1">
          <stop stop-color={["#6ec9ff", "#e78a9b", "#394473"][stage]} />
          <stop
            offset="1"
            stop-color={["#ffe6a0", "#ffe294", "#e88fac"][stage]}
          />
        </linearGradient>
      </defs>
      <rect width="320" height="170" fill="url(#pigSky)" />
      <Sparks />
      <circle cx="237" cy="33" r="21" fill="#fff7ae" />
      <path
        fill="#fff6de"
        d="M37 28Q36 16 48 18A15 15 0 0 1 77 15Q91 13 92 27ZM255 41Q256 26 270 30Q272 7 292 22Q311 23 311 41"
      />
      <path
        fill="#68ab96"
        d="M0 52Q40 13 107 44Q201 4 251 49Q288 25 320 31V86H0Z"
      />
      <path fill="#a5cf63" d="M0 34Q60 58 130 45Q260 41 320 50V170H0Z" />
      {seq(10).map((i) => (
        <g transform={"translate(" + i * 35 + " " + (44 + ((i * 3) % 8)) + ")"}>
          <path d="M0 8V-7" stroke="#72394f" stroke-width="3" />
          <path fill="#377762" d="M-9 0L0 -20L9 0Z" />
        </g>
      ))}
      <rect
        y="57"
        width="320"
        height="98"
        rx="7"
        fill="#c67454"
        stroke="#fffbda"
        stroke-width="4"
      />
      <path
        d="M0 106H320"
        stroke="#ffefb8"
        stroke-width="3"
        stroke-dasharray="9 6"
      />
      {seq(12).map((i) => (
        <g>
          <rect x="291" y={58 + 8 * i} width="16" height="8" fill="#fff7dc" />
          <rect
            x={291 + 8 * (i % 2)}
            y={58 + 8 * i}
            width="8"
            height="8"
            fill="#3c3248"
          />
        </g>
      ))}
      {[17, 34, 50].map((i) => (
        <g>
          <path
            d={"M" + x(i) + " 55v100"}
            stroke="#ffdfca"
            stroke-dasharray="3 5"
          />
          <circle
            cx={x(i)}
            cy="47"
            r="12"
            fill="#623648"
            stroke="#fff4cf"
            stroke-width="2"
          />
          <text
            x={x(i)}
            y="51"
            text-anchor="middle"
            font-size="12"
            fill="#fff4cf"
          >
            {i}
          </text>
        </g>
      ))}
      {bank.map((score, i) => (
        <g transform={"translate(0 " + (83 + i * 48) + ")"}>
          {turn === i && pot > 0 && (
            <path
              d={"M" + x(score) + " 0H" + x(score + pot)}
              stroke="#ffe278"
              stroke-linecap="round"
              stroke-width="8"
            />
          )}
          <g
            style={{
              transform: "translateX(" + x(score) + "px)",
              transition: "transform .35s ease-out",
            }}
          >
            <ellipse cy="14" rx="22" ry="4" fill="#783c3b77" />
            <g
              stroke="#5c2732"
              stroke-width="1.6"
              fill="#ffafba"
              stroke-linejoin="round"
            >
              <path fill="none" d="M-17 -6q-7 -7 -7 -1q3 5 5 -3q-3 -6 -8 -1" />
              <path d="M-14 1L-17 13H-10L-5 7L8 15H15L12 6Q21 4 18 -8L15 -17L7 -12Q-17 -18 -18 -1Q-18 4 -12 8Z" />
              <path d="M-10 -5L-8 -18L0 -11" />
              <ellipse cx="15" cy="0" rx="7" ry="5" fill="#ed6782" />
              <path
                d="M13 -1v3M17 -1v3M5 -6v3"
                stroke-linecap="round"
                stroke-width="2.4"
              />
              <path
                fill={i ? "#43b1de" : "#e04667"}
                d="M-7 -11Q-3 -6 -4 6L-9 8Q-7 0 -12 -9L-22 -1L-24 -9Z"
              />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

export function SugarLab({
  gain,
  next,
  jar,
  matched,
}: {
  gain: number[];
  next: number;
  jar: number;
  matched: boolean;
}) {
  const colors = ["#ff7399", "#4bd7b8", "#ffc047", "#9c85f1", "#ff875b"];
  function drops(n: number, start: number, base: number, col: number) {
    return (
      <g key={n} class="sp-drops">
        {seq(n).map((i) => (
          <g
            transform={
              "translate(" +
              (start + 15 * (i % col)) +
              " " +
              (base - Math.floor(i / col) * 14 - (i % 2) * 2) +
              ")"
            }
          >
            <circle
              r="8"
              fill={colors[(i * 3 + n) % 5]}
              stroke="#89445b"
              stroke-width="1.5"
            />
            <path
              d="M-5 -2Q-4 -5 -1 -5"
              stroke="white"
              stroke-width="2.6"
              stroke-linecap="round"
              fill="none"
            />
          </g>
        ))}
      </g>
    );
  }
  return (
    <svg
      class="sp-lab"
      viewBox="0 0 340 176"
      aria-label={
        "试算我得" +
        gain[0] +
        "颗，TA 得" +
        gain[1] +
        "颗，罐内剩" +
        next +
        "颗"
      }
    >
      <defs>
        <linearGradient id="glass">
          <stop stop-color="#8dd9df" />
          <stop offset=".2" stop-color="#e7ffff" />
          <stop offset=".52" stop-color="#daf5ef" />
          <stop offset=".83" stop-color="#bef2f1" />
          <stop offset="1" stop-color="#70b9c6" />
        </linearGradient>
        <linearGradient id="ruby" x2="0" y2="1">
          <stop stop-color="#ff8a99" />
          <stop offset="1" stop-color="#ca4964" />
        </linearGradient>
        <linearGradient id="bluecup" x2="0" y2="1">
          <stop stop-color="#67cde8" />
          <stop offset="1" stop-color="#5582ce" />
        </linearGradient>
      </defs>
      <rect width="340" height="176" fill="#ffe3bf" />
      {seq(20).map((i) => (
        <path
          d={"M" + (18 * i - 40) + " 0l-33 176"}
          stroke="#fff5ce"
          stroke-width="9"
          opacity=".52"
        />
      ))}
      <rect y="142" width="340" height="34" fill="#d99166" />
      <path d="M0 150H340M0 170H340" stroke="#b76252" stroke-width="2" />
      <ellipse cx="170" cy="157" rx="54" ry="9" fill="#88464866" />
      {gain.map((n, i) => (
        <g transform={"translate(" + (i === 0 ? 56 : 284) + " 0)"}>
          <ellipse cy="158" rx="44" ry="7" fill="#88464866" />
          <circle
            cy="44"
            r="29"
            fill={i ? "#265389" : "#9c3658"}
            stroke="#fff3dc"
            stroke-width="3"
          />
          <text text-anchor="middle" y="35" fill="white" font-size="12">
            {i ? "TA" : "我"}
          </text>
          <text text-anchor="middle" y="58" fill="#fff6d4" font-size="23">
            +{n}
          </text>
          <path
            d="M-44 119Q-45 158 0 158T44 119"
            fill={i ? "url(#bluecup)" : "url(#ruby)"}
            stroke="#7c3a4c"
            stroke-width="2"
          />
          <ellipse
            cy="118"
            rx="44"
            ry="10"
            fill="#9e5c65"
            stroke="#874550"
            stroke-width="2"
          />
          {drops(n, -30, 116, 5)}
          <path
            d="M-44 118Q0 136 44 118"
            fill="none"
            stroke="#fff3ce"
            stroke-width="4"
            stroke-linecap="round"
          />
          <path
            d="M-33 133Q-27 142 -18 144"
            stroke="#fff7e8"
            stroke-width="4"
            stroke-linecap="round"
            fill="none"
          />
        </g>
      ))}
      <path
        d="M134 28H206V46Q220 54 220 66V139Q220 157 202 157H138Q120 157 120 139V66Q120 53 134 46Z"
        fill="url(#glass)"
        stroke="#62435a"
        stroke-width="3"
      />
      {drops(next, 139, 142, 5)}
      <path
        d="M139 51Q130 55 130 70V92"
        stroke="white"
        stroke-width="5"
        stroke-linecap="round"
        fill="none"
      />
      <rect
        x="126"
        y="18"
        width="88"
        height="21"
        rx="6"
        stroke="#663145"
        fill="url(#ruby)"
        stroke-width="3"
      />
      <path
        d="M134 24H202"
        stroke="#fff4d2"
        stroke-width="3"
        stroke-linecap="round"
      />
      <rect
        x="131"
        y="59"
        width="78"
        height="52"
        rx="9"
        fill="#fff6d4"
        stroke={matched ? "#51ad72" : "#cf925b"}
        stroke-width="2"
      />
      <text x="170" y="77" fill="#8b5343" font-size="12" text-anchor="middle">
        分糖后余量
      </text>
      <text x="170" y="100" fill="#813454" font-size="19" text-anchor="middle">
        {jar} → {next}
      </text>
      {[0, 1].map((i) => (
        <path
          d={
            i
              ? "M232 84H255L248 77M255 84L248 91"
              : "M108 84H85L92 77M85 84L92 91"
          }
          fill="none"
          stroke={matched ? "#358860" : "#bc694a"}
          stroke-width="4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      ))}
    </svg>
  );
}
