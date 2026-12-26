import { useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import type { MiniView } from "../../../shared/mini/kit";
import type { PuzzleDisplay } from "../../../shared/mini/games/coop";
import "./puzzle-tables.css";
import "./puzzle-night.css";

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
      <svg class="pt-vault" viewBox="0 0 332 124" aria-hidden="true">
        <rect width="332" height="124" rx="15" fill="#222d46" />
        {[0, 1].map((k) => (
          <g transform={k ? "translate(332 0) scale(-1 1)" : ""}>
            <path
              d="M10 14H103L123 32V96L103 110H10Z"
              stroke="#73859d"
              stroke-width="3"
              fill="#414f6a"
            />
            {[34, 62, 90].map((y) => (
              <g>
                <path
                  d={"M27 " + y + "H130"}
                  stroke="#162338"
                  stroke-width="15"
                />
                <path
                  d={"M42 " + y + "H130"}
                  stroke="#b2c4d9"
                  stroke-width="8"
                />
                <circle
                  cx="25"
                  cy={y}
                  r="6"
                  fill={d.draft.length >= y / 28 ? "#68efbd" : "#fcb569"}
                />
              </g>
            ))}
          </g>
        ))}
        <circle
          cx="166"
          cy="62"
          r="57"
          fill="#172538"
          stroke="#9cbbce"
          stroke-width="4"
        />
        {Array.from({ length: 40 }, (_, i) => (
          <path
            transform={"rotate(" + i * 9 + " 166 62)"}
            d={i % 5 ? "M166 12v5" : "M166 12v10"}
            stroke="#e6be76"
            stroke-width="2"
          />
        ))}
        <g
          style={{
            transformOrigin: "166px 62px",
            transition: "transform .28s",
            transform:
              "rotate(" +
              ((d.draft.at(-1) ?? 0) * 60 + d.history.length * 18) +
              "deg)",
          }}
        >
          <circle
            cx="166"
            cy="62"
            r="32"
            stroke="#ffc476"
            stroke-width="8"
            fill="#364360"
          />
          <path d="M166 27V95M136 62H196" stroke="#ffc476" stroke-width="9" />
          <circle cx="166" cy="62" r="13" fill="#ffefd4" />
          <path d="M158 24L166 12L174 24Z" fill="#ff7465" />
        </g>
      </svg>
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
        {!active && d.history.length > 0 ? (
          <button
            class="pt-link"
            disabled={off || !d.lens}
            onClick={() => act("lens", { n: d.history.length })}
          >
            {d.lens ? "合并线索 ×1" : "线索已共享"}
          </button>
        ) : (
          <button
            disabled={!active || !d.draft.length}
            onClick={() => void act("undo")}
          >
            退一格
          </button>
        )}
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
          {[...d.history].reverse().map(({ colors, hits, both }, i) => (
            <div key={i} class="pt-info">
              <small>#{d.history.length - i}</small>
              <span>
                {colors.map((value, j) => (
                  <Bead key={j} value={value} />
                ))}
              </span>
              <b>
                {both
                  ? "全对 " + both[0] + " · 错位 " + both[1]
                  : (seat === 0 ? "全对 " : "错位 ") + hits}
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
      <div class="pt-stamps">
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const n = board.cells.filter(
            (c, i) => c.t && Math.floor(i / 12) * 2 + Number(i % 6 > 2) === k,
          ).length;
          return (
            <div class={n === 6 ? "complete" : ""}>
              <b>{n === 6 ? "✓" : k + 1}</b>
              <i style={{ width: (n * 100) / 6 + "%" }} />
            </div>
          );
        })}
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
      {d.watching >= 0 && (
        <button
          class="pt-scan"
          disabled={!d.scans || off}
          onClick={() => act("scan", { i: d.watching })}
        >
          帮 TA 圈出这格的候选数 · {d.scans}
        </button>
      )}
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
          <defs>
            <linearGradient id="towerSky" x2="0" y2="1">
              <stop stop-color="#302651" />
              <stop offset="1" stop-color="#bf5575" />
            </linearGradient>
          </defs>
          <rect width="360" height="218" fill="url(#towerSky)" />
          <circle cx="271" cy="51" r="34" fill="#ffedc0" />
          {[12, 24, 62, 79, 113, 141, 155, 184, 200, 225, 329, 344].map(
            (x, i) => (
              <circle
                cx={x}
                cy={8 + ((i * 31) % 67)}
                r={i % 3 ? 1 : 2}
                fill="#fff6de"
              />
            ),
          )}
          <path
            d="M0 135L48 87L66 105L125 50L185 107L211 91L236 110L320 59L360 99V218H0"
            fill="#724978"
          />
          <path
            d="M0 160L80 92L165 151L211 117L264 130L344 85L360 103V218H0"
            fill="#3f315d"
          />
          {[22, 104, 235, 333].map((x, k) => (
            <g transform={"translate(" + x + " " + (k % 2 ? 114 : 133) + ")"}>
              {[0, 1, 2].map((i) => (
                <g transform={"translate(0 " + -i * 14 + ")"}>
                  <path
                    d="M-12 0v-15h24V0M-22-13Q-8-14 0-24Q8-14 22-13Z"
                    fill="#211d43"
                  />
                  <path d="M-5-9v5M4-9v5" stroke="#ffc769" stroke-width="3" />
                </g>
              ))}
            </g>
          ))}
          <path d="M0 156Q107 126 184 155T360 139V218H0" fill="#211d43" />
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
      <div class="pt-steps">
        {Array.from({ length: d.n }, (_, i) => (
          <span class={d.pegs[2][i] === d.n - i ? "done" : ""}>{d.n - i}</span>
        ))}
        <b>归塔 · 右柱</b>
      </div>
      {d.held >= 0 && !active && !d.passed && (
        <button
          class="pt-scan"
          disabled={off || !d.lifts}
          onClick={() => act("lift", { from: d.held, step: d.moves })}
        >
          接过 TA 的盘子 · {d.lifts}
        </button>
      )}
      <p class="pt-guide">
        {d.held >= 0 && active
          ? "点金色柱子放下，点原柱取消。"
          : "把塔搬到右柱，小盘压大盘。搭档可接力落盘，落下后由原玩家继续。"}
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
    <div class="pt-trail" data-level={d.level}>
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
          {board.cells.map(
            (c, i) =>
              !c.dim &&
              [i + 1, i + w].map((j) =>
                board.cells[j] &&
                !board.cells[j].dim &&
                (j === i + w || i % w !== w - 1) ? (
                  <line
                    x1={(i % w) * 10 + 5}
                    y1={Math.floor(i / w) * 10 + 5}
                    x2={(j % w) * 10 + 5}
                    y2={Math.floor(j / w) * 10 + 5}
                    stroke="#ffdc96"
                    stroke-width=".7"
                    stroke-dasharray="1 .55"
                  />
                ) : null,
              ),
          )}
          <polyline
            points={d.path
              .map((i) => `${(i % w) * 10 + 5},${Math.floor(i / w) * 10 + 5}`)
              .join(" ")}
            stroke="#ffe384"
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
            cell.dim ? "water" : i === d.goal ? "finish" : "",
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
                            ? "终"
                            : cell.on
                              ? "•"
                              : ""}
              </span>
            </button>
          );
        })}
      </div>
      <div class="pt-info">
        <b>{needed >= 0 ? "下一盏灯 " + (needed + 1) : "走完空格，到达终点"}</b>
        <span>
          {d.mark !== -1
            ? mine
              ? "虚线是 TA 的建议"
              : "再点取消建议"
            : "按序点灯，最后到终点"}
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
          disabled={
            !mine ||
            off ||
            d.bridge !== 1 ||
            !d.gates.some((g) => d.path.includes(g)) ||
            d.gates.includes(d.path.at(-1)!)
          }
          onClick={() => act("checkpoint", { len: d.path.length })}
        >
          {d.bridge === 2
            ? "已回灯"
            : d.bridge
              ? "回上盏灯"
              : "默契 " + d.matched + "/2"}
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
      <p class="pt-guide">两次按搭档指引走，就能一起退回上盏灯一次。</p>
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
