import { useState } from "preact/hooks";
import { goals } from "../../../shared/postcard";
import { quests } from "../../../shared/quests";
import { trails, onward } from "../../../shared/trails";
import type { GameMeta } from "../../../shared/catalog";
import type { RoomView } from "../../../shared/protocol";
import "./expedition.css";

type Props = {
  game: GameMeta;
  room: RoomView;
  mode: "hud" | "intro" | "result";
  shared?: boolean;
  disabled?: boolean;
  go?: (id: string) => void;
};
export default function Expedition({
  game,
  room,
  mode,
  shared,
  disabled,
  go,
}: Props) {
  const { id } = game;
  const marks = room.stamps || {},
    log = room.journeys || {};
  const [plays, stars, gems] = log[id] || [0, 0, 0];
  const [toggle, setToggle] = useState(false);
  const gem = quests[id][0],
    showGem = toggle !== !gems;
  if (mode === "hud")
    return (
      <button
        class="quest-hud"
        aria-label={"切换金章和宝石目标，当前" + (showGem ? gem : goals[id][0])}
        onClick={() => setToggle(!toggle)}
      >
        {showGem ? "◆ " + gem : "★ " + goals[id][0]}
      </button>
    );
  if (mode === "intro")
    return (
      <div class="quest-gem">
        <b>{gems ? "◆ 已收集" : "◇ 旅途宝石"}</b>　{gem}
      </div>
    );
  const route = trails.find((t) => t.stops.some((s) => s.id === id))!;
  const next = onward(id, marks, log, shared);
  const pool = route.stops.filter((g) => !shared || g.devices === "both");
  const result = room.result!.stats;
  const earned = pool.filter((g) => marks[g.id]).length;
  return (
    <section class="quest-after">
      <b>
        {result.newGem
          ? "◆ 新宝石！"
          : result.gem
            ? "◆ 再次达成"
            : gems
              ? "◆ 已收集"
              : "◇ 下次试试"}{" "}
        {gem}
      </b>
      <div class="quest-counts">
        <span>记录 {plays} 局</span>
        <span>★ {stars} 次</span>
        <span>◆ {gems} 次</span>
      </div>
      <div class="quest-path">
        <small>
          {route.title} ·{" "}
          {earned === pool.length ? "已走完" : earned + " / " + pool.length}
        </small>
        <div>
          {pool.map((g) => (
            <span key={g.id} class={g.id === id ? "here" : ""} title={g.name}>
              {log[g.id]?.[2]
                ? "◆"
                : marks[g.id] === 3
                  ? "★"
                  : marks[g.id]
                    ? "✓"
                    : "·"}
            </span>
          ))}
        </div>
      </div>
      {next && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => go?.(next.next.id)}
        >
          {next.mode === "new"
            ? "邀请去下一站"
            : next.mode === "gold"
              ? "邀请挑战金章"
              : "邀请收集宝石"}{" "}
          · {next.next.name} →
        </button>
      )}
    </section>
  );
}
