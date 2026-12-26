import { RouteTables } from "./RouteTables";
import { useRef, useState } from "preact/hooks";
import type { MiniView, Block, Cell } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";
import "./board-tables.css";
import {Port} from "./Fairground";
import "./fairground.css";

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
  const [pull,lift]=useState(false);
  const {pier}=v as MiniView & {pier:{moves:number;pumps:boolean[]}};
  const ready=pier.moves>=6 && pier.pumps[seat] && v.turn===seat && grid.cells.slice(35).some(x=>x.k===side(seat));
  const drag = useRef<{ id: number; x: number; slid: boolean } | null>(null);
  const bottoms = range(7).map(
    (c) => 5 - range(6).findIndex((y) => !grid.cells[(5 - y) * 7 + c].k),
  );
  const legal = (c: number) => !off && c>=0 && c<7 && (pull ? ready && grid.cells[c+35].k===side(seat):!!grid.cells[c]?.on);
  const drop = (c: number) => {
    if (legal(c)) {
      setSelected(-1);
      lift(false);void act(pull ? "lift" : "drop", { i: c });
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
      <div class={"bt-drop bay-table"+(pull?" pull":"")}>
        <Port moves={pier.moves}/>
        <div class="bay-status"><span>{pier.moves<6?"晨港 · 6 手解锁起锚":pier.moves<20?"晚霞 · 20 手补锚":"夜航 · 最后一次起锚"}</span><span>第 {pier.moves+1} 手</span></div>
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
            const chosen = c === selected && myTurn && legal(c);
            return (
              <button
                key={c}
                disabled={!legal(c)}
                class={"bt-column" + (chosen ? " aim" : "")}
                aria-pressed={chosen}
                aria-label={`第 ${c + 1} 列，${bottoms[c] === 6 ? "已满" : "落在第 " + (bottoms[c] + 1) + " 行"}`}
                onClick={(e) => {
                  if (!e.detail) c === selected ? drop(c) : setSelected(c);
                }}
              >
                <b>{pull ? legal(c) ? "↑" : "·" : chosen ? "↓" : bottoms[c] === 6 ? "×" : c + 1}</b>
                {range(6).map((y) => {
                  const cell = chosen && pull ? y ? grid.cells[(y-1)*7+c] : {} as Cell : grid.cells[y * 7 + c],
                    ghost = !pull && chosen && bottoms[c] === y;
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
      <div class="bt-row bay-controls">
        <button class="bay-lift" disabled={off || !ready} aria-pressed={pull} onClick={()=>{setSelected(-1);lift(!pull)}}>{pull?"改落子":pier.pumps[seat]?"起锚 ×1":"已起锚"}</button>
        <span>
          {pull ? "抽走己方底子" : myTurn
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
          {pull ? selected>=0?"抽第 "+(selected+1)+" 列":"选己方列":selected >= 0 && myTurn && bottoms[selected] < 6
            ? "落第 " + (selected + 1) + " 列"
            : "落子"}
        </button>
      </div>
    </>
  );
}

export function BoardTables(props: Props) {
  const grid = props.v.blocks.find((b) => b.b === "grid");
  if (!grid) return null;
  if (props.id !== "m-connect4") return <RouteTables {...props} grid={grid} />;
  return (
    <div class="bt-table">
      <Connect key={props.v.turn??"end"} {...props} grid={grid} />
    </div>
  );
}
