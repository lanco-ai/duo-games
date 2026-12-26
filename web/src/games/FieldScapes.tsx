type Level = { stage: number };
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export function Battlefield({ stage }: Level) {
  return (
    <svg
      class="fs-land"
      viewBox="0 0 280 360"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect
        width="280"
        height="360"
        fill={["#89ac5e", "#89ad54", "#c39751"][stage]}
      />
      {seq(232).map((i) => (
        <path
          transform={
            "translate(" + ((i * 97) % 280) + " " + ((i * 67) % 360) + ")"
          }
          d="M0 0Q-3 -5 -7 -4Q-1 -5 0 -3Q4 -7 7 -5Z"
          fill={i % 3 === 0 ? "#fff294" : "#315b38"}
          opacity=".36"
        />
      ))}
      <path
        d="M141 8Q141 65 101 96T19 156V213L142 180L260 216V147L146 180V275L141 357"
        stroke="#d8bd72"
        fill="none"
        stroke-width="29"
        stroke-linejoin="round"
      />
      {[40, 160].map((x) => (
        <g transform={"translate(" + x + " 120)"}>
          <rect
            width="80"
            height="120"
            rx="18"
            fill="#49b8ba"
            stroke="#f4df96"
            stroke-width="5"
          />
          <path
            d="M4 66Q17 90 40 72T74 69M4 94Q17 114 40 100T74 94M5 17Q17 38 40 22T74 16M5 41Q16 57 40 44T71 40"
            fill="none"
            stroke="#aee8cf"
            stroke-width="3"
          />
          {[14, 45, 66].map((n, i) => (
            <path
              transform={
                "translate(" +
                n +
                " " +
                [17, 102, 45][i] +
                ") rotate(" +
                30 * i +
                ")"
              }
              fill="#4a995d"
              d="M0 0L-10 0A10 9 0 1 1 -6 7Z"
            />
          ))}
        </g>
      ))}
      {[0, 1].map((flip) => (
        <g transform={flip ? "translate(280 360) rotate(180)" : ""}>
          {[7, 27, 56, 84, 103, 214, 236, 269].map((x, i) => (
            <g transform={"translate(" + x + " " + (60 + (i % 3) * 9) + ")"}>
              <circle r="12" fill="#306a48" />
              <circle
                cx="-2"
                cy="-3"
                r="10"
                fill={stage === 2 ? "#cc7136" : "#578a40"}
              />
              <path
                d="M-9 -6Q-2 -11 4 -7"
                stroke="#d6eb75"
                stroke-width="2"
                fill="none"
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
export function Breeze({ stage }: Level) {
  return (
    <svg
      class="fs-land"
      viewBox="0 0 300 300"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {seq(6).map((i) => (
        <g transform={"translate(" + i * 50 + " 0)"}>
          <path
            d="M0 0H50V300H0Z"
            fill={i % 2 === 0 ? "#d9774e" : "#d56a40"}
            stroke="#ffd8ac"
            stroke-width="2"
          />
          <path
            d="M25 0V300"
            stroke="#f9b575"
            stroke-width="1"
            stroke-dasharray="6 5"
          />
          {[50, 100, 150, 200, 250].map((y) => (
            <path
              d={"M0 " + y + "H10M40 " + y + "H50"}
              stroke="#ffefb6"
              stroke-width="3"
            />
          ))}
        </g>
      ))}
      <path d="M0 0H300V50H0Z" fill="#2f76b2" opacity=".75" />
      <path d="M0 250H300V300H0Z" fill="#ab3445" opacity=".8" />
      {[0, 290].map((y) => (
        <g transform={"translate(0 " + y + ")"}>
          {seq(60).map((i) => (
            <path
              transform={"translate(" + i * 5 + " 0)"}
              d={i % 2 ? "M0 0H5V5H0" : "M0 5H5V10H0"}
              fill="#fff"
            />
          ))}
        </g>
      ))}
      <path
        d="M0 150H300"
        stroke="#fff8d3"
        stroke-width={stage + 1}
        stroke-dasharray="5 4"
      />
    </svg>
  );
}
export function Crest({ blue, king }: { blue: boolean; king: boolean }) {
  const armor = king ? "#ffc052" : blue ? "#67c8d4" : "#ed7560",
    shadow = blue ? "#113859" : "#782341";
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <g stroke-linejoin="round" stroke="#241a32" stroke-width="1.8">
        <path d="M8 15L24 8L40 15V32Q37 41 24 46Q11 41 8 32Z" fill={shadow} />
        <path
          d="M10 32L24 41L38 32"
          stroke="#fbd987"
          stroke-width="2.7"
          fill="none"
        />
        {king ? (
          <path d="M11 17L5 4L18 10L24 1L30 10L43 4L37 17Z" fill="#ffdc62" />
        ) : (
          <path d="M19 17Q12 5 25 2Q38 -1 42 13Q30 6 27 18" fill={armor} />
        )}
        <path
          d="M10 27Q8 12 24 10Q40 12 38 27L29 35L24 29L19 35Z"
          fill={armor}
        />
        <path d="M24 12V34M11 20H37" stroke={shadow} stroke-width="2" />
        <path d="M11 22L22 24V30L12 26ZM37 22L26 24V30L36 26Z" fill="#242032" />
        <path
          d="M15 18Q18 14 22 14"
          stroke="#fff8ce"
          stroke-width="2"
          fill="none"
        />
      </g>
    </svg>
  );
}
export function Isles({ stage }: Level) {
  return (
    <svg class="fs-land" viewBox="0 0 300 300" aria-hidden="true">
      <rect
        width="300"
        height="300"
        fill={["#248ca8", "#19658c", "#183556"][stage]}
      />
      {seq(30).map((i) => (
        <path
          d={
            "M-5 " +
            i * 10 +
            "q20 -9 38 0t38 0t38 0t38 0t38 0t38 0t38 0t38 0t38 0"
          }
          stroke="#c3f5f4"
          stroke-width="1.8"
          opacity=".27"
          fill="none"
        />
      ))}
      <path
        d="M10 151Q66 63 144 114T269 151L293 129L280 172L285 221L259 174Q170 223 120 209T10 151Z"
        fill="#10394d"
        opacity=".5"
      />
      {seq(50).map((i) => (
        <circle
          cx={(i * 37) % 300}
          cy={(i * 117) % 297}
          r={i % 5}
          fill="#c3f5ff"
          opacity=".45"
        />
      ))}
    </svg>
  );
}
export function Circuit({ stage }: Level) {
  return (
    <svg class="fs-land" viewBox="0 0 330 330" aria-hidden="true">
      <rect
        width="330"
        height="330"
        fill={["#134b47", "#183c48", "#242c49"][stage]}
      />
      {seq(11).map((i) => (
        <g transform={"translate(0 " + (15 + i * 30) + ")"}>
          <path d="M0 0H330" stroke="#60a989" stroke-width=".9" />
          {seq(11).map((j) => (
            <g transform={"translate(" + (15 + j * 30) + " 0)"}>
              <path d="M0 -15V15" stroke="#60a989" stroke-width=".9" />
              <circle
                r="4"
                fill="#0d342e"
                stroke="#83bc86"
                stroke-width="1.5"
              />
              <circle r="1.7" fill="#f0d680" />
            </g>
          ))}
        </g>
      ))}
      {[0, 90, 180, 270].map((d) => (
        <g
          transform={"rotate(" + d + " 165 165)"}
          fill="none"
          stroke="#f3cd6a"
          opacity=".6"
        >
          <path
            d="M14 15L24 25H61L74 13M105 105L116 94V60L136 40H150L164 26V16M45 135L58 122V90L77 71V47M4 166H30L36 159V149L57 128V84"
            stroke-width="1.4"
          />
        </g>
      ))}
    </svg>
  );
}
export function LensTable() {
  return (
    <svg class="fs-land" viewBox="0 0 240 240" aria-hidden="true">
      <circle
        cx="120"
        cy="120"
        r="117"
        fill="#553c76"
        stroke="#eabf7f"
        stroke-width="2"
      />
      {[0, 30, 60, 90, 120, 150].map((d) => (
        <ellipse
          cx="120"
          cy="120"
          rx="116"
          ry="43"
          fill="none"
          stroke="#d6a67c"
          transform={"rotate(" + d + " 120 120)"}
        />
      ))}
      {seq(24).map((i) => (
        <path
          transform={"rotate(" + i * 15 + " 120 120)"}
          d="M120 3L124 11L120 16L116 11Z"
          fill="#f1cc7d"
        />
      ))}
    </svg>
  );
}
