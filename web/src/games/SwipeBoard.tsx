import { useEffect, useRef } from "preact/hooks";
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
  const cells = [head - n, head + 1, head + n, head - 1];
  const allowed = (d: number) =>
    !off &&
    (guide ||
      (maze
        ? board.cells[cells[d]]?.on
        : options?.b === "choices" && options.items[map[d]]?.on));
  const move = useLatest((d: number) => {
    if (allowed(d))
      void (guide
        ? act("hint", { v: map[d] })
        : maze
          ? act("step", { i: cells[d] })
          : act("move", { v: map[d] }));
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
  return (
    <div class="orchard-wrap">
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
              const d = cells.indexOf(Number(hit.dataset.maze));
              if (d >= 0) move.current(d);
            }
          }}
        >
          {board.cells.map((c, i) =>
            maze ? (
              <span
                data-maze={i}
                class={c.on ? "scout" : ""}
                style={{ background: c.bg }}
              >
                {c.t}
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
      <p>
        {guide
          ? "点箭头或滑动给 TA 指路"
          : maze
            ? "点相邻格或滑动走一步"
            : "在棋盘上滑动，或用方向键合并数字"}
      </p>
    </div>
  );
}
