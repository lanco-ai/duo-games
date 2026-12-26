// The rules use a left-hand inlet. Rotate the plumbing and the coordinates
// together, while retaining the original tile indices for both players.
export function gardenCell(i: number) {
  return (i % 5) * 5 + 4 - Math.floor(i / 5);
}
export function Mill({ stage, count }: { stage: number; count: number }) {
  const dusk = stage === 3,
    fall = stage === 2;
  return (
    <svg class="orchard-mill" viewBox="0 0 350 79" aria-hidden="true">
      <path
        fill={dusk ? "#585786" : fall ? "#ffd299" : "#80d8ed"}
        d="M0 0H350V79H0z"
      />
      <circle cx="239" cy="26" r="19" fill={dusk ? "#fffddd" : "#fff4ac"} />
      {[0, 1, 2].map((j) => (
        <path
          fill={["#fffaf0", "#fff", "#ffe9dd"][j]}
          d="M0 14q0-9 10-8q9-15 20 0q9-4 14 8Z"
          transform={
            "translate(" + [85, 196, 298][j] + " " + [13, 29, 8][j] + ")"
          }
        />
      ))}
      <path
        fill={dusk ? "#444379" : "#72bbbb"}
        d="M0 45L60 19 98 49 136 20 200 61 265 30 296 46 350 18V77H0Z"
      />
      <path
        fill={fall ? "#cb7438" : dusk ? "#293963" : "#609c63"}
        d="M0 33Q60 34 119 54T350 30V80H0Z"
      />
      <path
        fill={fall ? "#ffb645" : dusk ? "#538370" : "#a9d65b"}
        d="M0 44Q105 84 196 56T350 62V79H0Z"
      />
      {[9, 68, 84, 222, 279, 324, 340].map((x, j) => (
        <g transform={"translate(" + x + " " + (42 + (j % 3) * 7) + ")"}>
          <path stroke="#6c482f" stroke-width="4" d="M0 0V20" />
          <path fill={fall ? "#cf5739" : "#277452"} d="M0 -22L12 8H-12Z" />
          <path fill={fall ? "#ffaa26" : "#67aa41"} d="M0 -22L0 6H-11Z" />
        </g>
      ))}
      <g stroke="#673e32" stroke-width="3" stroke-linejoin="round">
        <path fill="#fff1cb" d="M95 67V32L132 12 170 32V67Z" />
        <path fill="#cf5233" d="M87 36L126 5H154L181 35H158L127 17 99 36Z" />
        <path fill="#493332" d="M115 44h17v23h-17Z" />
        <path fill="#b57443" d="M0 63H350V78H0z" />
        <path fill="#59d9fc" d="M126 57H191V83H159V69H126Z" />
        <path
          d="M144 62H175V79"
          stroke="white"
          stroke-dasharray="10 5"
          fill="none"
          class="fl-stream"
        />
        <g class="mill-wheel">
          <circle cx="159" cy="39" r="26" fill="#b66c2c" />
          <circle cx="159" cy="39" r="20" fill="#234f50" />
          {Array.from({ length: 10 }, (_, j) => (
            <path
              d="M159 39V11M154 11h10"
              stroke="#f5c886"
              stroke-width="4"
              transform={"rotate(" + j * 36 + " 159 39)"}
            />
          ))}
          <circle cx="159" cy="39" r="8" fill="#ffe0a6" />
        </g>
      </g>
      <g fill="#183f39" stroke="#fffbd3" stroke-width="1.8">
        <rect x="7" y="7" width="81" height="26" rx="13" />
        <rect x="267" y="7" width="76" height="26" rx="13" />
      </g>
      <g fill="#fffde0" font-size="14" font-weight="bold" text-anchor="middle">
        <text x="47" y="25">
          {["", "花圃", "山谷", "梯田"][stage]} {stage}/3
        </text>
        <text x="305" y="25">
          通 {count} 节
        </text>
      </g>
    </svg>
  );
}
export function FlowerBed({
  stage,
  exit,
  wet,
}: {
  stage: number;
  exit: number;
  wet: number[];
}) {
  return (
    <svg viewBox="0 0 350 57" aria-hidden="true">
      <path fill="#71452f" d="M0 0H350V57H0z" />
      <path fill="#edaa5d" d="M0 5H350V50H0Z" />
      {[0, 1, 2, 3, 4].map((j) => {
        const n = wet[j],
          h = 4 + n * 3;
        return (
          <g transform={"translate(" + (35 + j * 70) + " 0)"}>
            <path
              stroke="#573820"
              stroke-width="2"
              fill={j === exit ? "#5ee6ff" : "#d4e0cb"}
              d="M-14 0v7h28V0M-18 6H18V12H-18Z"
            />
            <path
              fill="#ae492b"
              stroke="#652f24"
              stroke-width="2"
              d="M-19 36L-14 54H14L19 36Z"
            />
            <path fill="#ffda95" d="M-20 36H20V42H-20Z" />
            <path
              stroke="#276c3e"
              stroke-width="3"
              fill="#8ac439"
              d={
                "M0 35v-" +
                h +
                "M0 35Q-15 35-16 24Q-6 24 0 35M0 35Q3 22 16 22Q15 33 0 35"
              }
            />
            <g
              transform={
                "translate(0 " + (32 - h) + ") scale(" + (0.65 + n * 0.1) + ")"
              }
            >
              {Array.from({ length: 6 }, (_, k) => (
                <ellipse
                  cy="-6"
                  rx="4.5"
                  ry="6"
                  fill={
                    ["#fff", "#ff6185", "#ffe865", "#ffc1e6", "#fff"][
                      (stage + j) % 5
                    ]
                  }
                  transform={"rotate(" + k * 60 + ")"}
                />
              ))}
              <circle r="4" fill="#ff9e00" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
