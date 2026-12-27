import "./table.css";
import "./duet-aids.css";
import { useEffect, useState } from "preact/hooks";
import "./couple.css";
import type {
  Action,
  Deck,
  Seat,
  Profile,
  Card,
} from "../../../shared/protocol";
import { chime } from "../ui/common";
import { Critter } from "../art/ui";
import type {
  ChatView,
  ChatAction,
} from "../../../shared/games/talk-cards/rules";
import "./evening.css";
import "./social-evening.css";
const prompts = [
  ["先说一个画面", "当时怎么想", "如果换成我"],
  ["讲一个细节", "最在意什么", "想我怎么做"],
  ["互换角色演一遍", "约好一个小行动", "留给明年的我们"],
];
export default function Talk({
  view,
  seat,
  profiles,
  now,
  send,
  busy,
  onWrite,
  sendLocal,
}: {
  view: ChatView;
  seat: Seat;
  profiles: [Profile, Profile | null];
  now: number;
  send: (a: Action) => Promise<boolean>;
  busy: boolean;
  onWrite: (card: Card) => void;
  sendLocal?: (a: Action) => Promise<boolean>;
}) {
  const [lane, pick] = useState<Deck | undefined>();
  const deck = lane && view.lanes?.includes(lane) ? lane : undefined;
  useEffect(() => pick(undefined), [view.idx]);
  const [pool, setPool] = useState<"truth" | "dare">("truth");
  const visible = view.phase === "shown" && now >= view.flipAt,
    mine = view.turn === seat || !!sendLocal,
    sendTurn = view.turn === seat ? send : sendLocal || send;
  useEffect(() => {
    if (visible) chime();
  }, [visible, view.idx]);
  const drawer = profiles[view.turn],
    relay = view.relay,
    links = relay?.links ?? 0,
    chapter = Math.min(2, Math.floor(links / 2));
  const echo = (cue: number, who: number, askBack?: number) =>
    void (who === seat ? send : sendLocal || send)({
      type: "echo",
      idx: view.idx,
      cue,
      askBack,
    } as ChatAction);
  return (
    <div class="talk-stage sa-evening" data-chapter={chapter}>
      <div class="talk-overline">
        {["灯船启航", "水上夜谈", "约定天明"][chapter]} · 星灯 {links}
      </div>
      <div class="talk-turn">
        {drawer && (
          <Critter
            avatar={drawer.avatar}
            color={drawer.color}
            mood={visible ? "joy" : "normal"}
            pose={mine && view.phase === "draw" ? "up" : "stand"}
            size={58}
            class="hop"
          />
        )}
        <p class="turn-label">
          {visible
            ? relay?.returning
              ? "交换提问"
              : "一起聊聊"
            : mine
              ? "轮到你抽卡"
              : "轮到 " + profiles[view.turn]?.nickname + " 抽卡"}{" "}
          <span>· 第 {view.idx + 1} 张</span>
        </p>
      </div>
      <button
        class={"talk-card " + (visible ? "revealed" : "")}
        data-testid="talk-card"
        disabled={view.phase !== "draw" || !mine || busy || view.mode === "pro"}
        onClick={() => void sendTurn({ type: "draw", deck } as ChatAction)}
      >
        {visible && view.card ? (
          <>
            <span class="card-deck">
              {view.card.deck === "小挑战"
                ? "🎲 给抽卡人的小挑战"
                : {
                    轻松: "🍬 轻松一点",
                    走心: "🌙 走近一点",
                    未来: "🔮 想远一点",
                  }[view.card.deck]}
            </span>
            <span class="question" data-testid="card-question">
              {view.card.text}
            </span>
            <span class="card-foot">
              {view.card.deck === "小挑战"
                ? profiles[view.turn]?.nickname + "，轮到你啦"
                : "没有标准答案，只想多懂你一点。"}
            </span>
          </>
        ) : (
          <>
            <Lanterns links={links} chapter={chapter} />
            <span class="card-back-title">
              {deck ? deck + " · 聊天卡" : "深夜聊天卡"}
            </span>
            <span class="card-foot">
              {view.phase === "shown"
                ? "正在一起翻开…"
                : mine
                  ? "轻点卡片，开启一段对话"
                  : "等 TA 抽一张卡"}
            </span>
          </>
        )}
      </button>
      {view.phase === "draw" && view.mode !== "pro" && view.lanes && (
        <>
          <div class="sa-lanes">
            <small>
              {mine ? "选一座岛，再点卡片翻开" : "等 TA 选岛抽卡"} · 剩{" "}
              {view.remaining} 张
            </small>
            <div>
              {([undefined, ...view.lanes] as (Deck | undefined)[]).map((t) => (
                <button
                  disabled={!mine || busy}
                  aria-pressed={t === deck}
                  onClick={() => pick(t)}
                >
                  {t ?? "随机"}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      {visible && view.mode === "pro" && view.pro && (
        <div class="trigger-result">
          {view.pro.trigger.startsWith("wheel")
            ? "🎡 大转盘"
            : view.pro.trigger.startsWith("dice")
              ? "🎲 骰子"
              : "🃏 鬼牌"}{" "}
          · {view.pro.trigger.split(":")[1]} ·{" "}
          {view.pro.pool === "truth" ? "真心话" : "大冒险"}
        </div>
      )}
      {view.mode === "pro" && view.phase === "draw" && (
        <div class="pro-controls">
          <div>
            <button
              aria-pressed={pool === "truth"}
              onClick={() => setPool("truth")}
            >
              💬 真心话
            </button>
            <button
              aria-pressed={pool === "dare"}
              onClick={() => setPool("dare")}
            >
              🔥 大冒险
            </button>
          </div>
          <p>选择方式，替当前玩家抽取一张卡</p>
          <div>
            {(
              [
                ["wheel", "🎡 大转盘"],
                ["dice", "🎲 摇骰子"],
                ["joker", "🃏 抽鬼牌"],
              ] as const
            ).map(([trigger, label]) => (
              <button
                disabled={busy || !mine}
                onClick={() =>
                  void sendTurn({ type: "pro-draw", trigger, pool })
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {visible && view.mode === "pro" && view.pro?.pool === "dare" && (
        <div class="pro-controls">
          <strong>
            🔥 大冒险　
            {Math.max(0, Math.ceil((view.pro.deadline - now) / 1000))} 秒
          </strong>
          {view.pro.outcome ? (
            <p>
              本次：
              {view.pro.outcome === "complete"
                ? "完成"
                : view.pro.outcome === "drink"
                  ? "认怂喝酒"
                  : "惩罚券"}
            </p>
          ) : (
            <div>
              {now >= view.pro.deadline && <p>时间到了，请选择惩罚。</p>}
              {(
                [
                  ["complete", "完成挑战"],
                  ["drink", "认怂喝酒"],
                  ["coupon", "使用惩罚券"],
                ] as const
              ).map(([outcome, label]) => (
                <button
                  disabled={
                    busy ||
                    !mine ||
                    (outcome === "complete" && now >= view.pro!.deadline)
                  }
                  onClick={() =>
                    void sendTurn({ type: "pro-resolve", outcome })
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div class="talk-actions">
        {visible && view.card ? (
          <>
            <button
              class="talk-next go big"
              disabled={
                busy ||
                (view.mode === "pro" &&
                  view.pro?.pool === "dare" &&
                  !view.pro.outcome)
              }
              onClick={() => void send({ type: "next", idx: view.idx })}
            >
              聊好了，下一张 →
            </button>
            {view.pro?.pool !== "dare" && (
              <div class="echo-options">
                {relay?.complete ? (
                  relay.returning ? (
                    "互相追问 · 两盏星灯亮了"
                  ) : (
                    "星灯已点亮 · 下次轮到对方追问"
                  )
                ) : relay && relay.cue >= 0 ? (
                  <>
                    <b>
                      {relay.returning ? "回问 · " : "追问 · "}
                      {prompts[chapter][relay.cue]}
                    </b>
                    {relay.returning ? (
                      mine ? (
                        <button
                          disabled={busy}
                          onClick={() => echo(relay.cue, view.turn)}
                        >
                          答完回问，点亮两盏
                        </button>
                      ) : (
                        "等抽卡人回答你的问题"
                      )
                    ) : !mine || sendLocal ? (
                      <>
                        <button
                          onClick={() => echo(relay.cue, 1 - view.turn)}
                          disabled={busy}
                        >
                          讲完了，点亮一盏
                        </button>
                        <small>也可以请 TA 回答，再亮一盏</small>
                        <div>
                          {prompts[chapter].map(
                            (t, i) =>
                              i !== relay.cue && (
                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    echo(relay.cue, 1 - view.turn, i)
                                  }
                                >
                                  {t}
                                </button>
                              ),
                          )}
                        </div>
                      </>
                    ) : (
                      "等对方回答，或向你回问"
                    )}
                  </>
                ) : mine ? (
                  <>
                    <small>选一个角度追问</small>
                    <div>
                      {prompts[chapter].map((t, i) => (
                        <button
                          disabled={busy}
                          onClick={() => echo(i, view.turn)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  "先说你的答案，等搭档追问"
                )}
              </div>
            )}
            <div class="talk-tools">
              <button
                class="secondary"
                disabled={busy || !mine}
                onClick={() => void sendTurn({ type: "skip", idx: view.idx })}
              >
                ↻ 换一张
              </button>
              <button
                class="secondary"
                disabled={busy}
                aria-pressed={view.favorites[seat].includes(view.card.id)}
                onClick={() =>
                  void send({
                    type: "fav",
                    cardId: view.card!.id,
                    on: !view.favorites[seat].includes(view.card!.id),
                  })
                }
              >
                {view.favorites[seat].includes(view.card.id)
                  ? "★ 已收藏"
                  : "☆ 收藏"}
              </button>
              <button
                class="secondary"
                onClick={() => {
                  onWrite(view.card!);
                }}
              >
                ✎ 写下来
              </button>
            </div>
          </>
        ) : (
          <p class="talk-hint">
            共三组追问，亮两盏换一组。不想聊的话题可以换卡。
          </p>
        )}
      </div>
    </div>
  );
}
function Lanterns({ links, chapter }: { links: number; chapter: number }) {
  const glow = ["#edb76f", "#ed8490", "#ffe4a1"][chapter];
  return (
    <svg class="sa-lanterns" viewBox="0 0 330 207" aria-hidden="true">
      <defs>
        <linearGradient id="evening-lake" x2="0" y2="1">
          <stop stop-color={["#201d44", "#29154a", "#664068"][chapter]} />
          <stop offset=".6" stop-color={glow} />
          <stop offset=".61" stop-color="#826892" />
          <stop offset="1" stop-color="#172d5c" />
        </linearGradient>
        <radialGradient id="evening-lamp">
          <stop stop-color="#fffac7" />
          <stop offset=".55" stop-color="#ffc455" />
          <stop offset="1" stop-color="#ff7160" />
        </radialGradient>
      </defs>
      <rect width="330" height="207" fill="url(#evening-lake)" />
      <circle cx="206" cy="83" r="47" fill="#fff4c4" opacity=".22" />
      <circle cx="206" cy="83" r="38" fill="#ffefa6" />
      {Array.from({ length: 22 }, (_, i) => (
        <path
          d="M0-4Q0 -1 4 0Q0 0 0 4Q0 0 -4 0Q0 0 0 -4"
          transform={
            "translate(" +
            (10 + ((i * 87) % 305)) +
            " " +
            (11 + ((i * 19) % 62)) +
            ") scale(" +
            (i % 2 ? 0.7 : 1) +
            ")"
          }
          fill="#fff3b4"
        />
      ))}
      <path
        d="M0 106L60 51L112 104L141 84L198 119L295 62L330 98V131H0Z"
        fill="#755374"
      />
      <path
        d="M0 75Q58 85 90 101T202 127Q247 100 272 91T330 102V134H0Z"
        fill="#343052"
      />
      <path
        d="M0 95Q58 89 116 125L146 134H0ZM222 135Q252 115 289 110L330 76V134Z"
        fill="#282542"
      />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          stroke="#ffd895"
          stroke-linecap="round"
          stroke-width="3"
          opacity={0.83 - 0.056 * i}
          d={
            "M" +
            (170 + ((i * 37) % 38)) +
            " " +
            (136 + i * 5) +
            "h" +
            (62 - i * 4)
          }
        />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <g
          class="sa-light"
          transform={
            "translate(" +
            (27 + i * 54) +
            " " +
            (36 + Math.abs(2.5 - i) * 17) +
            ")"
          }
        >
          <path stroke="#573148" stroke-width="2" d="M0 -82V-20M0 20v9" />
          <path
            d="M-9 -19H9Q24 0 9 18H-9Q-24 0 -9 -19"
            fill={links > i ? "url(#evening-lamp)" : "#513452"}
            stroke={links > i ? "#ffcf7b" : "#c98977"}
            stroke-width="2"
          />
          <path
            d="M-9 -19H9M-9 19H9"
            stroke="#7a424d"
            stroke-width="5"
            stroke-linecap="round"
          />
          <path
            d="M-4 -15Q-10 0 -4 16M4 -15Q10 0 4 16"
            stroke="#ffb477"
            stroke-width="1"
            opacity=".6"
            fill="none"
          />
          <path
            fill="#fff8af"
            d={
              links > i
                ? "M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z"
                : "M-3 0H3V2H-3Z"
            }
          />
        </g>
      ))}
      <path
        d="M77 160L205 163Q192 186 106 181Z"
        stroke="#1d1f3e"
        stroke-width="3"
        fill="#d8824d"
      />
      <path d="M83 160Q116 92 181 159Z" fill="#482946" />
      <path
        d="M79 158Q119 82 174 158"
        stroke="#f8cf7e"
        stroke-width="5"
        fill="none"
      />
      <path d="M100 158Q119 107 158 158" fill="url(#evening-lamp)" />
      <path
        d="M61 188H188M112 197H150M227 182H304M13 149H68"
        stroke="#b7c6ee"
        stroke-width="2"
        stroke-linecap="round"
        opacity=".36"
      />
    </svg>
  );
}
