import { useEffect, useRef, useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import type { SnakeTable } from "../../../shared/mini/kit";
import { typing, useLatest } from "./common";

const names = ["上", "右", "下", "左"];
const keys: Record<string, number> = {
  ArrowUp: 0,
  ArrowRight: 1,
  ArrowDown: 2,
  ArrowLeft: 3,
  KeyW: 0,
  KeyD: 1,
  KeyS: 2,
  KeyA: 3,
};
export function Arrow({ d }: { d: number }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width="24"
      height="24"
      aria-hidden="true"
      style={{ transform: "rotate(" + d * 90 + "deg)" }}
    >
      <path
        d="M14 24V5M5 14l9-9 9 9"
        fill="none"
        stroke="currentColor"
        stroke-linejoin="round"
        stroke-linecap="round"
        stroke-width="4"
      />
    </svg>
  );
}
export function Orchard({
  s,
  seat,
  off,
  step,
  now,
}: {
  s: SnakeTable;
  seat: Seat;
  off: boolean;
  step: (d: number) => void;
  now: number;
}) {
  const pressed = useRef(-1),
    timer = useRef(0),
    gesture = useRef<[number, number] | null>(null);
  const [active, setActive] = useState(-1);
  const reverse = (s.dir[seat] + 2) % 4;
  const state = useLatest({ off, step, reverse });
  const stop = () => {
    window.clearTimeout(timer.current);
    pressed.current = -1;
    setActive(-1);
    gesture.current = null;
  };
  const move = (d: number) => {
    const t = state.current;
    if (
      t.off ||
      t.reverse === d ||
      document.hidden ||
      document.querySelector('[role="dialog"],dialog[open]')
    )
      return false;
    t.step(d);
    return true;
  };
  const start = (d: number) => {
    stop();
    if (!move(d)) return;
    pressed.current = d;
    setActive(d);
    const repeat = () => {
      if (pressed.current === d && move(d))
        timer.current = window.setTimeout(repeat, 205);
      else stop();
    };
    timer.current = window.setTimeout(repeat, 340);
  };
  useEffect(() => {
    if (off) stop();
  }, [off]);
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (
        typing(e.target) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        keys[e.code] === undefined ||
        document.querySelector('[role="dialog"],dialog[open]')
      )
        return;
      e.preventDefault();
      if (!e.repeat) start(keys[e.code]);
    };
    const up = (e: KeyboardEvent) => {
      if (keys[e.code] === pressed.current) stop();
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  const n = s.size;
  const x = (i: number) => (i % n) * 20 + 10,
    y = (i: number) => Math.floor(i / n) * 20 + 10;
  const secs =
    s.deadline === null
      ? 90
      : Math.max(0, Math.min(90, Math.ceil((s.deadline - now) / 1000)));
  const tone = ["#f57d9b", "#54b2eb"],
    edge = ["#933c60", "#265a85"];
  return (
    <div class="orchard-wrap">
      <div class="orchard">
        <svg
          class="orchard-board"
          role="img"
          aria-label="双人草莓园，滑动走一格"
          viewBox={`0 0 ${20 * n} ${20 * n}`}
          onPointerDown={(e) => {
            if (off || !e.isPrimary) return;
            stop();
            e.currentTarget.setPointerCapture(e.pointerId);
            gesture.current = [e.clientX, e.clientY];
          }}
          onPointerCancel={stop}
          onPointerUp={(e) => {
            const a = gesture.current;
            if (!a || !e.isPrimary) return;
            gesture.current = null;
            const dx = e.clientX - a[0],
              dy = e.clientY - a[1];
            if (Math.max(Math.abs(dx), Math.abs(dy)) > 12)
              move(
                Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0,
              );
          }}
        >
          <defs>
            <pattern
              id="pasture"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <rect width="40" height="40" fill="#dbedac" />
              <path fill="#cce39b" d="M0 0h20v20H0zM20 20h20v20H20z" />
              <path
                d="M4 15l2 2 1-4"
                stroke="#aed387"
                stroke-width="1.3"
                fill="none"
                stroke-linecap="round"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#pasture)" />
          <g key={s.food} transform={`translate(${x(s.food)} ${y(s.food)})`}>
            <g class="berry">
              <circle r="11" fill="#fff7b0" />
              <path
                d="M-8 -2C-8-8 8-8 8-2Q8 5 0 9Q-8 5 -8-2"
                fill="#f14942"
                stroke="#982f33"
                stroke-width="1.3"
              />
              <path d="M-2-6L-6-10 0-8 3-11 4-7 8-6 2-4 0-2Z" fill="#36783d" />
              {[
                [-4, -1],
                [3, 1],
                [-1, 4],
              ].map(([a, b]) => (
                <circle cx={a} cy={b} r="1" fill="#ffe889" />
              ))}
            </g>
          </g>
          {s.body.map((body, q) => (
            <g key={q} data-head={body[0]}>
              {[edge[q], tone[q]].map((col, j) => (
                <polyline
                  stroke={col}
                  stroke-width={j ? 13 : 16}
                  fill="none"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  points={body.map((i) => x(i) + "," + y(i)).join(" ")}
                />
              ))}
              {body.slice(1).map((i) => (
                <circle
                  cx={x(i) - 2}
                  cy={y(i) - 2}
                  r="2.4"
                  fill="#fff"
                  opacity=".46"
                />
              ))}
              <g
                transform={`translate(${x(body[0])} ${y(body[0])}) rotate(${90 * s.dir[q]})`}
              >
                <rect
                  x="-9"
                  y="-9"
                  rx="7"
                  width="18"
                  height="18"
                  stroke={edge[q]}
                  stroke-width="1.8"
                  fill={tone[q]}
                />
                {[-4, 4].map((cx) => (
                  <g>
                    <circle cx={cx} cy="-3" r="3.5" fill="#fff" />
                    <circle cx={cx} cy="-4" r="2" fill="#352636" />
                  </g>
                ))}
                {seat === q && (
                  <path
                    d="M-4 3L0 6 4 3"
                    fill="none"
                    stroke="white"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                )}
              </g>
            </g>
          ))}
        </svg>
        {names.map((name, d) => (
          <button
            key={name}
            class={"orchard-key dir" + d + (active === d ? " down" : "")}
            aria-label={"向" + name}
            disabled={off || d === reverse}
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              start(d);
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onLostPointerCapture={stop}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => {
              if (!e.detail) move(d);
            }}
          >
            <Arrow d={d} />
          </button>
        ))}
        <b class={"orchard-time" + (secs <= 10 ? " urgent" : "")}>{secs}s</b>
        <span class="orchard-you" style={{ color: edge[seat] }}>
          {seat ? "蓝" : "粉"}蛇<br />
          是你
        </span>
      </div>
      <p>滑一下也能走 · 吃草莓变长，别撞墙或蛇身</p>
    </div>
  );
}
