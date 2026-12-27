import { useRef, useEffect } from "preact/hooks";
import { Arrow } from "./Orchard";
import { typing, useLatest } from "./common";
import type { MiniView } from "../../../shared/mini/kit";
export function Lanterns({
  v,
  off,
  seat,
  act,
}: {
  v: MiniView;
  off: boolean;
  seat: number;
  act: (c: string, p?: any) => Promise<void>;
}) {
  const m = (
    v as MiniView & {
      festival: {
        wishes: number[];
        target: number;
        level: number;
        points: number;
        landings: number[][];
      };
    }
  ).festival;
  const board = v.blocks.find((b) => b.b === "grid")!,
    choices = v.blocks.find((b) => b.b === "choices")!;
  const start = useRef<number[] | null>(null),
    mine = v.turn === seat;
  // Waiting players receive disabled move buttons. Derive possible directions
  // from the same slide previews that drive the active player's indicators.
  const playable = m.landings.filter((landing) =>
    landing.some((value, i) => value !== Number(board.cells[i].t || 0)),
  );
  const canWish = (i: number) =>
    !board.cells[i].t && playable.some((landing) => !landing[i]);
  const hasWish =
    !!m.wishes[mine ? 1 - seat : seat] && board.cells.some((_, i) => canWish(i));
  const ok = (i: number) => mine && !off && choices.items[i].on;
  const move = useLatest((i: number) => {
    if (ok(i)) void act("move", { v: i });
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const i = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(
        e.key,
      );
      if (
        i >= 0 &&
        !typing(e.target) &&
        !e.repeat &&
        !document.querySelector('dialog[open],[role="dialog"]')
      ) {
        e.preventDefault();
        move.current(i);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const ink = [
    "#ce3e4e",
    "#d6591d",
    "#298676",
    "#4c62b8",
    "#7252a4",
    "#941949",
    "#176d8b",
    "#ae4827",
  ];
  return (
    <div class="lantern-fair" data-night={m.level}>
      <svg viewBox="0 0 340 70" aria-hidden="true">
        <circle cx="253" cy="38" r="27" fill="#ffe6a8" />
        <path d="M0 65Q50 15 110 50T205 47T340 47V70H0Z" fill="#69577f" />
        {[16, 53, 91, 205, 294, 332].map((x, i) => (
          <g transform={"translate(" + x + " " + (62 - (i % 3) * 9) + ")"}>
            <path
              d="M-16 30V0H16V30M-24 0Q-6-3 0-16Q6-3 24 0Z"
              fill="#1a2140"
            />
            <path d="M-8 6v9M0 6v9M8 6v9" stroke="#ffb573" stroke-width="4" />
          </g>
        ))}
        <path d="M0 0Q165 53 340 0" stroke="#ffe9a8" fill="none" />
        {Array.from({ length: 10 }, (_, i) => (
          <g
            transform={
              "translate(" +
              (15 + i * 34) +
              " " +
              (33 - (i - 4.5) ** 2 * 0.95) +
              ")"
            }
          >
            <rect
              width="17"
              height="16"
              x="-8"
              y="-7"
              rx="6"
              fill={i % 2 ? "#ff6653" : "#ffc14e"}
            />
            <path d="M0 8v6" stroke="orange" stroke-width="2" />
          </g>
        ))}
      </svg>
      <div class="pt-info">
        <b>{["花灯初上", "灯火长街", "满城烟花"][m.level]}</b>
        <span>{m.points} 分 · 目标 256</span>
      </div>
      <div
        class="lanterns"
        onPointerDown={(e) => {
          if (mine && e.isPrimary) {
            start.current = [e.clientX, e.clientY];
            e.currentTarget.setPointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={() => (start.current = null)}
        onPointerUp={(e) => {
          const a = start.current;
          start.current = null;
          if (!a) return;
          const x = e.clientX - a[0],
            y = e.clientY - a[1];
          if (Math.max(Math.abs(x), Math.abs(y)) > 15)
            move.current(
              Math.abs(x) > Math.abs(y) ? (x > 0 ? 3 : 2) : y > 0 ? 1 : 0,
            );
        }}
      >
        {board.cells.map((c, i) => (
          <button
            class={"merge-sq" + (i === m.target ? " wished" : "")}
            aria-label={c.t || "许愿格 " + (i + 1)}
            aria-pressed={!c.t && i === m.target}
            disabled={mine || off || !m.wishes[seat] || !canWish(i)}
            onClick={() => act("wish", { i })}
          >
            {c.t ? (
              <b style={{ backgroundColor: ink[Math.log2(Number(c.t)) - 1] }}>
                {c.t}
              </b>
            ) : (
              <i />
            )}
          </button>
        ))}
      </div>
      <div class="lamp-keys">
        {[2, 0, 1, 3].map((i) => (
          <button
            class="orchard-key"
            disabled={!ok(i)}
            aria-label={"向" + "上下左右"[i]}
            onClick={() => move.current(i)}
          >
            <Arrow d={[0, 2, 3, 1][i]} />
            {m.target >= 0 && !m.landings[i][m.target] && ok(i) && <i />}
          </button>
        ))}
      </div>
      <p>
        {m.target >= 0
          ? mine
            ? "沿亮点方向滑动，许愿格就会落下 2。"
            : "许愿已标记，再点一次取消，点别处改选。"
          : mine
            ? hasWish
              ? "滑动合灯。搭档可选一个空位放新灯。"
              : "滑动合灯，这一步搭档无法许愿。"
            : !m.wishes[seat]
              ? "等 TA 合灯，合出 16、64 补充许愿。"
              : hasWish
                ? "点亮格许愿，滑后仍空就会落下 2。"
                : "这一步没有可用空格，许愿留到下次。"}
      </p>
    </div>
  );
}
