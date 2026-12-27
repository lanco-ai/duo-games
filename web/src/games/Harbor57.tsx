import type { GameProps } from "./common";
import { useState } from "preact/hooks";
import {
  TideScore,
  TideChart,
  TideGrid,
  TideCards,
  TideGlyph,
  TideReveal,
} from "./TideKit";
import {
  CARD_NAMES,
  boatTargets,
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
export function Harbor57({
  p,
  send,
}: {
  p: GameProps;
  send: (c: string, p?: any) => Promise<unknown>;
}) {
  const d = p.view.data,
    q = p.seat;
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
  const preview = d.pick ?? plan;
  const trial = preview
    ? resolve(state, q === 0 ? [preview, null] : [null, preview]).history.at(-1)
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

  const show = d.pick ? d.dock : dock;
  const left = Math.max(0, Math.ceil((d.deadline - p.now) / 1000));
  const hint = d.pick
    ? "已选" + ports[show] + " · 等搭档出牌"
    : !card
      ? show < 0
        ? "选港口，再挑一张牌"
        : "已选" + ports[show] + "，请挑一张牌"
      : discard
        ? show < 0
          ? "没有目标，选港口后弃牌"
          : "没有目标，本轮弃牌"
        : !ready
          ? isBoat && from < 0
            ? "选一枚自己的棋子"
            : isBoat
              ? "选两步内的空格"
              : "点亮格选择落点"
          : show < 0
            ? "选择送货港口"
            : "预估基础分 +" +
              trial!.gained[q] +
              (extra === 2
                ? " · 贝盾保护"
                : extra
                  ? " · 潮位 " + trial!.tide[q]
                  : "");
  return (
    <section class="ha57 tide-stage" data-testid="tide-stage">
      <TideScore
        me={q}
        profiles={p.room.profiles}
        scores={d.scores}
        title={race.title}
        turn={d.turn}
        picked={d.picked}
      />
      <TideChart tides={d.tides} turn={d.turn} />
      <div class="ha-shores">
        {ports.map((port, i) => {
          const resting = d.turn >= 4 && d.previous[q] === i;
          return (
            <button
              type="button"
              class={show === i ? "on" : ""}
              data-port={i}
              aria-pressed={show === i}
              disabled={locked || !!d.pick || resting}
              onClick={() => choose(i)}
            >
              {resting ? "" : show === i ? "✓ " : ""}
              {port}
              {resting ? " · 休" : ""}
            </button>
          );
        })}
      </div>
      <TideGrid
        me={q}
        profiles={p.room.profiles}
        board={board}
        level={level}
        selected={card ?? null}
        options={new Set(options)}
        dock={show}
        race={race}
        from={from}
        at={at}
        pick={d.pick}
        trial={trial}
        disabled={locked || !!d.pick}
        last={!card && !d.pick ? last : null}
        tap={(i) =>
          isBoat && from < 0 ? selectFrom(i) : target(at === i ? -1 : i)
        }
      />
      <div class="ha-info" role="status">
        {last && !card && !d.pick && show < 0 ? (
          <TideReveal me={q} last={last} freight={d.freight} />
        ) : (
          <strong>{hint}</strong>
        )}
        {!d.pick && isBoat && from >= 0 && (
          <button
            disabled={locked}
            onClick={() => {
              target(-1);
              selectFrom(-1);
            }}
          >
            重选起点
          </button>
        )}
        <span class={"tide-clock" + (left <= 5 ? " urgent" : "")}>
          {left}秒
        </span>
      </div>
      {!d.pick && (
        <TideCards
          live
          hand={d.hand}
          selected={k}
          disabled={locked}
          select={(i) => {
            selectCard(i);
            target(-1);
            selectFrom(-1);
            setExtra(0);
          }}
        />
      )}
      <div class="ha-row">
        {d.pick ? (
          <span class="ha-sealed">
            <TideGlyph card={d.pick.card} />
            已出{CARD_NAMES[d.pick.card as Card]}
            {d.pick.shell
              ? " · 贝盾"
              : d.pick.trim === 1
                ? " · 涨潮"
                : d.pick.trim === -1
                  ? " · 退潮"
                  : ""}
          </span>
        ) : (
          [-1, 1, 2].map((x) => (
            <button
              class={extra === x ? "on" : ""}
              aria-pressed={extra === x}
              data-trim={x !== 2 ? x : undefined}
              data-shell={x === 2 ? true : undefined}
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
              {x === 2
                ? d.shells[q]
                  ? "贝盾"
                  : "盾已用"
                : x === -1
                  ? "退潮"
                  : "涨潮"}
            </button>
          ))
        )}
        <button
          class="ha-send tide-go"
          data-sail
          disabled={locked || (!d.pick && (!plan || dock < 0))}
          onClick={move}
        >
          {d.pick ? "收回" : discard ? "弃牌出航" : "出航"}
        </button>
      </div>
      <details class="ha-detail">
        <summary>
          <b>
            ✦ {race.task} +{race.bonus}
          </b>
          <span>航行规则</span>
        </summary>
        <p>
          {d.turn < 4
            ? "每两列一港，在所选港口有得分棋就能送货 +2。"
            : d.turn < 8
              ? "每轮要换港，所选港有得分棋就能送货 +2。"
              : "每轮要换港，所选港每颗得分棋加 1 运费，另加 1，最高 4。"}
          两人同港时，得分棋较多的一方送货，同数都落空。
        </p>
        <p>
          每四轮可调潮一次，让自己这侧潮位升降一级。贝盾能保护灯或珊瑚，优先抢格并挡网，同轮不能调潮。
        </p>
      </details>
    </section>
  );
}
