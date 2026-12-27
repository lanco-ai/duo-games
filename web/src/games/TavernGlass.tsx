import { useId } from "preact/hooks";
import { tavernCapacity } from "../../../shared/games/animal-tavern/rules";

/** The etched marks, juice surface, and private pour preview use the same
 * scale. The guest never sees the pending volume until the cup is accepted. */
export function TavernGlass({
  level,
  extra,
}: {
  level: number;
  extra: number;
}) {
  const id = useId();
  const fill = (name: string) => "url(#" + id + name + ")";
  const limit = tavernCapacity;
  const top = (n: number) => 191 - Math.min(n, limit) * 16;
  const spill = level + extra > limit;
  const y = top(level),
    preview = top(level + extra);
  return (
    <svg class="tavern-glass" viewBox="0 0 288 224" aria-hidden="true">
      <defs>
        <linearGradient id={id + "glass"} x1="0" x2="1" y1=".4" y2=".6">
          <stop stop-color="#a1c6c3" stop-opacity=".8" />
          <stop offset=".13" stop-color="#fff" stop-opacity=".83" />
          <stop offset=".35" stop-color="#bdd9d6" stop-opacity=".4" />
          <stop offset=".7" stop-color="#fff" stop-opacity=".7" />
          <stop offset="1" stop-color="#88b9c5" stop-opacity=".6" />
        </linearGradient>
        <linearGradient id={id + "punch"} x1=".34" y1="0" x2=".4" y2="1">
          <stop stop-color="#ffae65" />
          <stop offset=".45" stop-color="#eb7353" />
          <stop offset="1" stop-color="#b53f46" />
        </linearGradient>
        <clipPath id={id + "inside"}>
          <path d="M75 52Q61 139 82 170Q98 195 149 195T216 170Q237 139 223 52Z" />
        </clipPath>
      </defs>
      <ellipse cx="149" cy="202" rx="98" ry="10" fill="#b69254" opacity=".18" />
      <path
        d="M97 185v10q4 13 52 13t52-13v-10"
        fill={fill("glass")}
        stroke="#91abad"
        stroke-width="2"
      />
      <path
        d="M77 47Q55 141 78 175Q95 201 149 201T220 175Q243 141 221 47Z"
        fill={fill("glass")}
        stroke="#709596"
        stroke-width="2.8"
      />
      <ellipse cx="149" cy="48" rx="74" ry="12" fill="#a5cbcd" opacity=".7" />
      <g transform="translate(207 42) rotate(16)">
        <circle r="38" fill="#fbd49d" stroke="#cf7437" stroke-width="3" />
        <circle r="34" fill="#fa993a" stroke="#fff2c5" stroke-width="3" />
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d="M0 0V-34"
            stroke="#ffebba"
            stroke-width="2"
            transform={"rotate(" + i * 36 + ")"}
          />
        ))}
        <circle r="5" fill="#ffebba" />
      </g>
      <path
        d="M133 134L105 13"
        stroke="#9b5037"
        stroke-width="12"
        stroke-linecap="round"
      />
      <path
        d="M133 134L105 13"
        stroke="#fff5d5"
        stroke-width="11"
        stroke-dasharray="9 9"
      />
      <g clip-path={fill("inside")}>
        <rect x="60" y={y} width="180" height="140" fill={fill("punch")} />
        <ellipse
          cx="149"
          cy={y}
          rx="90"
          ry="9.5"
          fill="#ffbe76"
          stroke="#ffe09b"
          stroke-width="3"
        />
        {extra > 0 && (
          <g>
            <path
              d={"M62 " + preview + "H235V" + y + "H62Z"}
              fill="#d87c4c"
              opacity=".5"
            />
            <path
              d={"M62 " + preview + "H235"}
              stroke="#923126"
              stroke-dasharray="6 4"
              stroke-width="2.5"
            />
          </g>
        )}
        <g transform={"translate(0 " + y + ")"}>
          <g
            stroke="#fff9ce"
            stroke-width="1.5"
            fill="#fff6c0"
            fill-opacity=".52"
          >
            <rect
              x="102"
              y="-6"
              width="28"
              height="27"
              rx="7"
              transform="rotate(-15 115 7)"
            />
            <rect
              x="155"
              y="-10"
              width="34"
              height="31"
              rx="7"
              transform="rotate(21 170 8)"
            />
          </g>
          <circle cx="144" cy="-2" r="9" fill="#ce4856" />
          <circle cx="141" cy="-5" r="3" fill="#ffd590" />
          <path
            d="M144-8Q160-25 143-35Q134-27 144-8M144-9Q125-11 124-24Q141-25 144-9"
            fill="#67825a"
          />
        </g>
        {[...Array(22)].map((_, i) => (
          <circle
            key={i}
            cx={83 + ((i * 71) % 129)}
            cy={y + 9 + ((i * 29) % 105)}
            r={1.3 + (i % 3)}
            fill="none"
            stroke="#ffe8ae"
            stroke-width="1.4"
            opacity=".65"
          />
        ))}
        <path
          d="M91 68Q78 164 105 176M209 64Q220 101 211 138"
          fill="none"
          stroke="white"
          opacity=".53"
          stroke-linecap="round"
          stroke-width="7"
        />
      </g>
      <ellipse
        cx="149"
        cy="48"
        rx="74"
        ry="12"
        fill="none"
        stroke="#86a6a2"
        stroke-width="3"
      />
      <ellipse
        cx="149"
        cy="48"
        rx="72"
        ry="10"
        fill="none"
        stroke="#fff"
        stroke-width="2.5"
      />
      {spill && (
        <g fill="#d9524d">
          <path d="M199 62Q221 43 232 60C241 74 235 85 242 95Q238 104 232 97C227 89 231 79 223 72Z" />
          <path d="M245 102q-13 18 0 18t0-18" />
        </g>
      )}
      {Array.from({ length: limit }, (_, i) => {
        const n = i + 1,
          active = n === level,
          full = n === limit;
        const fg = active ? "#36595b" : full ? "#a44239" : "#7e786c";
        return (
          <g key={n} transform={"translate(0 " + top(n) + ")"} fill={fg}>
            {active && (
              <rect x="16" y="-9" width="27" height="18" fill={fg} rx="8" />
            )}
            <text
              x="30"
              y="5"
              font-size="14"
              text-anchor="middle"
              font-weight="bold"
              fill={active ? "white" : fg}
            >
              {n}
            </text>
            <path
              d={active || full ? "M47 0H79" : "M51 0H60"}
              stroke={fg}
              stroke-width={active || full ? "2.6" : "1.6"}
              stroke-linecap="round"
            />
          </g>
        );
      })}
      <g fill="#c38d43">
        <path d="M264 69q1 12 9 13-8 1-9 13-1-12-9-13 8-1 9-13M48 26q1 8 7 9-6 1-7 9-1-8-7-9 6-1 7-9" />
      </g>
    </svg>
  );
}
