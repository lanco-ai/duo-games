// Enamel farm tokens. Keep their silhouette readable even in a seven-slot tray.
export function FarmGem({ kind: k }: { kind: number }) {
  const gold = "#ffca51",
    leaf = "#78ad48",
    peach = "#ff8940",
    ink = "#603c2a",
    red = "#ef5b54";
  const oval = (x: number, y: number, rx: number, ry: number, fill: string) => (
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={fill} />
  );
  const path = (d: string, fill = "none") => <path d={d} fill={fill} />;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 52 52"
      fill="none"
      stroke={ink}
      stroke-width="2"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      {
        [
          <>
            {path(
              "M11 32Q2 22 12 17Q10 8 21 10Q27 2 34 11Q45 9 43 21Q52 30 40 34Q38 44 28 40Q20 48 14 38Z",
              "#fffdf0",
            )}
            {oval(13, 25, 7, 4, "#a66c55")}
            {oval(39, 25, 7, 4, "#a66c55")}
            {oval(26, 30, 12, 11, "#96604b")}
            {oval(22, 28, 1, 1, "white")}
            {oval(30, 28, 1, 1, "white")}
            {path("M24 33l2 2 2-2")}
          </>,
          <>
            {path("M29 19Q21 1 32 6L35 14Q41 0 45 10L40 17Q55 19 34 24Z", leaf)}
            {path("M8 44Q10 29 22 16Q31 12 37 23Q40 32 8 44Z", peach)}
            {path("M19 21l6 6M29 32l3 3M13 32l4 4")}
          </>,
          <>
            {oval(26, 23, 13, 19, gold)}
            {path("M21 7v27M30 7v27M16 14h20M14 22h24M17 30h19")}
            {path(
              "M26 46Q9 43 7 21Q20 26 26 36Q32 25 45 20Q43 42 26 46Z",
              leaf,
            )}
          </>,
          <>
            {path("M18 25Q19 34 15 40Q24 49 37 40L32 25Z", "#ffe8ad")}
            {path("M5 26Q10 6 26 6Q42 6 47 26Q47 32 26 29Q5 32 5 26Z", red)}
            <g stroke="none">
              {oval(16, 21, 5, 5, "white")}
              {oval(29, 13, 4, 4, "white")}
              {oval(37, 23, 4, 4, "white")}
            </g>
          </>,
          <>
            {oval(26, 11, 5, 6, peach)}
            {oval(26, 39, 6, 6, peach)}
            {path("M9 38Q7 35 13 30L15 18Q26 5 37 18L39 30Q45 35 43 38Z", gold)}
            {path("M12 32h28M20 20l-1 7")}
          </>,
          <>
            {path(
              "M12 36L10 16Q9 4 24 5Q36 6 34 25Q42 14 45 21Q46 29 34 37Z",
              "#62bcbd",
            )}
            {path("M11 35H35V44H11Z", "#f09556")}
            {path("M23 13v16M16 21h14M18 16l10 10M28 16L18 26")}
          </>,
          <>
            {path(
              "M26 13C38 -3 48 12 38 20C55 21 48 40 34 34C37 51 15 51 18 34C3 41 -2 20 14 20C4 13 14 -2 26 13Z",
              "#ff91aa",
            )}
            {oval(26, 25, 7, 7, gold)}
          </>,
          <>
            {path("M30 37Q35 48 45 42")}
            {oval(24, 24, 18, 18, "#c1a0ee")}
            {path(
              "M9 14q17 4 24 25M18 8q17 4 22 24M33 9L22 15M8 22q13 2 19 19M12 37l8-6M10 31l5-4",
            )}
          </>,
        ][k]
      }
    </svg>
  );
}
