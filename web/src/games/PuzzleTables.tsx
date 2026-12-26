import { useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import type { MiniView } from "../../../shared/mini/kit";
import type { PuzzleDisplay } from "../../../shared/mini/games/coop";
import "./puzzle-tables.css";

type Props = {
  id: string;
  v: MiniView;
  seat: Seat;
  off: boolean;
  me: string;
  ta: string;
  act: (cmd: string, p?: any) => Promise<void>;
};
type Table<K extends PuzzleDisplay["kind"]> = Props & {
  d: Extract<PuzzleDisplay, { kind: K }>;
};
const digits = [1, 2, 3, 4, 5, 6];
const palette = [
  "#ff786f",
  "#ffd662",
  "#68d5a7",
  "#79bdff",
  "#bd9af1",
  "#ffab62",
];
const colors = ["红", "黄", "绿", "蓝", "紫", "橙"];

function Bead({ value }: { value?: number }) {
  return (
    <span
      class={"pt-bead" + (value === undefined ? " empty" : "")}
      style={{
        backgroundColor: value === undefined ? undefined : palette[value],
      }}
    >
      {value === undefined ? "" : colors[value]}
    </span>
  );
}

function CodeLock({ v, seat, d, off, act }: Table<"lock">) {
  const active = v.turn === seat && !off;
  return (
    <div class="pt-lock">
      <div class="pt-info">
        <b>第 {Math.min(d.history.length + 1, 10)} / 10 次</b>
        <span>轮流排 4 色，可重复</span>
      </div>
      <div class="pt-lock-box">
        <svg viewBox="0 0 42 52" aria-hidden="true">
          <path
            d="M9 23V15A12 12 0 0 1 33 15V23"
            fill="none"
            stroke="#ffeebf"
            strokeWidth="6"
          />
          <rect x="1" y="20" width="40" height="30" rx="8" fill="#f8cb6a" />
          <path fill="#4b3345" d="M18 43l1-7a5 5 0 1 1 4 0l1 7Z" />
        </svg>
        {[0, 1, 2, 3].map((i) => (
          <Bead key={i} value={d.draft[i]} />
        ))}
      </div>
      <div class="pt-six">
        {palette.map((_, i) => (
          <button
            key={i}
            disabled={!active || d.draft.length === 4}
            aria-label={"选择" + colors[i] + "色"}
            onClick={() => void act("add", { v: i })}
          >
            <Bead value={i} />
          </button>
        ))}
      </div>
      <div class="pt-tools">
        <button
          disabled={!active || !d.draft.length}
          onClick={() => void act("undo")}
        >
          退一格
        </button>
        <button
          class="pt-hot"
          disabled={!active || d.draft.length !== 4}
          onClick={() => void act("try")}
        >
          试试这把锁
        </button>
      </div>
      <p class="pt-guide">
        你看「{seat === 0 ? "颜色和位置都对" : "颜色对但位置错"}」，TA 看「
        {seat === 1 ? "颜色和位置都对" : "颜色对但位置错"}
        」。互报个数，换人再猜。
      </p>
      {d.history.length > 0 && (
        <div class="pt-guesses">
          {[...d.history].reverse().map(({ colors, hits }, i) => (
            <div key={i} class="pt-info">
              <small>#{d.history.length - i}</small>
              <span>
                {colors.map((value, j) => (
                  <Bead key={j} value={value} />
                ))}
              </span>
              <b>
                {seat === 0 ? "全对" : "错位"} {hits}
              </b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Sudoku({ v, d, seat, off, act }: Table<"sudoku">) {
  const [pencil, setPencil] = useState(false);
  const board = v.blocks.find((b) => b.b === "grid")!;
  const selected = board.cells.findIndex((c) => c.hl);
  const pick = v.blocks.find(
    (b) => b.b === "choices" && b.cmd === (pencil ? "note" : "fill"),
  );
  const remaining = board.cells.filter((c) => !c.t).length;
  const r = Math.floor(selected / 6),
    col = selected % 6;
  return (
    <div class={"pt-sudoku pt-seat-" + seat}>
      <div class="pt-info">
        <b>还差 {remaining} 格</b>
        <span>
          容错{" "}
          <strong aria-label={"还可填错 " + (5 - d.mistakes) + " 次"}>
            {"♥".repeat(5 - d.mistakes)}
            {"♡".repeat(d.mistakes)}
          </strong>
        </span>
      </div>
      <div class="pt-square pt-number-board">
        {board.cells.map((c, i) => {
          const row = Math.floor(i / 6),
            x = i % 6,
            yours = (i < 18 ? 0 : 1) === seat;
          const peer =
            selected >= 0 &&
            (row === r ||
              x === col ||
              (Math.floor(row / 2) === Math.floor(r / 2) &&
                Math.floor(x / 3) === Math.floor(col / 3)));
          const classes = [
            "pt-n",
            yours ? "mine" : "theirs",
            peer ? "peer" : "",
            c.k === "w" ? "given" : "",
            c.hl ? "picked" : "",
            i === d.watching ? "watching" : "",
          ].join(" ");
          return (
            <button
              type="button"
              key={i}
              class={classes}
              disabled={off || !c.on}
              aria-label={`第 ${row + 1} 行第 ${x + 1} 列，${c.t || "空格"}`}
              onClick={() => void act("select", { i })}
            >
              {c.t ||
                (d.notes[i] ? (
                  <small>
                    {digits.map((n) => (
                      <span key={n}>{d.notes[i] & (1 << n) ? n : ""}</span>
                    ))}
                  </small>
                ) : null)}
            </button>
          );
        })}
      </div>
      <div class="pt-tools pt-pencil">
        <span>
          {selected >= 0 ? `第 ${r + 1} 行 · 第 ${col + 1} 列` : "选自己的空格"}
        </span>
        <button
          aria-pressed={pencil}
          class={pencil ? "pt-hot" : ""}
          onClick={() => setPencil(!pencil)}
        >
          ✎ {pencil ? "标记中" : "铅笔"}
        </button>
      </div>
      <div class="pt-six">
        {pick?.b === "choices" &&
          pick.items.map(({ v: n, on, t }) => (
            <button
              key={n}
              disabled={off || !on}
              class={
                pencil && selected >= 0 && d.notes[selected] & (1 << Number(n))
                  ? "pt-hot"
                  : ""
              }
              onClick={() => void act(pick.cmd, { v: n })}
            >
              {t}
            </button>
          ))}
      </div>
      <p class="pt-guide">
        {pencil
          ? "标记对方也能看到。再点数字擦除，关掉铅笔正式填入。"
          : "行、列和每个粗框各填一次 1 到 6。虚线框是 TA 正在看的格子。"}
      </p>
    </div>
  );
}

function Hanoi({ v, d, seat, off, act }: Table<"hanoi">) {
  const board = v.blocks.find((b) => b.b === "grid")!;
  const min = 2 ** d.n - 1,
    active = v.turn === seat;
  return (
    <div class="pt-hanoi">
      <div class="pt-info">
        <b>已走 {d.moves} 步</b>
        <span>
          最短 {min} · 上限 {3 * min}
        </span>
      </div>
      <div class="pt-peaks">
        <svg
          viewBox="0 0 360 218"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          <circle cx="245" cy="60" r="34" fill="#fff6c5" />
          <path
            d="M0 147L70 64Q75 59 81 64L135 116L185 85L234 129L320 45L360 74V218H0"
            fill="#a4d4cf"
          />
          <path
            d="M0 129Q68 96 114 146Q200 87 280 141Q330 112 360 117V218H0"
            fill="#73b8ae"
          />
          <path
            d="M0 174Q67 121 189 164Q291 115 360 137V218H0"
            fill="#4d8f88"
          />
          <path
            d="M29 47h46M58 38h31M128 69h54M294 91h40"
            stroke="#fff9e8"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
        {d.pegs.map((peg, i) => {
          const held = d.held === i,
            ok = !!board.cells[i].on;
          const text = held
            ? "放回"
            : d.held >= 0 && ok
              ? "放这里"
              : i === 2
                ? "终点"
                : i === 0
                  ? "起点"
                  : "中转";
          return (
            <button
              key={i}
              class={
                "pt-rod" +
                (held ? " lifted" : ok && d.held >= 0 ? " target" : "")
              }
              disabled={!ok || off}
              onClick={() => void act("peg", { i })}
              aria-label={`第 ${i + 1} 根柱子，${text}，${peg.length ? "顶部 " + peg.at(-1) + " 号" : "空"}`}
            >
              <div class="pt-post">
                {peg.map((disc, j) => (
                  <span
                    class="pt-disc"
                    key={disc}
                    style={{
                      width: 26 + (disc * 72) / d.n + "%",
                      backgroundColor: palette[disc - 1],
                      bottom: j * 16 + "%",
                    }}
                  >
                    {disc}
                  </span>
                ))}
              </div>
              <b>{text}</b>
            </button>
          );
        })}
      </div>
      <p class="pt-guide">
        {d.held >= 0 && active
          ? "点金色柱子放下，点原柱取消。"
          : "点柱子拿最上面的圆盘。小盘放大盘上，轮流把塔搬到右边。"}
      </p>
    </div>
  );
}

function Trail({ v, d, seat, off, act }: Table<"onestroke">) {
  const board = v.blocks.find((b) => b.b === "grid")!,
    w = board.cols;
  const mine = v.turn === seat,
    [confirm, setConfirm] = useState("");
  const stepKey = d.level + "-" + d.path.join(",");
  const needed = d.gates.findIndex((g) => !d.path.includes(g));
  return (
    <div class="pt-trail">
      <div class="pt-info">
        <b>
          {["浅滩", "月湾", "星礁"][d.level - 1]} · {d.level}/3
        </b>
        <span>
          已走 {d.path.length} / {d.total} 格
        </span>
      </div>
      <div
        class="pt-square pt-tide"
        style={{ gridTemplateColumns: `repeat(${w},1fr)` }}
      >
        <svg viewBox={`0 0 ${w * 10} ${w * 10}`} aria-hidden="true">
          <polyline
            points={d.path
              .map((i) => `${(i % w) * 10 + 5},${Math.floor(i / w) * 10 + 5}`)
              .join(" ")}
            stroke="#246f75"
            fill="none"
            strokeWidth="2.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {board.cells.map((cell, i) => {
          const order = d.path.indexOf(i),
            gate = d.gates.indexOf(i);
          const classes = [
            "pt-step",
            cell.dim ? "water" : "",
            cell.on ? "available" : "",
            order >= 0 ? "used" : "",
            gate >= 0 ? "gate" : "",
            cell.hl ? "head" : "",
            i === d.mark ? "marked" : "",
          ].join(" ");
          return (
            <button
              class={classes}
              key={i}
              disabled={off || !cell.on}
              aria-label={`${mine ? "走" : "建议"}第 ${Math.floor(i / w) + 1} 行第 ${(i % w) + 1} 列 ${gate >= 0 ? gate + 1 + " 号灯" : i === d.goal ? "终点" : ""}`}
              onClick={() => void act(board.cmd, { i })}
            >
              <span>
                {cell.hl
                  ? "●"
                  : cell.dim
                    ? "﹏"
                    : order === 0
                      ? "起"
                      : order >= 0
                        ? ""
                        : gate >= 0
                          ? gate + 1
                          : i === d.goal
                            ? "⚑"
                            : cell.on
                              ? "•"
                              : ""}
              </span>
            </button>
          );
        })}
      </div>
      <div class="pt-info">
        <b>{needed >= 0 ? "下一盏灯 " + (needed + 1) : "走完空格，到旗子处"}</b>
        <span>
          {d.mark !== -1
            ? mine
              ? "虚线是 TA 的建议"
              : "再点取消建议"
            : "按序点灯，最后到旗子"}
        </span>
      </div>
      <div class="pt-tools">
        <button
          disabled={!mine || off || d.undo < 1 || d.path.length < 2}
          onClick={() => void act("undo")}
        >
          撤回 · {d.undo}
        </button>
        <button
          disabled={!mine || off || !d.restart || d.path.length < 2}
          onClick={() =>
            confirm === stepKey ? void act("restart") : setConfirm(stepKey)
          }
        >
          {confirm === stepKey ? "确认重走" : "重走本关 · " + Number(d.restart)}
        </button>
      </div>
    </div>
  );
}

export function PuzzleTables(props: Props) {
  const d = (props.v as MiniView & { puzzle: PuzzleDisplay }).puzzle;
  switch (d.kind) {
    case "sudoku":
      return <Sudoku {...props} d={d} />;
    case "lock":
      return <CodeLock {...props} d={d} />;
    case "hanoi":
      return <Hanoi {...props} d={d} />;
    case "onestroke":
      return <Trail {...props} d={d} />;
  }
}
