import { PairLine } from "./PairLine";
import "./duet-aids.css";
import "./observatory.css";
import "./postcards42.css";
import {Shells} from "./Bond57";
import { useEffect, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { wordIssue } from "./ClassicTools";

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
  const revealed = d.answers && p.now >= d.revealAt,
    last=d.history.at(-1) as string[]|undefined;
  return (
    <section class="extra-stage paper-table mind-stage sea-link" data-testid="mind-stage">
      <PairLine game={p} role={i => d.voted.every(Boolean)
        ? (d.submitted[i] ? "已写好" : "联想中")
        : (d.voted[i] ? "已选好" : "选贝壳")} />
      <Shells d={d} send={send} seat={p.seat} off={!!p.disabled}/>

      {d.topic && d.topic !== "自由联想" && (
        <p class="muted">
          本局主题：{d.topic} · 围绕这个主题联想，再寻找共同的词
        </p>
      )}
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
      {d.round < 10 && d.voted.every(Boolean) && (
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
