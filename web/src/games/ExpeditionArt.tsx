import type { Cell } from "../../../shared/mini/kit";

// Painted miniatures. Deliberately no platform-dependent emoji in the boards.
export const ranks = ["🐭", "🐱", "🐶", "🐺", "🐆", "🐯", "🦁", "🐘"];
export const names = [
  "鼠",
  "猫",
  "狗",
  "狼",
  "豹",
  "虎",
  "狮",
  "象",
  "兔",
  "熊",
  "企鹅",
  "北极熊",
];
const coats = [
  "#a2a4b6",
  "#ffa65e",
  "#a7613d",
  "#838fa6",
  "#ffcb67",
  "#fb943d",
  "#ffd865",
  "#82b8cf",
  "#fff6e0",
  "#b9723b",
  "#263f5c",
  "#fcfcff",
];
function Animal({ n }: { n: number }) {
  const fur = coats[n],
    ink = "#342431";
  const point = n === 1 || n === 3,
    white = n === 11 || n === 8;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" class="ex-face">
      <g stroke-width="1.7" stroke={ink} fill={fur} stroke-linejoin="round">
        {n === 6 && (
          <path
            d="M24 2Q30 1 33 7Q43 4 42 15Q50 23 43 28Q48 39 36 39Q32 48 24 44Q14 48 12 40Q0 41 5 30Q-2 24 5 16Q4 5 15 7Z"
            fill="#a74c2c"
          />
        )}
        {[false, true].map((flip) => (
          <g transform={flip ? "translate(48) scale(-1 1)" : ""}>
            {n === 10 ? null : n === 8 ? (
              <>
                <path d="M13 25Q0 -4 13 2Q19 4 20 21Z" />
                <path
                  d="M13 19Q7 3 12 5Q15 7 17 18"
                  fill="#f694a1"
                  stroke="none"
                />
              </>
            ) : point ? (
              <path d="M8 23L7 5L22 13" />
            ) : n === 7 ? (
              <path d="M18 14Q-2 2 2 26Q6 42 17 31Z" />
            ) : n === 2 ? (
              <path d="M19 10Q8 5 2 22Q-1 39 13 29Z" fill="#784332" />
            ) : (
              <>
                <circle
                  cx={n === 0 ? 11 : 13}
                  cy={n === 0 ? 12 : 14}
                  r={n === 0 ? 10 : 7}
                />
                <circle
                  cx={n === 0 ? 11 : 13}
                  cy={n === 0 ? 12 : 14}
                  r={n === 0 ? 6 : 4}
                  fill={white ? "#f9a8b4" : "#7c4e43"}
                  stroke="none"
                />
              </>
            )}
          </g>
        ))}
        <path
          d={
            n === 10
              ? "M6 31Q5 6 24 5Q43 6 42 31Q42 44 24 44Q6 44 6 31Z"
              : "M7 27Q7 11 24 11Q41 11 41 27Q42 41 24 41Q6 41 7 27Z"
          }
        />
        {n === 5 && (
          <path
            fill={ink}
            d="M21 12L24 19L27 12M8 23L14 24L8 26M40 23L34 24L40 26"
          />
        )}
        {n === 4 &&
          [14, 21, 28, 34].map((x, i) => (
            <circle
              cx={x}
              cy={i === 0 || i === 3 ? 19 : 16}
              r="2.1"
              fill="#895331"
              stroke="none"
            />
          ))}
        {n === 10 ? (
          <path
            d="M10 29Q10 10 24 19Q38 10 38 29Q38 39 24 40Q10 39 10 29Z"
            fill="white"
            stroke="none"
          />
        ) : n === 3 || n === 2 ? (
          <path
            d="M13 35Q12 27 20 26L24 15L28 26Q36 28 35 35Q28 43 13 35"
            fill="#fff6df"
            stroke="none"
          />
        ) : (
          n !== 7 && (
            <ellipse
              cx="24"
              cy="33"
              rx="9.2"
              ry="6"
              fill="#fff3d5"
              stroke="none"
            />
          )
        )}
        {[16, 32].map((x) => (
          <g stroke="none">
            <ellipse cx={x} cy="25" rx="2.3" ry="3.2" fill={ink} />
            <circle cx={x - 0.5} cy="24" r=".85" fill="white" />
          </g>
        ))}
        {n === 7 ? (
          <path d="M21 28Q22 48 32 39L29 35Q26 38 27 28" />
        ) : n === 10 ? (
          <path d="M19 29L29 29L24 34Z" fill="#ffbc48" />
        ) : (
          <>
            <path
              d="M21 30Q24 28 27 30L24 33Z"
              fill={n === 0 || n === 8 ? "#f47891" : ink}
            />
            <path
              d="M20 34Q22 36 24 33Q26 36 28 34"
              fill="none"
              stroke-width="1.15"
            />
          </>
        )}
      </g>
    </svg>
  );
}

export function Crown() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M3 9L10 14L16 4L22 14L29 9L25 25H7Z"
        fill="#ffcc4a"
        stroke="#553413"
        stroke-width="1.6"
      />
      <path d="M7 21H25M16 12V18" stroke="#9a5b1c" stroke-width="2" />
      {[
        [3, 8],
        [16, 4],
        [29, 8],
      ].map(([x, y]) => (
        <circle cx={x} cy={y} r="2" fill="#fff4b2" stroke="#8c4c0e" />
      ))}
    </svg>
  );
}

export function Jewel({ n }: { n: number }) {
  return (
    <span
      class={
        "ex-jewel " +
        (n & 1 ? "blue " : "rose ") +
        (n & 2 ? "cut " : "round ") +
        (n & 4 ? "open" : "")
      }
    >
      {!!(n & 8) && (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path
            d="M20 4L25 14L37 16L28 24L31 36L20 30L9 36L12 24L3 16L15 14Z"
            fill="#ffd353"
            stroke="#75351c"
            stroke-linejoin="round"
            stroke-width="2"
          />
        </svg>
      )}
    </span>
  );
}
export function Vista({ name }: { name: string }) {
  const nights = ["darkchess", "connect6", "quarto"].includes(name);
  return (
    <svg
      aria-hidden="true"
      class="ex-vista"
      viewBox="0 0 156 86"
      preserveAspectRatio="xMaxYMid slice"
    >
      {nights ? (
        Array.from({ length: 22 }, (_, i) => (
          <circle
            cx={(i * 43) % 156}
            cy={(i * 31) % 75}
            r={i % 3 === 0 ? 1.4 : 0.7}
            fill="#fff7ca"
          />
        ))
      ) : (
        <>
          <circle cx="104" cy="34" r="22" fill="#ffec95" />
          <path
            d="M0 69L36 41L68 58L100 30L132 56L156 35V86H0"
            fill="#b6efdd"
            opacity=".55"
          />
          <path
            d="M0 83L33 60L65 73L113 51L132 60L156 49V86H0"
            fill="#152e43"
            opacity=".56"
          />
        </>
      )}
      {name === "jungle" && (
        <g>
          <path
            d="M36 86V71H51V56H65V42H82V27H113V42H130V55H145V71H156V86"
            fill="#e8994e"
            stroke="#573423"
            stroke-width="3"
          />
          <path d="M87 42V29H108V42M82 45L67 86H128L113 45" fill="#6e3925" />
          {[48, 56, 65, 74, 82].map((y) => (
            <path
              d={"M" + (101 - y * 0.36) + " " + y + "h" + (y * 0.72 - 7)}
              stroke="#ffc875"
              stroke-width="3"
            />
          ))}
          <path
            d="M35 87Q36 48 58 19M58 19Q30 9 16 32Q46 22 58 19Q26 26 33 54Q52 27 58 19Q61 40 77 40Q74 15 58 19Q68 0 83 -1Q55 -3 58 19"
            fill="#164132"
            stroke="#164132"
            stroke-width="3"
          />
        </g>
      )}
      {name === "darkchess" && (
        <g>
          {[72, 115, 147].map((x, i) => (
            <g transform={"translate(" + x + " " + (i === 1 ? 24 : 6) + ")"}>
              <path d="M0 -40V59" stroke="#fadb7b" stroke-width="2" />
              <rect x="-8" y="1" width="16" height="47" rx="2" fill="#dfb269" />
              <ellipse
                cy="24"
                rx="18"
                ry="21"
                fill="#e04835"
                stroke="#ffcc78"
                stroke-width="2"
              />
              <ellipse cy="24" rx="10" ry="21" fill="#ff9c47" />
              <path d="M-4 48V57M4 48V57" stroke="#ffbd63" stroke-width="2" />
            </g>
          ))}
        </g>
      )}
      {name === "checkers" && (
        <>
          <path d="M30 86V44H54V58H74V30H97V46H119V44H145V86Z" fill="#27182c" />
          <path
            d="M74 30L86 6L98 30M27 44L42 19L57 44M115 44L132 13L149 44"
            fill="#d8a25c"
            stroke="#3b2032"
            stroke-width="2"
          />
          <path
            d="M82 40H89V54H82M125 52H132V65H125M40 53H47V65H40"
            fill="#ffe7a0"
          />
        </>
      )}
      {name === "capturego" && (
        <>
          <path d="M0 77Q34 62 65 73Q130 45 156 66V86H0Z" fill="#164953" />
          <path d="M100 72L113 40L132 72Z" fill="#fff4cd" stroke="#422819" />
          <path d="M94 72H139L131 79H101Z" fill="#392329" />
          <path
            d="M60 22Q66 18 70 25Q74 17 79 20 M47 34Q51 31 55 35Q57 30 61 31"
            fill="none"
            stroke="#263c40"
            stroke-width="2"
          />
        </>
      )}
      {name === "connect6" && (
        <g transform="rotate(-20 100 43)">
          <circle cx="100" cy="43" r="29" fill="#ff9167" />
          <path
            d="M75 30Q100 38 126 29M74 55Q100 65 126 55"
            fill="none"
            stroke="#e6545f"
            stroke-width="7"
          />
          <ellipse
            cx="100"
            cy="43"
            rx="53"
            ry="7.5"
            fill="none"
            stroke="#ffd581"
            stroke-width="4"
          />
          <circle cx="63" cy="12" r="6" fill="#6edffc" />
        </g>
      )}
      {name === "breakthrough" && (
        <>
          <path d="M35 86L94 41L124 41L106 86Z" fill="#ffd4a5" />
          {[64, 119].map((x) => (
            <g transform={"translate(" + x + " 10)"}>
              <path d="M0 55L4 0" stroke="#fff8d1" stroke-width="3" />
              <path
                d="M5 0L35 6L4 17"
                fill={x === 64 ? "#ff6e74" : "#3b70be"}
                stroke="#472524"
              />
            </g>
          ))}
        </>
      )}
      {name === "isolation" && (
        <>
          <path d="M40 70L82 14L125 72L146 30L156 55V86H40" fill="#81c6f4" />
          <path
            d="M55 50L82 14L109 51L88 39L84 52L77 36L65 45M132 59L146 30L156 55L145 44"
            fill="#fcffff"
          />
          <path d="M0 74Q67 70 99 75T156 74V86H0" fill="#286290" />
          <path
            d="M65 78H98M118 80H126M137 77H154"
            stroke="#95e3fb"
            stroke-width="2"
          />
        </>
      )}
      {name === "quarto" && (
        <g
          transform="translate(103 43) rotate(18)"
          stroke="#ffe2a3"
          stroke-width="2"
        >
          <rect x="-27" y="-27" width="54" height="54" rx="10" fill="#7769c0" />
          <circle r="24" fill="#473669" />
          <path d="M0 -20L16 -5L0 20L-16 -5Z" fill="#3cdae8" />
          <path d="M0 20L-6 -5L0 -20L6 -5Z" fill="#fbbce9" />
        </g>
      )}
    </svg>
  );
}

export function Icon({ cell: c, name }: { cell: Cell; name: string }) {
  if (name === "jungle") return <Animal n={ranks.indexOf(c.t!)} />;
  if (name === "breakthrough") return <Animal n={c.k === "a" ? 8 : 9} />;
  if (name === "isolation") return <Animal n={c.k === "a" ? 10 : 11} />;
  if (name === "darkchess")
    return c.k === "c" ? (
      <svg viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r="18"
          stroke="#ffdb94"
          fill="#8d3825"
          stroke-width="1.5"
        />
        <path
          d="M20 4L36 20L20 36L4 20ZM20 10L30 20L20 30L10 20Z"
          stroke="#f5b863"
          fill="none"
        />
        <circle cx="20" cy="20" r="5" fill="#ffd48d" />
      </svg>
    ) : (
      <strong>{c.t}</strong>
    );
  if (name === "checkers")
    return c.t ? (
      <Crown />
    ) : (
      <svg viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r="15"
          fill="none"
          stroke="#42202e"
          stroke-opacity=".38"
          stroke-width="2"
        />
        <path
          d="M10 16L20 22L30 16L20 27Z"
          fill="#48182b"
          opacity=".5"
          transform={c.k === "a" ? "rotate(180 20 20)" : ""}
        />
      </svg>
    );
  return null;
}
