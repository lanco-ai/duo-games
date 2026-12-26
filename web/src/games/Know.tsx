import "./duet-aids.css";
import "./observatory.css";
import { SkyChart } from "./Evening";
import { useEffect, useRef, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { Critter } from "../art/ui";
function answerText(q: any, a: any) {
  if (q.type === "choice") return q.options[a];
  if (q.type === "rank") return a.map((i: number) => q.options[i]).join(" → ");
  return String(a);
}
export default function Know(p: GameProps) {
  const d = p.view.data,
    q = d.question,
    send = useGame(p),
    [answer, setAnswer] = useState<any>(null),
    [star, bet] = useState(false),
    [busy, setBusy] = useState(false),
    drag = useRef<number | null>(null);
  useEffect(() => {
    setAnswer(
      d.own ??
        // No ready-made answer: two untouched sliders or rankings used to
        // match each other and score free points.
        (q.type === "slider"
          ? null
          : q.type === "rank"
            ? [0, 1, 2, 3].map((_, i) => (i + 1 + p.seat * 2) % 4)
            : q.type === "text"
              ? ""
              : null),
    );
    bet(false);
    setBusy(false);
  }, [d.idx]);
  const submitted = d.submitted[p.seat],
    show = d.answers && p.now >= d.revealAt;
  const reorder = (from: number, to: number) => {
    const next = [...answer];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setAnswer(next);
  };
  return (
    <section class="extra-stage know-stage" data-testid="know-stage">
      <SkyChart stars={d.stars} total={d.total} i={d.idx} />
      <span class="game-eyebrow">
        第 {d.idx + 1} / {d.total} 题 ·{" "}
        {d.mode === "blind"
          ? `同步盲答 ${Math.max(0, Math.ceil((d.deadline - p.now) / 1000))} 秒`
          : `主角是 ${nickname(p, d.hero)}`}
      </span>
      <div class="question-board">
        <svg viewBox="0 0 320 96" aria-hidden="true" class="know-dawn">
          <circle cx="230" cy="32" r="26" fill="#fff1ab" />
          <circle cx="240" cy="23" r="23" fill="#5a4f97" />
          <path
            d="M0 74L105 17 162 70 188 53 212 65 267 39 320 72V96H0"
            fill="#574c9c"
          />
          <path d="M0 96L0 50 109 82 163 63 205 88 320 47V96" fill="#302f67" />
          <path d="M0 90Q132 110 183 89T320 84V96H0" fill="#161d45" />
          <g
            transform="translate(101 62)"
            stroke="#181c3d"
            stroke-width="3"
            stroke-linejoin="round"
          >
            <path d="M-20 31L0 0 17 31M0 0V33" fill="none" />
            <g transform="rotate(-24)">
              <path fill="#eda16d" d="M-23 -5H-8V-12H52V12H-8V5H-23Z" />
              <rect x="46" y="-15" width="11" height="30" fill="#7bc5e4" />
              <path d="M0-12V12M30-12V12" />
            </g>
          </g>
        </svg>
        <Critter
          avatar={p.room.profiles[d.hero as 0 | 1]?.avatar}
          color={p.room.profiles[d.hero as 0 | 1]?.color || "#FF6B6B"}
          mood={show ? "wow" : "joy"}
          size={64}
          class="question-hero"
        />
        <h2>{q.text.replaceAll("{name}", nickname(p, d.hero))}</h2>
      </div>
      <p class="muted">
        {d.mode === "blind"
          ? "两人独立选择，时间到后一起揭晓。"
          : p.seat === d.hero
            ? "答你自己的情况，让 TA 更懂你。"
            : "猜猜 TA 会怎么回答。"}
      </p>
      {show ? (
        <>
          <div class="answer-pair">
            {[0, 1].map((seat) => (
              <article>
                <small>
                  {nickname(p, seat)}
                  {seat === d.hero ? "的答案" : "的猜测"}
                </small>
                <strong>
                  {d.answers[seat] === null
                    ? "未作答"
                    : answerText(q, d.answers[seat])}
                </strong>
              </article>
            ))}
          </div>
          {d.answers.every((a: unknown) => a !== null) &&
            q.type === "slider" && (
              <div class="ct-compare">
                <b>相差 {Math.abs(d.answers[0] - d.answers[1])} 格</b>
                <div>
                  {d.answers.map((a: number, i: number) => (
                    <i style={{ left: a + "%", top: i ? 8 : -8 }} />
                  ))}
                </div>
                <small>相差 15 格内得满分，30 格内得 5 分</small>
              </div>
            )}
          {d.answers.every((a: unknown) => a !== null) && q.type === "rank" && (
            <div class="ct-bands">
              {d.answers[p.seat].map((a: number, i: number) => (
                <b class={a === d.answers[1 - p.seat][i] ? "match" : ""}>
                  第 {i + 1} 名 {a === d.answers[1 - p.seat][i] ? "✓" : "—"}
                </b>
              ))}
            </div>
          )}
          {d.phase === "grade" ? (
            p.seat === d.hero ? (
              <div class="game-actions">
                <p>你是主角，TA 猜得怎么样？</p>
                {[
                  [10, "猜对了"],
                  [5, "差不多"],
                  [0, "还不对"],
                ].map(([score, label]) => (
                  <button
                    class="secondary"
                    onClick={() => void send("grade", { idx: d.idx, score })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <p>等 TA 来判定这道题…</p>
            )
          ) : d.phase === "revealed" ? (
            <>
              <b>
                {d.bets?.filter(Boolean).length} 人押星 · 星图{" "}
                {d.lastGain > 0 ? "+" : ""}
                {d.lastGain}
              </b>
              <p class="round-score">
                这一题 +{d.history.at(-1)?.score || 0} 分 ·{" "}
                {(d.history.at(-1)?.score || 0) === 10
                  ? "这次想到一起了"
                  : "聊聊为什么选这个？"}
              </p>
              <button
                class="primary"
                onClick={() => void send("next", { idx: d.idx })}
              >
                {d.idx + 1 === d.total ? "看看默契指数" : "下一题 →"}
              </button>
            </>
          ) : (
            <p>一起揭晓…</p>
          )}
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            await send("submit", { idx: d.idx, answer, star });
            setBusy(false);
          }}
        >
          <fieldset disabled={p.disabled || submitted || busy}>
            <button
              type="button"
              class="star-switch"
              aria-pressed={submitted ? d.stake : star}
              disabled={!d.tokens || submitted}
              onClick={() => bet(!star)}
            >
              {(submitted ? d.stake : star)
                ? "★ 已押星"
                : "☆ 押星 · 余 " + d.tokens + " 次"}
              　满分 {d.tier} 星 · 单押翻倍 / 双押五倍
            </button>
            {q.type === "choice" && (
              <div class="choice-grid">
                {q.options.map((option: string, i: number) => (
                  <button
                    type="button"
                    class={answer === i ? "choice selected" : "choice"}
                    aria-pressed={answer === i}
                    onClick={() => setAnswer(i)}
                  >
                    <svg aria-hidden="true" viewBox="0 0 60 52">
                      <g
                        transform={
                          "rotate(" + [22, -27, -14, 18][i] + " 30 26)"
                        }
                      >
                        <circle
                          cx="30"
                          cy="26"
                          r="19"
                          fill={["#ff986b", "#83d0f8", "#df90e9", "#88ddb1"][i]}
                        />
                        <path
                          d="M12 18Q30 12 48 19L49 28Q28 21 11 29Z"
                          fill="#fff6"
                        />
                        <path
                          d="M12 23C-18 32 85 37 48 23"
                          stroke="#fff3b7"
                          stroke-width="3"
                          fill="none"
                        />
                      </g>
                    </svg>
                    <span>
                      {String.fromCharCode(65 + i)} · {option}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {q.type === "slider" && (
              <>
                <label class="range-answer">
                  <strong>{answer ?? "拖一下"}</strong>
                  <input
                    type="range"
                    aria-label="你的评分"
                    min="0"
                    max="100"
                    value={answer ?? 50}
                    onInput={(e) => setAnswer(Number(e.currentTarget.value))}
                  />
                  <span>
                    完全不 <i /> 非常
                  </span>
                </label>
                <div class="ct-tools">
                  {[0, 25, 50, 75, 100].map((n) => (
                    <button
                      type="button"
                      aria-pressed={answer === n}
                      onClick={() => setAnswer(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </>
            )}
            {q.type === "rank" && Array.isArray(answer) && (
              <div class="ranking">
                {answer.map((option: number, i: number) => (
                  <div
                    draggable
                    data-rank-pos={i}
                    onPointerDown={(e) => {
                      if (
                        e.pointerType === "touch" &&
                        e.isPrimary &&
                        !submitted &&
                        !busy &&
                        !p.disabled &&
                        e.target === e.currentTarget
                      ) {
                        drag.current = i;
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }
                    }}
                    onPointerCancel={() => (drag.current = null)}
                    onPointerUp={(e) => {
                      if (e.pointerType !== "touch" || drag.current === null)
                        return;
                      const dest = document
                        .elementFromPoint(e.clientX, e.clientY)
                        ?.closest("[data-rank-pos]")
                        ?.getAttribute("data-rank-pos");
                      if (dest != null && !submitted && !p.disabled && !busy)
                        reorder(drag.current, +dest);
                      drag.current = null;
                    }}
                    onDragEnd={() => (drag.current = null)}
                    onDragStart={() => (drag.current = i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (drag.current !== null) reorder(drag.current, i);
                      drag.current = null;
                    }}
                  >
                    <button
                      type="button"
                      class="ct-rank"
                      aria-label={"移到第一名 " + q.options[option]}
                      disabled={i === 0}
                      onClick={() => reorder(i, 0)}
                    >
                      {i + 1}. {q.options[option]}
                      {i > 0 ? " ↑顶" : ""}
                    </button>
                    <button
                      type="button"
                      aria-label={"上移" + q.options[option]}
                      disabled={i === 0}
                      onClick={() => reorder(i, i - 1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={"下移" + q.options[option]}
                      disabled={i === 3}
                      onClick={() => reorder(i, i + 1)}
                    >
                      ↓
                    </button>
                  </div>
                ))}
              </div>
            )}
            {q.type === "text" && (
              <textarea
                aria-label="你的答案"
                maxLength={120}
                rows={3}
                value={answer || ""}
                onInput={(e) =>
                  setAnswer(
                    e.currentTarget.value.replace(/[\u0000-\u001f]/g, " "),
                  )
                }
                placeholder="写下心里的答案…"
              />
            )}
            <button
              class="primary wide"
              disabled={
                answer === null ||
                (typeof answer === "string" && !answer.trim())
              }
            >
              {submitted ? "已提交，等 TA 一起揭晓" : "锁定我的答案 ❤"}
            </button>
          </fieldset>
          {d.submitted[1 - p.seat] && <p role="status">TA 已作答</p>}
          {d.revealAt > p.now && <p>答案已锁定，马上一起翻开…</p>}
        </form>
      )}
    </section>
  );
}
