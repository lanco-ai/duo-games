import { useState } from "preact/hooks";
import { quests, type Journeys } from "../../../shared/quests";
import { trails, missing, type JourneyMode } from "../../../shared/trails";
import type { GameMeta } from "../../../shared/catalog";
import { goals } from "../../../shared/postcard";
import { localStore } from "../storage";
import "./trails.css";

const colors = ["#88c963", "#73c5bd", "#ed9377", "#bba0ec", "#ffc357"];
export default function Trails({
  marks,
  visits,
  pick,
  sameDevice,
}: {
  marks: Record<string, number>;
  visits: Journeys;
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
  const [stage, setStage] = useState<JourneyMode>("new");
  const [overview, setOverview] = useState(false);
  const available = route.stops.filter(
    (g) => !sameDevice || g.devices === "both",
  );
  const modes = [
    ["new", "足迹"],
    ["gold", "金章"],
    ["gem", "宝石"],
  ] as const;
  const earned = (mode: JourneyMode) =>
    available.filter((g) => !missing(g.id, mode, marks, visits)).length;
  const first = available.find((g) => missing(g.id, stage, marks, visits));
  const modeName = modes.find((x) => x[0] === stage)![1];
  const goal = (g: GameMeta) =>
    stage === "gem"
      ? quests[g.id][0]
      : stage === "gold"
        ? goals[g.id][0]
        : g.tagline;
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
        <button
          class="rt-atlas"
          aria-expanded={overview}
          onClick={() => setOverview(!overview)}
        >
          路线 {index + 1} / {trails.length} · {overview ? "收起" : "总览"}
        </button>
        <span>
          {sameDevice ? "单机可玩 · " : ""}
          {modeName} {earned(stage)}/{available.length}
        </span>
      </div>
      {overview && (
        <div class="rt-grid">
          {trails.map((t, i) => {
            const open = t.stops.filter(
              (g) => !sameDevice || g.devices === "both",
            );
            const n = open.filter(
              (g) => !missing(g.id, stage, marks, visits),
            ).length;
            return (
              <button
                key={i}
                aria-pressed={i === index}
                onClick={() => {
                  select(i);
                  setOverview(false);
                }}
              >
                {t.title}{" "}
                <small>{open.length ? n + "/" + open.length : "需两台"}</small>
                <progress value={n} max={open.length || 1} />
              </button>
            );
          })}
        </div>
      )}
      <div class="rt-tabs">
        {modes.map(([id, name]) => (
          <button
            key={id}
            aria-pressed={stage === id}
            onClick={() => setStage(id)}
          >
            {name} {earned(id)}
          </button>
        ))}
      </div>
      <div class="rt-breadcrumbs">
        {available.map((g, i) => (
          <i
            title={g.name}
            class={
              missing(g.id, stage, marks, visits)
                ? g === first
                  ? "now"
                  : ""
                : "done"
            }
          >
            {missing(g.id, stage, marks, visits) ? i + 1 : "✓"}
          </i>
        ))}
      </div>
      <p>
        {!available.length
          ? "这条路线需要两台设备，请换一条。"
          : !first
            ? "这条路线的" + modeName + "都集齐了！"
            : stage === "new"
              ? route.description
              : stage === "gold"
                ? "达成金章目标，每款游戏都能盖一枚。"
                : "完成专属任务拿宝石，可以和金章一起拿。"}
      </p>
      {first && (
        <button class="route-next" onClick={() => pick(first)}>
          {stage === "new" ? "下一站" : "挑战" + modeName} · {first.name}　→
        </button>
      )}
      <ol>
        {route.stops.map((g, i) => {
          const blocked = sameDevice && g.devices !== "both",
            got = !missing(g.id, stage, marks, visits);
          return (
            <li key={g.id}>
              <button
                disabled={blocked}
                class={
                  got
                    ? stage === "gold"
                      ? "gold"
                      : stage === "gem"
                        ? "gem"
                        : "played"
                    : ""
                }
                onClick={() => pick(g)}
              >
                <b>
                  {got
                    ? stage === "gem"
                      ? "◆"
                      : stage === "gold"
                        ? "★"
                        : "✓"
                    : i + 1}
                </b>
                <span>
                  {g.name}
                  <small>{goal(g)}</small>
                </span>
                <em>
                  {blocked ? "需两台" : g.duration}
                  <small>
                    {visits[g.id]?.[0]
                      ? visits[g.id][0] + " 局"
                      : marks[g.id]
                        ? "已玩"
                        : ""}
                  </small>
                </em>
              </button>
            </li>
          );
        })}
      </ol>
      <small>
        任选一站，完成一局留下足迹。金章和宝石各自保存，局数从本次升级起统计。
      </small>
    </div>
  );
}
