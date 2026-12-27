import { range } from "./Tables57";

export function Arena({
  id,
  stage,
  metric,
}: {
  id: string;
  stage: number;
  metric?: number[];
}) {
  if (id === "darkchess")
    return (
      <svg
        class="t57-panorama"
        viewBox="0 0 340 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          width="340"
          height="80"
          fill={["#69bbc3", "#e78e57", "#644878"][stage]}
        />
        <circle
          cx={237 - stage * 60}
          cy={26 + stage * 11}
          r="22"
          fill="#ffed98"
        />
        <path d="M0 41Q67 27 135 40T340 32V80H0" fill="#edbc69" />
        {[32, 128, 199, 289].map((x, i) => (
          <g
            transform={
              "translate(" +
              x +
              " " +
              (60 + (i % 2) * 12) +
              ")scale(" +
              (i % 2 ? 0.8 : 1) +
              ")"
            }
          >
            <path d="M-56 0L0 -57L49 0Z" fill="#ffe49d" />
            <path d="M0 -57L49 0H-9Z" fill="#b1693e" />
            {range(5).map((j) => (
              <path
                d={
                  "M" +
                  (-53 + 10 * j) +
                  " " +
                  (-4 - j * 10) +
                  "h" +
                  (44 - 8 * j)
                }
                stroke="#d59b54"
                stroke-width="2"
              />
            ))}
          </g>
        ))}
        <path d="M0 60Q77 58 152 67T340 55V80H0" fill="#a25432" />
        {[0, 1].map((i) => (
          <g transform={i ? "translate(340)scale(-1 1)" : ""}>
            <path
              fill="#603b2e"
              d="M0 80V16H41L31 29V59L47 74V80ZM68 80V38L76 20L84 38V76Z"
            />
            <path fill="#c37943" d="M2 27H24V70H2ZM70 41L76 29V70H70" />
            <path
              stroke="#efbd6b"
              stroke-width="5"
              d="M0 23H35M2 67H36M0 74H40"
            />
          </g>
        ))}
        <g transform="translate(173 51)">
          <path
            d="M-28 29L-21 -22L-28 -32H28L21 -22L28 29Z"
            fill="#754231"
            stroke="#502e2a"
            stroke-width="2"
          />
          <path fill="#e9a75a" d="M-24 -21H24V-16H-24ZM-25 22H25V29H-25Z" />
          <path d="M-15 24V6A15 15 0 0 1 15 6V24Z" fill="#352132" />
          <path fill="#23c6bd" d="M0 -15L7 -8L0 -1L-7 -8Z" />
        </g>
      </svg>
    );
  if (id === "isolation")
    return (
      <svg
        class="t57-panorama"
        viewBox="0 0 340 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          width="340"
          height="80"
          fill={["#81d2d7", "#f4a864", "#ab5060"][stage]}
        />
        <circle cx="254" cy="24" r="18" fill="#fff2b6" />
        <path
          d="M0 48Q49 18 137 43Q218 22 305 47L340 25V80H0Z"
          fill="#31716b"
        />
        <path d="M55 67L112 46L149 18L187 13L220 47L275 67Z" fill="#8c4435" />
        <path d="M67 67L147 20L163 16L132 62Z" fill="#dc7444" />
        <path
          d="M116 44L149 18L187 13L220 47L178 30L171 52L160 29L131 46Z"
          fill={stage ? "#ff6a23" : "#674641"}
        />
        {stage > 0 &&
          range(17).map((i) => (
            <circle
              cx={134 + ((i * 23) % 69)}
              cy={(i * i) % 17}
              r={(i % 4) + 1}
              fill={i % 3 ? "#ffbf4f" : "#7b4141"}
            />
          ))}
        <path d="M0 59Q64 61 120 57Q228 52 340 61V80H0Z" fill="#149798" />
        <path
          d="M0 66H94M105 64H154M145 73H198M213 66H263M280 74H340"
          stroke="#73ebca"
          stroke-width="3"
        />
        {[0, 1].map((i) => (
          <g transform={i ? "translate(340) scale(-1 1)" : ""}>
            <path d="M0 79V54L18 42L33 49L42 40L64 64L81 80Z" fill="#244e41" />
            <path
              d="M43 76Q66 50 43 23"
              stroke="#653429"
              stroke-width="6"
              fill="none"
            />
            <path
              d="M43 26Q10 4 0 23L34 25Q12 24 15 55Q26 32 43 31L66 48Q74 35 50 25L89 27Q79 9 51 18Q45 2 22 0Z"
              fill="#166442"
            />
          </g>
        ))}
      </svg>
    );
  if (id === "checkers")
    return (
      <svg
        class="t57-panorama"
        viewBox="0 0 340 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect width="340" height="80" fill="#322539" />
        <path d="M0 0L160 49L340 0V51H0Z" fill="#6f444b" />
        {[0, 1].map((i) => (
          <g transform={i ? "translate(340) scale(-1 1)" : ""}>
            <path d="M0 0L108 20V75L0 54Z" fill={i ? "#244679" : "#a03935"} />
            {range(40).map((k) => (
              <g
                transform={
                  "translate(" +
                  ((k % 10) * 10 + 5) +
                  " " +
                  (Math.floor(k / 10) * 10 + 11 + (k % 10) * 1.8) +
                  ")"
                }
              >
                <circle r="4.2" fill={k % 3 ? "#eea46b" : "#ffda98"} />
                <circle
                  cy="-2"
                  r="4.5"
                  fill={
                    i
                      ? k % 2
                        ? "#2996d5"
                        : "#3070a9"
                      : k % 2
                        ? "#f25330"
                        : "#bc392b"
                  }
                />
              </g>
            ))}
            <path d="M0 48L113 67V80H0Z" fill="#4e292b" />
            <path
              d="M0 52L113 71M0 66L92 80"
              stroke="#c99051"
              stroke-width="4"
            />
            <path d="M95 61V4" stroke="#ffce71" stroke-width="4" />
            <path
              d="M95 6H48L64 18L48 29H95Z"
              fill={i ? "#39bafa" : "#ff6238"}
              stroke="#ffdd9e"
              stroke-width="1.5"
            />
            <path d="M72 11H79L87 18L79 24H72L79 18Z" fill="#fff1cb" />
          </g>
        ))}
        <rect
          x="107"
          y="17"
          rx="6"
          width="126"
          height="55"
          stroke="#e9af62"
          stroke-width="4"
          fill="#281c2d"
        />
        {[0, 1].map((q) => (
          <g>
            <rect
              x={114 + 62 * q}
              y="24"
              width="50"
              height="40"
              rx="6"
              fill={q ? "#12609f" : "#b6382a"}
            />
            <text
              x={139 + 62 * q}
              y="54"
              fill="#fff1be"
              font-size="30"
              font-weight="900"
              text-anchor="middle"
            >
              {metric?.[q]}
            </text>
          </g>
        ))}
      </svg>
    );
  return null;
}
export function HiddenSlate({ cell }: { cell: number }) {
  return (
    <svg viewBox="0 0 56 52" class="t57-slate" aria-hidden="true">
      <path
        d="M2 10L8 3H48L54 10V43L47 50H9L2 43Z"
        fill="#8f512b"
        stroke="#3e2524"
        stroke-width="2"
      />
      <path d="M2 8L9 2H47L54 8V39L47 46H9L2 39Z" fill="#db9957" />
      <path d="M3 9L9 3H47L52 8H10V39L4 38Z" fill="#ffe2a1" />
      <path
        d="M9 14L15 8H41L47 14V34L41 40H15L9 34Z"
        fill="#74533d"
        stroke="#ffe4a2"
        stroke-width="1.8"
      />
      {cell % 2 ? (
        <>
          <path fill="#f7c462" d="M11 23Q25 9 44 21Q28 39 11 23Z" />
          <circle cx="26" cy="22" r="7" fill="#243542" />
          <circle cx="24" cy="20" r="3" fill="#27c7ba" />
          <path
            d="M31 30L27 38M35 28L41 33"
            stroke="#f7c462"
            stroke-width="2.4"
          />
        </>
      ) : (
        <>
          <path
            d="M12 13L22 18V32L12 27ZM44 13L34 18V32L44 27Z"
            fill="#efb553"
          />
          <ellipse
            cx="28"
            cy="25"
            rx="7"
            ry="10"
            stroke="#fbe592"
            stroke-width="1.5"
            fill="#128a87"
          />
          <path stroke="#374640" stroke-width="1.5" d="M28 18V35M22 22H34" />
          <circle cx="28" cy="14" r="4" fill="#ffdb76" />
        </>
      )}
    </svg>
  );
}
export function Turtle({ blue }: { blue: boolean }) {
  return (
    <svg viewBox="0 0 60 60" class="t57-turtle" aria-hidden="true">
      <g fill="#8cd16c" stroke="#174539" stroke-width="2.5">
        <ellipse cx="30" cy="18" rx="16" ry="13" />
        <ellipse cx="14" cy="34" rx="9" ry="8" />
        <ellipse cx="46" cy="34" rx="9" ry="8" />
        <ellipse cx="21" cy="50" rx="8" ry="6" />
        <ellipse cx="39" cy="50" rx="8" ry="6" />
        <ellipse
          cx="30"
          cy="38"
          rx="18"
          ry="16"
          fill={blue ? "#1564d4" : "#ed492e"}
        />
        <path
          fill="none"
          stroke="#ffeda1"
          stroke-width="2"
          d="M30 28L40 36L36 45H24L20 36ZM30 28V23M40 36L47 34M20 36L13 34M24 45L20 50M36 45L40 50"
        />
        <path d="M23 13V16M37 13V16" stroke-linecap="round" stroke-width="4" />
      </g>
    </svg>
  );
}
