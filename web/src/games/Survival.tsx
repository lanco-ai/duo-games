import "./duet-aids.css";
import { Critter } from "../art/ui";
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
      class="couple-new-stage survival-stage scenic-train"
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
        <div class="rail-panorama">
        <svg viewBox="0 0 320 126" aria-hidden="true">
          <defs>
            <linearGradient id="express-light" x2="0" y2="1">
              <stop stop-color={["#56b4de","#82c9e4","#fa874c","#a66296","#172857"][d.idx]}/>
              <stop offset="1" stop-color={d.idx===4?"#9568a1":"#ffedc0"}/>
            </linearGradient>
            <linearGradient id="brass-rail" x2="0" y2="1">
              <stop stop-color="#3c8284"/><stop offset="1" stop-color="#193b4b"/>
            </linearGradient>
          </defs>
          <rect width="320" height="126" fill="url(#express-light)"/>
          <circle cx={255-46*d.idx} cy={24+5*d.idx} r="16" fill="#fff2b1"/>
          {d.idx===4&&Array.from({length:26},(_,i)=><circle cx={(i*67)%320} cy={2+(i*31)%44} r="1" fill="#fff"/>)}
          <path d="M0 48L35 21L55 40L98 9L138 37L152 28L194 59L266 44L295 26L320 46V98H0Z" fill="#51788e"/>
          <path d="M66 32L98 9L127 29L104 22L97 26L91 21ZM276 38L295 26L311 39L293 33Z" fill="#fff6e0"/>
          <path d="M0 40Q41 30 83 52T160 49T250 38L320 58V88H0" fill="#4e8b76"/>
          <path d="M0 68H320V126H0Z" fill="#4897ae"/>
          <g class="express-speed">
            {[0,160,320].map(x=><g transform={"translate("+x+" 0)"}>
              <path d="M0 82Q39 45 93 65T160 82V90H0" fill="#286460"/>
              {[6,33,76,148].map((i,j)=><path d="M-10 0L-5 -10H-9L0 -33L9 -10H5L10 0Z" fill={j%2?"#236060":"#2b7258"} transform={"translate("+i+" "+(70+5*(j%2))+")"}/>)}
              <path d="M7 109h36m26 6h30m12-8h46" stroke="#b8e4d8" stroke-width="2"/>
            </g>)}
          </g>
          {[0,64,128,192,256].map(x=><g transform={"translate("+x+" 0)"}>
            <path d="M0 94H64V126H56V121A24 19 0 0 0 8 121V126H0Z" fill="#83453a"/>
            <path d="M4 126V120A28 22 0 0 1 60 120V126" stroke="#d59466" stroke-width="5" fill="none"/>
          </g>)}
          <path d="M0 95H320" stroke="#daa573" stroke-width="6"/>
          <path d="M0 92H320" stroke="#403942" stroke-width="5"/>
          <path d="M0 92H320" stroke="#c38c57" stroke-dasharray="5 4" stroke-width="3"/>
          <g stroke="#492f2b" stroke-width="2" stroke-linejoin="round">
            <path d="M0 81H301" stroke-width="6"/>
            {[9,92].map(x=><g transform={"translate("+x+" 0)"}>
              <rect y="35" width="77" height="45" rx="6" fill="#c84a37"/>
              <rect x="-3" y="31" width="83" height="8" rx="4" fill="url(#brass-rail)"/>
              <rect x="7" y="42" width="63" height="27" rx="5" fill="#fddc8b"/>
              <path d="M2 73H75" stroke="#ffcc72" stroke-width="3"/>
            </g>)}
            <path fill="#d24f31" d="M177 82V32H225V55H292V82Z"/>
            <path fill="#f5d586" d="M185 40H216V61H185Z"/>
            <rect x="171" y="27" width="61" height="9" rx="4" fill="#2f555a"/>
            <path fill="#294651" d="M258 55V36L252 28H285L279 36V55Z"/>
            <path d="M252 29H285M257 39H280" stroke="#f8b554" stroke-width="4"/>
            <rect x="220" y="48" width="77" height="31" rx="10" fill="url(#brass-rail)"/>
            {[229,253,279].map(x=><path d={"M"+x+" 49v29"} stroke="#ffbe57" stroke-width="5"/>)}
            <path d="M291 73H304L317 88H289Z" fill="#ba4737"/>
            <circle cx="295" cy="57" r="8" fill="#fdea9b"/>
            {[23,72,106,155,191,225,255,281].map((x,i)=><g transform={"translate("+x+" "+(i<4?82:78)+")"}>
              <circle r={i<4?8:12} fill="#233645"/><circle r={i<4?4:8} fill="#db5641" stroke="#fec376"/>
              <path d="M0 -5V5M-5 0H5" stroke="#5a3131"/>
            </g>)}
            <path d="M191 78L225 82H280" fill="none" stroke="#f8db9d" stroke-width="4"/>
          </g>
          <g fill="#fff6e7" opacity=".93">{[0,1,2,3,4].map(i=><ellipse cx={270-i*13} cy={20-i*2} rx={4+2*i} ry={5+i} />)}</g>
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
        </div>
        <h2 class={"express-quote from-" + d.asker}>{d.prompt}</h2>
      </div>
      {d.phase==="rate"&&asker&&d.retry&&<button class="ticket-replay" disabled={p.disabled||d.fuel<2} onClick={()=>act("retry")}>补票 · 换题重试 25 秒（能量 −2）</button>}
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
