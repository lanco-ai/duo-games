import { photoUrl as src } from "./album";
import { useRef, useState } from "preact/hooks";
import { animals, landscapes } from "../../../shared/mini/album";
import type { Block } from "../../../shared/mini/kit";
import "./photo-tables.css";

type Grid = Extract<Block, { b: "grid" }>;
type Tool = {
  off: boolean;
  act: (cmd: string, payload?: any) => Promise<void>;
  info: string;
};
const places = Object.entries(landscapes);

export function WildCards({
  boards,
  round,
  info,
  act,
  off,
}: Tool & { boards: Grid[]; round: number }) {
  const count = boards[0].cells.length;
  const [miss, setMiss] = useState(-1);
  return (
    <div class={"wild-set wild-n" + count}>
      <div class="wk-caption">
        <b>
          {round <= 2 ? "热身" : round <= 5 ? "进阶" : "决胜"} · 第 {round} 轮
        </b>
        <span>先得 5 分</span>
      </div>
      {boards.map((g, k) => (
        <div key={k} class={"wild-pile " + (k ? "wild-answer" : "wild-view")}>
          <span>{k ? "在这里选" : "看这一组"}</span>
          <div class="wild-grid">
            {g.cells.map((c, i) => {
              const name = c.t as keyof typeof animals;
              const card = (
                <img alt={name} src={src(animals[name])} draggable={false} />
              );
              if (!k) return <div key={i}>{card}</div>;
              return (
                <button
                  key={i}
                  disabled={off || !c.on}
                  aria-label={"选择" + name}
                  class={miss === i && !c.on ? "wild-miss" : ""}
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
}: Tool & { grid: Grid; scene: number }) {
  const [look, show] = useState(false);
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
    if (active && !look && grid.cells[i]?.on) void act("slide", { i });
  };
  return (
    <>
      <div class="wk-caption">
        <b>{info}</b>
        <span>已归位 {correct} / 8</span>
      </div>
      <div class="travel-desk">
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
                  data-slide={pos}
                  aria-disabled={!can || off}
                  aria-label={"滑块 " + (i + 1) + (can ? "，可移动" : "")}
                  class={can ? "move" : ""}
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
        <button onClick={() => number(!digits)}>
          {digits ? "隐藏数字" : "显示数字"}
        </button>
      </div>
      <small>
        {look
          ? "右下角留空，其余按原图拼好。"
          : active
            ? "点金边拼块或朝空位滑动 · 绿色数字已归位"
            : "等对方挪动一块，下一步就轮到你。"}
      </small>
    </>
  );
}
