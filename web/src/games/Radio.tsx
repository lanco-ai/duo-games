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
  return (
    <>
      <div class="radio-box" data-band={data.band}>
        <div class="radio-line">
          <strong>双人电台　{v.round} / 6</strong>
          <span>{["", "自由举例", "六字短波", "三字暗号"][data.band]}</span>
        </div>
        <svg viewBox="0 0 300 156" aria-hidden="true">
          <path
            fill="#142b37"
            stroke="#b08453"
            stroke-width="3"
            d="M13 143A137 137 0 0 1 287 143Z"
          />
          {["#68e4d6", "#a2dbbf", "#fae7a6", "#fcb278", "#fa847e"].map(
            (color, i) => (
              <path
                d="M25 143A125 125 0 0 1 275 143"
                fill="none"
                stroke={color}
                pathLength="100"
                stroke-width="9"
                stroke-dasharray="19 81"
                stroke-dashoffset={-i * 20}
              />
            ),
          )}
          {Array.from({ length: 21 }, (_, i) => (
            <g transform={"rotate(" + (9 * i - 90) + " 150 143)"}>
              <path
                stroke="#fff2c6"
                stroke-width={i % 5 ? 1 : 3}
                d={i % 5 ? "M150 30v6" : "M150 30v14"}
              />
              {i % 5 === 0 && (
                <text
                  text-anchor="middle"
                  x="150"
                  transform={"rotate(" + (90 - 9 * i) + " 150 60)"}
                  y="60"
                  font-size="12"
                  fill="#ffe2ac"
                >
                  {i * 5}
                </text>
              )}
            </g>
          ))}
          {data.trial !== null && (
            <path
              transform={"rotate(" + (data.trial * 1.8 - 90) + " 150 143)"}
              d="M150 143V31"
              stroke="#87ced6"
              stroke-width="3"
              stroke-dasharray="6 3"
            />
          )}
          {(target !== undefined || can || data.trial !== null) && (
            <path
              transform={"rotate(" + (p * 1.8 - 90) + " 150 143)"}
              fill="#ff885f"
              stroke="#ffe795"
              d="M144 142L150 20L156 142Z"
            />
          )}
          <circle
            cx="150"
            cy="124"
            r="25"
            fill="#ffebbb"
            stroke="#a86541"
            stroke-width="4"
          />
          <text
            text-anchor="middle"
            x="150"
            y="131"
            font-size="21"
            font-weight="bold"
            fill="#592f27"
          >
            {target !== undefined || can || data.trial !== null ? p : "?"}
          </text>
        </svg>
        <div class="radio-line">
          <b>{poles?.left}</b>
          <span>
            {target !== undefined
              ? "仅你可见"
              : can
                ? "调到你猜的位置"
                : "等待信号"}
          </span>
          <b>{poles?.right}</b>
        </div>
        <div class="radio-clue">
          {hint || "· · ·"}
          {data.echo && "　「" + data.echo + "」"}
        </div>
        {can && (
          <div class="radio-adjust">
            <button disabled={!dial || off} onClick={() => set(dial - 1)}>
              −
            </button>
            <input
              aria-label="调节刻度"
              type="range"
              min={0}
              max={100}
              step={1}
              value={dial}
              onInput={(e) => set(Number(e.currentTarget.value))}
            />
            <button
              disabled={dial === 100 || off}
              onClick={() => set(dial + 1)}
            >
              ＋
            </button>
          </div>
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
