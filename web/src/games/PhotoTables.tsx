import { photoUrl as src } from "./album";
import { useRef, useState } from "preact/hooks";
import { animals, landscapes } from "../../../shared/mini/album";
import type { Block, MiniView } from "../../../shared/mini/kit";
import "./photo-tables.css";
import "./viewfinders.css";

type Grid = Extract<Block, { b: "grid" }>;
type Tool = {
  off: boolean;
  act: (cmd: string, payload?: any) => Promise<void>;
  info: string;
};
const places = Object.entries(landscapes);

export function WildCards({
  safari,
  boards,
  round,
  info,
  act,
  off,
}: Tool & {
  boards: Grid[];
  round: number;
  safari: NonNullable<MiniView["safari"]>;
}) {
  const count = boards[0].cells.length;
  const [miss, setMiss] = useState(-1);
  const [zoom, enlarge] = useState(-1);
  return (
    <div class={"wild-set wild-n" + count}>
      <div class="wk-caption">
        <b>
          {round <= 2 ? "热身" : round <= 5 ? "进阶" : "决胜"} · 第 {round} 轮
        </b>
        <button
          class="safari-lens"
          disabled={off || !safari.focus || !boards[1].cells.some((c) => c.on)}
          onClick={() => void act("focus")}
        >
          {safari.focus ? "聚焦 ×1" : safari.used ? "已聚焦" : "连中两次补充"}
        </button>
      </div>
      <div class="photo-strip">
        {Array.from({ length: 9 }, (_, i) => (
          <span>
            {safari.album[i] ? (
              <img
                alt={safari.album[i]}
                src={src(animals[safari.album[i] as keyof typeof animals])}
              />
            ) : (
              i + 1
            )}
          </span>
        ))}
        <b>连中 {safari.streak}</b>
      </div>
      {boards.map((g, k) => (
        <div key={k} class={"wild-pile " + (k ? "wild-answer" : "wild-view")}>
          <span>
            {k
              ? safari.rivalUsed
                ? "TA 聚焦，也帮你排除了一张"
                : "拍到同款 · 下方点选"
              : round <= 2
                ? "野外观察"
                : round <= 5
                  ? "镜中倒影 · 分辨反向照片"
                  : "特写镜头 · 认局部"}
          </span>
          <div class="wild-grid">
            {g.cells.map((c, i) => {
              const name = c.t as keyof typeof animals;
              const card = (
                <img
                  alt={name}
                  style={
                    !k && round >= 3
                      ? { transform: round < 6 ? "scaleX(-1)" : "scale(1.48)" }
                      : undefined
                  }
                  src={src(animals[name])}
                  draggable={false}
                />
              );
              if (!k)
                return (
                  <button
                    class="scope-shot"
                    key={i}
                    aria-label={"放大观察第" + (i + 1) + "张"}
                    onClick={() => enlarge(i)}
                  >
                    {card}
                  </button>
                );
              return (
                <button
                  key={i}
                  disabled={off || !c.on || safari.masked.includes(i)}
                  aria-label={"选择" + name}
                  class={
                    safari.masked.includes(i)
                      ? "safari-out"
                      : miss === i && !c.on
                        ? "wild-miss"
                        : ""
                  }
                  onClick={() => {
                    setMiss(i);
                    void act("tap", { i });
                  }}
                >
                  {card}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {zoom >= 0 && (
        <button
          class="scope-zoom"
          aria-label="收起特写"
          onClick={() => enlarge(-1)}
        >
          <img
            src={src(animals[boards[0].cells[zoom].t as keyof typeof animals])}
            alt="观察细节"
            style={{
              transform:
                round >= 3 && round < 6
                  ? "scaleX(-1)"
                  : round >= 6
                    ? "scale(1.48)"
                    : "",
            }}
          />
          <b>点一下收起</b>
        </button>
      )}
      {info && <small>{info}</small>}
    </div>
  );
}

export function TravelSlider({
  grid,
  info,
  act,
  off,
  scene,
  trip,
}: Tool & {
  grid: Grid;
  scene: number;
  trip: NonNullable<MiniView["voyage"]>;
}) {
  const [look, show] = useState(false);
  const [target, locate] = useState(-1);
  const [album, open] = useState(false);
  const [digits, number] = useState(true);
  const [place, slug] = places[scene];
  const image = src(slug);
  const origin = useRef<number[] | null>(null);
  const dragged = useRef(false);
  const tiles = grid.cells.map((c) => Number(c.t) || 0);
  const blank = tiles.indexOf(0);
  const correct = tiles.filter((v, i) => v === i + 1).length;
  const active = !off && grid.cells.some((c) => c.on);
  const move = (i: number) => {
    if (off || look || target >= 0) return;
    if (grid.cells[i]?.hl) void act(active ? "ride" : "tow", { i });
    else if (active && grid.cells[i]?.on) void act("slide", { i });
  };
  return (
    <>
      <div class="post-route">
        <button
          class="post-proof"
          aria-label="对照原图"
          aria-pressed={look}
          onClick={() => show(!look)}
        >
          <img src={image} draggable={false} alt={place} />
          <span>
            {Array.from({ length: 9 }, (_, i) => (
              <i class={tiles[i] === i + 1 ? "done" : ""} />
            ))}
          </span>
        </button>
        <div>
          <b>
            {info}　归位 {correct}/8
          </b>
          <div class="post-stamps">
            <svg aria-hidden="true" viewBox="0 0 216 60">
              <path
                stroke="#ffd868"
                stroke-width="2"
                stroke-dasharray="4 3"
                fill="none"
                d="M24 30Q65 3 108 30T192 30"
              />
            </svg>
            {trip.route.map((img, i) => (
              <div
                class={
                  i === trip.stage - 1
                    ? "visit"
                    : i < trip.stage - 1
                      ? "past"
                      : ""
                }
              >
                <img alt="" src={src(places[img][1])} />
                {i < trip.stage - 1 ? "✓ " : i + 1 + " "}
                {places[img][0].split("·")[1]}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div class="travel-desk">
        <div class="post-index" aria-label="按住数字查看这块拼图的目标位置">
          {Array.from({ length: 8 }, (_, i) => (
            <button
              aria-label={"按住查看第" + (i + 1) + "块的位置"}
              class={tiles[i] === i + 1 ? "matched" : ""}
              disabled={look}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                locate(i);
              }}
              onLostPointerCapture={() => locate(-1)}
              onPointerUp={() => locate(-1)}
              onPointerCancel={() => locate(-1)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") locate(i);
              }}
              onKeyUp={() => locate(-1)}
              onBlur={() => locate(-1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div class="travel-caption">
          <b>
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
              <path
                fill="currentColor"
                fill-rule="evenodd"
                d="M12 23Q3 15 3 10A9 9 0 0 1 21 10Q21 15 12 23M8 10A4 4 0 1 0 16 10A4 4 0 1 0 8 10"
              />
            </svg>
            {place}
          </b>
          <button
            disabled={!active}
            onClick={() => open(!album)}
            aria-expanded={album}
          >
            {album ? "收起" : "换风景"}
          </button>
        </div>
        {active && album && (
          <div class="travel-picker">
            {places.map(([name, file], i) => (
              <button
                key={i}
                aria-pressed={i === scene}
                onClick={() => {
                  open(false);
                  if (i !== scene) void act("scene", { i });
                }}
              >
                <img src={src(file)} alt="" />
                {name.split("·")[1]}
              </button>
            ))}
            <small>一起切换照片，位置和步数不变</small>
          </div>
        )}
        <div
          class="wk-island"
          style={{ "--photo": 'url("' + image + '")' }}
          onPointerDown={(e) => {
            if (e.isPrimary) {
              dragged.current = false;
              origin.current = [e.clientX, e.clientY];
              (e.target as Element).setPointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => (origin.current = null)}
          onPointerUp={(e) => {
            const last = origin.current;
            if (!last || !e.isPrimary) return;
            origin.current = null;
            const x = e.clientX - last[0],
              y = e.clientY - last[1];
            if (Math.max(Math.abs(x), Math.abs(y)) < 14) return;
            dragged.current = true;
            const dx = Math.abs(x) > Math.abs(y);
            const i = blank + (dx ? (x > 0 ? -1 : 1) : y > 0 ? -3 : 3);
            if (!dx || Math.floor(i / 3) === Math.floor(blank / 3)) move(i);
          }}
        >
          {target >= 0 && !look && (
            <div
              class="post-target"
              style={{
                left: ((target % 3) * 100) / 3 + "%",
                top: (Math.floor(target / 3) * 100) / 3 + "%",
                backgroundPosition:
                  (target % 3) * 50 + "% " + Math.floor(target / 3) * 50 + "%",
              }}
            >
              <b>{target + 1}</b>
            </div>
          )}
          {!look && correct !== 8 && (
            <div
              class="post-ghost"
              style={{
                left: ((blank % 3) * 100) / 3 + "%",
                top: (Math.floor(blank / 3) * 100) / 3 + "%",
                backgroundPosition:
                  (blank % 3) * 50 + "% " + Math.floor(blank / 3) * 50 + "%",
              }}
            >
              <b>{blank === 8 ? "终点" : blank + 1 + " 号位"}</b>
            </div>
          )}
          {look || correct === 8 ? (
            <img
              class="travel-full"
              src={image}
              alt={place + "完整照片"}
              draggable={false}
            />
          ) : (
            Array.from({ length: 8 }, (_, i) => {
              const pos = tiles.indexOf(i + 1);
              const can = !!grid.cells[pos].on;
              const tx = ((blank % 3) - (pos % 3)) * 23,
                ty = (Math.floor(blank / 3) - Math.floor(pos / 3)) * 23;
              return (
                <button
                  key={i}
                  data-source={target === i ? "yes" : undefined}
                  data-slide={pos}
                  aria-disabled={(!can && !grid.cells[pos].hl) || off}
                  aria-label={"滑块 " + (i + 1) + (can ? "，可移动" : "")}
                  class={
                    grid.cells[pos].hl
                      ? trip.offer === pos
                        ? "double chosen"
                        : "double"
                      : can
                        ? "move"
                        : ""
                  }
                  style={{
                    transform:
                      "translate(" +
                      (pos % 3) * 100 +
                      "%," +
                      Math.floor(pos / 3) * 100 +
                      "%)",
                    backgroundPosition:
                      (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%",
                  }}
                  onClick={(e) => {
                    if (!e.detail || !dragged.current) move(pos);
                  }}
                >
                  {trip.undo && trip.last === pos && (
                    <em class="post-return">↶</em>
                  )}
                  {grid.cells[pos].hl && (
                    <strong>
                      {trip.offer === pos ? (active ? "合滑" : "已选") : "牵引"}
                    </strong>
                  )}
                  {digits && (
                    <span class={pos === i ? "sorted" : ""}>{i + 1}</span>
                  )}
                  {can && (
                    <i
                      style={{
                        left: 50 + tx + "%",
                        top: 50 + ty + "%",
                        transform:
                          "translate(-50%,-50%) rotate(" +
                          Math.atan2(ty, tx) +
                          "rad)",
                      }}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
      <div class="wk-row">
        <button class="wk-go" aria-pressed={look} onClick={() => show(!look)}>
          {look ? "返回拼图" : "看完整图"}
        </button>
        {active && trip.last >= 0 && trip.undo && (
          <button
            class="post-back"
            disabled={off}
            onClick={() => act("rewind", { step: trip.step })}
          >
            撤回 TA
          </button>
        )}
        <button onClick={() => number(!digits)}>
          {digits ? "隐藏数字" : "显示数字"}
        </button>
      </div>
      <small>
        {look
          ? "右下角留空，其余按原图拼好。"
          : active
            ? trip.offer >= 0
              ? "点「合滑」一次移两块，或单独移动金边拼块"
              : "按住下排数字找位置，点金边或向空位滑动"
            : grid.cells.some((c) => c.hl)
              ? "点牵引，邀请 TA 一次滑两块 · 剩 " + trip.boost + " 次"
              : "按住下排数字找位置，等 TA 移动。"}
      </small>
    </>
  );
}
