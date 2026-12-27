import { useState } from "preact/hooks";
import {
  tarotCards,
  tarotPass,
  tarotRounds,
  type TarotView,
} from "../../../shared/games/fate-tarot/rules";
import { Icon } from "../ui/icons";
import { type GameProps, nickname } from "./common";
import { useStoryAction, StoryStrip, NextPage } from "./Story";
import "./tarot.css";

export default function FateTarot(p: GameProps) {
  const v = p.view.data as TarotView;
  return <Spread key={v.round} p={p} v={v} />;
}

function Spread({ p, v }: { p: GameProps; v: TarotView }) {
  const [choice, setChoice] = useState<number | null>(null);
  const { act, disabled } = useStoryAction(p, { round: v.round });
  const me = p.seat,
    other = 1 - me;
  const ask = v.asker === me,
    r = v.reading;
  const locked = v.mine !== null;
  const selected = v.mine ?? (v.removed === choice ? null : choice);
  const partner = nickname(p, other);
  const caption = ask ? "你来选，TA 来猜" : "猜猜 TA 会选哪张";
  return (
    <section
      class="story tarot"
      data-phase={v.phase}
      data-asker={ask ? "me" : "partner"}
    >
      <StoryStrip
        label={v.chapter + " · " + v.round + "/" + tarotRounds}
        rounds={tarotRounds}
        index={v.round}
        results={v.history.map((h) => h.hit)}
      >
        <span aria-label="默契星数">{v.hits} 星</span>
      </StoryStrip>
      <div class="story-kicker" aria-live="polite">
        {r ? (r.hit ? "点亮一颗星" : "两种心意") : caption}
      </div>
      <p class="tarot-question">{v.question}</p>
      <div class="tarot-fan" role="group" aria-label={caption}>
        {v.options.map(({ card, text }, i) => {
          const face = tarotCards[card];
          const mine = selected === i;
          const removed = i === v.removed;
          const mark = r
            ? r.answer === i
              ? r.hit
                ? "都选了"
                : ask
                  ? "我选的"
                  : "TA 选的"
              : r.guess === i
                ? ask
                  ? "TA 猜的"
                  : "我猜的"
                : ""
            : mine
              ? locked
                ? "已锁定"
                : "已选"
              : "";
          return (
            <button
              key={card}
              class={
                "arcana" +
                (removed ? " removed" : "") +
                (r?.answer === i
                  ? " answer"
                  : r && r.guess === i
                    ? " guess"
                    : "")
              }
              disabled={disabled || locked || removed}
              aria-pressed={mine}
              onClick={() => setChoice(i)}
              aria-label={
                face.name +
                "，" +
                text +
                (removed ? "，已排除" : mark ? "，" + mark : "")
              }
            >
              <span
                class="arcana-art"
                role="img"
                aria-label={face.image}
                style={{
                  backgroundPosition:
                    ((card % 4) * 100) / 3 +
                    "% " +
                    Math.floor(card / 4) * 50 +
                    "%",
                }}
              >
                <span>{face.name}</span>
              </span>
              <b>{text}</b>
              {(mark || removed) && (
                <span key={v.phase} class="arcana-flag">
                  {removed ? "已排除" : mark}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {r ? (
        <div class="story-fade">
          <div class="tarot-reading" aria-live="polite">
            <b>
              {tarotCards[v.options[r.answer].card].name} ·{" "}
              {tarotCards[v.options[r.answer].card].meaning}
            </b>
            <p>{r.interpretation}</p>
          </div>
          <p class="tarot-talk">
            <Icon name="chat" size={17} />
            {r.followUp}
          </p>
          <NextPage
            last={v.round === tarotRounds}
            ready={v.ready[me]}
            partnerReady={v.ready[other]}
            disabled={disabled}
            label={ask ? "下一题，换我猜" : "下一题，换我选"}
            next={() => void act("next")}
          />
        </div>
      ) : (
        <div class="tarot-choice">
          <div class="tarot-aside">
            <p class="story-note" role="status">
              {locked
                ? "答案已藏好，等 " + partner + " 翻牌"
                : ask
                  ? v.locked[other]
                    ? partner + " 猜好啦，等你选牌"
                    : "选最像自己的那张，同时揭晓"
                  : v.removed !== null
                    ? "星光排除了一张，从另两张里选"
                    : v.locked[other]
                      ? partner +
                        (v.light
                          ? " 已选好，现在可以用星光"
                          : " 已选好，等你猜牌")
                      : "按 TA 的想法选一张，双方选好后揭晓"}
            </p>
            {!ask && !locked && v.removed === null && v.light > 0 && (
              <button
                class="tarot-light"
                disabled={disabled || !v.locked[other]}
                onClick={() => void act("light")}
              >
                <Icon name="star" size={16} />{" "}
                {v.locked[other] ? "星光排除一张" : "等 TA 选好可用星光"} · 剩{" "}
                {v.light} 次
              </button>
            )}
          </div>
          <button
            class="story-primary"
            disabled={disabled || locked || selected === null}
            onClick={() => void act("pick", { index: selected })}
          >
            {locked
              ? "等待揭晓"
              : selected === null
                ? ask
                  ? "选一张心意牌"
                  : "选一张猜测牌"
                : (ask ? "藏好答案" : "确认猜测") +
                  " · " +
                  tarotCards[v.options[selected].card].name}
          </button>
          <p class="story-note tarot-goal">
            六次翻牌，合力点亮 {tarotPass} 颗星就通关
          </p>
        </div>
      )}
      {v.history.length > 0 && (
        <details class="tarot-history">
          <summary>回看星图 · {v.history.length} 张</summary>
          {v.history.map((h) => (
            <article key={h.round}>
              <b>
                {h.round}. {h.question}
              </b>
              <p>
                {h.asker === me ? "我" : "TA"}选了「{h.options[h.answer].text}」
                ·{" "}
                {h.hit ? "猜对了" : "猜的是「" + h.options[h.guess].text + "」"}
              </p>
              <p>{h.interpretation}</p>
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
