import { useEffect, useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import type { MiniView } from "../../../shared/mini/kit";
import { tugPhase, type ReflexData } from "../../../shared/mini/games/action";
import { typing, useLatest } from "./common";
import "./reflex.css";

interface Props {
  id: string;
  v: MiniView;
  seat: Seat;
  off: boolean;
  act: (cmd: string, p?: any) => Promise<void>;
  now: number;
}

function Mascot({ color }: { color: string }) {
  return (
    <svg class="ref-animal" viewBox="0 0 80 72" aria-hidden="true">
      <g stroke="#50362c" stroke-width="3" fill={color}>
        <circle cx="17" cy="17" r="12" />
        <circle cx="63" cy="17" r="12" />
        <rect x="6" y="10" width="68" height="58" rx="27" />
      </g>
      <ellipse cx="40" cy="46" rx="23" ry="17" fill="#fff4d4" />
      <g fill="#4f342b">
        <circle cx="25" cy="32" r="3.4" />
        <circle cx="55" cy="32" r="3.4" />
        <ellipse cx="40" cy="41" rx="5" ry="3.5" />
      </g>
      <path
        d="M40 43v5m-8-2q4 7 8 2 4 5 8-2"
        stroke="#50362c"
        stroke-width="2.5"
        fill="none"
        stroke-linecap="round"
      />
      <path
        d="M15 40h5m40 0h5"
        stroke="#f98079"
        stroke-width="5"
        stroke-linecap="round"
      />
    </svg>
  );
}

function Rally({ d, now, act, off, seat }: Props & { d: ReflexData }) {
  const { beat, phase, gold } = tugPhase(d.deadline ?? now + 20000, now);
  const used = beat === d.beat ? (d.used ?? 0) : 0;
  const left = Math.ceil(Math.max(0, (d.deadline ?? now + 20000) - now) / 1000);
  const good = gold && !used;
  return (
    <div class="ref-rally">
      <div class="ref-ring">
        <div class="ref-racers">
          <b>你</b>
          <strong>{left} 秒</strong>
          <b>TA</b>
        </div>
        <div class="ref-rope">
          <Mascot color={seat ? "#86cdf2" : "#ff9fab"} />
          <div class="ref-ribbon">
            <span style={{ left: 50 - 50 * (d.drag ?? 0) + "%" }}>🎀</span>
          </div>
          <Mascot color={seat ? "#ff9fab" : "#86cdf2"} />
        </div>
        <div class="ref-gauge">
          <span style={{ left: phase * 100 + "%" }} />
        </div>
        <div class="ref-hint">每拍拉两下 · 第一下落在金区拉三格</div>
      </div>
      <button
        type="button"
        class={"ref-hit" + (good ? " bonus" : "")}
        disabled={off || !d.deadline || left <= 0 || used >= 2}
        onClick={() => void act("pull")}
      >
        {used === 2
          ? "蓄力中…"
          : good
            ? "现在拉！ ×3"
            : used === 1
              ? "补拉一次"
              : "拉！"}
      </button>
      <div class="ref-hint" aria-live="polite">
        {used ? "刚刚拉了 " + d.last + " 格 · " : ""}本拍还可拉 {2 - used} 次
      </div>
    </div>
  );
}

function Arithmetic({ v, off, act }: Props) {
  const [answer, setAnswer] = useState("");
  const blocked = off || !v.blocks.some((b) => b.b === "input");
  const tap = (k: string) => {
    if (blocked) return;
    if (k === "确认") {
      if (answer) void act("answer", { text: answer });
    } else
      setAnswer((prev) =>
        k === "退格" ? prev.slice(0, -1) : (prev + k).slice(0, 5),
      );
  };
  const latest = useLatest(tap);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        typing(e.target) ||
        document.querySelector('dialog[open],[role="dialog"]')
      )
        return;
      const k = /^\d$/.test(e.key)
        ? e.key
        : e.key === "Backspace"
          ? "退格"
          : e.key === "Enter"
            ? "确认"
            : null;
      if (k) {
        e.preventDefault();
        latest.current(k);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const n = (v.round ?? 0) + 1;
  return (
    <>
      <div class="ref-slate">
        <small>
          第 {Math.min(n, 10)} / 10 题 ·{" "}
          {n <= 3 ? "热身加减" : n <= 6 ? "乘除提速" : "混合冲刺"}
        </small>
        <strong>{v.blocks.find((b) => b.b === "text")?.text}</strong>
        <output aria-label="答案">{answer || "＿"}</output>
      </div>
      <div class="ref-keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "退格", "0", "确认"].map(
          (k) => (
            <button
              type="button"
              disabled={blocked || (k.length > 1 && !answer)}
              onClick={() => tap(k)}
            >
              {k}
            </button>
          ),
        )}
      </div>
    </>
  );
}

export function Reflex(props: Props) {
  const { id, v, seat, off, act, now } = props;
  const d = (v as MiniView & { reflex?: ReflexData }).reflex ?? {};
  const grid = v.blocks.find((b) => b.b === "grid");
  const text = v.blocks.find((b) => b.b === "text");
  const buttons = v.blocks.find((b) => b.b === "buttons")?.items;
  const log = v.blocks.find((b) => b.b === "log")?.lines;
  const options = v.blocks.find((b) => b.b === "choices")?.items;
  const n = v.round ?? 0;
  const ready = d.start != null && now >= d.start;
  const allowed = buttons?.[0]?.on;
  const until = Math.max(0, (d.until ?? 0) - now);
  const gold = n > 0 && n % 5 === 0;
  const flower = n >= 2 && n % 2 === 0;
  const shift =
    (v.score?.[seat] ?? 0) >= 20 ? 2 : (v.score?.[seat] ?? 0) >= 10 ? 1 : 0;
  const target = () => {
    switch (id) {
      case "m-tug":
        return <Rally {...props} d={d} />;
      case "m-whack":
        return (
          <>
            <div class="ref-wh-top">
              <b>第 {Math.max(1, n)} / 20 只</b>
              <i>{n < 8 ? "热身" : n < 15 ? "加速" : "冲刺"}</i>
              <b>金色 +3</b>
            </div>
            <div class="ref-duration">
              <i
                style={{
                  width:
                    Math.min(100, (100 * until) / (1300 - 35 * (n - 1))) + "%",
                }}
              />
            </div>
            <div class="ref-garden">
              {grid?.cells.map((cell, i) => (
                <button
                  type="button"
                  aria-label={
                    "第 " +
                    (i + 1) +
                    " 洞" +
                    (cell.t === "刺"
                      ? " 刺球"
                      : cell.on
                        ? gold
                          ? " 黄金鼠"
                          : " 地鼠"
                        : "")
                  }
                  disabled={off || !cell.on || until <= 0}
                  onClick={() => void act("whack", { i })}
                >
                  {cell.on && cell.t === "刺" ? (
                    <span class="ref-prick">✹</span>
                  ) : (
                    cell.on && (
                      <span key={n} class={gold ? "gold" : ""}>
                        <Mascot color={gold ? "#ffcd40" : "#d99c70"} />
                        {gold && <em>+3</em>}
                      </span>
                    )
                  )}
                </button>
              ))}
            </div>
          </>
        );
      case "m-mathrace":
        return (
          <>
            {d.retry && d.blocked && (
              <button
                class="ref-hit"
                disabled={off}
                onClick={() => act("retry")}
              >
                改答一次 · 全局仅此一次
              </button>
            )}
            <Arithmetic key={n + "-" + !!d.retry} {...props} />
          </>
        );
      case "m-stopwatch":
        return (
          <>
            {d.lastError != null && (
              <div class="ref-clock-review">
                上一轮 ·{" "}
                {d.lastError === 0
                  ? "正好！"
                  : (d.lastError > 0 ? "慢了 " : "快了 ") +
                    (Math.abs(d.lastError) / 1000).toFixed(2) +
                    " 秒"}
                <i
                  style={{
                    left:
                      50 + Math.max(-47, Math.min(47, d.lastError / 25)) + "%",
                  }}
                />
              </div>
            )}
            <div class={"ref-watch" + (ready ? " live" : "")}>
              <small>{Math.min(n + 1, 5)} / 5 回合</small>
              <strong>
                {ready && d.stop == null ? (
                  "···"
                ) : (
                  <>
                    {d.target}
                    <small> 秒</small>
                  </>
                )}
              </strong>
              <b>{d.stop != null ? "已停表" : ready ? "开始默数" : "准备"}</b>
            </div>
            <button
              class="ref-hit"
              disabled={off || !allowed || !ready}
              onClick={() => void act("stop")}
            >
              {d.stop != null ? "等 TA 停表" : ready ? "停！" : "绿灯亮起开始"}
            </button>
          </>
        );
      case "m-quickdraw":
        return (
          <>
            <button
              class={"ref-signal" + (d.shown ? " heart" : "")}
              disabled={off || !allowed}
              onPointerDown={(e) => {
                if (!off && allowed && e.isPrimary && e.button === 0)
                  void act("tap");
              }}
              onClick={(e) => {
                if (e.detail === 0) void act("tap");
              }}
            >
              <span key={d.shown ? "ok" : d.star ? "star" : "idle"}>
                {d.shown
                  ? flower
                    ? "✿"
                    : "♥"
                  : d.star
                    ? flower
                      ? "♥"
                      : "★"
                    : "···"}
              </span>
              <b>
                {d.shown
                  ? "拍！"
                  : d.star
                    ? "别抢跑"
                    : flower
                      ? "等花朵"
                      : "等爱心"}
              </b>
            </button>
            <div class="ref-hint">
              {flower ? "花朵" : "爱心"}出现时拍圆盘，提前拍会送分
            </div>
          </>
        );
      case "m-schulte":
        return (
          <>
            <div class="ref-gauge-row">
              {[seat, 1 - seat].map((k, i) => (
                <div>
                  <small>
                    {i ? "TA" : "我"} · {v.score?.[k]}/25
                  </small>
                  <div class="ref-duration">
                    <i style={{ width: (v.score?.[k] ?? 0) * 4 + "%" }} />
                  </div>
                </div>
              ))}
            </div>
            <div class="ref-hint">
              {shift === 0
                ? "第 10 和 20 个数字之后棋盘会转向"
                : shift === 1
                  ? "第二段 · 顺时针转向"
                  : "冲刺 · 棋盘已再次转向"}
            </div>
            <div class="ref-number-board">
              {grid?.cells.map((cell, i) => (
                <button
                  style={{
                    order:
                      shift === 0
                        ? i
                        : shift === 1
                          ? (i % 5) * 5 + 4 - Math.floor(i / 5)
                          : 24 - i,
                  }}
                  disabled={off || !cell.on || now < (d.padWait ?? 0)}
                  onClick={() => void act("find", { i })}
                >
                  {cell.t}
                </button>
              ))}
            </div>
            <b>{now < (d.padWait ?? 0) ? "点错啦，停半拍" : text?.text}</b>
          </>
        );
      case "m-pat7":
        return (
          <>
            <div class="ref-duration">
              <i
                style={{
                  width:
                    Math.max(
                      0,
                      Math.min(
                        100,
                        (100 *
                          ((d.deadline ?? now + (d.roundMs ?? 6000)) - now)) /
                          (d.roundMs ?? 6000),
                      ),
                    ) + "%",
                }}
              />
            </div>
            <div class="ref-card">
              <small>
                每步 {(d.roundMs ?? 6000) / 1000} 秒 · 30 和 60 加速
              </small>
              <strong>{text?.text}</strong>
            </div>
            <div class="ref-pick">
              {buttons?.map((b) => (
                <button
                  disabled={off || !b.on}
                  onClick={() => void act(b.cmd, b.p)}
                >
                  {b.t}
                </button>
              ))}
            </div>
          </>
        );
      case "m-stroop":
        return (
          <>
            <div
              class="ref-card"
              style={{ backgroundColor: grid?.cells[0].bg }}
            >
              <small class="ref-rule">
                {d.readWord ? "读文字" : "看底色"} · {Math.min(n + 1, 10)} / 10
              </small>
              <strong class="ref-word">{grid?.cells[0].t}</strong>
            </div>
            <div class="ref-pick">
              {options?.map((opt, i) => (
                <button
                  disabled={off || opt.on === false}
                  onClick={() => void act("ink", { v: opt.v })}
                >
                  <i
                    style={{
                      backgroundColor: [
                        "#ff8a8a",
                        "#7fb8ff",
                        "#86d39a",
                        "#ffd66b",
                        "#c4a0f0",
                      ][i],
                    }}
                  />
                  {opt.t}
                </button>
              ))}
            </div>
          </>
        );
      case "m-simon":
        return (
          <>
            <b class="ref-rule">
              {d.reverse ? "倒过来！从最后一盏开始" : "从第一盏开始"}
            </b>
            <div class="ref-lights">
              {text?.text.split(" ").map((t, i) => (
                <span key={i} style={{ animationDelay: i * 180 + "ms" }}>
                  {t}
                </span>
              )) ?? (d.reverse ? "按记忆倒序点亮" : "按记忆顺序点亮")}
            </div>
            <div class="ref-pads">
              {grid?.cells.map((cell, i) => (
                <button
                  style={{
                    backgroundColor: [
                      "#ffccce",
                      "#c8e7ff",
                      "#fff3b8",
                      "#bceac6",
                    ][i],
                  }}
                  disabled={off || !cell.on}
                  onClick={() => void act("pad", { i })}
                >
                  {cell.t}
                </button>
              ))}
            </div>
            {allowed && (
              <button
                class="ref-hit"
                disabled={off}
                onClick={() => void act("go")}
              >
                记住了，开始
              </button>
            )}
          </>
        );
    }
  };
  return (
    <div class="reflex">
      {target()}
      {log?.length ? (
        <div class="ref-log">
          {log.slice(0, 2).map((line) => (
            <div>{line}</div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
