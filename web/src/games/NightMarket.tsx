import { Card, Die } from "./CardArt";
import type { Grid } from "./StrategyTables";
import "./night-market.css";

export function Vault({
  remaining,
  target,
  dice,
}: {
  remaining: number;
  target: number;
  dice: number[];
}) {
  return (
    <>
      <svg class="nm-brass" viewBox="-150 -150 300 300" aria-hidden="true">
        <defs>
          <linearGradient id="nmGold" x1="0" x2=".7" y2="1">
            <stop stop-color="#955031" />
            <stop offset=".23" stop-color="#fff1a1" />
            <stop offset=".48" stop-color="#99512a" />
            <stop offset=".7" stop-color="#ffc35e" />
            <stop offset="1" stop-color="#85422b" />
          </linearGradient>
        </defs>
        <circle r="144" fill="#231924" stroke="url(#nmGold)" stroke-width="6" />
        <circle r="137" fill="#27313c" stroke="#ad723d" stroke-width="1" />
        {Array.from({ length: 9 }, (_, i) => (
          <g transform={"rotate(" + 40 * i + ")"}>
            <path
              d="M-39 -109L-30 -82M39 -109L30 -82"
              stroke="#111524"
              stroke-width="3"
            />
            <circle
              cy="-109"
              r="26"
              fill="#130f19"
              stroke="url(#nmGold)"
              stroke-width="2"
            />
            <g transform="rotate(20)">
              <circle cy="-121" r="5" fill="url(#nmGold)" />
              <path d="M-3 -121h6" stroke="#503522" stroke-width="2" />
            </g>
          </g>
        ))}
        <circle r="78" fill="#121724" stroke="url(#nmGold)" stroke-width="8" />
        <circle
          r="70"
          fill="#192833"
          stroke="#e7b56a"
          stroke-width="5"
          stroke-dasharray="1 9"
          pathLength="600"
        />
        <circle r="63" fill="none" stroke="#44515e" stroke-width="4" />
        <circle
          r="63"
          fill="none"
          stroke="#6ce9ce"
          stroke-width="5"
          transform="rotate(-90)"
          pathLength="100"
          stroke-dasharray={
            (100 * (target - remaining)) / Math.max(1, target) + " 100"
          }
        />
        <path
          d="M-6 -81h12L0 -70Z"
          fill="#fff7bd"
          style={{
            transform:
              "rotate(" +
              (360 * (target - remaining)) / Math.max(1, target) +
              "deg)",
          }}
        />
      </svg>
      <div class="nm-lockscreen">
        <div>
          {dice.map((n) => (
            <Die n={n} />
          ))}
        </div>
        <b>
          {target - remaining} <small>/ {target}</small>
        </b>
      </div>
    </>
  );
}

export function Fan({
  grid,
  own,
  projected,
}: {
  grid: Grid;
  own?: number;
  projected?: number;
}) {
  const count = grid.cells.length;
  const inset = Math.min(17, 64 / Math.max(count - 1, 1));
  return (
    <div class={"nm-fan" + (own !== undefined ? " me" : "")}>
      <span>
        {own === undefined ? grid.title : "我的牌"}
        {own !== undefined && <b>{own} 点</b>}
      </span>
      <div>
        {grid.cells.map((c, i) => {
          const offset = (i - (count - 1) / 2) * inset;
          return (
            <div
              style={{
                left: 50 + offset + "%",
                transform:
                  "translateX(-50%) translateY(" +
                  Math.abs(offset) * 0.28 +
                  "%) rotate(" +
                  offset * 0.62 +
                  "deg)",
              }}
            >
              <Card face={c.t!} />
            </div>
          );
        })}
      </div>
      {own !== undefined && (
        <strong>
          {projected !== undefined
            ? projected > 21
              ? "会爆牌"
              : "→ " + projected
            : own > 21
              ? "爆牌"
              : own === 21
                ? "满点"
                : "差 " + (21 - own)}
        </strong>
      )}
    </div>
  );
}

export function Regatta({
  scores,
  turns,
  trial,
}: {
  scores: number[];
  turns: number;
  trial: number;
}) {
  const sky = turns < 4 ? "#8bd7f3" : turns < 10 ? "#fbac76" : "#6876b7";
  const boat = (x: number, y: number, color: string) => (
    <g
      style={{ transform: "translate(" + x + "px," + y + "px)" }}
      class="nm-boat"
    >
      <ellipse cx="0" cy="0" rx="23" ry="2.7" fill="#97e8ed" />
      <path
        d="M-30 -3H-20M-24 2H-10M-40 0H-32"
        stroke="white"
        stroke-linecap="round"
        stroke-width="1.6"
      />
      <path d="M-17 -6H21L14 0H-13Z" fill={color} stroke="#153751" />
      <path d="M0 -7V-29" stroke="#153751" stroke-width="1.8" />
      <path d="M2 -26L16 -9H2Z" fill="#fffbe4" />
      <path d="M-2 -27Q-16 -19 -14 -9H-2Z" fill={color} />
      <path d="M-3 -22Q-10 -18 -11 -15L-3 -16Z" fill="#fff6df" />
    </g>
  );
  // The two boats share a fixed 235-point scale (three 30s, 25, 30, 40, 50).
  const pos = (pts: number) => 66 + (240 * pts) / 235;
  return (
    <svg
      viewBox="0 0 340 112"
      class="nm-race"
      role="img"
      aria-label={
        "你 " +
        scores[0] +
        " 分，TA " +
        scores[1] +
        " 分" +
        (trial ? "，预选后你 " + (scores[0] + trial) + " 分" : "")
      }
    >
      <path d="M0 0H340V51H0Z" fill={sky} />
      <circle cx={turns < 4 ? 244 : 137} cy="25" r="17" fill="#ffeda1" />
      <path
        d="M0 36L45 12L66 27L84 20L119 38L214 38L247 28L259 33L305 9L340 22V51H0Z"
        fill="#5c9c9f"
      />
      <path
        d="M0 43L32 24L71 40L185 43L235 37L273 42L340 26V53H0Z"
        fill="#317779"
      />
      <path d="M0 45Q45 42 100 45T205 45T340 44V112H0Z" fill="#247da8" />
      <path
        d="M0 81Q31 77 63 81T138 81T210 81T305 81L340 78V112H0Z"
        fill="#155782"
      />
      <path
        d="M23 26H42M21 24H32M145 11H161M149 9H165M210 53H226M15 52H25M125 57H156M290 89H314M94 93H113M183 101H195"
        stroke="#ffffffa0"
        stroke-width="2"
        stroke-linecap="round"
      />
      <path d="M48 70H309M48 105H309" stroke="#d2f2f8" stroke-dasharray="4 5" />
      <path d="M308 31V105" stroke="#fcf6d6" stroke-width="2" />
      <path d="M308 17H330L324 24L330 31H308Z" fill="#ec6354" />
      {trial > 0 && (
        <g>
          <path
            d={"M" + pos(scores[0]) + " 69H" + pos(scores[0] + trial)}
            stroke="#ffe19b"
            stroke-width="4"
          />
          <path
            d={"M" + pos(scores[0] + trial) + " 48v26"}
            stroke="#ffd367"
            stroke-dasharray="3 1"
            stroke-width="3"
          />
        </g>
      )}
      {boat(pos(scores[0] + trial), 68, "#ff9845")}
      {boat(pos(scores[1]), 103, "#eb577c")}
      <g fill="white" font-size="13" font-weight="bold">
        <rect x="4" y="51" width="39" height="18" rx="7" fill="#864428" />
        <rect x="4" y="86" width="39" height="18" rx="7" fill="#873357" />
        <text x="23" y="65" text-anchor="middle">
          你
        </text>
        <text x="23" y="100" text-anchor="middle">
          TA
        </text>
        <text
          x="170"
          y="23"
          text-anchor="middle"
          fill="#102f4a"
          stroke="#fffbde"
          stroke-width="3"
          paint-order="stroke"
          font-size="15"
        >
          {trial
            ? "试记 " + (scores[0] + trial) + " 分"
            : turns < 4
              ? "顺风交棒"
              : turns < 10
                ? "逆风锁骰"
                : "风暴锁定"}
        </text>
      </g>
    </svg>
  );
}
