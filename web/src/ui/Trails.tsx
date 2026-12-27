import { useState } from "preact/hooks";
import { quests, type Journeys } from "../../../shared/quests";
import { trails, missing, type JourneyMode } from "../../../shared/trails";
import type { GameMeta } from "../../../shared/catalog";
import { goals } from "../../../shared/postcard";
import { localStore } from "../storage";
import { cover } from "./covers";
import "./trails.css";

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
        <aside class="route-pictures" aria-hidden="true">
          {[
            route.stops[0],
            route.stops[Math.floor(route.stops.length / 2)],
            route.stops.at(-1)!,
          ].map((g) => (
            <img key={g.id} src={cover(g.id)} alt="" />
          ))}
        </aside>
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
