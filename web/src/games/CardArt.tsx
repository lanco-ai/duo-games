export const suits = ["♠", "♥", "♣", "♦"];
export const isRed = (v: string) => v.includes("♥") || v.includes("♦");
const pips: Record<number, number[][]> = {
  1: [[50, 70]],
  2: [
    [50, 32],
    [50, 108],
  ],
  3: [
    [50, 32],
    [50, 70],
    [50, 108],
  ],
  4: [
    [32, 34],
    [68, 34],
    [32, 106],
    [68, 106],
  ],
  5: [
    [32, 34],
    [68, 34],
    [50, 70],
    [32, 106],
    [68, 106],
  ],
  6: [
    [32, 34],
    [68, 34],
    [32, 70],
    [68, 70],
    [32, 106],
    [68, 106],
  ],
  7: [
    [32, 34],
    [68, 34],
    [50, 52],
    [32, 70],
    [68, 70],
    [32, 106],
    [68, 106],
  ],
  8: [
    [32, 34],
    [68, 34],
    [50, 52],
    [32, 70],
    [68, 70],
    [50, 88],
    [32, 106],
    [68, 106],
  ],
  9: [
    [32, 30],
    [68, 30],
    [32, 56],
    [68, 56],
    [50, 70],
    [32, 84],
    [68, 84],
    [32, 110],
    [68, 110],
  ],
  10: [
    [32, 30],
    [68, 30],
    [50, 43],
    [32, 56],
    [68, 56],
    [32, 84],
    [68, 84],
    [50, 97],
    [32, 110],
    [68, 110],
  ],
};
export function Card({ face, mini = false }: { face: string; mini?: boolean }) {
  const suit = face[0],
    rank = face.slice(1);
  const value = rank === "A" ? 1 : Number(rank);
  const red = isRed(face);
  if (!suits.includes(suit))
    return (
      <span class="ct-poker ct-back">
        <svg viewBox="0 0 100 140" aria-hidden="true">
          <path
            d="M50 10L92 70L50 130L8 70ZM50 24L82 70L50 116L18 70Z"
            stroke="#f9d18c"
            fill="none"
            stroke-width="2"
          />
          <circle cx="50" cy="70" r="18" fill="#f4c574" />
          <path
            d="M50 42L55 65L72 70L55 75L50 98L45 75L28 70L45 65Z"
            fill="#7a3624"
          />
        </svg>
      </span>
    );
  if (mini)
    return (
      <span class={"ct-poker mini" + (red ? " red" : "")}>
        <b>{rank}</b>
        {suit}
      </span>
    );
  return (
    <span class={"ct-poker" + (red ? " red" : "")} aria-label={face}>
      <svg
        viewBox="0 0 100 140"
        aria-hidden="true"
        text-anchor="middle"
        font-family="Georgia,serif"
      >
        {[false, true].map((reverse) => (
          <g transform={reverse ? "rotate(180 50 70)" : ""} fill="currentColor">
            <text
              x="13"
              y="23"
              font-size={value === 10 ? "20" : "25"}
              font-weight="bold"
            >
              {rank}
            </text>
            <text x="13" y="42" font-size="18">
              {suit}
            </text>
          </g>
        ))}
        {pips[value] ? (
          pips[value].map(([x, y]) => (
            <text
              fill="currentColor"
              x={x}
              y={y}
              dy=".35em"
              transform={y > 70 ? "rotate(180 " + x + " " + y + ")" : ""}
              font-size={value === 1 ? 72 : 20}
            >
              {suit}
            </text>
          ))
        ) : (
          <g stroke="#34354a" stroke-width="2" stroke-linejoin="round">
            <path d="M22 43L50 24L78 43V97L50 116L22 97Z" fill="#fbe2a4" />
            <path
              d="M27 98Q27 73 50 75Q73 73 73 98L50 111Z"
              fill={red ? "#bd283a" : "#223657"}
            />
            <path d="M32 77Q19 54 50 37Q81 54 68 77Z" fill="#7e472d" />
            <ellipse fill="#ffe5c5" cx="50" cy="63" rx="15" ry="18" />
            <path
              d="M39 62H44M56 62H61M46 70Q50 74 54 70"
              fill="none"
              stroke-width="3"
            />
            {rank === "K" && (
              <path d="M35 69Q50 83 65 69L61 86L50 92L39 86Z" fill="#99571d" />
            )}
            {rank === "J" ? (
              <path d="M30 53Q39 28 70 49L69 56L32 56Z" fill="currentColor" />
            ) : (
              <path
                d="M31 39L43 48L50 34L57 48L69 39L66 54H34Z"
                fill="#ffbf32"
              />
            )}
            <circle cx="50" cy="96" r="5" fill="#ffce58" />
          </g>
        )}
      </svg>
    </span>
  );
}

export function GhostToken({ face }: { face: string }) {
  const n = ["🐱", "🐶", "🐰", "🐻", "🐼", "🦊", "🐸", "🐷"].indexOf(face);
  const colors = [
    "#f7ba56",
    "#bc7343",
    "#fff3d2",
    "#bd7a4c",
    "#fff6dd",
    "#f37536",
    "#a4d95f",
    "#ffb4ae",
  ];
  const ink = "#3d2533";
  return (
    <svg
      class="ct-pet"
      viewBox="0 0 60 64"
      aria-hidden="true"
      stroke={ink}
      stroke-width="2"
      stroke-linejoin="round"
    >
      {n < 0 ? (
        <path
          d="M6 56V31Q6 7 30 7Q54 7 54 31V56L42 49L30 58L18 49Z"
          fill="#fafaff"
        />
      ) : (
        <g fill={colors[n]}>
          {[1, -1].map((sign) => (
            <g transform={sign < 0 ? "translate(60 0) scale(-1 1)" : ""}>
              {n === 0 || n === 5 || n === 7 ? (
                <path d="M9 34L6 9L27 22" />
              ) : n === 1 ? (
                <path d="M23 21Q5 5 3 35Q6 49 20 37" fill="#8b4024" />
              ) : n === 2 ? (
                <path d="M13 31Q0 -1 14 2Q24 1 22 23" />
              ) : (
                <circle
                  cx="15"
                  cy="21"
                  r="11"
                  fill={n === 4 ? ink : colors[n]}
                />
              )}
            </g>
          ))}
          <path d="M8 36Q8 17 30 17Q52 17 52 36Q52 55 30 55Q8 55 8 36Z" />
          {n === 5 && (
            <path
              d="M9 33Q23 33 30 44Q37 33 51 33Q47 53 30 53Q13 53 9 33"
              fill="#fff1c8"
              stroke="none"
            />
          )}
          {n === 0 && (
            <path d="M21 20L23 26M30 19V26M39 20L37 26" stroke-width="3" />
          )}
        </g>
      )}
      {[19, 41].map((x) => (
        <g stroke="none">
          {n === 4 && <ellipse cx={x} cy="32" rx="8" ry="10" fill={ink} />}
          <ellipse
            cx={x}
            cy="33"
            rx={n < 0 ? 4 : 3}
            ry={n < 0 ? 6 : 4}
            fill={n === 4 ? "white" : ink}
          />
          <circle cx={x - 1} cy="31" r="1.2" fill="white" />
        </g>
      ))}
      {n === 7 ? (
        <g>
          <ellipse cx="30" cy="44" rx="10" ry="7" fill="#f27e8d" />
          <path d="M26 42V46M34 42V46" />
        </g>
      ) : n < 0 || n === 6 ? (
        <path d="M23 42Q30 49 37 42" fill="none" stroke-width="3" />
      ) : (
        <>
          <path d="M26 40H34L30 44Z" fill={ink} />
          <path d="M23 45Q27 49 30 44Q33 49 37 45" fill="none" />
        </>
      )}
    </svg>
  );
}
const fishPalette = [
  ["#ff8736", "#fff7e2"],
  ["#2568be", "#ffdd5c"],
  ["#ffc942", "#382d42"],
  ["#f8ffe6", "#2c638d"],
  ["#b3c96f", "#ffda95"],
  ["#fff4d0", "#f34e3c"],
  ["#e0517a", "#8e4276"],
  ["#618ab0", "#bfd3de"],
];
export function Catch({ n }: { n: number }) {
  const [coat, trim] = fishPalette[n];
  return (
    <svg
      viewBox="0 0 100 76"
      aria-hidden="true"
      stroke="#183245"
      stroke-width="2.3"
      stroke-linejoin="round"
    >
      <path
        d={
          n === 6
            ? "M59 39Q91 1 96 14Q89 31 98 39Q91 47 95 65Q77 67 59 39Z"
            : "M55 39L90 21L86 39L90 57Z"
        }
        fill={trim}
      />
      <path
        d={n === 7 ? "M36 32L64 4L63 33" : "M25 24Q44 2 62 27"}
        fill={trim}
      />
      {n === 2 ? (
        <path d="M10 40Q20 20 50 4L60 38L51 70Q24 57 10 40Z" fill={coat} />
      ) : n === 4 ? (
        <circle cx="40" cy="38" r="30" fill={coat} />
      ) : (
        <path
          d={
            n === 7
              ? "M3 40Q40 7 75 38Q47 63 3 40Z"
              : "M8 38Q22 21 39 19Q60 17 76 38Q52 64 26 53Q13 47 8 38Z"
          }
          fill={coat}
        />
      )}
      {n === 0 && (
        <path
          d="M29 23Q40 39 29 53M55 23Q52 39 60 50"
          fill="none"
          stroke={trim}
          stroke-width="9"
        />
      )}
      {n === 1 && (
        <path
          d="M24 29Q41 13 69 35Q53 29 36 48L45 31Z"
          fill="#132947"
          stroke="none"
        />
      )}
      {n === 2 && <path d="M32 20V54M45 11V62" stroke-width="6" />}
      {n === 3 && (
        <path
          d="M22 29Q50 20 65 31M31 37H73M22 46Q42 55 66 43"
          stroke-width="5"
          fill="none"
          stroke={trim}
        />
      )}
      {n === 4 && (
        <>
          <path d="M14 46Q48 40 66 49Q47 82 14 46" stroke="none" fill={trim} />
          {[22, 32, 42, 52].map((x, i) => (
            <circle
              cx={x}
              cy={i % 2 ? 24 : 16}
              r="3"
              fill="#567445"
              stroke="none"
            />
          ))}
        </>
      )}
      {n === 5 && (
        <path
          d="M26 25Q35 38 47 20L55 24Q37 32 50 45Q54 52 36 54Q32 32 26 25"
          fill={trim}
          stroke="none"
        />
      )}
      {n === 7 && (
        <path d="M18 44Q36 47 64 44L45 51H31Z" fill="#fff" stroke="none" />
      )}
      {n !== 7 && <path d="M33 38Q41 56 55 41L40 35" fill={trim} />}
      <circle cx={n === 4 ? 23 : 20} cy="35" r="5" fill="#fff" />
      <circle
        cx={n === 4 ? 21 : 18}
        cy="35"
        r="2.6"
        fill="#17263a"
        stroke="none"
      />
    </svg>
  );
}

export function Trunk({
  what,
}: {
  what: "chest" | "gem" | "beacon" | "spark" | "lock" | "sonar";
}) {
  return (
    <svg
      viewBox="0 0 60 60"
      stroke="#462735"
      stroke-width="2"
      stroke-linejoin="round"
      fill="#fed360"
      aria-hidden="true"
    >
      {what === "chest" ? (
        <>
          <path d="M6 48V22Q6 12 17 12H43Q54 12 54 22V48Z" fill="#ae592c" />
          <path d="M6 29H54V35H6ZM13 12H20V48H13ZM40 12H47V48H40Z" />
          <rect x="24" y="27" width="12" height="13" rx="2" />
          <path d="M30 31V35" stroke-width="3" />
        </>
      ) : what === "gem" ? (
        <>
          <path d="M5 26L18 10H42L55 26L30 52Z" fill="#a1f7ff" />
          <path d="M5 26H55L30 52Z" fill="#218acc" />
          <path d="M30 52L19 26L30 10L41 26Z" fill="#4ed8f4" />
        </>
      ) : what === "lock" ? (
        <>
          <path
            d="M16 27V21Q16 5 30 5Q44 5 44 21V27"
            fill="none"
            stroke="#fef3d2"
            stroke-width="6"
          />
          <rect x="9" y="24" width="42" height="30" rx="6" />
          <path d="M30 32V46" stroke-width="5" />
        </>
      ) : what === "beacon" ? (
        <>
          <path d="M25 21H35L42 43H18Z" fill="#ee5841" />
          <ellipse cx="30" cy="44" rx="23" ry="8" fill="#e4f6fc" />
          <circle cx="30" cy="19" r="7" />
          <path
            d="M17 9L13 18L17 27M43 9L47 18L43 27"
            stroke="#fff"
            stroke-width="3"
            fill="none"
          />
        </>
      ) : what === "spark" ? (
        <path d="M30 2L36 23L58 30L36 37L30 58L24 37L2 30L24 23Z" />
      ) : (
        <g stroke="#b5fff0" fill="none">
          <circle cx="30" cy="30" r="24" />
          <circle cx="30" cy="30" r="14" />
          <path
            d="M6 30H54M30 6V54M30 30L45 12A24 24 0 0 1 54 30Z"
            fill="#82d6c4"
          />
          <circle cx="19" cy="39" r="3" fill="white" />
        </g>
      )}
    </svg>
  );
}
const layouts = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
export function Die({ n }: { n: number }) {
  return (
    <span
      class={"ct-die" + (n === 1 || n === 4 ? " red" : "")}
      aria-label={n + " 点"}
    >
      {layouts[n - 1].map((i) => (
        <i style={{ gridArea: Math.floor(i / 3) + 1 + "/" + ((i % 3) + 1) }} />
      ))}
    </span>
  );
}
export function Emblem({ game }: { game: string }) {
  if (game === "treasure") return <Trunk what="sonar" />;
  if (game === "oldmaid") return <GhostToken face="👻" />;
  if (game === "gofish") return <Catch n={0} />;
  if (game === "shutbox") return <Trunk what="lock" />;
  return (
    <svg
      viewBox="0 0 88 64"
      stroke="#3b2838"
      stroke-width="2"
      stroke-linejoin="round"
      fill="#ffdb80"
      aria-hidden="true"
    >
      {game === "yacht" ? (
        <>
          <path d="M8 44H80L64 57H22Z" fill="#c35342" />
          <path d="M19 39L49 4V39Z" fill="#fff8d9" />
          <path d="M55 12L73 39H55Z" />
          <path
            d="M8 57Q18 48 28 57T48 57T68 57T87 57"
            stroke="#b9f9ff"
            fill="none"
            stroke-width="4"
          />
        </>
      ) : game === "sevens" ? (
        <>
          <path d="M9 43H80V51H9Z" />
          <path d="M14 43V13H42V26H64V12H74V43Z" fill="#d16645" />
          <rect x="20" y="18" width="15" height="15" fill="#a5e0ff" />
          <path d="M10 8H47V14H10Z" />
          {[22, 52, 70].map((x) => (
            <circle cx={x} cy="50" r="8" />
          ))}
        </>
      ) : game === "crazy8" ? (
        <>
          <path d="M41 4L20 34H39L32 60L69 24H48L62 4Z" />
          <path d="M8 20H23M66 46H81" stroke="#fff" stroke-width="4" />
        </>
      ) : (
        <>
          {[-18, 0, 18].map((angle, i) => (
            <g transform={"rotate(" + angle + " 44 54)"}>
              <rect x="26" y="7" width="36" height="49" rx="4" fill="#fff9dc" />
              <text
                x="44"
                y="39"
                font-size="22"
                fill={i === 2 ? "#dc4251" : "#20263b"}
                stroke="none"
                text-anchor="middle"
              >
                {["K", "Q", "♥"][i]}
              </text>
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
