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

function Ultimate({ v, grid, act, off, seat }: Table) {
  const regions = (v as MiniView & { regions: number[] }).regions;
  return (
    <>
      <div class="bt-square bt-nine">
        {regions.map((winner, b) => {
          const first = 27 * Math.floor(b / 3) + (b % 3) * 3;
          const forced = grid.cells[first].hl;
          return (
            <div key={b} class={"bt-zone" + (forced ? " focus" : "")}>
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
                      class={"bt-point " + (c.k || "")}
                      key={j}
                      disabled={!c.on || off}
                      aria-label={`第 ${b + 1} 宫，第 ${j + 1} 格 ${c.t || ""}`}
                      onClick={() => void act("play", { i })}
                    >
                      {c.t || (c.on ? "·" : "")}
                    </button>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
      <p>
        你执 {token(side(seat))}。小格里的落点决定 TA
        下一步的宫位。先连成三宫获胜。
      </p>
    </>
  );
}

function Reversi({ grid, v, off, act, seat }: Table) {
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
            class="bt-tile"
            disabled={off || !cell.on}
            aria-label={`第 ${Math.floor(i / 8) + 1} 行第 ${(i % 8) + 1} 列 ${cell.on ? "可翻 " + cell.t + " 子" : cell.k === "a" ? "黑" : cell.k === "b" ? "白" : "空"}`}
            onClick={() => void act("play", { i })}
          >
            {cell.k ? (
              <i class={cell.k} key={cell.k} />
            ) : cell.on ? (
              <b>{cell.t}</b>
            ) : null}
          </button>
        ))}
      </div>
      <p>把对方的棋夹在两颗自己的棋子之间即可翻色。角落不容易丢，尽量先占。</p>
    </>
  );
}

function Boxes({ grid, act, off }: Table) {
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
              <b key={i} class={"bt-prize " + (c.k || "")}>
                {token(c.k) || (count === 3 ? "+1" : "")}
              </b>
            );
          }
          return (
            <button
              key={i}
              class={["bt-edge", c.s, c.k || "", c.hl ? "latest" : ""].join(
                " ",
              )}
              disabled={!c.on || off}
              aria-label={`第 ${Math.floor(i / 18) + 1} 行第 ${Math.floor((i % 9) / 2) + 1} 列${c.s === "h" ? "横" : "竖"}边`}
              onClick={() => void act("line", { i })}
            />
          );
        })}
      </div>
      <p>点空边画线。围住「+1」就能再画一笔，白点标记上一笔。</p>
    </>
  );
}

function Memory({ grid, v, off, act, seat }: Table) {
  const { turns, combo } = (
    v as MiniView & { memory: { turns: number; combo: number } }
  ).memory;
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
                face ? "face" : "",
                c.k || "",
                c.hl && opened === 2 ? "miss" : "",
              ].join(" ")}
              aria-label={`第 ${i + 1} 张 ${face ? c.t : "未翻开"}`}
              onClick={() => void act("flip", { i })}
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
