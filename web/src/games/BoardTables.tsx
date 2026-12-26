import { useRef, useState } from "preact/hooks";
import type { MiniView, Block, Cell } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";
import "./board-tables.css";

type Props = {
  id: string;
  v: MiniView;
  seat: Seat;
  off: boolean;
  me: string;
  ta: string;
  act: (cmd: string, p?: any) => Promise<void>;
};
type Table = Props & { grid: Extract<Block, { b: "grid" }> };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const token = (k: Cell["k"]) => (k === "a" ? "♥" : k === "b" ? "★" : "");
const side = (seat: Seat) => (seat === 0 ? "a" : "b");

function Connect({ grid, act, seat, off, v }: Table) {
  const [selected, setSelected] = useState(-1);
  const drag = useRef<{ id: number; x: number; slid: boolean } | null>(null);
  const bottoms = range(7).map(
    (c) => 5 - range(6).findIndex((y) => !grid.cells[(5 - y) * 7 + c].k),
  );
  const legal = (c: number) => !off && !!grid.cells[c]?.on;
  const drop = (c: number) => {
    if (legal(c)) {
      setSelected(-1);
      void act("drop", { i: c });
    }
  };
  function index(root: HTMLDivElement, x: number, y: number) {
    const { left, right, bottom, top } = root.getBoundingClientRect();
    if (y < top || y > bottom || x < left || x >= right) return -1;
    return Math.floor(((x - left) * 7) / (right - left));
  }
  const myTurn = v.turn === seat;
  return (
    <>
      <div class="bt-drop">
        <div
          class="bt-columns"
          onPointerDown={(e) => {
            if (!myTurn || off || !e.isPrimary || e.button !== 0) return;
            drag.current = { id: e.pointerId, x: e.clientX, slid: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const t = drag.current;
            if (!t || t.id !== e.pointerId) return;
            if (!t.slid && Math.abs(t.x - e.clientX) < 9) return;
            t.slid = true;
            setSelected(index(e.currentTarget, e.clientX, e.clientY));
          }}
          onPointerCancel={() => {
            drag.current = null;
            setSelected(-1);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onPointerUp={(e) => {
            const t = drag.current;
            if (!t || t.id !== e.pointerId) return;
            drag.current = null;
            const c = index(e.currentTarget, e.clientX, e.clientY);
            if (!legal(c)) setSelected(-1);
            else if (t.slid || c === selected) drop(c);
            else setSelected(c);
          }}
        >
          {range(7).map((c) => {
            const chosen = c === selected && myTurn && bottoms[c] < 6;
            return (
              <button
                key={c}
                disabled={!grid.cells[c].on || off}
                class={"bt-column" + (chosen ? " aim" : "")}
                aria-pressed={chosen}
                aria-label={`第 ${c + 1} 列，${bottoms[c] === 6 ? "已满" : "落在第 " + (bottoms[c] + 1) + " 行"}`}
                onClick={(e) => {
                  if (!e.detail) c === selected ? drop(c) : setSelected(c);
                }}
              >
                <b>{chosen ? "↓" : bottoms[c] === 6 ? "×" : c + 1}</b>
                {range(6).map((y) => {
                  const cell = grid.cells[y * 7 + c],
                    ghost = chosen && bottoms[c] === y;
                  return (
                    <span
                      key={y}
                      class={[
                        "bt-hole",
                        cell.k || "",
                        ghost ? "ghost " + side(seat) : "",
                        cell.hl ? "latest" : "",
                      ].join(" ")}
                    >
                      <i style={{ "--fall": -(y + 1) * 114 + "%" }}>
                        {token(ghost ? side(seat) : cell.k)}
                      </i>
                    </span>
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>
      <div class="bt-row">
        <span>
          {myTurn
            ? selected >= 0 && bottoms[selected] < 6
              ? "再点同列也能落子"
              : "也可点列预览，滑出取消"
            : "白圈标出最后一颗子"}
        </span>
        <button
          class="bt-go"
          disabled={!legal(selected)}
          onClick={() => drop(selected)}
        >
          {selected >= 0 && myTurn && bottoms[selected] < 6
            ? "落第 " + (selected + 1) + " 列"
            : "落子"}
        </button>
      </div>
    </>
  );
}

// Only a confirmed placement goes over the wire. A second tap on the
// same square is a fast confirmation on a touch screen.
function useAim(grid: Table["grid"], act: Props["act"], off: boolean) {
  const [at, set] = useState(-1);
  const pick = (i: number) => {
    if (off || !grid.cells[i]?.on) return;
    if (i !== at) return set(i);
    set(-1);
    void act(grid.cmd, { i });
  };
  return {
    at,
    pick,
    button: (caption: string) => (
      <button
        class="bt-go"
        disabled={off || !grid.cells[at]?.on}
        onClick={() => pick(at)}
      >
        {caption}
      </button>
    ),
  };
}
function Ultimate({ v, grid, act, off, seat }: Table) {
  const { at, pick, button } = useAim(grid, act, off);
  const next = at < 0 ? -1 : (Math.floor(at / 9) % 3) * 3 + (at % 3);
  const zone = at < 0 ? -1 : Math.floor(at / 27) * 3 + Math.floor((at % 9) / 3);
  const base = Math.floor(zone / 3) * 27 + (zone % 3) * 3;
  const cells = range(9).map((j) => base + Math.floor(j / 3) * 9 + (j % 3));
  const closed =
    at >= 0 &&
    (cells.every((i) => i === at || !!grid.cells[i].k) ||
      [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
      ].some((line) =>
        line.every(
          (j) => cells[j] === at || grid.cells[cells[j]].k === side(seat),
        ),
      ));

  const regions = (v as MiniView & { regions: number[] }).regions;
  const free = regions[next] !== -1 || (next === zone && closed);
  return (
    <>
      <div class="bt-square bt-nine">
        {regions.map((winner, b) => {
          const first = 27 * Math.floor(b / 3) + (b % 3) * 3;
          const forced = grid.cells[first].hl;
          return (
            <div
              key={b}
              class={
                "bt-zone" +
                (forced ? " focus" : "") +
                (next === b && !free ? " next" : "")
              }
            >
              {winner !== -1 ? (
                <strong class={winner === 0 ? "a" : winner === 1 ? "b" : ""}>
                  {["♥", "★", "平"][winner]}
                </strong>
              ) : (
                range(9).map((j) => {
                  const i = first + 9 * Math.floor(j / 3) + (j % 3),
                    c = grid.cells[i];
                  return (
                    <button
                      class={
                        "bt-point " + (c.k || "") + (at === i ? " trial" : "")
                      }
                      key={j}
                      disabled={!c.on || off}
                      aria-label={`第 ${b + 1} 宫，第 ${j + 1} 格 ${c.t || ""}`}
                      onClick={() => pick(i)}
                    >
                      {at === i ? token(side(seat)) : c.t || (c.on ? "·" : "")}
                    </button>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
      {v.turn === seat && (
        <div class="bt-row">
          <span>
            {at < 0
              ? "点格子，预览下一宫"
              : (closed ? "封宫 · " : "") +
                (free
                  ? "对方可自由选宫"
                  : "把对方送到第 " + (next + 1) + " 宫")}
          </span>
          {button("确认落子")}
        </div>
      )}
      <p>
        你执 {token(side(seat))}。小格里的落点决定 TA
        下一步的宫位。先连成三宫获胜。
      </p>
    </>
  );
}

function Reversi({ grid, v, off, act, seat }: Table) {
  const { at, pick, button } = useAim(grid, act, off);
  const flips = (v as MiniView & { flips: number[][] }).flips[at] || [];
  const pass = v.blocks.find((b) => b.b === "text");
  return (
    <>
      <div class="bt-row">
        <b>你执{seat === 0 ? "黑" : "白"}棋</b>
        <span>{pass?.text || "亮点里的数字是能翻的子数"}</span>
      </div>
      <div class="bt-square bt-reversi">
        {grid.cells.map((cell, i) => (
          <button
            key={i}
            class={
              "bt-tile" +
              (i === at ? " trial" : flips.includes(i) ? " flip" : "")
            }
            disabled={off || !cell.on}
            aria-label={`第 ${Math.floor(i / 8) + 1} 行第 ${(i % 8) + 1} 列 ${cell.on ? "可翻 " + cell.t + " 子" : cell.k === "a" ? "黑" : cell.k === "b" ? "白" : "空"}`}
            onClick={() => pick(i)}
          >
            {cell.k ? (
              <i class={cell.k} key={cell.k} />
            ) : cell.on ? (
              <b>{cell.t}</b>
            ) : null}
          </button>
        ))}
      </div>
      {v.turn === seat && (
        <div class="bt-row">
          <span>
            {at < 0
              ? "点亮点预览翻色"
              : "翻 " +
                flips.length +
                " 颗，净增 " +
                (flips.length + 1) +
                " 颗"}
          </span>
          {button("确认翻棋")}
        </div>
      )}
      <p>把对方的棋夹在两颗自己的棋子之间即可翻色。角落不容易丢，尽量先占。</p>
    </>
  );
}

function Boxes({ grid, act, off, v, seat }: Table) {
  const { at, pick, button } = useAim(grid, act, off);
  const near =
    at < 0
      ? []
      : (grid.cells[at].s === "h" ? [at - 9, at + 9] : [at - 1, at + 1]).filter(
          (i) => grid.cells[i] && !grid.cells[i].s,
        );
  const countOf = (i: number) =>
    [i - 9, i + 9, i - 1, i + 1].filter((e) => grid.cells[e]?.k).length;
  const won = near.filter((i) => countOf(i) === 3).length;
  const risk = near.filter((i) => countOf(i) === 2).length;
  return (
    <>
      <div class="bt-square bt-boxes">
        {grid.cells.map((c, i) => {
          if (c.s === "dot") return <span key={i} class="bt-dot" />;
          if (!c.s) {
            const count = [i - 9, i + 9, i - 1, i + 1].filter(
              (e) => grid.cells[e]?.k,
            ).length;
            return (
              <b
                key={i}
                class={
                  "bt-prize " +
                  (c.k || "") +
                  (near.includes(i)
                    ? count === 3
                      ? " gain"
                      : count === 2
                        ? " risk"
                        : ""
                    : "")
                }
              >
                {token(c.k) || (count === 3 ? "+1" : "")}
              </b>
            );
          }
          return (
            <button
              key={i}
              class={[
                "bt-edge",
                c.s,
                c.k || "",
                c.hl ? "latest" : i === at ? "trial" : "",
              ].join(" ")}
              disabled={!c.on || off}
              aria-label={`第 ${Math.floor(i / 18) + 1} 行第 ${Math.floor((i % 9) / 2) + 1} 列${c.s === "h" ? "横" : "竖"}边`}
              onClick={() => pick(i)}
            />
          );
        })}
      </div>
      {v.turn === seat && (
        <div class="bt-row">
          <span>
            {at < 0
              ? "点边看收获与风险"
              : won
                ? "收下 " +
                  won +
                  " 格" +
                  (v.score![0] + v.score![1] + won < 16
                    ? "，再走一步"
                    : "，收官")
                : risk
                  ? "会留给对方 " + risk + " 格"
                  : "安全边 · 没留第三边"}
          </span>
          {button("确认画线")}
        </div>
      )}
      <p>点空边画线。围住「+1」就能再画一笔，白点标记上一笔。</p>
    </>
  );
}

function Memory({ grid, v, off, act, seat }: Table) {
  const { turns, combo } = (
    v as MiniView & { memory: { turns: number; combo: number } }
  ).memory;
  const [marking, setMarking] = useState(false);
  const [marks, setMarks] = useState<number[]>([]);
  const visible = marks.filter(
    (i) => !["a", "b"].includes(grid.cells[i]?.k || ""),
  );
  const opened = grid.cells.filter((c) => c.hl).length;
  const pairs = grid.cells.filter((c) => c.k === "w" || !c.k).length / 2;
  return (
    <>
      <div class="bt-row">
        <b>还剩 {pairs} 对</b>
        <span>已翻 {turns} 轮</span>
        <span>
          {combo > 0
            ? (v.turn === seat ? "你" : "TA") + "连中 " + combo + " 对"
            : opened === 1
              ? "找另一张"
              : "记住牌的位置"}
        </span>
      </div>
      <div class="bt-memory">
        {grid.cells.map((c, i) => {
          const face = c.k !== "w";
          return (
            <button
              key={i}
              disabled={off || !c.on}
              class={[
                "bt-card",
                visible.includes(i) ? "tagged" : "",
                face ? "face" : "",
                c.k || "",
                c.hl && opened === 2 ? "miss" : "",
              ].join(" ")}
              aria-label={`第 ${i + 1} 张 ${face ? c.t : "未翻开"}`}
              onClick={() => {
                if (!marking) return void act("flip", { i });
                setMarks(
                  visible.includes(i)
                    ? visible.filter((j) => j !== i)
                    : [...visible.slice(-1), i],
                );
                setMarking(false);
              }}
            >
              <span class="bt-back">
                <i>✦</i>
                <small>{i + 1}</small>
              </span>
              <span class="bt-front">
                {face ? c.t : ""}
                <small>{token(c.k)}</small>
              </span>
            </button>
          );
        })}
      </div>
      {v.turn === seat && (
        <div class="bt-row">
          <span>
            {marking
              ? "点一张标记或取消，不翻牌"
              : "本机记号 " + visible.length + " / 2"}
          </span>
          <button
            class="bt-go"
            aria-pressed={marking}
            onClick={() => setMarking(!marking)}
          >
            {marking ? "退出标记" : "做记号"}
          </button>
        </div>
      )}
      <p>相同图案归你，继续翻。不同就换人，下一张翻开时这两张会盖回去。</p>
    </>
  );
}

export function BoardTables(props: Props) {
  const grid = props.v.blocks.find((b) => b.b === "grid");
  if (!grid) return null;
  const Component = (
    {
      "m-connect4": Connect,
      "m-ultimate": Ultimate,
      "m-reversi": Reversi,
      "m-boxes": Boxes,
      "m-memory": Memory,
    } as Record<string, typeof Connect>
  )[props.id];
  return (
    <div class="bt-table">
      <Component {...props} grid={grid} />
    </div>
  );
}
