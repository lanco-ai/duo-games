import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { MiniView, Block, Cell } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";
import { StrategyCards } from "./StrategyCards";
import "./strategy.css";
import { ExpeditionBoards } from "./ExpeditionBoards";
import type { Expedition } from "../../../shared/mini/expedition";

export type Game = {
  id: string;
  v: MiniView;
  seat: Seat;
  off: boolean;
  me: string;
  ta: string;
  act: (cmd: string, p?: any) => Promise<void>;
  children?: ComponentChildren;
};
export type Grid = Extract<Block, { b: "grid" }>;
const space = (i: number, w: number) =>
  String.fromCharCode(65 + (i % w)) + (Math.floor(i / w) + 1);
const side = (seat: Seat) => (seat ? "b" : "a");
const dot = (c: Cell) => c.t || (c.k === "a" ? "♥" : c.k === "b" ? "★" : "");
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export function StrategyTables(props: Game) {
  const { id, v } = props;
  const grids = v.blocks.filter((b): b is Grid => b.b === "grid");
  const name = id.slice(2);
  const expedition = (v as MiniView & { expedition?: Expedition }).expedition;
  if (expedition)
    return (
      <ExpeditionBoards
        key={id + "-" + v.turn}
        {...props}
        grids={grids}
        scene={expedition}
      />
    );
  const logs = v.blocks.find((b) => b.b === "log");
  return (
    <div class={"st-table st-" + name} key={id + "-" + v.turn + "-" + v.round}>
      {name === "treasure" ? (
        <Treasure {...props} grids={grids} />
      ) : name === "kalah" ? (
        <Seeds {...props} grid={grids[0]} />
      ) : [
          "blackjack",
          "oldmaid",
          "gofish",
          "yacht",
          "shutbox",
          "sevens",
          "crazy8",
        ].includes(name) ? (
        <StrategyCards {...props} grids={grids} />
      ) : (
        <Tactics {...props} grid={grids[0]} />
      )}
      {logs?.lines.length ? (
        <div class="st-log" aria-live="polite">
          {logs.lines.slice(0, 2).map((s) => (
            <p>{s}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type Sowing = {
  counts: number[];
  gain: number;
  again: boolean;
  final: boolean;
};
function Seeds({ grid, v, act, seat, off }: Game & { grid: Grid }) {
  const [at, set] = useState(-1);
  const active = v.turn === seat;
  const preview = (v as MiniView & { sowing: (Sowing | null)[] }).sowing[at];
  const choose = (i: number) => {
    if (off || !grid.cells[i].on) return;
    if (at !== i) return set(i);
    set(-1);
    void act("sow", { i });
  };
  const note = v.blocks[0];
  return (
    <>
      {note.b === "text" && <p>{note.text}</p>}
      <p>TA 的田地　←　←　←</p>
      <div class="st-seeds">
        {[...range(6).map((i) => i + 1), ...range(6).map((i) => i + 9)].map(
          (j) => {
            const i = seat ? 15 - j : j,
              c = grid.cells[i],
              n = preview ? preview.counts[i] : Number(c.t);
            return (
              <button
                key={i}
                class={
                  "st-cell" +
                  (i === at ? " chosen" : "") +
                  (n !== Number(c.t) ? " changed" : "")
                }
                disabled={off || !c.on}
                onClick={() => choose(i)}
                aria-label={
                  (j < 8 ? "对方" : "我的") +
                  "第 " +
                  (j % 8) +
                  " 坑，" +
                  c.t +
                  " 颗"
                }
              >
                <b>{n}</b>
                <i>{"●".repeat(Math.min(6, n))}</i>
              </button>
            );
          },
        )}
      </div>
      <p>我的田地　→　→　→　入仓</p>
      {active && (
        <div class="st-controls">
          <span>
            {preview
              ? "入仓 +" +
                preview.gain +
                (preview.final
                  ? " · 收官"
                  : preview.again
                    ? " · 再走一次"
                    : " · 换手")
              : "点自己的坑，预览播种结果"}
          </span>
          <button
            class="st-confirm"
            disabled={off || !preview}
            onClick={() => choose(at)}
          >
            播种
          </button>
        </div>
      )}
      <p>最后一颗正好落在自己的空坑，还能收走对面坑里的种子。</p>
    </>
  );
}

function Treasure({ v, grids, act, off }: Game & { grids: Grid[] }) {
  const [ship, setShip] = useState(0),
    [down, rotate] = useState(false),
    [home, toggle] = useState(false);
  const layout = (v as MiniView & { layout?: number[][] }).layout;
  const attack = grids.length === 2 && !home;
  const grid = attack ? grids[0] : grids.at(-1)!;
  const note = v.blocks.find((b) => b.b === "text");
  const move = (i: number) =>
    layout?.[ship].map((_, k) => i + (down ? 6 : 1) * k) || [];
  function fits(i: number) {
    return move(i).every(
      (j) =>
        j < 36 &&
        (down || Math.floor(j / 6) === Math.floor(i / 6)) &&
        !layout?.some((l, k) => k !== ship && l.includes(j)),
    );
  }
  return (
    <>
      {layout ? (
        <>
          <div class="st-controls">
            {layout.map((l, k) => (
              <button aria-pressed={k === ship} onClick={() => setShip(k)}>
                箱 {k + 1} · {l.length} 格
              </button>
            ))}
          </div>
          <div class="st-controls">
            <span>点亮格设置起点</span>
            <button
              disabled={layout[ship].length === 1}
              onClick={() => rotate(!down)}
            >
              {down ? "↕ 竖放" : "↔ 横放"} · 转向
            </button>
          </div>
        </>
      ) : grids.length === 2 ? (
        <div class="st-controls">
          <button onClick={() => toggle(false)} aria-pressed={!home}>
            探对方海域
          </button>
          <button onClick={() => toggle(true)} aria-pressed={home}>
            看我的海域
          </button>
        </div>
      ) : null}
      <div
        class="st-field sea"
        style={{ gridTemplateColumns: "repeat(6,1fr)" }}
      >
        {grid.cells.map((c, i) => {
          const index = layout?.findIndex((l) => l.includes(i)) ?? -1;
          const ok = layout ? fits(i) : c.on;
          return (
            <button
              class={"st-cell" + (index === ship ? " chosen" : "")}
              disabled={off || !ok}
              aria-label={
                space(i, 6) +
                " " +
                (index >= 0 ? "箱 " + (index + 1) : c.t || "海水")
              }
              onClick={() =>
                layout ? act("arrange", { ship, i, down }) : act("dig", { i })
              }
            >
              {index >= 0 ? "📦" : c.t || (ok ? "·" : "")}
              {index >= 0 && <small>{index + 1}</small>}
            </button>
          );
        })}
      </div>
      {layout ? (
        <div class="st-controls">
          <button disabled={off} onClick={() => act("shuffle")}>
            换一种摆法
          </button>
          <button
            class="st-confirm"
            disabled={off}
            onClick={() => act("ready")}
          >
            准备好了
          </button>
        </div>
      ) : (
        <>
          {note?.b === "text" && <b>{note.text}</b>}
          <p>3、2、2、1 格各一箱。✨ 挖中能继续，💎 表示整箱收齐。</p>
        </>
      )}
    </>
  );
}

// Only visible cells enter these projections. Never guess a covered piece.
const mills = [
  [0, 3, 6],
  [8, 10, 12],
  [16, 17, 18],
  [21, 22, 23],
  [25, 26, 27],
  [30, 31, 32],
  [36, 38, 40],
  [42, 45, 48],
  [0, 21, 42],
  [8, 22, 36],
  [16, 23, 30],
  [3, 10, 17],
  [31, 38, 45],
  [18, 25, 32],
  [12, 26, 40],
  [6, 27, 48],
];
const tic = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
function escape(cells: Cell[], cat: number) {
  let frontier = [cat];
  const seen = new Set(frontier);
  for (let n = 0; frontier.length; n++) {
    const next: number[] = [];
    for (const i of frontier) {
      if (i < 9 || i >= 72 || i % 9 === 0 || i % 9 === 8) return n;
      for (const j of [i - 9, i + 9, i - 1, i + 1])
        if (!seen.has(j) && cells[j].t !== "🪴") {
          seen.add(j);
          next.push(j);
        }
    }
    frontier = next;
  }
  return -1;
}
function Tactics({ grid, v, seat, off, act, id }: Game & { grid: Grid }) {
  const name = id.slice(2),
    { cols: w, cells } = grid,
    active = v.turn === seat;
  const mine = side(seat);
  const [at, set] = useState(-1);
  const origin = cells.findIndex((c) => c.hl && c.k === mine);
  const preview = name === "fadettt";
  const select = (i: number) => {
    if (off || !cells[i]?.on) return;
    if (preview && i !== at) return set(i);
    set(-1);
    void act(grid.cmd, { i });
  };
  let hint = "",
    highlights: number[] = [],
    marks: Record<number, string> = {};
  const symbol = mine === "a" ? "♥" : "★";
  if (name === "fadettt") {
    const fading = cells.findIndex((c) => c.dim);
    hint =
      "你执 " +
      symbol +
      (fading >= 0
        ? " · " + space(fading, w) + " 即将消失"
        : " · 每人最多三子");
    if (at >= 0) {
      highlights =
        tic.find(
          (line) =>
            line.includes(at) &&
            line.every(
              (i) => i === at || (i !== fading && cells[i].k === mine),
            ),
        ) || [];
      if (highlights.length) hint = "这一步能连成三颗";
    }
  } else if (name === "morris") {
    const closing = mills.filter((line) =>
      line.every((i) => cells[i].k === mine),
    );
    highlights = closing.flat();
    const remove = cells.some((c) => c.on && c.k && c.k !== mine);
    hint =
      "你执 " +
      symbol +
      " · 已成 " +
      closing.length +
      " 线" +
      (remove ? " · 取走红圈中的一子" : " · 剩三子可飞");
    for (const line of mills)
      for (const i of line)
        if (
          cells[i].on &&
          !cells[i].k &&
          line.every((j) => i === j || (cells[j].k === mine && j !== origin))
        )
          marks[i] = "连";
  } else if (name === "cattrap") {
    const cat = cells.findIndex((c) => c.t === "🐱"),
      exits = [cat - 9, cat + 9, cat - 1, cat + 1].filter(
        (i) => cells[i] && !cells[i].t && Math.abs((i % 9) - (cat % 9)) < 2,
      );
    const dist = escape(cells, cat);
    hint =
      "出口" +
      (dist < 0 ? "已封" : "最近 " + dist + " 步") +
      " · 小猫还能选 " +
      exits.length +
      " 格";
    highlights = exits;
  }
  const help = v.blocks.find((b) => b.b === "text");
  return (
    <>
      <div class="st-ribbon" aria-live="polite">
        {hint}
      </div>
      <div
        class={"st-field st-grid " + name}
        style={{
          gridTemplateColumns: "repeat(" + w + ",minmax(0,1fr))",
          "--w": w,
        }}
      >
        {name === "morris" && (
          <svg class="st-lines" viewBox="0 0 7 7" aria-hidden="true">
            {mills.map((line) => (
              <line
                x1={(line[0] % 7) + 0.5}
                y1={Math.floor(line[0] / 7) + 0.5}
                x2={(line[2] % 7) + 0.5}
                y2={Math.floor(line[2] / 7) + 0.5}
              />
            ))}
          </svg>
        )}
        {cells.map((c, i) => {
          if (c.s === "dot") return <span />;
          const enemy = c.on && c.k !== mine && !!c.k && c.k !== "c";
          const value = dot(c);
          return (
            <button
              key={i}
              class={[
                "st-cell",
                c.k ? "piece " + c.k : "",
                c.on ? "live" : "",
                c.hl ? "line" : "",
                i === at ? "chosen" : "",
                highlights.includes(i) ? "flag" : "",
                enemy ? "target" : "",
                c.dim ? "muted" : "",
              ].join(" ")}
              style={{ backgroundColor: c.bg }}
              disabled={off || !c.on}
              aria-label={
                space(i, w) + " " + (value || "空格") + (c.on ? " 可选" : "")
              }
              onClick={() => select(i)}
            >
              <i>{at === i ? symbol : value || (c.on ? "·" : "")}</i>
              {marks[i] && <small>{marks[i]}</small>}
            </button>
          );
        })}
      </div>
      {active && preview && (
        <div class="st-controls">
          <span>
            {at < 0 ? "点一格预览" : "再点 " + space(at, w) + " 也能确认"}
          </span>
          <button
            class="st-confirm"
            disabled={at < 0 || off}
            onClick={() => select(at)}
          >
            确认落子
          </button>
        </div>
      )}
      {help?.b === "text" && <p>{help.text}</p>}
    </>
  );
}
