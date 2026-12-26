import { animals } from "../../../shared/mini/album";
import { photoUrl } from "./album";

export function Cat({ kind }: { kind: string }) {
  const cat = kind === "cat",
    paw = kind === "paw";
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {cat ? (
        <g stroke="#85432e" stroke-width="2.4" stroke-linecap="round">
          <path
            fill="#fcaf45"
            d="M10 32Q5 4 10 5L25 13Q32 11 39 13L54 5Q59 6 54 31C70 64 -5 65 10 32Z"
          />
          <path
            fill="#ef8271"
            stroke="none"
            d="M13 12L21 17L13 22ZM51 12L43 17L51 22Z"
          />
          <ellipse
            cx="32"
            cy="42"
            rx="22"
            ry="13"
            fill="#fff9e7"
            stroke="none"
          />
          <path
            stroke="#b2612f"
            stroke-width="4"
            d="M25 15L26 20M32 14V22M39 15L38 20M10 35L15 36M54 35L49 36"
          />
          <path
            fill="none"
            d="M32 37V40Q27 46 24 41M32 40Q37 46 40 41M13 41L3 40M13 46L5 48M51 41L61 40M51 46L59 48"
          />
          <ellipse cx="22" cy="31" rx="3" ry="4.5" fill="#352433" />
          <ellipse cx="42" cy="31" rx="3" ry="4.5" fill="#352433" />
          <path stroke="none" fill="#bc524e" d="M27 35Q32 32 37 35L32 39Z" />
          <path stroke="white" d="M21 29h.5M41 29h.5" />
        </g>
      ) : paw ? (
        <g fill="#96724e">
          <ellipse cx="31" cy="39" rx="13" ry="10" />
          {[16, 26, 37, 47].map((cx, i) => (
            <ellipse cx={cx} cy={i === 0 || i === 3 ? 26 : 19} rx="4" ry="6" />
          ))}
        </g>
      ) : (
        <g stroke-linejoin="round" stroke="#814a32" stroke-width="2">
          <ellipse
            fill="#553129"
            opacity=".22"
            stroke="none"
            cx="35"
            cy="56"
            rx="24"
            ry="5"
          />
          <path fill="#b75f42" d="M12 31H52L46 55Q32 62 18 55Z" />
          <path
            fill="#ef8955"
            stroke="none"
            d="M17 33L21 54Q30 58 34 56L38 34Z"
          />
          <path fill="#ffbe7d" d="M10 26H54V36H10Z" />
          {kind === "flower" ? (
            <g stroke="#356239">
              <path d="M32 32V9" stroke-width="4" />
              <path
                fill="#83ab4c"
                d="M32 32Q13 32 12 14Q28 14 32 32M32 30Q36 13 54 15Q53 31 32 30"
              />
              <g fill="#ff7666" stroke="none">
                {[0, 72, 144, 216, 288].map((a) => (
                  <circle
                    cx="32"
                    cy="7"
                    r="6"
                    transform={"rotate(" + a + " 32 14)"}
                  />
                ))}
              </g>
              <circle stroke="#98422b" fill="#ffdf65" cx="32" cy="14" r="6" />
            </g>
          ) : (
            <g stroke="#33613c">
              <path
                fill="#559656"
                d="M32 32Q8 31 8 12Q26 11 32 32Q36 12 56 10Q56 32 32 32Z"
              />
              <path fill="#a7c746" d="M32 32Q14 15 32 2Q46 12 32 32Z" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}
export function Crop({ level }: { level: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      stroke="#74392a"
      stroke-width="2.5"
      stroke-linejoin="round"
    >
      <ellipse
        fill="#8e562c"
        opacity=".18"
        cx="32"
        cy="56"
        rx="22"
        ry="4"
        stroke="none"
      />
      {level === 0 ? (
        <g>
          <path fill="#f4ac49" d="M14 36H50V54H14z" />
          <path fill="#fff3c5" d="M12 33L32 19L52 33V41L32 32L12 41Z" />
          <path fill="#ce563c" d="M4 34L32 9L60 34L54 39L32 20L10 39Z" />
          <path fill="#824132" d="M27 54V40H37V54" />
        </g>
      ) : level === 1 ? (
        <g transform="rotate(32 32 32)">
          <path fill="#ff922f" d="M18 24C18 13 46 13 46 24Q32 96 18 24Z" />
          <path
            fill="#75a744"
            stroke="#3e662b"
            d="M32 21Q11 18 17 7Q23 4 29 13Q27 2 33 2Q39 2 36 13Q46 1 49 11Q48 19 32 21Z"
          />
          <path d="M20 28H30M42 36H33M27 43H32" stroke="#bd542c" />
        </g>
      ) : level === 2 ? (
        <g>
          <path
            fill="#519555"
            d="M31 24Q5 25 11 9Q20 4 28 14Q24 2 32 2Q40 2 36 14Q43 3 53 9Q57 25 31 24Z"
          />
          <path
            fill="#d94862"
            d="M32 20C3 11 5 49 31 53L38 60L37 52C59 48 59 12 32 20Z"
          />
          <path
            d="M19 33Q19 26 25 26"
            fill="none"
            stroke="white"
            stroke-width="4"
            stroke-linecap="round"
          />
        </g>
      ) : (
        <g transform="rotate(25 32 32)">
          <ellipse fill="#ffce3d" cx="32" cy="28" rx="15" ry="24" />
          <path
            fill="none"
            stroke="#c48022"
            d="M26 7V40M37 6V40M19 14H45M17 23H48M17 31H48"
          />
          <path
            fill="#5b9a41"
            d="M32 58Q7 51 10 25Q21 30 32 43Q42 28 55 23Q52 55 32 58Z"
          />
        </g>
      )}
    </svg>
  );
}
export function Spirit({ blue = false }: { blue?: boolean }) {
  return (
    <svg viewBox="0 0 90 90" aria-hidden="true">
      <ellipse fill="#210e40" opacity=".42" cx="46" cy="77" rx="28" ry="6" />
      <path
        stroke={blue ? "#318abb" : "#c24564"}
        stroke-width="3"
        fill={blue ? "#83d9fc" : "#ff94a4"}
        d={
          blue
            ? "M18 44Q7 27 17 16L30 24Q45 17 60 24L73 16Q83 27 72 44L80 73Q72 78 62 68Q43 86 30 68Q15 79 11 70Z"
            : "M12 73Q20 62 16 48C10 3 77 3 74 48Q72 65 80 73Q69 83 56 70Q45 81 32 70Q18 82 12 73Z"
        }
      />
      <path
        fill="none"
        stroke="white"
        stroke-width="5"
        stroke-linecap="round"
        opacity=".8"
        d="M24 35Q29 24 39 24"
      />
      <g fill="#341838">
        <ellipse cx="33" cy="47" rx="3.7" ry="6" />
        <ellipse cx="57" cy="47" rx="3.7" ry="6" />
        <path
          fill="none"
          stroke="#341838"
          stroke-width="3"
          stroke-linecap="round"
          d={blue ? "M39 53Q42 57 45 53Q48 57 51 53" : "M40 52Q45 62 50 52"}
        />
      </g>
      <path
        stroke={blue ? "#458dbb" : "#e35975"}
        d="M24 54h5M61 54h5"
        stroke-linecap="round"
        stroke-width="5"
      />
      {blue ? (
        <path fill="#fff9c4" d="M52 21Q42 42 63 31Q49 48 43 34Q39 24 52 21Z" />
      ) : (
        <path
          fill="#ffe47c"
          d="M42 11L45 2L48 11L58 14L48 18L45 27L42 18L32 14Z"
        />
      )}
    </svg>
  );
}
export function Koi({ red }: { red?: boolean }) {
  return (
    <svg viewBox="0 0 100 64" aria-hidden="true" fill="#fff4cc">
      <path d="M67 13Q38 3 21 29L2 15L8 30L1 47L21 35Q35 54 69 48Q94 43 96 29Q94 16 67 13Z" />
      <path
        fill={red ? "#de6233" : "#355879"}
        d="M73 14Q63 29 80 41Q94 39 94 27Q88 15 73 14M27 21Q41 24 36 44L54 49Q67 31 51 27Q49 12 53 11Q40 10 27 21"
      />
      <path d="M67 19Q55 -3 38 2Q45 13 47 17M67 41Q55 67 38 58L48 42" />
      <circle cx="85" cy="23" r="3" fill="#201826" />
    </svg>
  );
}
export function Postmark({ sea, picnic }: { sea: boolean; picnic: boolean }) {
  return (
    <svg viewBox="0 0 64 88" aria-hidden="true">
      <path
        fill="none"
        opacity=".7"
        stroke="#ffffd7"
        d="M4 4H60V84H4Z M7 7H57V81H7Z"
      />
      <path fill="#ffebbb" d="M11 16H26L31 13L36 16H53L36 17L31 20L26 17Z" />
      <circle
        cx="32"
        cy="42"
        r="20"
        fill={sea ? "#8cd7dc" : picnic ? "#ffd68b" : "#a8c989"}
        stroke="#fff4cb"
        stroke-width="2"
      />
      <circle cx="36" cy="35" r="8" fill="#ffefaa" />
      {sea ? (
        <>
          <path fill="#fff3cf" d="M31 25L20 45H31ZM33 29L33 44H43Z" />
          <path fill="#91413a" d="M17 46H46L40 53H24Z" />
          <path fill="#217596" d="M14 50Q28 56 49 51Q34 73 14 50Z" />
        </>
      ) : (
        <>
          <path fill="#f6f1ce" d="M13 45L25 29L33 40L40 32L52 45Z" />
          <path
            fill={picnic ? "#d37845" : "#317163"}
            d="M13 45L20 36L23 40L26 36L34 43L38 37L42 40L45 36L51 45Q34 79 13 45Z"
          />
          <path fill="#f1d58d" d="M27 61L32 45L38 60Z" />
        </>
      )}
    </svg>
  );
}
const marine = [
  "🐬",
  "🐳",
  "🦀",
  "🐙",
  "🐠",
  "🦈",
  "🐟",
  "🐚",
  "🦐",
  "🐡",
  "🐢",
  "🪸",
];
const picnic = [
  "🍓",
  "🥐",
  "🥝",
  "🍕",
  "🍰",
  "🍒",
  "🥨",
  "☕",
  "🍇",
  "🍉",
  "🍑",
  "🥥",
];
function Marine({ i }: { i: number }) {
  switch (i) {
    case 2:
      return (
        <g fill="#e9543c">
          <path
            fill="none"
            stroke-width="4"
            d="M20 38L10 33L5 43M18 44L12 44L8 53M44 38L54 33L59 43M46 44L52 44L56 53M10 21L20 40M54 21L44 40"
          />
          <path d="M17 26Q-2 29 4 8L11 17L16 10ZM47 26Q66 29 60 8L53 17L48 10Z" />
          <ellipse cx="32" cy="38" rx="19" ry="14" />
          <path d="M24 32V20M40 32V20" stroke-width="5" />
          <circle cx="24" cy="20" r="4" />
          <circle cx="40" cy="20" r="4" />
        </g>
      );
    case 3:
      return (
        <g fill="#d866a2">
          <path d="M19 30Q-2 58 8 56L23 42Q10 60 19 59L31 43Q26 61 35 59L39 42Q46 65 53 57L46 43Q66 63 59 46L43 30Z" />
          <ellipse cx="32" cy="24" rx="21" ry="20" />
          <path d="M25 22V26M39 22V26" stroke-width="5" />
          <circle cx="32" cy="32" r="4" fill="#ffbdb3" />
        </g>
      );
    case 7:
      return (
        <g fill="#ed9c88">
          <path d="M22 55Q-5 26 8 21Q6 12 17 13Q23 4 32 10Q43 5 48 14Q61 14 57 24Q69 29 41 55Z" />
          <path
            fill="none"
            d="M32 11V51M17 14L28 52M47 14L37 51M8 21L25 52M57 24L41 51"
          />
          <rect x="22" y="50" width="20" height="7" rx="3" fill="#ffcb86" />
        </g>
      );
    case 8:
      return (
        <g fill="#ff8060">
          <path d="M9 30Q28 -7 50 14Q69 41 35 47L27 58L16 46L28 38Q48 28 9 30Z" />
          <path
            fill="none"
            d="M14 27Q-1 5 23 7M35 9L32 30M45 24L54 21M44 34L52 39"
          />
          <circle cx="23" cy="22" r="3" fill="#493a3d" />
        </g>
      );
    case 10:
      return (
        <g fill="#8ccc5c">
          <path d="M23 24Q-1 8 12 6L30 16M34 24Q56 -2 56 12L45 29M20 34Q-5 49 13 53L30 46M36 43Q56 62 54 46L44 36" />
          <ellipse cx="48" cy="29" rx="12" ry="10" />
          <circle cx="31" cy="33" r="19" fill="#52944c" />
          <path d="M24 23L37 22L42 34L32 42L20 36Z" />
          <circle cx="54" cy="26" r="2" />
        </g>
      );
    case 11:
      return (
        <g stroke="#e05b63" stroke-width="7" fill="none">
          <path d="M30 56V8M29 36L11 28V16M30 27L47 18V9M29 46L51 39V28M50 37L58 33M13 28L20 21" />
        </g>
      );
    default:
      return (
        <g
          fill={
            [
              "#66c8dd",
              "#387fc1",
              "",
              "",
              "#ff9448",
              "#758ea5",
              "#3ba893",
              "",
              "",
              "#eeb546",
            ][i]
          }
        >
          <path
            d={
              i === 0
                ? "M6 33Q16 15 29 17L37 6L39 18Q61 29 54 49L61 56L42 52L49 47Q38 30 21 34L4 38Z"
                : i === 1
                  ? "M6 15Q42 1 45 40L59 26L55 42Q49 58 21 51Q1 48 6 15Z"
                  : i === 5
                    ? "M3 33Q12 21 26 21L36 6L40 23L49 28L59 15L55 35L60 49L47 39L35 45L26 54L23 44Q11 46 3 33Z"
                    : "M49 26L59 18L56 32L60 46L48 39Q30 60 10 45Q-1 30 11 20Q26 4 49 26Z"
            }
          />
          {i === 1 && (
            <path
              d="M22 14Q10 1 8 10M22 14Q29 -1 34 9"
              stroke="#2b9ccb"
              fill="none"
            />
          )}
          {i === 4 && (
            <path
              d="M21 14Q17 30 25 50M36 19Q34 34 40 44"
              stroke="#fff2da"
              stroke-width="7"
              fill="none"
            />
          )}
          {i === 6 && (
            <path
              fill="#2a9473"
              d="M20 13L32 19L18 22M31 13L43 21L30 23M21 31L36 29L28 38Z"
            />
          )}
          {i === 9 && (
            <path
              fill="#fff2bd"
              d="M14 18L13 8L23 14L28 5L34 17L43 11L42 22M6 36Q16 58 40 47Q53 43 51 34Q44 40 6 36Z"
            />
          )}
          <circle
            cx={i === 0 ? 19 : 14}
            cy={i === 0 ? 26 : i === 1 ? 33 : 29}
            r="3"
            fill="#2d2636"
          />
        </g>
      );
  }
}
function Snack({ i }: { i: number }) {
  switch (i) {
    case 0:
      return (
        <g>
          <path
            fill="#f34a45"
            d="M31 15C63 6 57 44 33 57Q12 55 10 28Q11 11 31 15Z"
          />
          <path
            fill="#6f9d44"
            d="M30 15L15 7L27 8L32 3L36 9L50 6L40 15L45 25L32 18L21 24Z"
          />
          <path
            d="M21 29V31M32 26V28M42 29V31M28 40V42M36 41V43"
            stroke-width="4"
            stroke="#ffdf7e"
          />
        </g>
      );
    case 1:
      return (
        <g>
          <path
            fill="#ee9d36"
            d="M12 48C-8 6 71 -11 54 47L44 38Q31 31 18 39Z"
          />
          <path
            fill="#ffce63"
            d="M19 12Q29 4 43 10L39 35L25 36ZM9 24L21 19L22 37L16 41ZM43 18L55 22L48 41L42 37Z"
          />
        </g>
      );
    case 3:
      return (
        <g>
          <path fill="#ffdc6a" d="M11 13Q32 4 55 15L33 57Z" />
          <path fill="#e8953d" d="M9 11Q33 -1 57 13L53 22Q32 11 12 20Z" />
          <g fill="#db5546">
            <circle cx="24" cy="24" r="5" />
            <circle cx="42" cy="26" r="4" />
            <circle cx="32" cy="38" r="5" />
          </g>
        </g>
      );
    case 4:
      return (
        <g>
          <path fill="#ef9d64" d="M8 28L40 14L56 27V51L8 53Z" />
          <path fill="#fff6d8" d="M8 37H56V44H8ZM6 26L39 12L58 24L55 33H7Z" />
          <circle cx="36" cy="14" r="9" fill="#e84a5a" />
        </g>
      );
    case 5:
      return (
        <g fill="#e74851">
          <path fill="none" d="M18 34Q41 9 33 5L45 37" />
          <path fill="#7ba34c" d="M33 5Q52 1 55 16Q41 21 33 5Z" />
          <circle cx="18" cy="40" r="13" />
          <circle cx="45" cy="44" r="13" />
        </g>
      );
    case 6:
      return (
        <g fill="none" stroke="#b5662a" stroke-width="8">
          <path d="M21 46C53 23 46 14 34 13C5 8 -8 57 32 50C71 57 60 13 38 13C21 13 16 26 44 48" />
        </g>
      );
    case 7:
      return (
        <g>
          <path
            fill="#e7f0f7"
            d="M6 18H48V26Q68 17 56 40L45 42Q36 59 17 51Q6 46 6 18Z"
          />
          <ellipse fill="#8f4822" cx="27" cy="20" rx="20" ry="7" />
          <path
            d="M26 18Q19 8 26 5M34 16Q30 10 35 6"
            stroke="#af9b86"
            fill="none"
          />
        </g>
      );
    case 8:
      return (
        <g fill="#8d64b7">
          <path fill="#659648" d="M31 16Q33 0 55 5Q52 20 31 16" />
          {[
            [19, 20],
            [31, 19],
            [44, 21],
            [24, 32],
            [38, 33],
            [30, 45],
            [34, 53],
          ].map(([x, y]) => (
            <circle cx={x} cy={y} r="9" />
          ))}
        </g>
      );
    case 9:
      return (
        <g>
          <path fill="#64ac60" d="M7 30Q34 79 59 32L31 7Z" />
          <path fill="#f95f63" d="M11 26Q34 66 55 28L31 7Z" />
          <path d="M22 28V30M33 34V36M43 26V28" stroke-width="4" />
        </g>
      );
    case 10:
      return (
        <g>
          <path
            fill="#f8978b"
            d="M33 56Q-1 47 10 23Q16 13 32 18Q58 9 57 34Q55 48 33 56ZM32 19Q20 29 31 44"
          />
          <path fill="#5ea052" d="M32 18Q28 4 49 4Q45 16 32 18Z" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="32" cy="32" r="26" fill="#97623b" />
          <circle
            cx="31"
            cy="29"
            r="22"
            fill={i === 2 ? "#90c644" : "#fff5df"}
          />
          {i === 2 && (
            <>
              <circle cx="31" cy="29" r="8" fill="#fdf5cf" />
              <circle
                cx="31"
                cy="29"
                r="14"
                stroke-dasharray="1 6"
                stroke-width="3"
                fill="none"
              />
            </>
          )}
        </g>
      );
  }
}
export function Photo({ face }: { face: string }) {
  const slug = animals[face as keyof typeof animals];
  if (slug) return <img src={photoUrl(slug)} alt={face} draggable={false} />;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      stroke="#613e38"
      stroke-width="2"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      {marine.includes(face) ? (
        <Marine i={marine.indexOf(face)} />
      ) : (
        <Snack i={picnic.indexOf(face)} />
      )}
    </svg>
  );
}
