import "./social-radio.css";
import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { MiniView } from "../../../shared/mini/kit";

export function Radio({
  v,
  act,
  off,
  children,
}: {
  v: MiniView;
  act: (cmd: string, p: any) => Promise<void>;
  off: boolean;
  children: ComponentChildren;
}) {
  const data = v.radio!,
    poles = v.blocks.find((b) => b.b === "pair"),
    target = v.blocks.find((b) => b.b === "grid")?.title?.match(/\d+/)?.[0];
  const can = v.blocks.some((b) => b.b === "input" && b.cmd === "guess");
  const [dial, set] = useState(50);
  const p =
    target !== undefined ? Number(target) : can ? dial : (data.trial ?? 50);
  const hint = v.blocks.find((b) => b.b === "text")?.text;
  const guess = (cmd: string) => act(cmd, { text: String(dial) });
  const move = (x: number, bounds: DOMRect) =>
    set(
      Math.max(
        0,
        Math.min(100, Math.round(((x - bounds.left) / bounds.width) * 100)),
      ),
    );
  const visible = can || target !== undefined || data.trial !== null;
  const colors = ["#74e3dd", "#9ae9b1", "#faf190", "#ffbc70", "#f69289"];
  const region = (i: number) => i * 20 + "–" + (i === 4 ? 100 : i * 20 + 19);
  return (
    <>
      <div class="so-radio" data-band={data.band}>
        <div class="so-station">
          <b>{["", "自由举例", "六字短波", "三字暗号"][data.band]}</b>
          <span>
            {Array.from({ length: 6 }, (_, i) => (
              <i data-active={i + 1 <= (v.round ?? 1)} />
            ))}
          </span>
          {v.round} / 6
        </div>
        <div class="so-map">
          <div class="so-station">
            <b>{poles?.left}</b>
            <strong>{visible ? p : "?"}</strong>
            <b>{poles?.right}</b>
          </div>
          <svg
            viewBox="0 0 300 123"
            aria-hidden="true"
            data-can={can}
            onPointerDown={(e) => {
              if (!can || off) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              move(e.clientX, e.currentTarget.getBoundingClientRect());
            }}
            onPointerMove={(e) => {
              if (can && !off && e.currentTarget.hasPointerCapture(e.pointerId))
                move(e.clientX, e.currentTarget.getBoundingClientRect());
            }}
          >
            <defs>
              <linearGradient id="tuning" x2="0" y2="1">
                <stop stop-color="#2a3159" />
                <stop offset="1" stop-color="#1b5760" />
              </linearGradient>
            </defs>
            <rect width="300" height="123" fill="url(#tuning)" rx="10" />
            {colors.map((c, i) => (
              <g>
                <rect
                  x={i * 60 + 1}
                  width="58"
                  y="3"
                  height="79"
                  rx="6"
                  opacity={
                    data.probe &&
                    data.probe.side === 0 &&
                    data.probe.index === i
                      ? 0.37
                      : 0.09
                  }
                  fill={c}
                />
                {Array.from({ length: 12 }, (_, n) => {
                  const h =
                    5 +
                    23 *
                      Math.abs(
                        Math.sin((12 * i + n) * 0.31) *
                          Math.cos((12 * i + n) * 0.13),
                      );
                  return (
                    <path
                      d={
                        "M" +
                        (60 * i + 3 + n * 5) +
                        " " +
                        (40 - h) +
                        "v" +
                        2 * h
                      }
                      stroke={c}
                      stroke-width="3.2"
                      stroke-linecap="round"
                      opacity={
                        visible && Math.abs((60 * i + n * 5) / 3 - p) <= 5
                          ? 1
                          : 0.63
                      }
                    />
                  );
                })}
                <path
                  d={"M" + (60 * i + 1) + " 77h58"}
                  stroke={c}
                  stroke-width="4"
                />
              </g>
            ))}
            {Array.from({ length: 51 }, (_, i) => (
              <g>
                <path
                  d={"M" + 6 * i + " 84v" + (i % 5 ? 5 : 10)}
                  stroke="#d4f8f1"
                />
                {i % 5 === 0 && (
                  <text
                    x={i * 6}
                    y="110"
                    text-anchor={
                      i === 0 ? "start" : i === 50 ? "end" : "middle"
                    }
                    font-size="11"
                    fill="#d4f8f1"
                  >
                    {i * 2}
                  </text>
                )}
              </g>
            ))}
            {data.trial !== null && (
              <path
                d={"M" + data.trial * 3 + " 12v68"}
                stroke="white"
                stroke-width="2"
                stroke-dasharray="3 4"
              />
            )}
            {visible && (
              <g transform={"translate(" + 3 * p + " 0)"}>
                <path d="M0 5V84" stroke="#22183e" stroke-width="7" />
                <path d="M0 5V84" stroke="white" stroke-width="3" />
                <path fill="#fff7d1" d="M-8 0H8V10L0 18L-8 10Z" />
                <circle
                  cy="40"
                  r="10"
                  fill="#ffe099"
                  stroke="white"
                  stroke-width="3"
                />
              </g>
            )}
          </svg>
          <small>
            {target !== undefined
              ? "给 TA 举个例子 · 数值仅你可见"
              : can
                ? "拖动声波调频 · 误差 5 以内得满分"
                : "等待 TA 的信号"}
          </small>
        </div>
        {(hint || data.echo) && (
          <div class="so-clues">
            {hint}
            {data.echo && "「" + data.echo + "」"}
          </div>
        )}
        {can && (
          <div class="so-adjust">
            <button disabled={!dial || off} onClick={() => set(dial - 1)}>
              −
            </button>
            <input
              aria-label="调节刻度"
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={off}
              value={dial}
              onInput={(e) => set(+e.currentTarget.value)}
            />
            <button
              disabled={dial === 100 || off}
              onClick={() => set(dial + 1)}
            >
              ＋
            </button>
          </div>
        )}
        {data.canProbe && (
          <>
            <small>点一个波段探测方向 · 每人一次</small>
            <div class="so-probe">
              {colors.map((c, i) => (
                <button
                  disabled={off}
                  style={{ background: c }}
                  onClick={() => act("probe", { v: i })}
                >
                  {region(i)}
                </button>
              ))}
            </div>
          </>
        )}
        {data.probe && (
          <b>
            探测 {region(data.probe.index)} · 目标在
            {["左侧", "区间内", "右侧"][data.probe.side + 1]}
          </b>
        )}
      </div>
      {can && (
        <div class="wk-row">
          {data.trial === null && data.chances > 0 && (
            <button disabled={off} onClick={() => guess("tune")}>
              试调求例 ×{data.chances}
            </button>
          )}
          <button disabled={off} class="wk-go" onClick={() => guess("guess")}>
            锁定刻度 {dial}
          </button>
        </div>
      )}
      {children}
    </>
  );
}
