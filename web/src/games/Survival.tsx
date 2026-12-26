import "./duet-aids.css";
import { Critter } from "../art/ui";
import "./survival-journey.css";
import { useEffect, useState } from "preact/hooks";
import { useGame, type GameProps } from "./common";
export default function Survival(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [draft, setDraft] = useState(""),
    [review, setReview] = useState(-1);
  // A new question or phase starts with an empty box, whoever moved on.
  useEffect(() => {
    setDraft("");
    setReview(-1);
  }, [d.idx, d.phase]);
  const asker = p.seat === d.asker,
    act = (cmd: string, extra: any = {}) => send(cmd, { idx: d.idx, ...extra });
  return (
    <section
      class="couple-new-stage survival-stage"
      data-testid="survival-stage"
    >
      <header class="couple-bar">
        <b>
          {d.chapterName} {d.idx + 1}/5
        </b>
        <b>
          {"❤️".repeat(d.lives)} {d.points}分
        </b>
        <span>{Math.max(0, Math.ceil((d.deadline - p.now) / 1000))}s</span>
      </header>
      <div class={"express-cabin " + (d.stance === 2 ? "express-fast" : "")}>
        <svg viewBox="0 0 320 132" aria-hidden="true">
          <defs>
            <linearGradient id="express-light" x2="0" y2="1">
              <stop
                stop-color={
                  ["#67cae4", "#53b4df", "#ffa670", "#ae759c", "#213162"][d.idx]
                }
              />
              <stop
                offset="1"
                stop-color={d.idx === 4 ? "#dd9acc" : "#fff1bd"}
              />
            </linearGradient>
          </defs>
          <rect width="320" height="132" fill="#31565b" />
          <rect
            x="8"
            y="7"
            width="304"
            height="100"
            rx="19"
            fill="url(#express-light)"
            stroke="#163742"
            stroke-width="5"
          />
          <circle
            cx={258 - 45 * d.idx}
            cy={35 + 5 * d.idx}
            r="20"
            fill="#ffefb8"
          />
          <path
            d="M9 68L45 37L73 54L115 26L188 69L257 44L305 68V95H9"
            fill="#57849c"
          />
          <path d="M95 40L115 26L151 48L121 38L116 42L111 36Z" fill="#f7f1e3" />
          <path d="M9 65H311V100H9Z" fill="#51a7b3" />
          <path
            d="M9 80H311M129 73h37m10 10h52m38-12h16"
            stroke="#c1ede1"
            stroke-width="2"
          />
          <g class="express-speed">
            {[0, 160, 320].map((x) => (
              <g transform={"translate(" + x + " 0)"}>
                <path d="M0 92Q35 65 100 81T160 92V108H0" fill="#2e7369" />
                {[21, 38, 91, 142].map((i, j) => (
                  <path
                    d="M-12 0L0 -36L12 0Z"
                    fill={j % 2 ? "#3b8775" : "#225b54"}
                    transform={
                      "translate(" + i + " " + (90 + 7 * (j % 2)) + ")"
                    }
                  />
                ))}
              </g>
            ))}
          </g>
          <path
            d="M8 99H312M81 8V99M239 8V99"
            stroke="#173b46"
            stroke-width="6"
          />
          {[0, 320].map((x) => (
            <g
              transform={"translate(" + x + " 0) scale(" + (x ? -1 : 1) + " 1)"}
            >
              <path d="M0 0H61Q54 21 27 53L43 106H0" fill="#b34539" />
              <path
                d="M13 0Q13 31 25 51Q18 65 22 99M39 0L25 51L31 99"
                fill="none"
                stroke="#e27055"
                stroke-width="5"
              />
              <path d="M10 52L33 48" stroke="#ffd478" stroke-width="6" />
              <rect
                y="83"
                width="86"
                height="52"
                rx="15"
                fill="#bd6048"
                stroke="#693e39"
                stroke-width="3"
              />
              <path d="M0 122H81" stroke="#e6a466" stroke-width="4" />
            </g>
          ))}
          <path
            d="M65 124L92 109H228L255 124V132H65Z"
            fill="#f1b467"
            stroke="#6a4130"
            stroke-width="3"
          />
          <path d="M125 120L144 113H191L172 121Z" fill="#fff8e0" />
          <path d="M144 113L159 119L191 113" fill="none" stroke="#de9479" />
        </svg>
        {[0, 1].map((i) => (
          <span class={"express-rider express-rider-" + i}>
            <Critter
              avatar={p.room.profiles[i as 0 | 1]?.avatar}
              size={64}
              color={
                p.room.profiles[i as 0 | 1]?.color ||
                (i ? "#4D9DFF" : "#FF6B6B")
              }
              mood={
                d.phase === "choose"
                  ? d.asker === i
                    ? "wow"
                    : "normal"
                  : d.history[d.idx]?.points < 0
                    ? "wow"
                    : "joy"
              }
              shadow={false}
            />
          </span>
        ))}
        <h2 class={"express-quote from-" + d.asker}>{d.prompt}</h2>
      </div>
      <div class="ct-rounds" aria-label="已揭晓的回合">
        {Array.from({ length: 5 }, (_, i) => {
          const h = d.history[i];
          return (
            <button
              aria-label={"回顾第 " + (i + 1) + " 题"}
              disabled={!h}
              class={
                h
                  ? h.points > 0
                    ? "match"
                    : h.points < 0
                      ? "miss"
                      : "neutral"
                  : i === d.idx
                    ? "current"
                    : ""
              }
              aria-pressed={review === i}
              onClick={() => setReview(review === i ? -1 : i)}
            >
              {h ? (h.points > 0 ? "+" : "") + h.points : i + 1}
            </button>
          );
        })}
      </div>
      {d.history[review] && (
        <div class="ct-compare" aria-live="polite">
          <b>{d.history[review].prompt}</b>
          <p>想听　{d.history[review].wanted}</p>
          <p>回答　{d.history[review].answer}</p>
        </div>
      )}
      <p>
        {d.scene} · {asker ? "选最想听到的一句" : "猜猜 TA 心里最想听到什么"}
      </p>
      <div class="gear-tray">
        <span aria-label="当前能量" class="express-charge">
          {[1, 2, 3, 4].map((v) => (
            <i class={v <= d.fuel ? "lit" : ""} />
          ))}
        </span>
        <b>能量 {d.fuel}/4</b>
        {d.stance === 1 ? (
          "护盾已开 · 挡一次扣心"
        ) : d.stance === 2 ? (
          "冲刺中 · 禁用提示"
        ) : d.phase === "choose" && !asker && d.own === null ? (
          <>
            <button
              disabled={p.disabled || d.fuel < d.cost}
              onClick={() => act("gear", { gear: 1 })}
            >
              护盾 −{d.cost}
            </button>
            <button
              disabled={p.disabled || d.highlight !== null}
              onClick={() => act("gear", { gear: 2 })}
            >
              无提示冲刺 +{d.idx === 4 ? 15 : 5}分
            </button>
          </>
        ) : d.phase === "choose" ? (
          "猜的人可选护盾或冲刺"
        ) : (
          "已抵达第 " + (d.idx + 1) + " 站"
        )}
      </div>
      <div class="express-tickets">
        <div class="answer-options">
          {d.phase === "choose" &&
            d.options.map((option: string, i: number) => (
              <button
                style={{ gridRow: i + 1 }}
                class={d.highlight === i ? "hinted" : ""}
                aria-pressed={d.own === option}
                disabled={p.disabled || d.own !== null}
                onClick={() => void act("submit", { choice: i })}
              >
                <span aria-hidden="true">{String.fromCharCode(65 + i)}</span>
                {option}
              </button>
            ))}
        </div>
        {d.phase === "choose" && (
          <div class="survival-objects">
            {d.objects.map((item: any, i: number) => (
              <button
                disabled={
                  !asker ||
                  d.stance === 2 ||
                  d.highlight !== null ||
                  !d.hints ||
                  p.disabled
                }
                style={{ gridRow: i + 1 }}
                class={d.highlight === i ? "chosen" : ""}
                onClick={() => void act("hint", { item: i })}
                aria-label={"用" + item.name + "暗示第 " + (i + 1) + " 个选项"}
              >
                {item.icon}
                <small>
                  {d.highlight === i ? "已提示" : asker ? "暗示" : item.name}
                </small>
              </button>
            ))}
          </div>
        )}
      </div>
      {d.phase === "choose" && (
        <>
          {d.own === null && (
            <div class="ct-write">
              <label>
                <input
                  placeholder="自己写一句"
                  aria-label="自己写一句"
                  maxLength={asker ? 20 : 30}
                  value={draft}
                  onInput={(e) => setDraft(e.currentTarget.value)}
                  disabled={p.disabled || d.own !== null}
                />
              </label>
              <button
                disabled={!draft.trim() || d.own !== null || p.disabled}
                onClick={() => void act("submit", { text: draft })}
              >
                秘密锁定
              </button>
            </div>
          )}
          {d.own === null && (
            <div class="ct-tools" aria-label="开头灵感">
              {(asker
                ? ["我希望", "陪我一起", "可以先"]
                : ["我会", "我们一起", "我想先"]
              ).map((t) => (
                <button
                  disabled={!!draft || p.disabled}
                  onClick={() => setDraft(t)}
                >
                  {t}…
                </button>
              ))}
            </div>
          )}
          {d.own !== null && <p>已锁定，等 TA 一起揭晓</p>}
          <p>
            {d.stance === 2
              ? "冲刺成功补充一格能量，失误扣一格"
              : d.highlight !== null
                ? `暗示：${d.objects[d.highlight]?.icon} 那个选项`
                : `提问者点票根暗示同一行的回答，余 ${d.hints} 次`}
          </p>
        </>
      )}
      {d.answers && (
        <div class="answer-pair">
          <p>
            {asker ? "其实我想听" : "TA 其实想听"}：
            {d.answers[d.asker] || "未选择"}
          </p>
          <p>
            {asker ? "TA 的回答" : "你的回答"}：
            {d.answers[1 - d.asker] || "未作答"}
          </p>
        </div>
      )}
      {d.phase === "rate" &&
        (asker ? (
          <div class="button-row">
            {[
              [1, "😍 加分"],
              [0, "😐 不扣"],
              [-1, "😤 一颗心"],
            ].map(([value, label]) => (
              <button
                disabled={p.disabled}
                onClick={() => void act("rate", { value })}
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <p>请 TA 告诉你这句话的心动程度</p>
        ))}
      <p aria-live="polite">{d.feedback}</p>
      {d.phase === "reveal" && (
        <button
          class="primary"
          onClick={() => {
            setDraft("");
            void act("next");
          }}
        >
          下一题
        </button>
      )}
      {d.phase === "revive" &&
        (!asker ? (
          <>
            <label>
              撒娇复活：写一句想对 TA 说的话
              <input
                value={draft}
                maxLength={60}
                onInput={(e) => setDraft(e.currentTarget.value)}
                aria-label="撒娇留言"
              />
            </label>
            <button
              disabled={!draft.trim() || !!d.appeal}
              onClick={() => void act("appeal", { text: draft })}
            >
              请求再给一次机会
            </button>
          </>
        ) : d.appeal ? (
          <>
            <p>{d.appeal}</p>
            <button onClick={() => void act("revive", { accept: true })}>
              好啦，再给一次机会
            </button>
            <button onClick={() => void act("revive", { accept: false })}>
              留到下次
            </button>
          </>
        ) : (
          <p>等 TA 写一句撒娇留言吧</p>
        ))}
    </section>
  );
}
