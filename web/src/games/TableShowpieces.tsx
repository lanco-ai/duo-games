// Draw only public totals on the boats. The amber marker is the local score preview.
export function Speedboats({
  turn,
  scores,
  trial,
}: {
  turn: number;
  scores: number[];
  trial: number;
}) {
  const heat = turn < 4 ? 0 : turn < 10 ? 1 : 2;
  const at = (score: number) => 54 + Math.min(1, score / 230) * 212;
  return (
    <svg viewBox="0 0 340 130" class="ts-harbour" aria-hidden="true">
      <defs>
        <linearGradient id="ts-sky" x2="0" y2="1">
          <stop stop-color={["#2cbad9", "#ea786d", "#272652"][heat]} />
          <stop
            offset="1"
            stop-color={["#c6fff8", "#ffda8a", "#a288d3"][heat]}
          />
        </linearGradient>
        <linearGradient id="ts-sea" x2=".2" y2="1">
          <stop stop-color={["#36cec7", "#4eabb8", "#286596"][heat]} />
          <stop offset="1" stop-color="#00557a" />
        </linearGradient>
      </defs>
      <path fill="url(#ts-sky)" d="M0 0H340V48H0Z" />
      <circle cx="248" cy="27" r="17" fill="#fff1ad" />
      <path
        fill="#ffffff94"
        d="M3 17q17-13 31-6q10-11 22 0l30 6M144 26q16-8 21-4q10-10 18 0l29 4"
      />
      <path
        d="M0 48V28L21 25 48 39 93 22 119 35 175 29 214 42 265 30 306 41 340 25V48"
        fill="#427b92"
      />
      <path
        fill="#1b5866"
        d="M0 48V35L60 39 86 31 141 41 207 43 288 34 340 43V48"
      />
      {[15, 33, 49, 61, 128, 147, 173, 270].map((x, i) => (
        <g transform={"translate(" + x + " " + (39 + (i % 3)) + ")"}>
          <rect x="-6" y="-8" width="13" height="12" fill="#fff1c5" />
          <path d="M-8-7L0-14 9-7" fill="#bd584a" />
          <path d="M-3-5v4M3-5v4" stroke="#16647e" stroke-width="3" />
        </g>
      ))}
      <path d="M299 43L303 16H314L319 43" fill="#fff7d5" />
      <path fill="#e75646" d="M300 33L301 26H316L317 33M298 17L309 7L319 17" />
      <path d="M301 19H316M299 24H318" stroke="#17476a" stroke-width="2" />
      <path d="M0 45H340V130H0Z" fill="url(#ts-sea)" />
      {Array.from({ length: 39 }, (_, i) => (
        <path
          d={
            "M" +
            ((i * 89) % 339) +
            " " +
            (47 + ((i * 37) % 79)) +
            "h" +
            ((i % 5) + 4)
          }
          stroke="#b1f5f5"
          stroke-width={i % 2 ? 1 : 2}
          opacity=".65"
        />
      ))}
      <path d="M313 39V121" stroke="#fcedbe" stroke-width="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          x={314 + (i % 4) * 5}
          y={39 + 5 * Math.floor(i / 4)}
          width="5"
          height="5"
          fill={(i + Math.floor(i / 4)) % 2 ? "#192746" : "#fff"}
        />
      ))}
      <path
        d="M0 86H340"
        stroke="#b5fbef"
        stroke-dasharray="2 9"
        stroke-linecap="round"
        stroke-width="3"
      />
      {[0, 1].map((i) => {
        const colour = i ? "#3053b6" : "#e94936",
          y = i ? 119 : 76;
        return (
          <g transform={"translate(0 " + y + ")"}>
            {i === 0 && trial > 0 && (
              <g
                transform={"translate(" + (at(scores[0] + trial) + 32) + " 0)"}
              >
                <path d="M0-23V1" stroke="#ffdc6d" stroke-width="2" />
                <path d="M0-23H21L15-17L21-11H0" fill="#ffdc6d" />
              </g>
            )}
            <g
              style={{
                transform: "translateX(" + at(scores[i]) + "px)",
                transition: "transform .45s ease-out",
              }}
            >
              <path
                d="M-26-3Q-44-17-62-6L-49-5L-68 2H28L-16 6L-34 5L-49 9"
                fill="#c1ffff"
              />
              <ellipse cy="1" rx="35" ry="2" fill="#09375699" />
              <path
                d="M-25-8L-20-18H-4L-2-25H6L23-12L18-6Z"
                fill="#fff6dc"
                stroke="#243c56"
                stroke-width="1.6"
              />
              <path d="M-1-22H5L14-16H-4M-16-16H-7L-8-12H-19Z" fill="#255574" />
              <path
                d="M-31-11L34-15L22-2Q-5 2-29-3Z"
                fill={colour}
                stroke="#23354c"
                stroke-width="1.5"
              />
              <path d="M-30-9L32-14L28-10L-1-6L-22-6" fill="#fff9d0" />
              <path d="M-30-6L-35-6L-35-12L-30-12Z" fill="#153452" />
              <path d="M-9-19V-30" stroke="#253853" stroke-width="1.5" />
              <path d="M-9-30L-21-27L-9-24" fill={colour} />
            </g>
            <g transform="translate(268 -32)">
              <rect
                width="42"
                height="19"
                rx="6"
                fill={colour}
                stroke="#fff7db"
              />
              <text
                x="21"
                y="14"
                fill="white"
                font-size="12"
                font-weight="bold"
                text-anchor="middle"
              >
                {i ? "TA" : "我"} {scores[i]}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Prize({ name }: { name: string }) {
  if (name.includes("拥抱"))
    return (
      <g stroke="#633548" stroke-width="1.8">
        {[0, 1].map((i) => (
          <g transform={i ? "scale(-1 1) translate(-2 0)" : "translate(0 3)"}>
            <path
              d="M-32 23Q-33 3-20 1Q4-6 0 22L-3 28H-30Z"
              fill={i ? "#b58a68" : "#fff4de"}
            />
            <path
              d="M-34-10Q-43-26-28-23Q-16-30-8-21Q5-23 0-11Q5 9-17 9T-34-10"
              fill={i ? "#dda978" : "#fff5de"}
            />
            <path d="M-22-7Q-19-4-16-7M-9-7Q-6-4-4-7" fill="none" />
            <ellipse cx="-12" cy="-3" rx="3" ry="1.5" fill="#744039" />
            <circle cx="-25" cy="-2" r="3" fill="#ffac99" stroke="none" />
          </g>
        ))}
        <path
          d="M-23 13Q-3 28 3 17Q8 9-16 5M23 13Q3 28-3 17Q-8 9 16 5"
          fill="#fff1da"
        />
        <path d="M0-24C-21-34-5-47 0-37C5-47 21-34 0-24" fill="#f35767" />
      </g>
    );
  if (/海边|日出/.test(name))
    return (
      <g>
        <circle r="34" fill="#ffae5b" />
        <circle r="29" fill={name.includes("日出") ? "#f79378" : "#69cbdf"} />
        <circle cy="-7" r="13" fill="#ffed97" />
        <path d="M-29 0Q-20-5-8 0T12 0T29 0A29 29 0 0 1-29 0" fill="#168caa" />
        <path d="M-20 8H20M-10 15H10" stroke="#fff2af" stroke-width="3" />
        <path
          d="M-24-12q4-6 9 0q4-6 9 0"
          stroke="#583a41"
          stroke-width="2"
          fill="none"
        />
      </g>
    );
  if (/火锅|做饭/.test(name))
    return (
      <g>
        <path
          d="M-17-12Q-26-22-16-29M2-14Q-8-24 3-35M19-11Q9-21 18-29"
          fill="none"
          stroke="#fff6cf"
          stroke-width="3"
        />
        <path
          d="M-31 0Q-30 31 0 29T31 0"
          fill="#b63748"
          stroke="#5f2b49"
          stroke-width="3"
        />
        <ellipse
          rx="30"
          ry="12"
          fill="#f78731"
          stroke="#ffe7af"
          stroke-width="4"
        />
        <ellipse rx="8" ry="5" fill="#ffedbd" />
        <path d="M-18-7L-11 5M9 4L17-7" stroke="#4f9f62" stroke-width="6" />
        <path
          d="M-24 15Q0 24 24 15"
          stroke="#f7af49"
          stroke-width="3"
          fill="none"
        />
      </g>
    );
  if (/奶茶/.test(name))
    return (
      <g>
        <path d="M5-9L16-38" stroke="#df6383" stroke-width="8" />
        <path
          d="M-24-18H24L18 29H-18Z"
          fill="#f7c080"
          stroke="#fff8d7"
          stroke-width="3"
        />
        <rect x="-28" y="-23" width="56" height="8" rx="4" fill="#fffadc" />
        {[-1, 0, 1].map((i) => (
          <circle cx={10 * i} cy={i === 0 ? 14 : 21} r="5" fill="#633749" />
        ))}
      </g>
    );
  if (/合照|电影/.test(name))
    return (
      <g>
        <rect
          x="-34"
          y="-17"
          width="68"
          height="46"
          rx="7"
          fill="#1c3254"
          stroke="#e7ac5c"
          stroke-width="3"
        />
        {name.includes("电影") ? (
          <g>
            <path d="M-34-25L32-39V-26L-34-12Z" fill="#fff1c5" />
            <path
              d="M-25-15l5-12M-8-18l5-12M9-22l5-12"
              stroke="#2a2440"
              stroke-width="7"
            />
            <path d="M-8-6L11 6L-8 18Z" fill="#ffe9b6" />
          </g>
        ) : (
          <g>
            <rect
              x="-15"
              y="-26"
              width="32"
              height="12"
              rx="4"
              fill="#ffd697"
            />
            <circle
              r="17"
              cy="6"
              fill="#50afc6"
              stroke="#fffac8"
              stroke-width="4"
            />
            <circle r="11" cy="6" fill="#233253" />
            <circle r="4" cx="-5" fill="#fff" />
          </g>
        )}
      </g>
    );
  if (/花/.test(name))
    return (
      <g>
        <path d="M-28-5H28L7 30H-7Z" fill="#fff2bb" />
        <path d="M-6 10L-27-20L-8-12L-2-30L10-13L30-21L14 2Z" fill="#478561" />
        {[-1, 1, 0].map((i) => (
          <g transform={"translate(" + i * 18 + " " + (i ? -12 : 0) + ")"}>
            {Array.from({ length: 6 }, (_, j) => (
              <circle
                transform={"rotate(" + j * 60 + ")"}
                cy="-8"
                r="7"
                fill={i ? "#f3708a" : "#d93353"}
              />
            ))}
            <circle r="6" fill="#ffe795" />
          </g>
        ))}
        <path d="M-15 12L15 22V12L-15 22Z" fill="#e65a68" />
      </g>
    );
  if (/周末/.test(name))
    return (
      <g>
        <path d="M9-33A32 32 0 1 0 31 15Q-6 19 9-33" fill="#ffe580" />
        <path d="M10-11L15-25L20-11L34-7L20-2L15 10L10-2L-1-7" fill="#fff9df" />
      </g>
    );
  if (/手写/.test(name))
    return (
      <g transform="rotate(-12)">
        <rect
          x="-33"
          y="-23"
          width="66"
          height="46"
          fill="#fff5d7"
          stroke="#fdbf66"
          stroke-width="3"
        />
        <path
          d="M-33-23L0 5L33-23M-33 23L-8 0M33 23L8 0"
          stroke="#d28653"
          stroke-width="3"
          fill="none"
        />
        <circle r="9" fill="#bc254c" />
      </g>
    );
  return (
    <g transform="rotate(10)">
      <path
        d="M-14-10V-29H14V-10"
        stroke="#ffe5a4"
        stroke-width="5"
        fill="none"
      />
      <rect
        x="-33"
        width="66"
        height="45"
        y="-16"
        rx="6"
        fill="#e97642"
        stroke="#ffdc93"
        stroke-width="4"
      />
      <path d="M-20-15V29M20-15V29" stroke="#97423a" stroke-width="6" />
      <rect x="-10" y="-5" width="20" height="10" fill="#458999" />
    </g>
  );
}

export function Mallet({ sealed }: { sealed: boolean }) {
  return (
    <svg
      viewBox="0 0 76 52"
      aria-hidden="true"
      class="ts-mallet"
      data-sealed={sealed}
    >
      <path
        d="M2 50V44Q25 35 46 44V50Z"
        fill="#d98a4d"
        stroke="#ffcd82"
        stroke-width="2"
      />
      <g transform="rotate(-22 24 23)" stroke="#592239" stroke-width="2">
        <path d="M24 21H69Q76 26 69 31L24 28Z" fill="#cd8046" />
        <rect x="13" y="8" width="22" height="31" rx="4" fill="#9c4936" />
        <rect x="12" y="20" width="24" height="8" fill="#ffdb75" />
        <rect x="9" y="5" width="30" height="9" rx="3" fill="#f4aa58" />
        <rect x="9" y="34" width="30" height="9" rx="3" fill="#f4aa58" />
        <path d="M12 7H35M12 36H35" stroke="#fffabe" />
      </g>
    </svg>
  );
}

export function Spotlight({
  name,
  value,
  bid,
  purse,
  locked,
}: {
  name: string;
  value: number;
  bid: number;
  purse: number[];
  locked: boolean;
}) {
  return (
    <svg
      class="ts-spot"
      viewBox="0 0 340 178"
      role="img"
      aria-label={
        name +
        "，心动值 " +
        value +
        "。我剩 " +
        purse[0] +
        "，TA 剩 " +
        purse[1]
      }
    >
      <defs>
        <linearGradient id="ts-curtain" x2="0" y2="1">
          <stop stop-color="#1d1a36" />
          <stop offset="1" stop-color="#923850" />
        </linearGradient>
        <linearGradient id="ts-light" x2="0" y2="1">
          <stop stop-color="#ffecaf" stop-opacity=".7" />
          <stop offset="1" stop-color="#ffcf6a" stop-opacity=".08" />
        </linearGradient>
        <linearGradient id="ts-brass">
          <stop stop-color="#ad6935" />
          <stop offset=".5" stop-color="#ffdf91" />
          <stop offset="1" stop-color="#ba6733" />
        </linearGradient>
      </defs>
      <path d="M0 0H340V178H0Z" fill="url(#ts-curtain)" />
      {[0, 1].map((i) => (
        <g transform={i ? "translate(340 0) scale(-1 1)" : ""}>
          <path d="M95 10L122 4L245 111H91Z" fill="url(#ts-light)" />
          <path d="M0 0H90Q70 41 5 73L51 178H0" fill="#922949" />
          <path d="M0 0H62Q41 53 4 60L18 178H0" fill="#c9465b" />
          <path d="M0 0H39Q22 35 0 41" fill="#7a1739" />
          <path
            d="M0 53Q54 38 77 0"
            stroke="#ffc266"
            stroke-width="3"
            fill="none"
          />
          <path d="M80 0L95 22L126 7L118 0" fill="#363451" />
          <path d="M96 20L125 6" stroke="#fff3a9" stroke-width="4" />
          {Array.from({ length: 7 }, (_, k) => (
            <path
              transform={
                "translate(" +
                (57 + k * 14) +
                " " +
                (((k * 19) % 73) + 18) +
                ")"
              }
              d="M-3 0L-1-1L0-5L1-1L3 0L1 1L0 5L-1 1Z"
              fill="#fff6b4"
            />
          ))}
        </g>
      ))}
      <ellipse cx="170" cy="166" rx="156" ry="18" fill="#371d39" />
      <rect
        x="95"
        y="103"
        width="150"
        height="63"
        fill="url(#ts-brass)"
        rx="10"
      />
      <rect x="99" y="110" width="142" height="52" rx="9" fill="#6d2339" />
      <ellipse cx="170" cy="104" rx="77" ry="10" fill="#ffdf95" />
      <ellipse cx="170" cy="103" rx="69" ry="7" fill="#da7054" />
      <ellipse cx="170" cy="102" rx="40" ry="4" fill="#8c3247" />
      <g transform="translate(170 62) scale(1.24)" class="ts-prize">
        <Prize name={name} />
      </g>
      <g text-anchor="middle" font-weight="bold">
        <text x="170" y="134" fill="#fff7db" font-size="16">
          {name}
        </text>
        <text x="170" y="154" fill="#ffd979" font-size="14">
          ♥ {value} 心动值
        </text>
        {[0, 1].map((i) => (
          <g transform={"translate(" + (i ? 299 : 41) + " 96)"}>
            <g transform={i ? "scale(-1 1)" : ""}>
              <path
                d="M-37 72V48Q-37 20-12 14H17Q34 24 32 71"
                fill={i ? "#257d99" : "#c03955"}
                stroke="#301f3c"
                stroke-width="3"
              />
              <path d="M-9 20L9 51L18 21Z" fill="#fffce4" />
              <path d="M-5 22L16 31V19L-5 30Z" fill="#4c2348" />
              <path
                d="M-33-9L-28-42L-8-28Q0-30 11-29L31-41L30-11Q44 20 0 21T-33-9"
                fill={i ? "#efba7a" : "#fff4dc"}
                stroke="#422744"
                stroke-width="3"
                stroke-linejoin="round"
              />
              <path
                d="M-26-21L-25-34L-16-24M19-25L27-34L26-22"
                fill="#fc949b"
              />
              <path
                d="M-8-29L-4-17L1-29L6-17L11-29"
                fill={i ? "#bd6a3b" : "#e9ab81"}
              />
              <ellipse cx="-4" cy="-6" rx="4" ry="6" fill="#301d32" />
              <ellipse cx="21" cy="-7" rx="4" ry="6" fill="#301d32" />
              <path d="M-4-9h1M21-10h1" stroke="white" stroke-width="3" />
              <path
                d="M4 4Q6 8 10 3Q14 8 16 4"
                stroke="#512838"
                stroke-width="2"
                fill="none"
              />
              <path d="M6-1H14L10 3" fill="#bf4b56" />
              <ellipse cx="-15" cy="2" rx="6" ry="3" fill="#fba496" />
              <path
                d="M-18-2L-38-6M-19 5L-37 9"
                stroke="#6f4053"
                stroke-width="1.5"
              />
            </g>
            <g
              transform={
                "translate(" +
                (i ? -27 : 27) +
                " " +
                (!i && locked ? 6 : 28) +
                ")"
              }
            >
              <path d="M0 0V34" stroke="#f5bc68" stroke-width="5" />
              <circle
                r="20"
                fill={i ? "#234368" : "#96244c"}
                stroke="#ffdc96"
                stroke-width="3"
              />
              <text fill="#fff6d5" font-size="16" y="5">
                {i ? "?" : bid}
              </text>
            </g>
            <rect x="-38" y="55" width="76" height="23" rx="9" fill="#28182f" />
            <text fill="#ffeba4" font-size="13" y="71">
              {i ? "TA" : "我"} ♥ {purse[i]}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
