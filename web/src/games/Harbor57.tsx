import type { GameProps } from "./common";
import { useState } from "preact/hooks";
import { CardArt, PieceArt } from "../art/tide";
import {
  CARD_NAMES,
  boatTargets,
  flooded,
  hasTarget,
  netTargets,
  placeTargets,
  tideRace,
  resolve,
  type Card,
  type Piece,
  type Play,
  type TideState,
} from "../../../shared/games/tide/rules";
import "./harbor57.css";
const ports = ["西港", "中港", "东港"];
const desc: Record<Card, string> = {
  lamp: "灯立旱地",
  coral: "珊瑚入水",
  boat: "移动己方棋子",
  wave: "涨对方潮位",
  stone: "石挡海潮",
  net: "网走邻敌",
};
export function Harbor57({
  p,
  send,
}: {
  p: GameProps;
  send: (c: string, p?: any) => Promise<unknown>;
}) {
  const d = p.view.data,
    q = p.seat,
    foe = 1 - q;
  const [from, selectFrom] = useState(-1),
    [at, target] = useState(-1),
    [k, selectCard] = useState(-1),
    [dock, choose] = useState(-1),
    [extra, setExtra] = useState(0),
    [busy, lock] = useState(false);
  const board: (Piece | null)[] = d.board;
  const state: TideState = {
    board,
    turn: d.turn,
    scores: d.scores,
    shells: d.shells,
    helm: d.helm,
    tides: d.tides,
    hands: q === 0 ? [d.hand, []] : [[], d.hand],
    decks: [[], []],
    history: [],
  };
  const card: Card | undefined = d.hand[k],
    discard = card && !hasTarget(state, q, card),
    isBoat = card === "boat";
  const options =
    !card || card === "wave" || discard
      ? []
      : card === "net"
        ? netTargets(board, q)
        : isBoat
          ? from < 0
            ? board.flatMap((x, i) =>
                x?.owner === q && boatTargets(board, i).length ? [i] : [],
              )
            : boatTargets(board, from)
          : placeTargets(state, q, card);
  const ready = card && (card === "wave" || discard || at >= 0);
  const plan: Play | null =
    card && ready
      ? {
          card,
          ...(at >= 0 ? (isBoat ? { at: from, to: at } : { at }) : {}),
          ...(extra === 2
            ? { shell: true }
            : extra
              ? { trim: extra as -1 | 1 }
              : {}),
        }
      : null;
  const trial = plan
    ? resolve(state, q === 0 ? [plan, null] : [null, plan]).history.at(-1)
    : null;
  const level = d.tides[d.turn],
    race = tideRace(d.turn),
    last = d.last;
  const locked = busy || p.disabled;
  async function move() {
    if (locked || (!d.pick && (!plan || dock < 0))) return;
    lock(true);
    try {
      await send(
        d.pick ? "retract" : "play",
        d.pick ? { turn: d.turn } : { turn: d.turn, dock, ...plan },
      );
    } finally {
      lock(false);
    }
  }
  const water = trial?.tide || [level, level],
    rows = q === 0 ? [6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6];
  const active = (i: number) =>
    board[i] &&
    (board[i]!.kind === "coral"
      ? flooded(board, i, water)
      : board[i]!.kind === "lamp" && !flooded(board, i, water));
  const show = d.pick ? d.dock : dock;
  return (
    <div class="ha57">
      <div class="ha-head">
        <strong>我 {d.scores[q]}</strong>
        <b>
          {race.title} · {d.turn + 1}/12
        </b>
        <strong>TA {d.scores[foe]}</strong>
      </div>
      <div class="ha-chart">
        <svg viewBox="0 0 320 54" preserveAspectRatio="none">
          <circle cx="238" cy="20" r="16" fill="#ffec91" />
          <path
            d="M0 30L45 14L71 27L149 6L204 30L242 24L270 32L307 12L320 18V54H0Z"
            fill="#578a86"
          />
          <path
            d="M0 34L44 28L79 37L145 25L177 36L223 29L280 33L320 23V54H0Z"
            fill="#236466"
          />
          <path d="M0 39H320V54H0Z" fill="#177b90" />
          <path d="M25 12L12 42H25M28 19L44 39H28" fill="#fff7dd" />
          <path d="M7 43H51L45 49H13Z" fill="#c75131" />
        </svg>
        {d.tides.map((t: number, i: number) => (
          <span
            class={i === d.turn ? "now" : i < d.turn ? "past" : ""}
            style={{ height: 17 + t * 6 + "px" }}
          >
            {t}
          </span>
        ))}
      </div>
      <div class="ha-deck">
        <div class="ha-shores">
          {[0, 1, 2].map((i) => (
            <button
              class={show === i ? "on" : ""}
              data-port={i}
              onClick={() => choose(i)}
              disabled={
                locked || !!d.pick || (d.turn >= 4 && d.previous[q] === i)
              }
            >
              <svg aria-hidden="true" viewBox="0 0 45 32">
                <path
                  d="M3 18H42L35 29H11Z"
                  stroke="#283445"
                  stroke-width="2"
                  fill={["#b53c29", "#e78438", "#4487b8"][i]}
                />
                <path d="M21 1V18" stroke="#543133" stroke-width="2" />
                <path d="M18 4L4 16H18M24 3V16H39Z" fill="#fff1cd" />
              </svg>
              {ports[i]}
              {d.turn >= 4 && d.previous[q] === i
                ? "·休"
                : show === i
                  ? " ✓"
                  : ""}
            </button>
          ))}
        </div>
        <div class="ha-fjord">
          {rows.flatMap((r) =>
            Array.from({ length: 6 }, (_, x) => {
              const i = r * 6 + x,
                t = board[i],
                on = options.includes(i),
                preview = from === i || at === i,
                own = t?.owner === q;
              const wet = flooded(trial?.board || board, i, water);
              return (
                <button
                  data-cell={i}
                  aria-label={
                    ports[Math.floor(x / 2)] +
                    " " +
                    (i + 1) +
                    (t ? CARD_NAMES[t.kind] : "")
                  }
                  disabled={!on || !!d.pick || locked}
                  onClick={() =>
                    isBoat && from < 0 ? selectFrom(i) : target(i)
                  }
                  class={[
                    wet ? "wet" : "dry",
                    show === Math.floor(x / 2) ? "route" : "",
                    on ? "can" : "",
                    preview ? "selected" : "",
                  ].join(" ")}
                >
                  {!t && at !== i && (
                    <svg
                      class="ha-scenery"
                      aria-hidden="true"
                      viewBox="0 0 52 40"
                    >
                      {wet ? (
                        <>
                          <path
                            d="M4 4Q8 7 12 4T20 4M30 34Q34 37 38 34T46 34"
                            stroke="#b3efdc"
                            stroke-width="1.6"
                            fill="none"
                          />
                          {(r * 5 + x * 3) % 7 <= 1 ? (
                            <g
                              transform={
                                i % 2 ? "translate(53)scale(-1 1)" : ""
                              }
                            >
                              <path
                                d="M10 12L20 17Q32 8 41 20Q32 32 20 23L10 28Z"
                                fill={i % 3 === 0 ? "#ffde6e" : "#8de2c3"}
                              />
                              <circle cx="35" cy="19" r="1.5" fill="#214663" />
                            </g>
                          ) : (
                            <path
                              d="M38 21a3 3 0 1 1 0 .01M30 13a2 2 0 1 1 0 .01"
                              fill="none"
                              stroke="#def7e5"
                              stroke-width="1.2"
                            />
                          )}
                        </>
                      ) : (
                        <>
                          <path
                            d="M1 32Q12 26 24 31T51 30M-1 37Q9 32 24 36T54 35"
                            fill="none"
                            stroke="#ffe8ae"
                            stroke-width="2"
                          />
                          <path
                            fill="#866a55"
                            d="M6 4H10V8H6ZM14 8H17V10H14ZM42 24H45V28H42Z"
                          />
                          {i % 2 === 0 ? (
                            <path
                              d="M23 26Q13 4 20 5Q27 8 25 23Q25 5 33 8Q36 17 23 26"
                              fill="#59835b"
                            />
                          ) : (
                            <path
                              d="M23 26L13 19Q24 2 36 17L28 26Z"
                              fill="#e2d0a0"
                              stroke="#ae7e49"
                              stroke-width="1.8"
                            />
                          )}
                        </>
                      )}
                    </svg>
                  )}
                  {race.cells.includes(i) && <i>★</i>}
                  {t ? (
                    <span class={own ? "mine" : "their"}>
                      <PieceArt kind={t.kind} active={!!active(i)} />
                    </span>
                  ) : at === i && card ? (
                    <CardArt card={card} />
                  ) : null}
                </button>
              );
            }),
          )}
        </div>
      </div>
      <div class="ha-info">
        {d.pick
          ? "已密封 · " +
            ports[d.dock] +
            " · " +
            CARD_NAMES[d.pick.card as Card]
          : !card
            ? "★ " + race.task + " +" + race.bonus
            : discard
              ? "无有效目标，按规则弃牌"
              : dock < 0
                ? "选择上方港口，押一艘货船"
                : !ready
                  ? isBoat && from < 0
                    ? "选要移动的棋子"
                    : "点亮格选择落点"
                  : "暗选 " +
                    ports[dock] +
                    " · 预估基础分 +" +
                    trial!.gained[q]}
        <b>{Math.max(0, Math.ceil((d.deadline - p.now) / 1000))}秒</b>
      </div>
      {!d.pick && (
        <div class="ha-hand">
          {d.hand.map((t: Card, i: number) => (
            <button
              data-sea={i}
              class={k === i ? "on" : ""}
              disabled={locked}
              onClick={() => {
                selectCard(i);
                target(-1);
                selectFrom(-1);
                setExtra(0);
              }}
            >
              <CardArt card={t} />
              <small>{desc[t]}</small>
            </button>
          ))}
        </div>
      )}
      <div class="ha-row">
        {!d.pick && (
          <>
            {[-1, 1, 2].map((x) => (
              <button
                class={extra === x ? "on" : ""}
                disabled={
                  locked ||
                  !card ||
                  discard ||
                  (x === 2
                    ? !d.shells[q] || (card !== "lamp" && card !== "coral")
                    : !d.helm[q])
                }
                onClick={() => setExtra(extra === x ? 0 : x)}
              >
                {x === 2 ? "贝盾" : x < 0 ? "退潮" : "涨潮"}
              </button>
            ))}
          </>
        )}
        <button
          class="ha-send"
          data-sail
          disabled={locked || (!d.pick && (!plan || dock < 0))}
          onClick={move}
        >
          {d.pick ? "撤回" : discard ? "弃牌出航" : "出航"}
        </button>
      </div>
      <div class="ha-detail">
        {d.turn < 4
          ? "每两列一港，有得分棋就能送货 +2"
          : d.turn < 8
            ? "不能连续走同一港，得分棋送货 +2"
            : "换港送货，按得分棋数 +1，最高 4"}
        。撞港比得分棋数，同数都落空。
      </div>
      {last && (
        <div class="ha-result">
          上轮　我 +{last.gained[q]}（运费 {d.freight[q]}）　对方 +
          {last.gained[foe]}（运费 {d.freight[foe]}）
        </div>
      )}
    </div>
  );
}
