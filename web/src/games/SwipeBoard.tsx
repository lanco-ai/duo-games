import { useEffect, useRef, useState } from "preact/hooks";
import type { MiniView } from "../../../shared/mini/kit";
import { Arrow } from "./Orchard";
import { typing, useLatest } from "./common";

const dirs = ["上", "右", "下", "左"],
  map = [0, 3, 1, 2];
export function SwipeBoard({
  v,
  off,
  id,
  act,
  seat,
}: {
  v: MiniView;
  off: boolean;
  id: string;
  act: (cmd: string, p?: any) => Promise<void>;
  seat: number;
}) {
  const board = v.blocks.find((b) => b.b === "grid")!;
  const options = v.blocks.find((b) => b.b === "choices");
  const maze = id === "m-mazeduo",
    guide = maze && seat === 0,
    n = board.cols,
    head = board.cells.findIndex((c) => c.t === "🐥");
  const trek=(v as MiniView & {trek:{trail:number[],tides:number[],level:number,chain:number}}).trek;
  const [plan,setPlan]=useState<number[]>([]);
  useEffect(()=>setPlan([]),[head]);
  const limit=4-(trek?.level||0);
  const cells = [head - n, head + 1, head + n, head - 1];
  const allowed = (d: number) =>
    !off &&
    (guide ||
      (maze
        ? board.cells[cells[d]]?.on
        : options?.b === "choices" && options.items[map[d]]?.on));
  const move = useLatest((d: number) => {
    if (!allowed(d)) return;
    if (guide) {
      // A single direction supersedes the route on the explorer's screen.
      setPlan([]);
      void act("hint", { v: map[d] });
    } else if (maze) {
      void act("step", { i: cells[d] });
    } else {
      void act("move", { v: map[d] });
    }
  });
  const finger = useRef<[number, number] | null>(null);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const d = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(
        e.key,
      );
      if (
        d < 0 ||
        typing(e.target) ||
        e.repeat ||
        document.querySelector('[role="dialog"],dialog[open]')
      )
        return;
      e.preventDefault();
      move.current(d);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);
  const text = v.blocks[0];
  function mark(i:number){
    if(i===head){setPlan([]);return}
    if(plan.includes(i)){setPlan(plan.slice(0,plan.indexOf(i)));return}
    const from=plan.at(-1)??head;
    if(plan.length>=limit||board.cells[i].bg!=="#fff8ec"||Math.abs(from%n-i%n)+Math.abs(Math.floor(from/n)-Math.floor(i/n))!==1)return;
    setPlan([...plan,i]);
  }
  return (
    <div class={"orchard-wrap"+(maze?" trek":"")} data-zone={trek?.level}>
      {maze&&<div class="trail-head"><b>{["春林","秋岭","星夜"][trek.level]} · {trek.level+1}/3</b><span>{guide?"领航员":"探险家"}　探路 {trek.chain}/3</span></div>}
      {text.b === "text" && <b>{text.text}</b>}
      <div class="orchard">
        <div
          class={"swipe-board " + (maze ? "maze-map" : "merge-map")}
          style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
          onPointerDown={(e) => {
            if (!e.isPrimary) return;
            finger.current = [e.clientX, e.clientY];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => (finger.current = null)}
          onPointerUp={(e) => {
            const f = finger.current;
            if (!f || !e.isPrimary) return;
            finger.current = null;
            const dx = e.clientX - f[0],
              dy = e.clientY - f[1];
            if (Math.max(Math.abs(dx), Math.abs(dy)) > 12) {
              move.current(
                Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0,
              );
              return;
            }
            if (!maze) return;
            const hit = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLElement>("[data-maze]");
            if (hit) {
              if(guide){mark(Number(hit.dataset.maze));return}
              const d = cells.indexOf(Number(hit.dataset.maze));
              if (d >= 0) move.current(d);
            }
          }}
        >
          {board.cells.map((c, i) =>
            maze ? (
              <span
                data-maze={i}
                class={[
                  c.on ? "scout" : "",
                  c.bg==="#7a5c48"?"grove":c.bg==="#d9d4ea"?"mist":"",
                  (plan.length?plan:trek.trail).includes(i)?"marked":"",
                  i===head?"runner":""
                ].join(" ")}
                style={{ backgroundColor: c.bg }}
              >
                {head===i?<svg viewBox="0 0 24 24"><g fill="#f99c58" stroke="#4c332e" stroke-width="1.5"><path d="M3 4L9 8Q12 7 15 8L21 4L21 16L12 22L3 16Z"/><path d="M4 14L12 18L20 14L12 21Z" fill="#fff3cd"/></g><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/></svg>:
                (plan.length?plan:trek.trail).includes(i)?(plan.length?plan:trek.trail).indexOf(i)+1:
                c.t?<svg viewBox="0 0 24 24"><path fill="#aa543b" stroke="#522923" d="M4 10H20V22H4Z"/><path fill="#f8b543" d="M1 11L12 1L23 11Z"/><path fill="#fff4a4" d="M9 13H15V22H9Z"/></svg>:
                trek.tides.slice(trek.level).includes(i)?<svg viewBox="0 0 24 24"><path fill="#ffd54a" stroke="#bd5522" stroke-width="2" d="M12 2L21 12L12 22L3 12Z"/><path fill="#fffad5" d="M12 5L8 11H12Z"/></svg>:null}
              </span>
            ) : (
              <span
                key={i + ":" + (c.t || "")}
                class={"merge-sq v" + (c.t || "0")}
              >
                {c.t}
              </span>
            ),
          )}
        </div>
        {dirs.map((label, d) => (
          <button
            aria-label={(guide ? "提示" : "向") + label}
            class={"orchard-key dir" + d}
            disabled={!allowed(d)}
            onClick={() => move.current(d)}
          >
            <Arrow d={d} />
          </button>
        ))}
      </div>
      {guide&&<div class="trail-act"><button disabled={!plan.length||off} onClick={()=>setPlan([])}>重选</button>
      <button class="send-trek" disabled={!plan.length||off} onClick={()=>{void act("route",{from:head,trail:plan});setPlan([])}}>发送路线 {plan.length}/{limit}</button></div>}
      <p class="trek-note">{guide
        ? plan.length
          ? "路线尚未发送，点方向键将改发单步提示。"
          : trek.trail.length
            ? "路线已发送，编号会随搭档前进而更新。"
            : "从小狐狸旁点路面连线，或用箭头单步提示"
        : "按编号走或滑动探路，连续跟对三步照亮四周"}</p>
      <p class="trek-note">沿途收两颗宝石，到达木屋。路线从四步缩到两步。
      </p>
    </div>
  );
}
