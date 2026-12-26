import { useEffect, useRef, useState } from "preact/hooks";
import type { MiniView, DiceTable, WordTable } from "../../../shared/mini/kit";
import { bare } from "../../../shared/mini/kit";
import type { Seat } from "../../../shared/protocol";
import { Cup, Carnival } from "./Fairground";
import "./fairground.css";
type Props = {
  v: MiniView;
  seat: Seat;
  off: boolean;
  act: (cmd: string, p?: any) => Promise<void>;
  ta: string;
};

const dots = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
function Die({ n, hit = false }: { n: number; hit?: boolean }) {
  return (
    <span
      role="img"
      aria-label={n + " 点"}
      class={"cube-die n" + n + (hit ? " is-hit" : "")}
    >
      {dots[n - 1].map((pos) => (
        <i
          key={pos}
          style={{
            gridColumn: 1 + (pos % 3),
            gridRow: 1 + Math.floor(pos / 3),
          }}
        />
      ))}
    </span>
  );
}
export function DiceRoom({
  v,
  seat,
  off,
  act,
  ta,
  s,
}: Props & { s: DiceTable }) {
  const host = useRef<HTMLDivElement>(null);
  const choices = v.blocks.find((b) => b.b === "choices");
  const bids =
    choices?.b === "choices" ? choices.items.map((it) => Number(it.v)) : [];
  const qty = [...new Set(bids.map((b) => Math.floor(b / 10)))];
  const [pick, setPick] = useState(0);
  const bid = bids.includes(pick) ? pick : bids[0];
  const count = Math.floor(bid / 10),
    face = bid % 10;
  const can = v.turn === seat && !off;
  const r = s.reveal;
  const {saloon} = v as MiniView & {saloon:{cups:boolean[];rerolled:boolean[]}};
  const [chosen,choose]=useState(-1);
  useEffect(()=>{choose(-1);setPick(0)},[v.round,v.turn]);
  const points=s.bid?.[1] ?? face;
  const hints=s.hand.filter(n=>n===1 || n===points).length;
  const [open, setOpen] = useState(!!r);
  useEffect(() => {
    setOpen(!!s.reveal);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false,
      dispose = () => {};
    void import("gsap")
      .then(({ gsap }) => {
        if (gone || !host.current) return;
        const ctx = gsap.context(() => {
          gsap.from(".own-dice .cube-die", {
            y: -15,
            rotate: () => gsap.utils.random(-65, 65),
            scale: 0.67,
            opacity: 0.4,
            ease: "back.out(1.9)",
            duration: 0.43,
            stagger: 0.075,
          });
          if (s.reveal)
            gsap.from(".last-roll .cube-die", {
              y: 8,
              rotate: 25,
              opacity: 0,
              stagger: 0.035,
              duration: 0.22,
            });
        }, host.current);
        dispose = () => ctx.revert();
      })
      .catch(() => {});
    return () => {
      gone = true;
      dispose();
    };
  }, [v.round]);
  return (
    <div class="dice-room" ref={host}>
      <div class="dice-felt" data-phase={Math.floor((8-v.score![0]-v.score![1])/3)}>
        <Cup flip={false}/><Cup flip/>
        <div class="opponent-hand">
          <span>{ta}</span>
          <div>
            {Array.from({ length: v.score![1 - seat] }, () => (
              <i>?</i>
            ))}
          </div>
          <small>第 {(v.round || 0) + 1} 轮 · {saloon.rerolled[1-seat]?"TA 已摇":saloon.cups[1-seat]?"TA 可摇":"TA 无杯"}</small>
        </div>
        <div class="dice-call" aria-live="polite">
          {s.bid ? (
            <>
              <span>{s.bidder === seat ? "你" : ta} 喊</span>
              <strong>{s.bid[0]} 个</strong>
              <Die n={s.bid[1]} />
            </>
          ) : (
            <b>{can ? "你先叫点" : "等对方先叫点"}</b>
          )}
        </div>
        <div key={v.round} class="own-dice">
          {s.hand.map((n,i) => (
            <button class="saloon-pick" aria-label={"选第 "+(i+1)+" 颗重摇"} disabled={!can || !saloon.cups[seat]} aria-pressed={chosen===i} onClick={()=>choose(chosen===i?-1:i)}>
            <Die n={n} hit={n === 1 || n === points} />
            </button>
          ))}
        </div>
        <div class="saloon-odds">
          <span>1 点万能 · {points} 点有 {hints} 颗</span>
          {can && saloon.cups[seat] ?
            <button class="saloon-shake" disabled={chosen<0} onClick={()=>{void act("shake",{i:chosen});choose(-1)}}>{chosen<0?"点骰子可重摇":"重摇第 "+(chosen+1)+" 颗"}</button>
            : <span>{!can?"等待叫点":(v.round??0)<3?"第 4 轮补杯":(v.round??0)<5?"第 6 轮补杯":"本局已用"}</span>}
        </div>
      </div>
      {r && (
        <details
          class="last-roll"
          open={open}
          onToggle={(e) => setOpen(e.currentTarget.open)}
        >
          <summary>
            上轮共 {r.have} 个 {r.bid[1]} 点 · {r.loser === seat ? "你" : ta}{" "}
            少一颗
          </summary>
          {[seat, 1 - seat].map((q) => (
            <div>
              <b>{q === seat ? "你" : ta}</b>
              {r.dice[q].map((n) => (
                <Die n={n} hit={n === 1 || n === r.bid[1]} />
              ))}
            </div>
          ))}
        </details>
      )}
      {v.turn === seat ? (
        <div class="bid-controls">
          {bids.length > 0 ? (
            <>
              <div class="bid-set">
                <b>数量</b>
                <div class="quantity-picks">
                  {qty.map((c) => (
                    <button
                      aria-label={c + " 个"}
                      disabled={off}
                      aria-pressed={count === c}
                      onClick={() =>
                        setPick(
                          bids.includes(c * 10 + face)
                            ? c * 10 + face
                            : bids.find((b) => Math.floor(b / 10) === c)!,
                        )
                      }
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div class="bid-set">
                <b>点数</b>
                <div class="face-picks">
                  {[2, 3, 4, 5, 6].map((f) => (
                    <button
                      aria-label={f + " 点"}
                      disabled={off || !bids.includes(count * 10 + f)}
                      aria-pressed={face === f}
                      onClick={() => setPick(count * 10 + f)}
                    >
                      <Die n={f} />
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <small>已喊到最大，只能开骰</small>
          )}
          <div class="bid-actions">
            {s.bid && (
              <button
                class="call-dice"
                disabled={!can}
                onClick={() => act("call")}
              >
                不信，开骰
              </button>
            )}
            {bid && (
              <button
                class="send-bid"
                disabled={!can}
                onClick={() => act("bid", { v: bid })}
              >
                喊 {count} 个 {face} 点
              </button>
            )}
          </div>
        </div>
      ) : (
        <p class="dice-wait">等对方加码或开骰 · 你有 {s.hand.length} 颗</p>
      )}
    </div>
  );
}
export function WordRoom({
  v,
  seat,
  off,
  act,
  ta,
  s,
}: Props & { s: WordTable }) {
  const [draft, setDraft] = useState("");
  const input = v.blocks.find((b) => b.b === "input");
  const cluing = !!s.word;
  const {mailbox:mail}=v as MiniView & {mailbox:{tiles:string[];can:boolean;left:boolean}};
  const text = draft.trim(),
    matches = s.banned?.filter((ch) => text.includes(ch)) || [];
  const duplicate =
    cluing &&
    !!text &&
    s.exchange.some((pair) => bare(pair.clue) === bare(text));
  const locked = off || !bare(text) || duplicate || matches.length > 0;
  const canSwap = v.blocks.some((b) => b.b === "buttons");
  useEffect(() => setDraft(""), [s.word, v.round, input?.b]);
  return (
    <div class={"word-room chapter" + s.level}>
      <div class="word-ticket">
        <Carnival round={v.round??0}/>
        <div class="word-rank">
          <span>
            {s.category} · ×{s.level}
          </span>
          <div>
            {Array.from({ length: s.cards }, (_, i) => (
              <i
                class={
                  i === (v.round || 0)
                    ? "current"
                    : i < (v.round || 0)
                      ? "played"
                      : ""
                }
              />
            ))}
          </div>
          <b>
            {(v.round || 0) + 1}/{s.cards}
          </b>
        </div>
        {cluing ? (
          <>
            <small>只有你能看到</small>
            <strong>{s.word}</strong>
            <div class="ban-chips">
              <b>禁用</b>
              {s.banned!.map((ch) => (
                <span class={matches.includes(ch) ? "danger" : ""}>{ch}</span>
              ))}
            </div>
          </>
        ) : (
          <>
            <small>{ta} 正在描述</small>
            <div class="mail-tiles">{mail.tiles.map((ch,i)=><button aria-label={"揭开第 "+(i+1)+" 个字"} disabled={off||!mail.can} onClick={()=>act("reveal",{i})}>{ch||"?"}</button>)}</div>
            <small>{mail.can?"点一格揭字，答对少得 "+s.level+" 分，最低 1 分":mail.left?"收到提示后可揭一个字":"每人一次，第 5 题补充"}</small>
          </>
        )}
        <div class="word-price">
          <span>{mail.tiles.some(Boolean)&&cluing?"TA 揭开了「"+mail.tiles.join("")+"」":"连中 "+s.streak+" 题"}</span>
          <b>这次猜中 +{s.award} 分</b>
        </div>
      </div>
      {s.exchange.map(({ clue, guess }, i) => (
        <div class="word-exchange">
          <b>{i + 1}</b>
          <span>{clue}</span>
          <em>{guess ? "× " + guess : "等答案…"}</em>
        </div>
      ))}
      {input?.b === "input" && v.turn === seat && (
        <form
          class="word-compose"
          onSubmit={(e) => {
            e.preventDefault();
            if (!locked) void act(input.cmd, { text });
          }}
        >
          <div>
            <input
              aria-label={input.hint}
              autocomplete="off"
              placeholder={input.hint}
              disabled={off}
              maxLength={input.max}
              value={draft}
              onInput={(e) => setDraft(e.currentTarget.value)}
            />
            <button disabled={locked}>{cluing ? "发送" : "猜！"}</button>
          </div>
          <small
            role="status"
            class={duplicate || matches.length ? "word-warning" : ""}
          >
            {matches.length
              ? "避开「" + matches.join("、") + "」"
              : duplicate
                ? "换个角度提示，不能重复"
                : (cluing ? "给提示" : "猜答案") +
                  " · 第 " +
                  (s.exchange.filter((x) => x.guess).length + 1) +
                  " / 3 次"}
            <span>
              {[...draft].length}/{input.max}
            </span>
          </small>
        </form>
      )}
      {canSwap && (
        <button class="word-swap" disabled={off} onClick={() => act("swap")}>
          换一题 · 仅一次{s.streak ? "，会中断连击" : ""}
        </button>
      )}
      {s.last && <small class="word-last">上题　{s.last}</small>}
    </div>
  );
}
