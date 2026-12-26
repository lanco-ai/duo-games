import { useRef, useState } from "preact/hooks";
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
      <div class="thread-probe">
        {d.stripe >= 0 ? (
          <>
            <b>第 {d.stripe + 1} 行</b>
            {d.lights.map((v) => (
              <i class={v ? "on" : ""} />
            ))}
          </>
        ) : guide ? (
          <>
            <b>送一行</b>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                disabled={off}
                onClick={() => act("stripe", { i: n - 1 })}
              >
                {n}
              </button>
            ))}
          </>
        ) : (
          <b>搭档可传一整行给你对照</b>
        )}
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
                  class={
                    (c.k ? "woven " : "") +
                    (marked ? "ring" : "") +
                    (g.cmd === "paint" && Math.floor(index / 5) === d.stripe
                      ? " trace-row"
                      : "")
                  }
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
  const drag = useRef<{
      i: number;
      x: number;
      y: number;
      pointer: number;
    } | null>(null),
    skip = useRef(false);
  const [ghost, setGhost] = useState<{
    x: number;
    y: number;
    i: number;
  } | null>(null);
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
      <div class="mint-pans">
        <svg
          class="mint-brass"
          viewBox="0 0 320 130"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mint-gold">
              <stop stop-color="#aa6135" />
              <stop offset=".38" stop-color="#fff1a8" />
              <stop offset="1" stop-color="#cd7a32" />
            </linearGradient>
          </defs>
          <path
            d="M153 112L157 10H163L167 112L182 119V124H138V119Z"
            fill="url(#mint-gold)"
          />
          <path
            d="M36 128H284"
            stroke="#f4af55"
            stroke-width="2"
            opacity=".5"
          />
          <g style={{ transform: "rotate(" + angle * 5 + "deg)" }}>
            <path
              d="M80 20Q117 26 160 14Q203 26 240 20"
              fill="none"
              stroke="#d9843b"
              stroke-width="8"
            />
            <path
              d="M80 18Q117 24 160 12Q203 24 240 18"
              fill="none"
              stroke="#ffe69a"
              stroke-width="3"
            />
            {[80, 240].map((x) => (
              <circle
                cx={x}
                cy="19"
                r="5"
                fill="#ffd775"
                stroke="#985328"
                stroke-width="2"
              />
            ))}
          </g>
          <circle
            cx="160"
            cy="15"
            r="10"
            fill="#397c75"
            stroke="#ffe8a1"
            stroke-width="4"
          />
          <circle cx="158" cy="12" r="3" fill="white" />
        </svg>
        {[left, right].map((row, i) => (
          <div
            data-pan={i + 1}
            class="mint-dish"
            style={{
              transform: "translateY(" + (i ? 1 : -1) * angle * 7 + "px)",
            }}
          >
            <svg
              class="mint-ropes"
              viewBox="0 0 140 65"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M20 64L70 2L120 64"
                fill="none"
                stroke="#ffe485"
                stroke-width="2.5"
              />
            </svg>
            <small>
              {i ? "右盘" : "左盘"} · {row.length} 枚
            </small>
            <svg viewBox="0 0 140 83" aria-hidden="true">
              <ellipse
                cx="70"
                cy="47"
                rx="66"
                ry="32"
                fill="#996a3a"
                stroke="#352839"
                stroke-width="3"
              />
              <ellipse
                cx="70"
                cy="39"
                rx="65"
                ry="32"
                fill="#ffd58e"
                stroke="#fff2cc"
                stroke-width="4"
              />
              <ellipse cx="70" cy="39" rx="55" ry="24" fill="#b78251" />
              {row.map((v, k) => (
                <g
                  transform={
                    "translate(" +
                    (row.length <= 3
                      ? 70 + (k - (row.length - 1) / 2) * 29
                      : 40 + (k % 3) * 30) +
                    " " +
                    (row.length <= 3 ? 38 : 22 + Math.floor(k / 3) * 17) +
                    ")"
                  }
                >
                  <circle
                    r="15"
                    fill="#ffe8a0"
                    stroke="#623925"
                    stroke-width="2"
                  />
                  <text
                    y="5"
                    font-weight="900"
                    font-size="16"
                    text-anchor="middle"
                    fill="#5c2e23"
                  >
                    {v}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        ))}
        <b>{angle > 0 ? "＜" : angle < 0 ? "＞" : "＝"}</b>
      </div>
      <div class="mint-testimony">
        <span>我 · {m.vote >= 0 ? m.vote + 1 + " 号" : "待提名"}</span>
        <span>TA · {m.peer >= 0 ? m.peer + 1 + " 号" : "待提名"}</span>
      </div>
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
      {ghost && (
        <span class="mint-drag" style={{ left: ghost.x, top: ghost.y }}>
          {ghost.i + 1}
        </span>
      )}
      <div class="mint-tray">
        {grid.cells.map((c, i) => (
          <button
            data-side={c.k}
            class={m.marks.includes(i) ? "scratched" : ""}
            aria-pressed={selected === i}
            disabled={off || (!mode && !c.on)}
            aria-label={"硬币 " + (i + 1)}
            onPointerDown={(e) => {
              skip.current = false;
              if (!mode && e.isPrimary && !off) {
                drag.current = {
                  i,
                  x: e.clientX,
                  y: e.clientY,
                  pointer: e.pointerId,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={(e) => {
              const a = drag.current;
              if (
                a &&
                a.pointer === e.pointerId &&
                Math.hypot(e.clientX - a.x, e.clientY - a.y) > 10
              ) {
                skip.current = true;
                setGhost({ x: e.clientX, y: e.clientY, i });
              }
            }}
            onPointerUp={(e) => {
              if (drag.current?.pointer !== e.pointerId) return;
              drag.current = null;
              setGhost(null);
              if (!skip.current || off) return;
              const pan = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest("[data-pan]")
                ?.getAttribute("data-pan");
              if (pan) void act("place", { i, pan: Number(pan) });
            }}
            onPointerCancel={() => {
              drag.current = null;
              setGhost(null);
            }}
            onClick={(e) => {
              if (skip.current && e.detail) {
                skip.current = false;
                return;
              }
              if (mode === 2) choose(i);
              else void act(mode ? "exclude" : "pan", { i });
            }}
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
        <div class="wk-row">
          <button
            disabled={selected < 0 || off || selected === m.vote}
            onClick={() => act("vote", { i: selected })}
          >
            提名给 TA
          </button>
          <button
            class="wk-go"
            disabled={selected < 0 || off}
            onClick={() =>
              void act("guess", { v: selected, joint: m.peer === selected })
            }
          >
            {m.peer === selected && selected >= 0 ? "联名指认" : "确认"}
            {selected >= 0 ? " " + (selected + 1) + " 号" : ""}是假币
          </button>
        </div>
      )}
      <small>
        {v.blocks.find((b) => b.b === "log")?.lines.join("　") ||
          "拖到盘中，或点按切换左盘、右盘和取下"}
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
      <svg viewBox="0 0 310 158" aria-hidden="true">
        <path
          d="M0 109L52 62 70 72 104 28 149 73 234 9 310 112V158H0"
          fill="#52314b"
        />
        <path d="M0 138Q81 118 125 131T310 127V158H0" fill="#f1613a" />
        <path
          d="M0 140Q65 160 104 137T209 136T310 138"
          stroke="#ffc049"
          stroke-width="5"
          fill="none"
        />
        {[0, 1].map((j) => (
          <g transform={"translate(" + (j ? 243 : 67) + " 94)"}>
            <ellipse cy="38" rx="56" ry="12" fill="#241933" />
            <path
              d="M-35-14L-36-42 -12-25Q0-30 12-25L36-42 35-14Q66 39 0 39Q-66 39-35-14"
              stroke="#2d1b34"
              stroke-width="4"
              fill={j ? "#81ddda" : "#ffb572"}
            />
            <circle cx="-16" cy="1" r="4" fill="#3f2843" />
            <circle cx="16" cy="1" r="4" fill="#3f2843" />
            <path
              d="M-5 5Q0 14 5 5"
              fill="none"
              stroke="#3f2843"
              stroke-width="3"
            />
            <text
              y="29"
              fill="#301936"
              text-anchor="middle"
              font-size="16"
              font-weight="bold"
            >
              {j ? "TA" : "我"}
            </text>
          </g>
        ))}
        <path
          d="M80 38Q156-13 230 38"
          stroke="#ffd790"
          fill="none"
          stroke-width="3"
          stroke-dasharray="6 6"
        />
        <g
          class="ember-orb"
          transform={"translate(" + (live ? 67 : 243) + " 31)"}
        >
          <circle r="24" fill="#222239" stroke="#ffb358" stroke-width="3" />
          <path d="M0-19L-12 3H-2L-6 17 12-3H1L7-19" fill="#ffc758" />
          <path
            d="M17-15q12-18 26-3"
            stroke="#feaa53"
            stroke-width="4"
            fill="none"
          />
          <path
            d="M44-28L49-21 58-23 53-14 58-8 48-8 45 0 42-9 34-11 41-18Z"
            fill="#fff6a8"
          />
        </g>
      </svg>
      <strong>{f.topic}</strong>
      {live && f.switches > 0 && (
        <button disabled={off} onClick={() => void act("switch")}>
          换为「{f.next}」 ×1
        </button>
      )}
      {f.length > 0 ? (
        <b>本手限定 · 必须 {f.length} 字</b>
      ) : !live && f.passed >= 4 && f.dare ? (
        <div class="wk-row">
          {[2, 3].map((length) => (
            <button disabled={off} onClick={() => act("dare", { length })}>
              限 TA 答 {length} 字
            </button>
          ))}
        </div>
      ) : f.passed < 4 ? (
        <small>再接 {4 - f.passed} 手，可给 TA 限字</small>
      ) : null}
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
  const [fork, setFork] = useState(false);
  const [num, setNum] = useState(Math.floor((low + high) / 2));
  if (!high) return null;
  const bothEnds = fork && data.split && high - low >= 2,
    two = !bothEnds && twin && data.double && high > low,
    limit = bothEnds ? Math.floor((low + high - 2) / 2) : two ? high - 1 : high,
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
      <div class="fuse-range">
        <i
          style={{
            left: ((low - 1) * 100) / data.cap + "%",
            right: ((data.cap - high) * 100) / data.cap + "%",
          }}
        />
        {bothEnds &&
          [chosen, low + high - chosen].map((n) => (
            <b style={{ left: ((n - 0.5) * 100) / data.cap + "%" }} />
          ))}
      </div>
      <Gauge
        low={low}
        high={high}
        mirror={bothEnds}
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
              onClick={() => {
                setFork(false);
                setTwin(!two);
              }}
            >
              {data.double ? (two ? "改为单报" : "双报 ×1") : "已用双报"}
            </button>
            <button
              class="fuse-pair"
              aria-pressed={bothEnds}
              disabled={off || !data.split || high - low < 2}
              onClick={() => {
                setTwin(false);
                setFork(!bothEnds);
                if (!bothEnds) setNum(low + Math.floor((high - low) / 3));
              }}
            >
              {bothEnds ? "取消夹击" : "夹击 ×" + Number(data.split)}
            </button>
            <button
              class="wk-go"
              disabled={off}
              onClick={() =>
                void act(bothEnds ? "fork" : two ? "duo" : "say", {
                  text: String(chosen),
                })
              }
            >
              报 {chosen}
              {bothEnds
                ? " 和 " + (low + high - chosen)
                : two
                  ? " 和 " + (chosen + 1)
                  : ""}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
