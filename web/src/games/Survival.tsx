import { PairLine } from "./PairLine";
import "./duet-aids.css";
import {Firecamp} from "./Bond57";
import "./survival-journey.css";
import "./postcards42.css";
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
  }, [d.idx, d.revision, d.phase]);
  const asker = p.seat === d.asker,
    act = (cmd: string, extra: any = {}) => send(cmd, { idx: d.idx, revision: d.revision, ...extra });
  return (
    <section
      class="couple-new-stage paper-table survival-stage scenic-train trail-camp"
      data-testid="survival-stage"
    >
      <PairLine game={p} role={i => d.phase === "choose" && !d.picked.every(Boolean)
        ? (d.picked[i] ? "已装好物资" : "挑物资")
        : (i === d.asker ? "提问" : "回答")} />
      <header class="couple-bar">
        <b>
          {d.chapterName} {d.idx + 1}/5
        </b>
        <b>
          <span class="camp-lives" aria-label={d.lives + " 颗心"}>{"♥".repeat(d.lives)}</span> {d.points} 分
        </b>
        <span>{Math.max(0, Math.ceil((d.deadline - p.now) / 1000))}s</span>
      </header>
      <Firecamp d={d} seat={p.seat} send={act} off={!!p.disabled}/>
      {d.phase==="rate"&&asker&&d.retry&&<button class="ticket-replay" disabled={p.disabled||d.fuel<2} onClick={()=>act("retry")}>补票 · 换题重试 25 秒（能量 −2）</button>}
      {(d.phase!=="choose"||d.picked.every(Boolean))&&<>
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
              <span>{h ? (h.points > 0 ? "+" : "") + h.points : i + 1}</span>
              <small>{["松林","云湖","晚霞","星港","月湾"][i]}</small>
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
      {d.phase === "rate" && d.submitted.every(Boolean) &&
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
          {d.idx === 4 ? "查看求生指数" : "下一题"}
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
    </>}</section>
  );
}
