import "./duet-aids.css";
import "./observatory.css";
import "./postcards42.css";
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
    [omit,plan]=useState(false),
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
  useEffect(()=>{plan(false);if(d.omit>=0){bet(false);if(answer===d.omit)setAnswer(null)}},[d.idx,d.omit,d.submitted[1-p.seat]]);
  const submitted = d.submitted[p.seat],
    show = d.answers && p.now >= d.revealAt;
  const reorder = (from: number, to: number) => {
    const next = [...answer];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setAnswer(next);
  };
  return (
    <section class="extra-stage know-stage dawn-flight" data-sky={d.tier} data-testid="know-stage">
      <SkyChart stars={d.stars} total={d.total} i={d.idx} />
      <span class="game-eyebrow">
        第 {d.idx + 1} / {d.total} 题 ·{" "}
        {d.mode === "blind"
          ? `同步盲答 ${Math.max(0, Math.ceil((d.deadline - p.now) / 1000))} 秒`
          : `主角是 ${nickname(p, d.hero)}`}
      </span>
      <div class="question-board">
        <svg viewBox="0 0 320 96" aria-hidden="true" class="know-dawn">
          <circle cx="226" cy="38" r="30" fill="#fff3be" />
          <path fill="#9d6485" d="M0 68L84 17 153 72 197 43 246 65 296 16 320 41V96H0Z"/>
          <path fill="#ffe9de" d="M53 36L84 17L115 42L83 30L78 34ZM268 44L296 16L320 41L299 31L291 38Z"/>
          <path fill="#483560" d="M0 55Q115 106 225 65L320 50V96H0Z"/>
          {Array.from({length:d.total},(_,i)=><g transform={"translate("+(70+216*i/d.total)+" "+(83+Math.sin(i)*6)+")"}><circle r={i===d.idx?5:3.5} fill={i<=d.idx?"#ffcd66":"#a685ad"} stroke="white"/></g>)}
          <g transform={"translate("+(70+216*d.idx/d.total)+" 36)"}>
          <path fill="#ffc759" stroke="#5a3347" stroke-width="2" d="M-9 17C-60 -33 57 -42 9 17Z"/>
          <path fill="#c94f45" d="M-5 17Q-30 -39 0 -25Q25 -25 5 17Z"/>
          <path stroke="#713339" fill="#965433" d="M-9 17L-7 27H7L9 17M-8 27H8L6 35H-6Z"/>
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
            {q.type==="choice"&& q.options.length>=3&&d.mode!=="blind"&&d.chart&&d.hero===p.seat&&!d.submitted.some(Boolean)&&<button type="button" class="omit-star" aria-pressed={omit} onClick={()=>plan(!omit)}>{omit?"点一项排除 · 本题不押星":"给 TA 排除一项 ×1"}</button>}
            <button
              type="button"
              class="star-switch"
              aria-pressed={submitted ? d.stake : star}
              disabled={!d.tokens || submitted || d.omit>=0 || omit}
              onClick={() => bet(!star)}
            >
              {d.omit>=0?"已排除一项 · ":(submitted ? d.stake : star)
                ? "★ 已押星"
                : "☆ 押星 · 余 " + d.tokens + " 次"}
              　满分 {d.tier} 星 · {d.omit>=0?"本题不能押星":"单押翻倍 / 双押五倍"}
            </button>
            {q.type === "choice" && (
              <div class="choice-grid">
                {q.options.map((option: string, i: number) => (
                  <button
                    type="button"
                    class={answer === i ? "choice selected" : "choice"}
                    aria-pressed={answer === i}
                    disabled={d.omit===i} style={d.omit===i?{opacity:0.38,textDecoration:"line-through"}:{}}
                    onClick={()=>omit?send("omit",{idx:d.idx,i}):setAnswer(i)}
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
                omit || answer === null ||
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
