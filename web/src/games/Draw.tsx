import "./duet-aids.css";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  useGame,
  useEvents,
  useLatest,
  useFrame,
  nickname,
  type GameProps,
} from "./common";
import { api } from "../api";
import { outlinePoints, type DrawTool } from "./ClassicTools";
import "./studio.css";
import "./art-desk.css";
import "./signal42.css";
import { paint, type Stroke } from "./drawing";
import { Critter } from "../art/ui";
import { canvasPoint } from "./canvas-point";
import { randomId } from "../random";
const palette = [
  "#292B3D",
  "#F05267",
  "#F5B83D",
  "#46A77C",
  "#4099DD",
  "#9270C4",
  "#F18B48",
  "#FFFFFF",
];
export default function Draw(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    canvas = useRef<HTMLCanvasElement>(null),
    strokes = useRef<Stroke[]>([]),
    active = useRef<{ id: string; points: number[]; offset: number } | null>(
      null,
    ),
    [tool, chooseTool] = useState<DrawTool>("pen"),
    shape = useRef<{
      kind: Exclude<DrawTool, "pen">;
      start: [number, number];
      stroke: Stroke;
    } | null>(null),
    pointer = useRef<number | null>(null),
    events = useRef<any[]>([]),
    ready = useRef(false),
    latest = useLatest(p),
    [color, setColor] = useState(palette[0]),
    [size, setSize] = useState(10),
    [lines, count] = useState(0),
    [guess, setGuess] = useState(""),
    [clear, setClear] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0);
  function apply(e: any) {
    if (e.round !== latest.current.view.data.round) return;
    if (e.op === "start") {
      if (
        p.seat !== d.drawer &&
        !strokes.current.some((s) => s.id === e.stroke.id)
      )
        count((n) => n + 1);
      if (!strokes.current.some((s) => s.id === e.stroke.id))
        strokes.current.push(e.stroke);
    } else if (e.op === "points") {
      const s = strokes.current.find((s) => s.id === e.id);
      if (s && s.points.length === e.offset) {
        s.points.push(...e.points);
        s.times.push(...Array(e.points.length / 2).fill(e.at));
      }
    } else if (e.op === "clear") strokes.current = [];
    else if (e.op === "undo") strokes.current.pop();
  }
  useEffect(
    () =>
      p.transport.subscribe((m) => {
        if (m.t === "welcome") setRevision((v) => v + 1);
      }),
    [p.transport],
  );
  useEvents(p, (e) => {
    if (e.kind === "ink") {
      if (ready.current) apply(e.data);
      else events.current.push(e.data);
    }
  });
  useEffect(() => {
    let cancelled = false;
    ready.current = false;
    setLoading(true);
    setClear(false);
    setError("");
    count(0);
    setGuess("");
    chooseTool("pen");
    shape.current = null;
    pointer.current = null;
    active.current = null;
    events.current = [];
    strokes.current = [];
    api(
      "rooms/" + p.code + "/game-data?run=" + p.view.run + "&kind=drawing",
      "GET",
      undefined,
      p.token,
    )
      .then((data) => {
        if (cancelled) return;
        count(data.strokesUsed ?? data.strokes.length);
        strokes.current = data.strokes;
        for (const e of events.current)
          if (e.revision > data.revision) apply(e);
        events.current = [];
        ready.current = true;
        setLoading(false);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [p.view.run, d.round, revision]);
  const stream = (data: any) =>
    p.transport.send({
      t: "stream",
      run: p.view.run,
      kind: "ink",
      data: { round: d.round, ...data },
    });
  function flush() {
    const a = active.current;
    if (a && a.points.length) {
      stream({
        op: "points",
        id: a.id,
        offset: a.offset,
        points: a.points.splice(0),
      });
      a.offset =
        strokes.current.find((s) => s.id === a.id)?.points.length || a.offset;
    }
  }
  useEffect(() => {
    const timer = setInterval(flush, 40);
    return () => clearInterval(timer);
  }, [p.view.run, d.round]);
  useFrame(() => {
    const c = canvas.current?.getContext("2d");
    if (c)
      paint(
        c,
        shape.current && d.phase === "drawing"
          ? [...strokes.current, shape.current.stroke]
          : strokes.current,
        p.seat === d.drawer ? Infinity : p.transport.now() - 120,
      );
  });
  function point(e: PointerEvent): [number, number] {
    const point = canvasPoint(canvas.current!, e, 1000, 1000);
    return [
      Math.round(Math.max(0, Math.min(1000, point.x))),
      Math.round(Math.max(0, Math.min(1000, point.y))),
    ];
  }
  function add(e: PointerEvent) {
    if (pointer.current !== e.pointerId) return;
    const preview = shape.current;
    if (preview) {
      preview.stroke.points = outlinePoints(
        preview.kind,
        preview.start,
        point(e),
      );
      return;
    }
    const a = active.current;
    if (!a) return;
    const s = strokes.current.find((s) => s.id === a.id);
    if (!s) return;
    const [x, y] = point(e),
      len = s.points.length;
    if (len && Math.hypot(x - s.points[len - 2], y - s.points[len - 1]) < 3)
      return;
    s.points.push(x, y);
    s.times.push(p.transport.now());
    a.points.push(x, y);
    if (a.points.length >= 120) flush();
  }
  function finish(e: PointerEvent, cancel = false) {
    if (pointer.current !== e.pointerId) return;
    if (!cancel) add(e);
    pointer.current = null;
    const preview = shape.current;
    shape.current = null;
    if (preview && !cancel && !p.disabled && d.phase === "drawing") {
      const s = preview.stroke;
      s.times = Array(s.points.length / 2).fill(p.transport.now());
      strokes.current.push(s);
      count((n) => n + 1);
      stream({ op: "start", id: s.id, color: s.color, size: s.size });
      stream({ op: "points", id: s.id, offset: 0, points: s.points });
      stream({ op: "end", id: s.id });
    }
    if (active.current) {
      flush();
      stream({ op: "end", id: active.current.id });
      active.current = null;
    }
  }
  const mine = d.drawer === p.seat;
  return (
    <section class="extra-stage drawing-stage" data-testid="draw-stage">
      <div class="stage-score">
        <span>
          第 {d.round + 1}/{d.total} 轮 · {nickname(p, d.drawer)}画
        </span>
        <b>{d.score} 分</b>
      </div>
      <div class="ink-trial">
        <b>
          {["草稿", "速写", "极简"][d.chapter]} ·{" "}
          {Math.max(lines, d.strokesUsed)}/{d.quota} 笔
        </b>
        {d.phase === "drawing" && !mine && !d.aid && !d.guesses.length ? (
          <>
            <button
              disabled={
                p.disabled || lines > d.quota || p.now + 5000 >= d.deadline
              }
              onClick={() => send("aid", { round: d.round, choice: "bet" })}
            >
              减 5 秒搏 +{3 + d.chapter}
            </button>
            <button
              disabled={p.disabled}
              onClick={() => send("aid", { round: d.round, choice: "hint" })}
            >
              放弃奖励看提示
            </button>
          </>
        ) : (
          <span>
            {d.phase === "reveal"
              ? "限笔奖励 +" + d.inkBonus
              : d.aid === "hint"
                ? "已用提示"
                : lines > d.quota
                  ? "继续画，仍有基础分"
                  : d.aid === "bet"
                    ? "冲刺成功额外 +" + (d.chapter + 3) + " 分"
                    : "限笔内猜中额外 +1 分"}
          </span>
        )}
      </div>
      {d.requested&&<div class="spectrum-request">
        <span style={{background:d.requested}}/>
        {d.phase==="reveal"?"点色奖励 +"+d.paletteBonus:"用这色画一笔，猜中 +"+(1+d.chapter)}
        {mine&&d.phase==="drawing"&&<button onClick={()=>{setColor(d.requested);chooseTool("pen")}}>蘸色</button>}
      </div>}
      {d.phase === "choosing" ? (
        <div class="word-choices">
          <div class="studio-sketch">
            <svg viewBox="0 0 316 110" aria-hidden="true">
              <rect width="316" height="110" fill="#95ddd8"/>
              <circle cx="78" cy="35" r="23" fill="#ffe69c"/>
              <path d="M0 69L62 47L122 83L183 37L312 85V110H0Z" fill="#468379"/>
              <path d="M0 83H316V110H0Z" fill="#2c95ad"/>
              <path d="M0 3H316" stroke="#ed7150" stroke-width="14"/>
              {Array.from({length:10},(_,i)=><path d="M0 0H32V8Q16 33 0 8Z" transform={"translate("+(i*32)+" 0)"} fill={i%2?"#fff2dc":"#df6345"}/>)}
              <g
                transform="translate(177 9) rotate(6 58 49)"
                stroke="#452952"
                stroke-width="3"
                stroke-linejoin="round"
              >
                <path d="M52 44L18 101M62 44L96 101" stroke-width="9" />
                <path d="M9 7H110V83H9Z" fill="#fff9dd" />
                <path d="M17 72L45 36L55 52L69 30L102 73Z" fill="#46b498" />
                <circle cx="34" cy="26" r="10" fill="#ffbc4d" />
                <path d="M106 68L120 14L132 18L113 70L105 78Z" fill="#f37559" />
              </g>
            </svg>
            <Critter
              avatar={p.room.profiles[d.drawer as 0 | 1]?.avatar}
              color={p.room.profiles[d.drawer as 0 | 1]?.color || "#FF6B6B"}
              mood={mine ? "joy" : "normal"}
              pose={mine ? "up" : "stand"}
              size={84}
              class="hop"
            />
          </div>
          <h2>{mine ? "选一个词，画给 TA 猜" : "TA 正在挑一个词…"}</h2>
          <p class="muted">
            {Math.max(0, Math.ceil((d.deadline - p.now) / 1000))} 秒后自动选词
          </p>
          {!mine&&!d.requested&&<div class="choice-spectrum"><b>给 TA 挑一个挑战色</b>
          <div>{palette.slice(1,7).map((c,i)=><button disabled={p.disabled} aria-label={"选色 "+(i+1)} style={{background:c}} onClick={()=>send("palette",{i:i+1,round:d.round})}/>)}</div></div>}
          {mine &&
            d.choices?.map((word: any, i: number) => (
              <button
                class="choice"
                disabled={p.disabled}
                onClick={() =>
                  void send("choose", { round: d.round, index: i })
                }
              >
                <svg viewBox="0 0 94 76" aria-hidden="true">
                  <ellipse cx="47" cy="68" rx="30" ry="5" fill="#41234228" />
                  <g
                    transform={"rotate(" + [-12, 4, 13][i] + " 47 40)"}
                    stroke="#412541"
                    stroke-width="2.4"
                    stroke-linejoin="round"
                  >
                    <path d="M13 12H81V61H13Z" fill="#fffce8" />
                    {!i ? (
                      <>
                        <circle cx="47" cy="36" r="17" fill="#ffcb45" />
                        <path
                          d="M37 36Q47 54 57 36M41 30V34M53 30V34"
                          fill="none"
                        />
                      </>
                    ) : i === 1 ? (
                      <>
                        <path d="M20 54L43 20 68 54Z" fill="#67c19f" />
                        <circle cx="65" cy="27" r="8" fill="#ff8744" />
                      </>
                    ) : (
                      <>
                        <path
                          d="M27 23L34 36 29 48Q44 64 64 46L59 33 69 19 50 27Z"
                          fill="#ff9978"
                        />
                        <path d="M37 38v4M54 38v4M43 45h6" fill="none" />
                      </>
                    )}
                    <path d="M32 5H61V16H32Z" fill="#fff3bf" stroke="none" />
                  </g>
                </svg>
                <strong>{word.w}</strong>
                <small>
                  <span class="stars">{"★".repeat(i + 1)}</span>{" "}
                  {["简单", "中等", "挑战"][i]} · {word.lvl} 分
                </small>
              </button>
            ))}
        </div>
      ) : (
        <>
          <div class="draw-prompt">
            <strong>
              {d.phase === "reveal"
                ? "答案：" + d.answer
                : mine
                  ? "请画：" + d.answer
                  : d.letters
                    ? d.letters +
                      " 个字" +
                      (d.category ? " · " + d.category : "")
                    : "看 TA 的画，猜一个词"}
            </strong>
            <span>
              {d.phase === "reveal"
                ? "+" + d.roundPoints + " 分"
                : Math.max(0, Math.ceil((d.deadline - p.now) / 1000)) + " 秒"}
            </span>
          </div>
          <div class="sketch-pad">
            <canvas
              ref={canvas}
              width={1000}
              height={1000}
              class="drawing-canvas"
              aria-label="双人画板"
              onPointerDown={(e) => {
                if (
                  !mine ||
                  p.disabled ||
                  d.phase !== "drawing" ||
                  loading ||
                  !e.isPrimary ||
                  e.button !== 0 ||
                  pointer.current !== null
                )
                  return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const id = randomId();
                const stroke: Stroke = {
                  id,
                  color,
                  size,
                  points: [],
                  times: [],
                  at: p.transport.now(),
                };
                pointer.current = e.pointerId;
                if (tool !== "pen") {
                  shape.current = { kind: tool, start: point(e), stroke };
                  add(e);
                  return;
                }
                strokes.current.push(stroke);
                count((n) => n + 1);
                active.current = { id, points: [], offset: 0 };
                stream({ op: "start", id, color, size });
                add(e);
              }}
              onPointerMove={(e) => add(e)}
              onPointerUp={(e) => finish(e)}
              onPointerCancel={(e) => finish(e, true)}
              onLostPointerCapture={(e) => finish(e, true)}
            />
          </div>
          {mine && d.phase === "drawing" && (
            <div class="draw-tools">
              <div class="ct-tools ct-brush" aria-label="画笔工具">
                {(
                  [
                    ["pen", "手绘"],
                    ["line", "直线"],
                    ["box", "方框"],
                    ["oval", "椭圆"],
                    ["star", "星星"],
                    ["heart", "爱心"],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    aria-pressed={tool === kind}
                    onClick={() => chooseTool(kind)}
                  >
                    <i class={"ct-" + kind} aria-hidden="true">
                      {kind === "heart" ? "♥" : kind === "star" ? "★" : ""}
                    </i>
                    {label}
                  </button>
                ))}
              </div>
              <div class="ink-palette">
                {palette.map((c) => (
                  <button
                    aria-label={c === "#FFFFFF" ? "橡皮" : "画笔颜色" + c}
                    aria-pressed={color === c}
                    style={{ background: c }}
                    onClick={() => {
                      setColor(c);
                      if (c === "#FFFFFF") {
                        setSize(22);
                        chooseTool("pen");
                      } else if (color === "#FFFFFF") setSize(10);
                    }}
                    class={color === c ? "active" : ""}
                  />
                ))}
              </div>
              <div class="game-actions">
                {[4, 10, 22].map((n, i) => (
                  <button
                    class={size === n ? "chip active" : "chip"}
                    onClick={() => setSize(n)}
                  >
                    {["细", "中", "粗"][i]}
                  </button>
                ))}
                <button
                  class="secondary small"
                  onClick={() => {
                    if (pointer.current === null)
                      void send("undo", { round: d.round });
                  }}
                >
                  撤销
                </button>
                <button
                  class="secondary small"
                  onClick={() => {
                    if (pointer.current === null) setClear(true);
                  }}
                >
                  清空
                </button>
              </div>
              {clear && (
                <div class="agreement">
                  <span>清空这张画布？</span>
                  <button
                    class="secondary"
                    onClick={() => {
                      if (pointer.current !== null) return;
                      setClear(false);
                      void send("clear", { round: d.round });
                    }}
                  >
                    确认清空
                  </button>
                  <button class="text-button" onClick={() => setClear(false)}>
                    保留
                  </button>
                </div>
              )}
            </div>
          )}
          {!mine && d.phase === "drawing" && (
            <form
              class="guess-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  guess.trim() &&
                  (await send("guess", { round: d.round, text: guess }))
                )
                  setGuess("");
              }}
            >
              <input
                aria-label="猜一个词"
                maxLength={30}
                value={guess}
                onInput={(e) => setGuess(e.currentTarget.value)}
                placeholder="我猜是…"
              />
              <button class="primary" disabled={p.disabled || !guess.trim()}>
                猜一猜
              </button>
            </form>
          )}
          <div class="guesses" aria-live="polite">
            {d.guesses.map((g: any) => (
              <p>
                {mine ? "TA 猜：" : ""}
                {g.text} {g.correct ? "✓ 猜中了！" : g.near ? "很接近了！" : ""}
              </p>
            ))}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
