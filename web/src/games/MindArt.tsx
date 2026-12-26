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
export function Ring({
  left,
  right,
  mid,
  sub,
  mint = false,
}: {
  left: number;
  right: number;
  mid: string;
  sub: string;
  mint?: boolean;
}) {
  return (
    <Panel fill={mint ? "#1a6667" : "#352444"}>
      <path fill={mint ? "#329d90" : "#cb4848"} d="M0 0H151L103 108H0Z" />
      <path fill={mint ? "#31729a" : "#395398"} d="M215 0H320V108H167Z" />
      <path
        stroke="#fff2c8"
        opacity=".18"
        stroke-width="4"
        d="M0 21H131M0 55H100M0 89H106M220 21H320M226 55H320M202 89H320"
      />
      <Sparks />
      {[left, right].map((n, i) =>
        n < 0 ? (
          <g>
            <circle
              cx="264"
              cy="54"
              r="32"
              fill="#163955"
              stroke="#97c7d6"
              stroke-width="2"
              stroke-dasharray="5 5"
            />
            <text
              x="264"
              y="68"
              font-weight="900"
              text-anchor="middle"
              font-size="41"
              fill="#f1e5b3"
            >
              ?
            </text>
          </g>
        ) : (
          <g transform={i ? "translate(320 0) scale(-1 1)" : ""}>
            <path
              d="M-4 69L40 56L53 91L0 117Z"
              fill={i ? "#27396a" : "#922a40"}
              stroke="#2f2132"
              stroke-width="3"
            />
            <g transform="translate(25 19) rotate(62 42 38)">
              <Palm
                n={n}
                tone={i ? "#f8ce96" : "#ffa26d"}
                band={i ? "#478cdb" : "#ff6257"}
              />
            </g>
          </g>
        ),
      )}
      <path fill="#1a1634" opacity=".8" d="M122 20H207L195 84H110Z" />
      <text
        x="159"
        y="48"
        fill="#ffe488"
        text-anchor="middle"
        font-size="18"
        font-weight="900"
      >
        {mid}
      </text>
      <text x="159" y="69" fill="white" font-size="12" text-anchor="middle">
        {sub}
      </text>
    </Panel>
  );
}
function Petals({ color, n }: { color: string; n: number }) {
  return (
    <g stroke="#872e40" stroke-width="1.2">
      {seq(n).map((i) => (
        <ellipse
          cy="-13"
          ry="14"
          rx="7.5"
          fill={color}
          transform={"rotate(" + (360 * i) / n + ")"}
        />
      ))}
      <circle r="10" fill="#ffa934" />
      <circle r="4" fill="#ffee8f" stroke="none" />
    </g>
  );
}
export function Garden({
  season,
  prize,
  pot,
}: {
  season: number;
  prize: number;
  pot: number;
}) {
  const color = ["#ff7e75", "#e28cff", "#ffe9a3"][season];
  return (
    <Panel fill={["#95d7ce", "#e0abb9", "#293d64"][season]}>
      <circle cx="48" cy="23" r="17" fill="#fffbc8" />
      <path d="M0 43Q50 8 170 67T320 30V108H0" fill="#479878" />
      <path d="M0 70Q26 38 143 83T320 64V108H0" fill="#265a50" />
      {[18, 54, 101, 217, 265, 300].map((x, i) => (
        <g
          transform={
            "translate(" +
            x +
            " " +
            [68, 44, 83, 73, 42, 68][i] +
            ") scale(" +
            [0.7, 1.24, 0.77, 0.8, 1.16, 0.86][i] +
            ")"
          }
        >
          <path d="M0 0V76" stroke="#aada78" stroke-width="3" />
          <path
            d="M0 40Q-21 42 -23 25Q-6 24 0 40Q6 21 20 22Q18 38 0 40"
            fill="#8bd47e"
            stroke="#296348"
          />
          <Petals n={6 + (i % 4)} color={i % 2 ? color : "#fff4db"} />
        </g>
      ))}
      <rect
        x="111"
        y="9"
        width="98"
        height="89"
        rx="41"
        fill="#fff3cc"
        stroke="#174e43"
        stroke-width="3"
      />
      <text
        x="160"
        y="31"
        text-anchor="middle"
        fill="#945345"
        font-size="11"
        font-weight="700"
      >
        本轮花分
      </text>
      <text
        x="160"
        y="66"
        text-anchor="middle"
        fill="#153c38"
        font-size="36"
        font-weight="900"
      >
        {prize}
      </text>
      <text x="160" y="84" text-anchor="middle" fill="#975344" font-size="11">
        {pot ? "累积 +" + pot : "没留花"}
      </text>
      <Sparks />
    </Panel>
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
export function Sweets({ jar, both }: { jar: number; both: number }) {
  return (
    <Panel fill="#ffb5b0">
      {seq(10).map((i) => (
        <path
          d={"M" + i * 36 + " 0L" + (i * 36 - 49) + " 108"}
          stroke="#ffe0c7"
          opacity=".7"
          stroke-width="18"
        />
      ))}
      <path d="M0 79H320V108H0Z" fill="#9c4564" />
      <ellipse cx="72" cy="91" rx="52" ry="10" fill="#752f59" />
      <g stroke="#733456" stroke-width="3">
        <rect x="44" y="11" width="55" height="15" rx="6" fill="#ef4d72" />
        <rect x="36" y="25" width="73" height="67" rx="18" fill="#fff4df" />
        {seq(jar + 3).map((i) => (
          <circle
            cx={52 + (i % 3) * 18 + Math.sin(i) * 3}
            cy={79 - Math.floor(i / 3) * 14}
            r="9"
            fill={["#af84e6", "#f45b7a", "#4dc6c3", "#ffae3f"][i % 4]}
            stroke-width="1.6"
          />
        ))}
        <path
          d="M44 53V45Q44 36 53 36"
          stroke="#fff"
          stroke-width="6"
          fill="none"
          stroke-linecap="round"
        />
      </g>
      <rect
        x="126"
        y="15"
        width="180"
        height="76"
        rx="24"
        fill="#fffae0"
        stroke="#7f3353"
        stroke-width="2.4"
      />
      <text x="216" y="37" text-anchor="middle" fill="#63324a" font-size="12">
        双人分享 {both} 次
      </text>
      <text
        x="215"
        y="66"
        text-anchor="middle"
        fill="#a53559"
        font-size="20"
        font-weight="900"
      >
        下次各得 {3 + jar} 颗
      </text>
    </Panel>
  );
}
export function Radio({ signal, track }: { signal: number; track: number[] }) {
  return (
    <Panel fill="#244654">
      <rect
        x="6"
        y="6"
        width="308"
        height="96"
        rx="12"
        fill="#dc8859"
        stroke="#0f2b3b"
        stroke-width="2"
      />
      <rect x="16" y="15" width="68" height="78" rx="10" fill="#603e32" />
      {seq(8).map((i) => (
        <path
          d={"M27 " + (26 + i * 8) + "h46"}
          stroke="#f9c275"
          stroke-width="3.5"
          stroke-linecap="round"
        />
      ))}
      <rect
        x="94"
        y="16"
        width="208"
        height="76"
        rx="9"
        fill="#0e3039"
        stroke="#fff3ba"
        stroke-width="2"
      />
      {seq(22).map((i) => (
        <path
          d={"M" + (106 + 9 * i) + " 26v" + (i % 3 ? 4 : 9)}
          stroke="#b8eadd"
          stroke-width="1.8"
        />
      ))}
      <path
        d={"M" + (106 + signal * 9.4) + " 17v20"}
        stroke="#ff8962"
        stroke-width="3"
      />
      <text x="111" y="58" fill="#ffe69d" font-weight="800" font-size="16">
        双人电台
      </text>
      <text
        x="285"
        y="58"
        fill="#9ffce1"
        text-anchor="end"
        font-weight="800"
        font-size="18"
      >
        {signal} / 20
      </text>
      {seq(8).map((i) => (
        <rect
          x={110 + i * 22.5}
          y="70"
          width="16.5"
          height="10"
          rx="3"
          fill={
            track[i] === undefined
              ? "#516673"
              : track[i]
                ? "#6adab6"
                : "#ee8665"
          }
        />
      ))}
    </Panel>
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
export function Piggy({ pot, stage }: { pot: number; stage: number }) {
  return (
    <Panel fill={["#82d8ce", "#ffaa73", "#8e92cc"][stage]}>
      <path d="M0 81Q71 55 168 79T320 77V108H0Z" fill="#ffdb87" />
      <Sparks />
      <ellipse cx="77" cy="93" rx="61" ry="9" fill="#ae5038" opacity=".39" />
      <g
        stroke="#633447"
        stroke-width="2.7"
        stroke-linejoin="round"
        fill="#ff8a9e"
      >
        <path d="M124 55Q153 56 141 44C133 39 132 49 149 48" fill="none" />
        <path d="M46 73V95H62L65 81M90 83L94 95H108V72" />
        <ellipse cx="79" cy="56" rx="47" ry="34" fill="#ffafb1" />
        <path d="M49 32L59 10Q70 14 71 37" />
        <ellipse cx="35" cy="63" rx="16" ry="14" fill="#f57f94" />
        <g fill="#603147" stroke="none">
          <circle cx="48" cy="46" r="3" />
          <circle cx="30" cy="63" r="2.5" />
          <circle cx="40" cy="63" r="2.5" />
        </g>
        <circle cx="62" cy="60" r="6" fill="#ff7386" stroke="none" />
        <path d="M78 30H102" stroke-linecap="round" stroke-width="5" />
        <circle cx="90" cy="18" r="11" fill="#ffc24b" />
        <path d="M90 14V22" stroke="#af6625" />
      </g>
      <rect
        x="164"
        y="15"
        width="131"
        height="78"
        rx="30"
        fill="#fffae1"
        stroke="#754152"
        stroke-width="2.5"
      />
      <text
        x="230"
        y="42"
        text-anchor="middle"
        font-weight="700"
        fill="#82485a"
        font-size="13"
      >
        还没存下
      </text>
      <text
        x="230"
        y="76"
        text-anchor="middle"
        font-weight="900"
        font-size="30"
        fill="#633447"
      >
        {pot} 分
      </text>
    </Panel>
  );
}
