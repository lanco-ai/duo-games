// 实时房间使用带港口的 Harbor57，异步大厅棋桌继续使用 TideBoard。
// 基础潮汐规则由实时和异步对局共享，运费只在实时房间结算。
import { useEffect, useMemo, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { useGame, type GameProps } from "./common";
import type { Profile, Seat } from "../../../shared/protocol";
import {
  EFFECT,
  TideChart,
  TideGrid,
  TideCards,
  TideGlyph,
  TideScore,
  TideReveal,
} from "./TideKit";
import {
  CARD_NAMES,
  TURNS,
  boatTargets,
  hasTarget,
  netTargets,
  placeTargets,
  resolve,
  type Card,
  type Piece,
  type Play,
  type TideState,
  type TurnRecord,
} from "../../../shared/games/tide/rules";
import "./tide.css";
import "./tide-race.css";
import { Harbor57 } from "./Harbor57";

export default function Tide(p: GameProps) {
  const send = useGame(p);
  return (
    <Harbor57 key={p.view.run + "-" + p.view.data.turn} p={p} send={send} />
  );
}

export interface TideBoardProps {
  d: Record<string, any>;
  seat: Seat;
  profiles: [Profile | null, Profile | null];
  now: number;
  disabled: boolean;
  send: (command: string, payload?: any) => Promise<unknown>;
  runKey: string;
  /** 放在回合标记旁边的控件（异步对局的“实时”开关） */
  extra?: ComponentChildren;
  /** 有返回键时显示在左上角（异步对局的浮层） */
  back?: () => void;
  /** 棋盘下方的附加内容（结束这局） */
  footer?: ComponentChildren;
  /** 侧栏顶部的一行说明（异步对局开局时：带了几张岛上的牌） */
  note?: ComponentChildren;
}
export function TideBoard(p: TideBoardProps) {
  const d = p.d,
    send = p.send,
    me = p.seat,
    other = (1 - me) as Seat;
  const [card, setCard] = useState<number | null>(null),
    [from, setFrom] = useState<number | null>(null),
    [target, setTarget] = useState<number | null>(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setCard(null);
    setFrom(null);
    setTarget(null);
  }, [d.turn, p.runKey]);

  const board: (Piece | null)[] = d.board;
  const last: TurnRecord | null = d.last;
  const name = (seat: Seat) =>
    seat === me ? "你" : p.profiles[seat]?.nickname || "TA";
  const chosen: Card | null = card !== null ? d.hand[card] : null;
  // Forecast from public pieces, known tides and our own hand only.
  const state: TideState = {
    board,
    turn: d.turn,
    tides: d.tides,
    hands: me === 0 ? [d.hand, []] : [[], d.hand],
    decks: [[], []],
    scores: [0, 0],
    history: [],
  };

  const options = useMemo(() => {
    if (!chosen || d.pick) return new Set<number>();
    if (chosen === "boat")
      return new Set(
        from === null
          ? board.flatMap((x, i) =>
              x?.owner === me && boatTargets(board, i).length ? [i] : [],
            )
          : boatTargets(board, from),
      );
    if (chosen === "net") return new Set(netTargets(board, me));
    if (chosen === "wave") return new Set<number>();
    return new Set(placeTargets(state, me, chosen));
  }, [chosen, from, d.turn, d.pick, p.runKey]);

  const finished = d.turn >= TURNS;
  const level = d.tides[Math.min(d.turn, TURNS - 1)];

  const left = Math.max(0, Math.ceil((d.deadline - p.now) / 1000));
  const discard = !!chosen && !hasTarget(state, me, chosen);
  const ready =
    chosen === "wave" ||
    discard ||
    (chosen === "boat" ? from !== null && target !== null : target !== null);
  const plan: Play | null =
    !chosen || !ready || d.pick || finished
      ? null
      : discard || chosen === "wave"
        ? { card: chosen }
        : chosen === "boat"
          ? { card: chosen, at: from!, to: target! }
          : { card: chosen, at: target! };
  const preview = d.pick ?? plan;
  const trial = preview
    ? resolve(state, me === 0 ? [preview, null] : [null, preview])
    : null;
  const next =
    trial && trial.turn < TURNS
      ? resolve(trial, [null, null]).history.at(-1)
      : null;
  const reveal = !!last && !chosen && !d.pick;
  const forecast = trial?.history.at(-1);
  async function play() {
    if (!plan || busy || p.disabled) return;
    const payload = { turn: d.turn, ...plan };
    setBusy(true);
    try {
      await send("play", payload);
    } finally {
      setBusy(false);
    }
  }
  function tap(i: number) {
    if (!options.has(i)) return;
    if (chosen === "boat" && from === null) setFrom(i);
    else setTarget(i === target ? null : i);
  }
  const hint = !chosen
    ? "选一张牌"
    : discard
      ? "没有目标，弃掉这张"
      : chosen === "wave"
        ? "出牌 · 浪"
        : chosen === "boat" && from === null
          ? "点你要挪的棋子"
          : chosen === "boat" && target === null
            ? "点船要去的格子"
            : target === null
              ? "点亮格选择落点"
              : "出牌 · " + CARD_NAMES[chosen];

  return (
    <section class="tide-stage overlay" data-testid="tide-stage">
      <header class="tide-hud">
        {p.back && (
          <button class="tide-round" aria-label="收起棋盘" onClick={p.back}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 5L8 12L15 19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
        <b>潮汐棋</b>
        <div>
          {d.deadline > 0 && !finished && (
            <span class={"tide-clock" + (left <= 5 ? " urgent" : "")}>
              {left}秒
            </span>
          )}
          {p.extra}
        </div>
      </header>
      <div class="tide-main">
        <TideScore
          profiles={p.profiles}
          me={me}
          scores={d.scores}
          picked={d.picked}
          turn={d.turn}
          title={finished ? "终局" : d.deadline > 0 ? "实时对弈" : "慢棋"}
        />
        <TideChart tides={d.tides} turn={d.turn} />
        <TideGrid
          me={me}
          profiles={p.profiles}
          board={board}
          level={level}
          selected={chosen}
          options={options}
          from={from}
          at={target}
          pick={d.pick}
          trial={forecast}
          last={reveal ? last : null}
          disabled={busy || p.disabled || !!d.pick}
          tap={tap}
        />
        {reveal && last ? (
          <TideReveal me={me} last={last} />
        ) : (
          !finished &&
          !d.pick && (
            <div class="tide-future" role="status">
              {trial ? (
                <span>
                  预估 你 +{trial.scores[me]} · TA +{trial.scores[other]}
                  {next && " · 下轮不动 +" + next.gained[me]}
                </span>
              ) : !chosen ? (
                <span>{p.note || "双方出牌后揭晓，可以先收起棋盘。"}</span>
              ) : (
                <span>
                  {CARD_NAMES[chosen]} · {EFFECT[chosen]}
                </span>
              )}
              {from !== null && chosen === "boat" ? (
                <button
                  disabled={busy || p.disabled}
                  onClick={() => {
                    setFrom(null);
                    setTarget(null);
                  }}
                >
                  重选起点
                </button>
              ) : (
                d.deck > 0 && <small>余牌 {d.deck}</small>
              )}
            </div>
          )
        )}
        {!finished &&
          (d.pick ? (
            <div class="tide-waiting">
              <TideGlyph card={d.pick.card} />
              <div>
                <strong>已出{CARD_NAMES[d.pick.card as Card]}</strong>
                <span>
                  {d.picked[other] ? "马上揭晓" : "等 " + name(other) + " 出牌"}
                </span>
              </div>
              <button
                class="tide-chip"
                disabled={p.disabled || d.picked[other]}
                onClick={() => void send("retract", { turn: d.turn })}
              >
                收回
              </button>
            </div>
          ) : (
            <>
              <TideCards
                hand={d.hand}
                selected={card ?? -1}
                disabled={p.disabled || busy}
                select={(i) => {
                  setCard(i < 0 ? null : i);
                  setFrom(null);
                  setTarget(null);
                }}
              />
              <button
                class="tide-go"
                disabled={p.disabled || !ready || busy}
                onClick={() => void play()}
              >
                {hint}
              </button>
            </>
          ))}
      </div>
      {p.footer}
    </section>
  );
}
