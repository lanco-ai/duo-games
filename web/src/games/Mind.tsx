import "./duet-aids.css";
import "./observatory.css";
import "./postcards42.css";
import { Orbit } from "./Evening";
import { useEffect, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { wordIssue } from "./ClassicTools";
import { Critter } from "../art/ui";
export default function Mind(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [word, setWord] = useState(""),
    [ideas, save] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setWord("");
    save([]);
    setBusy(false);
  }, [d.round]);
  const issue = wordIssue(word, d.history);
  const axes = [
    ["地点", "食物", "动物"],
    ["颜色", "动作", "天气"],
    ["共同回忆", "一种心情", "未来约定"],
  ][d.round < 3 ? 0 : d.round < 6 ? 1 : 2];
  const lenses=[["小时候","现在","未来"],["温暖","清凉","热烈"],["家里","城市","远方"]][d.round<3?0:d.round<6?1:2];
  const revealed = d.answers && p.now >= d.revealAt,
    seats = [p.seat, 1 - p.seat],
    last = d.history.at(-1) as string[] | undefined,
    thought = (seat: number) =>
      revealed
        ? d.answers[seat]
        : d.revealAt > 0
          ? "♡"
          : d.submitted[seat]
            ? seat === p.seat && d.own
              ? d.own
              : "✓ 写好了"
            : last
              ? "想想…"
              : "…";
  return (
    <section class="extra-stage mind-stage sea-link" data-testid="mind-stage">
      <div class="mind-space">
        <Orbit round={d.round} count={10} />
        {d.round === 10 ? (
          "抵达终点"
        ) : d.axis >= 0 ? (
          <><span>从「{axes[d.axis]}」出发 · {d.lens>=0?lenses[d.lens]:d.submitted.some(Boolean)?"自由联想":p.seat===d.round%2?"TA 可加一个角度":"你可加一个角度"}</span>
          {d.lens<0&&p.seat!==d.round%2&&!d.submitted.some(Boolean)&&<div class="beam-routes lens-choose">{lenses.map((t,i)=><button disabled={p.disabled} onClick={()=>send("lens",{round:d.round,i})}>{t}</button>)}</div>}</>
        ) : d.submitted.some(Boolean) ? (
          "自由联想"
        ) : d.round % 2 === p.seat ? (
          <>
            <small>你领航 · 可以选一个方向一起想</small>
            <div class="beam-routes">
              {axes.map((t, i) => (
                <button
                  disabled={p.disabled}
                  onClick={() => send("axis", { round: d.round, i })}
                >
                  <i aria-hidden="true" /> {t}
                </button>
              ))}
            </div>
          </>
        ) : (
          "TA 领航，可等方向或直接写词"
        )}
      </div>
      <h2 class="ribbon round-ribbon">第 {Math.min(d.round + 1, 10)} 轮</h2>
      {d.topic && d.topic !== "自由联想" && (
        <p class="muted">
          本局主题：{d.topic} · 围绕这个主题联想，再寻找共同的词
        </p>
      )}
      <div class="mind-duo">
        <svg
          class="thought-bridge"
          viewBox="0 0 340 175"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect width="340" height="175" fill="#12697f"/>
          <path d="M0 26Q36 5 89 19T200 18T340 11V0H0Z" fill="#74e5c6"/>
          {Array.from({length:22},(_,j)=><circle cx={j*84%337} cy={25+j*47%140} r={j%5+2} fill="none" stroke="#afffe2" opacity=".4"/>)}
          <path d="M0 158Q70 116 162 151T340 106V175H0Z" fill="#163854"/>
          {[0,1].map(i=><path d="M5 160L18 129V73M18 127L30 107V94M18 117L3 98" transform={i?"translate(340 0) scale(-1 1)":""} fill="none" stroke="#f38c65" stroke-width="6" stroke-linecap="round"/>)}
          <path
            d="M-10 170 Q170 -17 350 170"
            fill="none"
            stroke="#fff7cf"
            stroke-width="2"
            stroke-dasharray="5 6"
          />
          <path d="M0 88Q75 162 143 130T340 116V175H0" fill="#23566c" />
          <path d="M0 128Q151 200 340 121V175H0" fill="#123146" />
          {[0, 1].map((i) => (
            <g transform={"translate(" + (i ? 257 : 81) + " 123)"}>
              <ellipse
                cy="7"
                rx="58"
                ry="19"
                fill={i ? "#a588ff" : "#b14798"}
              />
              <ellipse
                rx="65"
                ry="15"
                fill={i ? "#8cdffe" : "#ffc786"}
                stroke="#462854"
                stroke-width="3"
              />
              {[-36, -12, 12, 36].map((x) => (
                <circle
                  cx={x}
                  cy="6"
                  r="4"
                  fill={d.submitted[seats[i]] ? "#2cb587" : "#fffbe1"}
                />
              ))}
            </g>
          ))}
          <path
            d="M170 101 C116 65 155 39 170 62 C185 39 224 65 170 101"
            fill={d.submitted.every(Boolean) ? "#ff6689" : "#655487"}
            stroke="#fff4ce"
            stroke-width="3"
          />
        </svg>
        {seats.map((seat, i) => {
          const prof = p.room.profiles[seat as 0 | 1];
          return (
            <div class={"mind-head" + (i ? " right" : "")}>
              <span
                class={
                  "thought" +
                  (revealed ? " shown" : d.submitted[seat] ? " done" : "")
                }
              >
                {seat === p.seat &&
                !d.submitted[seat] &&
                !d.revealAt &&
                word.trim()
                  ? word
                  : thought(seat)}
              </span>
              <Critter
                avatar={prof?.avatar}
                color={prof?.color || "#FF6B6B"}
                mood={revealed ? "wow" : d.submitted[seat] ? "joy" : "normal"}
                size={78}
                class={d.submitted[seat] ? "" : "hop" + (i ? " late" : "")}
              />
              <span class="name-tag" style={{ "--player": prof?.color }}>
                {seat === p.seat ? "你" : nickname(p, seat)}
              </span>
            </div>
          );
        })}
      </div>
      <div class="word-chain">
        {d.history.length > 1 && (
          <details class="ct-fold">
            <summary>之前的 {d.history.length - 1} 轮</summary>
            {d.history.slice(0, -1).map((pair: string[], i: number) => (
              <div class="word-pair" key={i}>
                <span>{pair[p.seat]}</span>
                <i>♡</i>
                <span>{pair[1 - p.seat]}</span>
              </div>
            ))}
          </details>
        )}
        {d.history.slice(-1).map((pair: string[], i: number) => (
          <div class="word-pair" key={i}>
            <span>{pair[p.seat]}</span>
            <i>♡</i>
            <span>{pair[1 - p.seat]}</span>
          </div>
        ))}
      </div>
      {d.revealAt > 0 && (
        <div class="word-pair revealing">
          <span>{revealed ? d.answers[0] : "♡"}</span>
          <i>⋯</i>
          <span>{revealed ? d.answers[1] : "♡"}</span>
        </div>
      )}
      {d.deadline > 0 && (
        <p class="muted">
          还有 {Math.max(0, Math.ceil((d.deadline - p.now) / 1000))} 秒
        </p>
      )}
      {d.round < 10 && (
        <form
          class="mind-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (issue || busy || p.disabled || d.submitted[p.seat]) return;
            setBusy(true);
            await send("submit", { round: d.round, word });
            setBusy(false);
          }}
        >
          {d.submitted[1 - p.seat] &&
            !d.submitted[p.seat] &&
            (d.clue ? (
              <b>探测结果 · TA 写了 {d.clue} 个字</b>
            ) : (
              <button
                class="beam-probe"
                type="button"
                disabled={p.disabled || !d.beacons[p.seat]}
                onClick={() => send("beam", { round: d.round })}
              >
                探测字数 · 余 {d.beacons[p.seat]} 次
              </button>
            ))}
          <label>
            你的联想词
            <input
              aria-label="你的联想词"
              value={word}
              onInput={(e) => setWord(e.currentTarget.value)}
              maxLength={16}
              disabled={p.disabled || busy || d.submitted[p.seat]}
              placeholder={
                d.round ? "和上面两个词都有关的词" : "写下第一个想到的词"
              }
            />
          </label>
          {!d.submitted[p.seat] && (
            <>
              <p class="muted" role="status">
                {issue ||
                  (last
                    ? "想想两个词会在哪里相遇。候选词只有你能看到。"
                    : "可以先留两个候选词，再挑一个提交。")}
              </p>
              <div class="ct-tools">
                <button
                  type="button"
                  disabled={
                    p.disabled ||
                    busy ||
                    !word.trim() ||
                    !!issue ||
                    ideas.includes(word.trim())
                  }
                  onClick={() => {
                    save([...ideas.slice(-1), word.trim()]);
                    setWord("");
                  }}
                >
                  ＋ 留作候选
                </button>
                {ideas.map((t) => (
                  <button
                    type="button"
                    disabled={p.disabled || busy}
                    aria-pressed={word === t}
                    onClick={() => setWord(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            class="primary big wide"
            disabled={
              p.disabled ||
              busy ||
              !word.trim() ||
              !!issue ||
              d.submitted[p.seat]
            }
          >
            {d.submitted[p.seat]
              ? "你写好了，等 TA 一起揭晓"
              : "写好了，一起揭晓"}
          </button>
        </form>
      )}
      {d.submitted[1 - p.seat] && !d.revealAt && (
        <p role="status">TA 写好了，答案先替 TA 保密。</p>
      )}
      {d.round > 0 && !d.submitted.some(Boolean) && !d.revealAt && (
        <div class="agreement">
          <p>
            {d.agrees[1 - p.seat]
              ? "TA 觉得意思一样，你呢？"
              : "这两个词的意思一样吗？两人同意就算成功。"}
          </p>
          <button
            class="secondary"
            disabled={p.disabled || d.agrees[p.seat]}
            onClick={() => void send("agree", { round: d.round })}
          >
            {d.agrees[p.seat] ? "等 TA 确认…" : "算我们一样 ❤"}
          </button>
          {d.round === 10 && (
            <button class="text-button" onClick={() => void send("finish")}>
              结束，保存我们的词链
            </button>
          )}
        </div>
      )}
    </section>
  );
}
