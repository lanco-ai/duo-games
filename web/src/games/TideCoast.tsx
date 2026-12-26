import { useId } from "preact/hooks";
import { COLS, ROWS } from "../../../shared/games/tide/rules";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
type Coast = { rows: number[]; stage: number; wet: (i: number) => boolean };
// Water is one continuous illustrated layer. Clip it to each flooded cell
// using the same score preview as the actual play, including stone shadows.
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
        <linearGradient id={id + "-water"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#195272" />
          <stop
            offset=".49"
            stop-color={["", "#11859a", "#186b99", "#3f5892"][stage]}
          />
          <stop offset="1" stop-color="#75d3b2" />
        </linearGradient>
        <clipPath id={id}>
          {cells.map(
            (w, i) =>
              w && (
                <rect
                  x={(i % 6) * 60}
                  y={Math.floor(i / 6) * 50}
                  width="60.15"
                  height="50.15"
                />
              ),
          )}
        </clipPath>
      </defs>
      <path d="M0 0H360V350H0Z" fill="#eeb680" />
      <path d="M0 175H360V350H0Z" fill="#f1d99c" />
      {seq(200).map((i) => (
        <circle
          cx={(i * 53) % 360}
          cy={(i * 71) % 350}
          r={i % 5 === 0 ? 1.7 : 1}
          fill={i % 2 ? "#995632" : "#fff5c8"}
          opacity=".6"
        />
      ))}
      {[false, true].map((f) => (
        <g transform={f ? "translate(360 350) rotate(180)" : ""}>
          <path d="M0 0H143Q100 22 61 13T0 35Z" fill="#69a35d" />
          {[0, 32, 66, 104].map((x, i) => (
            <g transform={"translate(" + x + " " + (6 + (i % 2) * 9) + ")"}>
              <circle r="11" fill="#376452" />
              <circle cy="-4" r="10" fill="#8ab456" />
              <path
                d="M-5 -8L4 -9L2 2"
                stroke="#b7d970"
                stroke-width="3"
                fill="none"
              />
            </g>
          ))}
          <path d="M286 0Q312 8 314 17T360 42V0Z" fill="#ac754e" />
          {[301, 329, 351].map((x, i) => (
            <path
              transform={"translate(" + x + " " + i * 10 + ")"}
              d="M-12 8L-6 -10L5 -14L14 6L0 11Z"
              fill="#90736a"
              stroke="#ecd4ad"
              stroke-width="2"
            />
          ))}
        </g>
      ))}
      <g clip-path={"url(#" + id + ")"}>
        <rect width="360" height="350" fill={"url(#" + id + "-water)"} />
        {seq(12).map((i) => (
          <path
            d={"M-10 " + i * 32 + "q28 -16 55 0t54 0t54 0t54 0t54 0t54 0t54 0"}
            stroke="#b8faff"
            stroke-width="2"
            opacity=".25"
            fill="none"
          />
        ))}
        {seq(61).map((i) => (
          <circle
            cx={(i * 31) % 360}
            cy={(i * 41) % 350}
            r={(i % 6) + 1}
            stroke="#d6faf5"
            opacity=".4"
            fill="none"
          />
        ))}
        {seq(13).map((i) => (
          <g
            transform={
              "translate(" +
              (21 + ((i * 83) % 319)) +
              " " +
              (53 + ((i * 71) % 249)) +
              ") rotate(" +
              ((i % 3) * 30 - 32) +
              ") scale(" +
              (i % 4 === 0 ? 1.22 : 0.73) +
              ")"
            }
            opacity=".78"
          >
            <path
              d="M-12 0Q-3 -10 9 -2L16 -7V7L10 2Q-4 10 -12 0Z"
              fill={i % 2 ? "#8ce2c5" : "#f4cc70"}
            />
            <circle cx="-6" cy="-.6" r="1.25" fill="#244054" />
          </g>
        ))}
        {cells.map((w, i) => {
          if (!w) return null;
          const x = (i % COLS) * 60,
            y = Math.floor(i / COLS) * 50;
          return (
            <g
              transform={"translate(" + x + " " + y + ")"}
              fill="none"
              stroke="#ebfff6"
              stroke-linecap="round"
              stroke-width="4"
            >
              {(i < COLS || !cells[i - COLS]) && (
                <path d="M0 2Q14 11 30 4T60 2" />
              )}
              {(i >= (ROWS - 1) * COLS || !cells[i + COLS]) && (
                <path d="M0 48Q14 39 30 46T60 48" />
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
