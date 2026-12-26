import { useState } from "preact/hooks";
import { trails, trailProgress } from "../../../shared/trails";
import type { GameMeta } from "../../../shared/catalog";
import { goals } from "../../../shared/postcard";
import { localStore } from "../storage";
import "./trails.css";

const colors = ["#88c963", "#73c5bd", "#ed9377", "#bba0ec", "#ffc357"];
export default function Trails({
  marks,
  pick,
  sameDevice,
}: {
  marks: Record<string, number>;
  pick: (g: GameMeta) => void;
  sameDevice?: boolean;
}) {
  const key = "trail:" + location.pathname;
  const [index, set] = useState(() =>
    Math.max(
      0,
      trails.findIndex((t) => t.title === localStore.getItem(key)),
    ),
  );
  const select = (i: number) => {
    const j = (i + trails.length) % trails.length;
    set(j);
    localStore.setItem(key, trails[j].title);
  };
  const route = trails[index];
  const { done, gold, next } = trailProgress(route.stops, marks);
  const available = route.stops.filter(
    (g) => !sameDevice || g.devices === "both",
  );
  const first = trailProgress(available, marks).next;
  return (
    <div class="route-sheet">
      <div class="route-book">
        <svg
          viewBox="0 0 330 111"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <rect width="330" height="111" fill="#a2dff2" />
          <circle cx="51" cy="27" r="15" fill="#fff398" />
          <g fill="#ffffed">
            <path d="M220 29q-5-14 12-13 13-23 28 0 18-5 15 13Z" />
            <path d="M9 46q-3-13 9-10 7-17 18-1 13-3 12 11Z" />
          </g>
          <path
            fill={colors[index % 5]}
            d="M-1 75Q31 33 93 69T219 68Q285 21 333 51V115H-1Z"
          />
          <path fill="#599455" d="M-1 86Q69 44 142 87T332 64V114H-1Z" />
          <path
            stroke="#fbe4a2"
            fill="none"
            stroke-width="11"
            d="M131 118Q111 101 162 98T189 86Q179 80 224 77"
          />
          <g
            fill="#24634b"
            stroke="#24584a"
            stroke-linejoin="round"
            stroke-width="3"
          >
            {[19, 270, 289, 306].map((x, i) => (
              <path
                transform={`translate(${x} ${[79, 83, 66, 75][i]})`}
                d="M0 8V0H-10L-4-13H-8L0-32L8-13H4L10 0H0"
              />
            ))}
          </g>
          <path d="M225 78V48" stroke="#583927" stroke-width="3" />
          <path d="M226 48l24 7-24 8Z" fill="#e95b4f" />
        </svg>
        <div>
          <button aria-label="上一条路线" onClick={() => select(index - 1)}>
            ‹
          </button>
          <label>
            {route.title}
            <select
              aria-label="选择路线"
              value={index}
              onChange={(e) => select(+e.currentTarget.value)}
            >
              {trails.map((t, i) => (
                <option value={i}>
                  {i + 1} · {t.title}
                </option>
              ))}
            </select>
            <small>▾</small>
          </label>
          <button aria-label="下一条路线" onClick={() => select(index + 1)}>
            ›
          </button>
        </div>
      </div>
      <div class="route-stats">
        <b>
          路线 {index + 1} / {trails.length}
        </b>
        <span>
          已玩 {done}/{route.stops.length}　★ {gold}
        </span>
      </div>
      <p>
        {!next
          ? "全线金章！可以换一条路线了"
          : done === route.stops.length
            ? "全线已玩，试着把每一站升成金章"
            : route.description}
      </p>
      {first && (
        <button class="route-next" onClick={() => pick(first)}>
          {marks[first.id] ? "挑战金章" : "下一站"} · {first.name}　→
        </button>
      )}
      <ol>
        {route.stops.map((g, i) => {
          const mark = marks[g.id],
            blocked = sameDevice && g.devices !== "both";
          return (
            <li key={g.id}>
              <button
                class={mark === 3 ? "gold" : mark ? "played" : ""}
                disabled={blocked}
                onClick={() => pick(g)}
              >
                <b>{mark === 3 ? "★" : mark ? "✓" : i + 1}</b>
                <span>
                  {g.name}
                  <small>{goals[g.id][0]}</small>
                </span>
                <em>{blocked ? "需两台" : g.duration}</em>
              </button>
            </li>
          );
        })}
      </ol>
      <small>
        任选一站，完成一局盖章，达成小目标得金章。进度跟着房间保存。
      </small>
    </div>
  );
}
