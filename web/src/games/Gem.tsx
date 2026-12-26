import { symbolNames } from "../../../shared/games/love-slots/rules";
export function Gem({ s }: { s: string }) {
  const heart = "M32 55Q-6 28 11 14Q22 5 32 17Q42 5 53 14Q70 28 32 55Z";
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label={symbolNames[s]}
      width="100%"
      height="100%"
      fill="#fc5976"
      stroke="#542c49"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {
        (
          {
            "💗": (
              <>
                <path d={heart} />
                <path d="M16 23q2-7 8-5" stroke="white" fill="none" />
                <path d="M44 13h16m-8-8v16" stroke="#ffcf58" strokeWidth="5" />
              </>
            ),
            "💔": (
              <>
                <path d={heart} fill="#a383ce" />
                <path d="M33 17l-6 11 10 6-9 11 4 9" fill="none" />
              </>
            ),
            "🌹": (
              <>
                <path
                  d="M33 58l-1-30m-1 25Q10 54 9 37Q26 36 31 53M33 47Q40 29 56 35Q50 49 33 47"
                  fill="#64cd88"
                />
                <path d="M14 14Q33-4 50 14V24Q31 52 14 24Z" />
                <path
                  d="M14 13Q40 16 42 31M50 14Q25 15 20 31M27 11l6-1"
                  fill="none"
                />
              </>
            ),
            "💋": (
              <>
                <path d="M4 30Q15 26 20 18Q26 12 32 20Q39 12 45 19Q52 28 60 30Q31 68 4 30Z" />
                <path d="M6 30Q32 33 32 30Q44 32 58 30M20 39l8 3" fill="none" />
              </>
            ),
            "🍰": (
              <>
                <path d="M6 25l50-3v30H6Z" fill="#ffcb61" />
                <path d="M6 39h50v6H6Z" />
                <path
                  d="M6 25L42 9Q57 15 56 23v8q-7 9-13 0q-7 9-13 0q-7 9-13 0q-7 8-11 0Z"
                  fill="#fff9ed"
                />
                <circle cx="35" cy="14" r="9" />
              </>
            ),
            "🧸": (
              <g fill="#c4844f">
                <circle cx="13" cy="16" r="10" />
                <circle cx="51" cy="16" r="10" />
                <rect x="8" y="12" width="48" height="44" rx="21" />
                <ellipse cx="32" cy="42" rx="13" ry="10" fill="#fff0bf" />
                <path
                  d="M28 37h8l-4 4ZM21 28v2m22-2v2m-11 11v4"
                  fill="#542c49"
                />
              </g>
            ),
            "⭐": (
              <>
                <path
                  d="M32 4L41 21L60 24L46 38L49 57L32 48L15 57L18 38L4 24L23 21Z"
                  fill="#ffc84d"
                />
                <path d="M25 30v3m14-3v3M29 39q3 3 6 0" fill="none" />
              </>
            ),
            "🍋": (
              <>
                <path
                  d="M9 43Q7 15 40 14Q56 3 56 25Q61 51 27 53Q6 63 9 43Z"
                  fill="#ffdc43"
                />
                <path d="M39 14Q30 0 12 7Q20 22 39 14" fill="#78cb84" />
                <path
                  d="M17 38Q17 27 28 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="5"
                />
              </>
            ),
          } as Record<string, any>
        )[s]
      }
    </svg>
  );
}
