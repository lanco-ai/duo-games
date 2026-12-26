import "./evening.css";
export function Camp({ links }: { links: number }) {
  return (
    <svg class="echo-camp" viewBox="0 0 320 145" aria-hidden="true">
      <defs>
        <linearGradient id="horizon" x2="0" y2="1">
          <stop stop-color="#291951" />
          <stop offset=".7" stop-color="#a26189" />
          <stop offset="1" stop-color="#fabe84" />
        </linearGradient>
      </defs>
      <rect width="320" height="145" fill="url(#horizon)" />
      <circle cx="235" cy="42" r="27" fill="#ffeda9" />
      <circle cx="222" cy="34" r="25" fill="#513263" />
      {Array.from({ length: 29 }, (_, i) => (
        <circle
          cx={(i * 47) % 320}
          cy={(i * i * 29) % 81}
          fill="#fff3ca"
          r={(i % 3) * 0.62 + 0.4}
        />
      ))}
      <path
        d="M0 83L58 34L88 56L108 46L176 93L260 59L320 83V145H0"
        fill="#5e4a80"
      />
      <path d="M0 78L62 68L150 103L320 55V145H0" fill="#35295c" />
      {[8, 30, 53, 275, 294, 311].map((x, i) => (
        <path
          transform={"translate(" + x + " " + (36 + (i % 3) * 14) + ")"}
          fill="#171b3a"
          d="M0 0l-14 34h6l-13 26h9l-13 30h49L12 60h10L8 34h6Z"
        />
      ))}
      <ellipse cx="154" cy="152" rx="207" ry="50" fill="#171b3a" />
      <path d="M38 123l42-60h52l34 52-74 9Z" fill="#f59a49" />
      <path d="M38 123l42-60 22 61Z" fill="#ffd781" />
      <path d="M56 124l22-46 9 46Z" fill="#50283c" />
      <path
        d="M180 126l42-9m-42 0 42 9"
        stroke="#bc7559"
        stroke-width="6"
        stroke-linecap="round"
      />
      <g
        transform={
          "translate(201 113) scale(" + (1 + Math.min(links, 6) * 0.08) + ")"
        }
      >
        <path
          d="M-10 7Q-22 2-11-14L-7-9L-2-32Q22-10 11 4Q5 11-10 7"
          fill="#ff6333"
        />
        <path d="M-5 6L0-15 7 5Z" fill="#fff487" />
      </g>
    </svg>
  );
}
export function Orbit({ round, count }: { round: number; count: number }) {
  return (
    <svg class="mind-map" viewBox="0 0 320 57">
      <path
        d="M18 29 Q84 -16 159 29 T302 29"
        fill="none"
        stroke="#daaffc"
        stroke-width="2"
        stroke-dasharray="3 4"
      />
      {Array.from({ length: count }, (_, i) => {
        const x = i / (count - 1);
        const y =
          29 + (x < 0.5 ? -1 : 1) * Math.sin((x * Math.PI * 2) % Math.PI) * 18;
        return (
          <g transform={"translate(" + (18 + x * 284) + " " + y + ")"}>
            <circle
              r={i === round ? 10 : 5}
              fill={i <= round ? "#ffda72" : "#967cbe"}
            />
            {i === round && (
              <ellipse
                ry="5"
                rx="16"
                transform="rotate(-27)"
                stroke="#fffbd7"
                fill="none"
                stroke-width="2"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
export function SkyChart({
  stars,
  total,
  i,
}: {
  stars: number;
  total: number;
  i: number;
}) {
  return (
    <div class="sky-chart">
      <svg viewBox="0 0 196 60">
        <path
          d="M0 55L19 46L32 50L53 42L78 56L120 39L142 42L165 26L196 45V60H0"
          fill="#6f86ce"
        />
        <path d="M0 60L48 49L74 55L134 48L173 33L196 39V60" fill="#254276" />
        {Array.from({ length: total }, (_, k) => (
          <g
            transform={
              "translate(" +
              (10 + (174 * k) / Math.max(total - 1, 1)) +
              " " +
              (17 + Math.sin(k * 1.6) * 9) +
              ")"
            }
            fill={k <= i ? "#ffda6e" : "#becbf8"}
          >
            <path d="M0-7L2-2L6 0L2 2L0 7L-2 2L-6 0L-2-2Z" />
          </g>
        ))}
      </svg>
      <b>★ {stars}　星图</b>
    </div>
  );
}
export function Train({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 320 70" class="sun-train">
      <rect
        width="320"
        height="70"
        fill={n < 2 ? "#ffdfa1" : n < 4 ? "#eea37c" : "#9384b6"}
      />
      <circle cx={225 + n * 13} cy={25 + n * 6} r="18" fill="#fff4bd" />
      <path d="M0 48Q50 2 117 40T236 32T350 42V70H0" fill="#92b79e" />
      <path d="M0 52Q80 27 174 52T320 27V70H0" fill="#357b72" />
      <path d="M0 61H320" stroke="#392b38" stroke-width="4" />
      <g transform={"translate(" + (n * 46 + 8) + " 21)"}>
        {[0, 59].map((x, i) => (
          <g transform={"translate(" + x + ")"}>
            <rect
              width="60"
              height="32"
              rx="7"
              fill="#c14946"
              stroke="#492947"
              stroke-width="2"
            />
            <path d="M0 23H60" stroke="#ffd89e" stroke-width="4" />
            {[6, 22, 38].map((a) => (
              <rect
                x={a}
                y="5"
                width="12"
                height="12"
                rx="2"
                fill={i ? "#fff5ce" : "#a9e6f6"}
              />
            ))}
            <circle cx="12" cy="34" r="5" fill="#332d46" />
            <circle cx="46" cy="34" r="5" fill="#332d46" />
          </g>
        ))}
      </g>
    </svg>
  );
}
