import { useState } from "preact/hooks";
import type { MiniView, Block } from "../../../shared/mini/kit";
import "./signals.css";
import { Gauge } from "./Gauge";
type PairProps = {
  v: MiniView;
  off: boolean;
  seat: 0 | 1;
  act: (cmd: string, payload?: any) => Promise<void>;
};
type Grid = Extract<Block, { b: "grid" }>;
export function Loom({ v, off, act, seat }: PairProps) {
  const d = v.mosaic!,
    guide = seat === d.guide,
    grids = v.blocks.filter((b): b is Grid => b.b === "grid");
  const [turn, orient] = useState(false);
  return (
    <section class="loom" data-thread={d.phase}>
      <div class="wk-caption">
        <strong>
          第 {d.phase} 幅 ·{" "}
          {["", "照原样", "左右镜像", "顺时针转 90°"][d.phase]}
        </strong>
        <span>{guide ? "可圈 " + d.left + " 格" : "看金圈，听 TA 指挥"}</span>
      </div>
      {grids.map((g) => (
        <div class={g.cmd === "none" ? "weave sample" : "weave fabric"}>
          <b>{g.title}</b>
          {g.cmd === "none" && d.phase > 1 && (
            <button
              class="trace-turn"
              aria-pressed={turn}
              onClick={() => orient(!turn)}
            >
              {turn ? "看原样" : d.phase === 2 ? "翻看背面" : "转动样图"}
            </button>
          )}
          <div>
            {g.cells.map((cell, index) => {
              const c =
                g.cmd === "none" && turn
                  ? g.cells[
                      d.phase === 2
                        ? index + 4 - 2 * (index % 5)
                        : (4 - (index % 5)) * 5 + Math.floor(index / 5)
                    ]
                  : cell;
              const marked = g.cmd === "paint" && d.marks.includes(index),
                label = "ABCDE"[index % 5] + (Math.floor(index / 5) + 1);
              return (
                <button
                  key={index}
                  class={(c.k ? "woven " : "") + (marked ? "ring" : "")}
                  disabled={
                    off ||
                    g.cmd === "none" ||
                    (!guide && !c.on) ||
                    (guide && !marked && !d.left)
                  }
                  aria-label={label + (c.k ? " 已点亮" : "")}
                  onClick={() =>
                    void act(guide ? "mark" : "paint", { i: index })
                  }
                >
                  {c.k ? (
                    <svg viewBox="0 0 40 40">
                      <path
                        d="M20 2L35 11V29L20 38L5 29V11Z"
                        fill="currentColor"
                      />
                      <path d="M5 11L20 2 35 11 20 20Z" fill="#fff9" />
                      <path d="M20 20L35 11V29L20 38Z" fill="#0003" />
                    </svg>
                  ) : g.cmd === "none" ? (
                    ""
                  ) : (
                    label
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {guide && (
        <button disabled={off} class="wk-go" onClick={() => void act("check")}>
          {v.blocks.find((b) => b.b === "buttons")?.items[0].t}
        </button>
      )}
    </section>
  );
}
export function Balance({ v, off, act, seat }: PairProps) {
  const m = v.mint!,
    grid = v.blocks.find((b) => b.b === "grid")!,
    weigh = v.blocks.find((b) => b.b === "buttons")!.items[0];
  const [mode, tool] = useState(0),
    [selected, choose] = useState(-1);
  const tray = (side: string) =>
    grid.cells.flatMap((c, i) => (c.k === side ? [i + 1] : []));
  const left = tray("a"),
    right = tray("b");
  const angle = m.tilt || Math.sign(right.length - left.length);
  return (
    <div class="mint">
      <div class="wk-caption">
        <b>
          第 {v.round} 案 · {m.heavy ? "重币" : "轻币"}
        </b>
        <span>
          我排除 {m.marks.length} · TA 排除 {m.mate.length}
        </span>
      </div>
      <svg viewBox="0 0 320 124" class="mint-scale" aria-label="双盘天平">
        <path
          d="M135 114L154 36H166L185 114Z"
          fill="#cb8545"
          stroke="#ffe2a0"
          stroke-width="2"
        />
        <path
          d="M118 117H202"
          stroke="#fee09c"
          stroke-width="9"
          stroke-linecap="round"
        />
        <g transform={"rotate(" + angle * 8 + " 160 36)"}>
          <path
            d="M62 36Q81 24 160 36Q239 24 258 36"
            fill="none"
            stroke="#f2c477"
            stroke-width="7"
            stroke-linecap="round"
          />
          <circle
            cx="160"
            cy="36"
            r="11"
            fill="#fff6c4"
            stroke="#ba683a"
            stroke-width="5"
          />
          {[left, right].map((row, i) => (
            <g
              transform={
                "translate(" +
                (i ? 258 : 62) +
                " 36) rotate(" +
                -angle * 8 +
                ")"
              }
            >
              <path
                d="M-45 43L0 0L45 43"
                fill="none"
                stroke="#ffdc9e"
                stroke-width="2"
              />
              <path
                d="M-52 41H52Q45 73 0 71Q-45 73 -52 41Z"
                fill="#ebb265"
                stroke="#fff2cb"
                stroke-width="2"
              />
              <text
                x="0"
                y="60"
                text-anchor="middle"
                font-size="14"
                font-weight="bold"
                fill="#452b20"
              >
                {row.join(" ") || (i ? "右盘" : "左盘")}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <div class="wk-tabs">
        {["摆放", "排除", "指认"].map((t, k) => (
          <button
            aria-pressed={k === mode}
            onClick={() => {
              tool(k);
              choose(-1);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div class="mint-tray">
        {grid.cells.map((c, i) => (
          <button
            data-side={c.k}
            class={m.marks.includes(i) ? "scratched" : ""}
            aria-pressed={selected === i}
            disabled={off || (!mode && !c.on)}
            aria-label={"硬币 " + (i + 1)}
            onClick={() =>
              mode === 2 ? choose(i) : void act(mode ? "exclude" : "pan", { i })
            }
          >
            <strong>{i + 1}</strong>
            <small>
              {c.k === "a" ? "左盘" : c.k === "b" ? "右盘" : "未放"}
            </small>
            {m.mate.includes(i) && <em>TA ×</em>}
          </button>
        ))}
      </div>
      {mode === 0 ? (
        <div class="wk-row">
          {m.canGroup && v.round !== 3 && (
            <button disabled={off} onClick={() => void act("group")}>
              三三分组
            </button>
          )}
          <button
            class="wk-go"
            disabled={off || !weigh.on}
            onClick={() => void act("weigh")}
          >
            {weigh.t}
          </button>
        </div>
      ) : mode === 1 ? (
        <small>点选排除，再点恢复。TA 的排除标在右上角。</small>
      ) : (
        <button
          class="wk-go"
          disabled={selected < 0 || off}
          onClick={() => void act("guess", { v: selected })}
        >
          确认{selected >= 0 ? " " + (selected + 1) + " 号" : ""}是假币
        </button>
      )}
      <small>
        {v.blocks.find((b) => b.b === "log")?.lines.join("　") ||
          "点硬币换位置 · 左盘 → 右盘 → 取下"}
      </small>
    </div>
  );
}
export function FuseRelay({ v, off, act, seat }: PairProps) {
  const f = v.fuseGame!,
    live = seat === v.turn;
  return (
    <div class="ember" data-heat={f.level}>
      <div class="wk-caption">
        <b>{["", "自由接词", "至少两字", "限两到三字"][f.level]}</b>
        <span>已传 {f.passed} 手</span>
      </div>
      <svg viewBox="0 0 310 156" aria-hidden="true">
        <path
          d="M25 123Q155 -63 285 123"
          stroke="#ffe37b"
          opacity=".62"
          stroke-width="3"
          fill="none"
          stroke-dasharray="8 9"
        />
        {[44, 266].map((x, k) => (
          <g>
            <circle
              cx={x}
              cy="107"
              r="31"
              fill={k ? "#73d2ef" : "#ff9867"}
              stroke="#492942"
              stroke-width="4"
            />
            <text
              x={x}
              y="114"
              text-anchor="middle"
              font-size="18"
              fill="#401e32"
            >
              {k ? "TA" : "我"}
            </text>
          </g>
        ))}
        <g
          class="ember-orb"
          transform={"translate(" + (live ? 100 : 210) + " 100)"}
        >
          <path
            d="M0 -42 Q5 -72 27 -62T53 -74"
            stroke="#ffc461"
            fill="none"
            stroke-width="6"
          />
          <path
            d="M55 -99L61 -82L76 -83L63 -72L72 -57L53 -64L38 -54L40 -73L26 -83L47 -84Z"
            fill="#ffab38"
          />
          <circle cx="53" cy="-76" r="8" fill="#fffcd5" />
          <rect
            x="-15"
            y="-55"
            width="30"
            height="26"
            rx="5"
            fill="#c16046"
            stroke="#392439"
            stroke-width="4"
          />
          <circle r="41" fill="#26243f" stroke="#140f22" stroke-width="4" />
          <path
            d="M-31 -13Q-24 -32 -7 -32"
            stroke="#8a7394"
            stroke-width="6"
            stroke-linecap="round"
            fill="none"
          />
          <path d="M5 -22L-18 7H-3L-9 26L18 -4H3Z" fill="#ffb038" />
        </g>
      </svg>
      <strong>{f.topic}</strong>
      {live && f.switches > 0 && (
        <button disabled={off} onClick={() => void act("switch")}>
          换为「{f.next}」 ×1
        </button>
      )}
    </div>
  );
}
export function FuseNumbers({ v, act, off, seat }: PairProps) {
  const data = v.charge!,
    bounds = v.blocks
      .find((b) => b.b === "text")!
      .text.split("～")
      .map(Number);
  const [low, high] = bounds;
  const [twin, setTwin] = useState(false);
  const [num, setNum] = useState(Math.floor((low + high) / 2));
  if (!high) return null;
  const two = twin && data.double && high > low,
    limit = two ? high - 1 : high,
    chosen = Math.min(limit, Math.max(low, num)),
    mine = seat === v.turn;
  return (
    <section class="safe-dial">
      <div class="wk-caption">
        <b>
          第 {v.round} 局 · {data.cap} 格
        </b>
        <span>TA 双报 {data.otherDouble ? "可用" : "已用"}</span>
      </div>
      <Gauge
        low={low}
        high={high}
        pair={two}
        num={chosen}
        active={mine && !off}
        change={setNum}
      />
      {mine && (
        <>
          <input
            aria-label="报数"
            disabled={off}
            type="range"
            min={low}
            max={limit}
            value={chosen}
            onInput={(e) => setNum(+e.currentTarget.value)}
          />
          <div class="wk-row">
            {[-10, -1, 1, 10].map((k) => (
              <button
                disabled={off || chosen + k < low || chosen + k > limit}
                onClick={() => setNum(chosen + k)}
              >
                {k > 0 ? "+" + k : k}
              </button>
            ))}
          </div>
          <div class="wk-row">
            <button
              disabled={off || high <= low || !data.double}
              aria-pressed={two}
              onClick={() => setTwin(!two)}
            >
              {data.double ? (two ? "改为单报" : "双报 ×1") : "已用双报"}
            </button>
            <button
              class="wk-go"
              disabled={off}
              onClick={() =>
                void act(two ? "duo" : "say", { text: String(chosen) })
              }
            >
              报 {chosen}
              {two ? " 和 " + (chosen + 1) : ""}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
