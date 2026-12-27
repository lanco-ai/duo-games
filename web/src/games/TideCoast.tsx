import { useId } from "preact/hooks";
import { COLS, ROWS } from "../../../shared/games/tide/rules";
import water from "../assets/folio/water.webp";

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
type Coast = { rows: number[]; stage: number; wet: (i: number) => boolean };

// 让每一轮的水面连成一片。潮位和石头的遮挡会改变裁切范围，浪花只画在岸边。
export function Coastline({ rows, stage, wet }: Coast) {
  const id = useId().replaceAll(":", "") + "-sea";
  const cells = rows.flatMap((r) => seq(COLS).map((c) => wet(r * COLS + c)));
  return (
    <svg
      viewBox="0 0 360 350"
      preserveAspectRatio="none"
      class="tc-ocean"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + "-sand"} x1="0" y1="0" x2="0.4" y2="1">
          <stop stop-color="#e1c89f" />
          <stop offset=".5" stop-color="#f4e7c9" />
          <stop offset="1" stop-color="#e6cfaa" />
        </linearGradient>
        <clipPath id={id}>
          {cells.map(
            (w, i) =>
              w && (
                <rect
                  x={(i % COLS) * 60}
                  y={Math.floor(i / COLS) * 50}
                  width="60.15"
                  height="50.15"
                />
              ),
          )}
        </clipPath>
      </defs>
      <rect width="360" height="350" fill={"url(#" + id + "-sand)"} />
      {seq(130).map((i) => (
        <circle
          cx={(i * 53) % 360}
          cy={(i * 71) % 350}
          r={i % 5 === 0 ? 1.5 : 1}
          fill={i % 2 ? "#b49a75" : "#fffcf4"}
          opacity=".4"
        />
      ))}
      {[false, true].map((f) => (
        <g transform={f ? "translate(360 350) rotate(180)" : ""}>
          <path
            d="M-10 35 Q80 8 145 26 T370 15 M-20 78 Q93 41 145 66 T370 46 M-20 113 Q125 83 210 116 T380 112"
            fill="none"
            strokeWidth="2"
            stroke="#fff9e7"
            opacity=".26"
          />
          {seq(3).map((i) => (
            <g
              transform={
                "translate(" +
                (28 + i * 118) +
                " " +
                (24 + (i % 2) * 55) +
                ") rotate(" +
                (i * 45 - 37) +
                ")"
              }
              opacity=".56"
            >
              <path
                d="M0 10C-25 -3 -6 -15 0 -9C9 -15 21 -1 0 10Z"
                stroke="#ab8b66"
                fill="#fff5d9"
              />
              <path d="M0 10L-6 -8M0 10V-9M0 10L7 -7" stroke="#c6a077" />
            </g>
          ))}
          <path
            d="M326 14L331 5L346 4L351 12L342 18Z M305 27L315 20L321 28L313 32Z"
            fill="#c6ae8d"
            opacity=".7"
          />
        </g>
      ))}
      <g clip-path={"url(#" + id + ")"}>
        <rect
          width="360"
          height="350"
          fill={["", "#306086", "#306c72", "#4e5b87"][stage]}
        />
        <image
          href={water}
          width="360"
          height="350"
          preserveAspectRatio="xMidYMid slice"
          opacity=".65"
        />
        {cells.map((w, i) => {
          if (!w) return null;
          const x = (i % COLS) * 60,
            y = Math.floor(i / COLS) * 50;
          return (
            <g
              transform={"translate(" + x + " " + y + ")"}
              fill="none"
              stroke="#fffdf1"
              stroke-linecap="round"
              stroke-width="3"
              opacity=".88"
            >
              {(i < COLS || !cells[i - COLS]) && (
                <path d="M0 2Q14 10 30 4T60 2" />
              )}
              {(i >= (ROWS - 1) * COLS || !cells[i + COLS]) && (
                <path d="M0 48Q14 40 30 46T60 48" />
              )}
              {i % COLS !== 0 && !cells[i - 1] && <path d="M2 0Q9 25 2 50" />}
              {i % COLS !== COLS - 1 && !cells[i + 1] && (
                <path d="M58 0Q52 25 58 50" />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
