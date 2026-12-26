// 潮汐棋的棋盘界面。实时对局（房间里）和异步对局（大厅的棋桌）共用 TideBoard。
// 规则全在 shared/games/tide/rules.ts，这里只负责画面、选牌选格和结算反馈。
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { useGame, type GameProps } from "./common";
import type { Profile, Seat } from "../../../shared/protocol";
import { Critter } from "../art/ui";
import { CardArt, CardBack, PieceArt } from "../art/tide";
import {
  CARD_NAMES,
  COLS,
  FLAT,
  ROWS,
  TURNS,
  boatTargets,
  flooded,
  hasTarget,
  netTargets,
  placeTargets,
  tideRace,
  resolve,
  side,
  type Card,
  type Outcome,
  type Piece,
  type Play,
  type TideState,
  type TurnRecord,
} from "../../../shared/games/tide/rules";
import "./tide.css";
import "./tide-race.css";
import { Coastline } from "./TideCoast";
import "./TideCoast.css";

function Buoy() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" class="tr-buoy">
      <path fill="#995838" stroke="#553520" d="M18 5h4v23h-4z" />
      <path fill="#ffb235" stroke="#79451d" d="M22 4L37 11L22 18Z" />
      <path
        fill="#ffdc67"
        stroke="#904823"
        stroke-width="2"
        d="M5 31L9 24H30L35 31L31 36H9Z"
      />
      <path stroke="#fffbe5" stroke-width="3" d="M16 27h7" />
    </svg>
  );
}
function Cape({ stage }: { stage: number }) {
  return (
    <svg viewBox="0 0 110 48" aria-hidden="true">
      <circle
        cx="76"
        cy="18"
        r="14"
        fill={stage === 3 ? "#ffedab" : "#ffd286"}
      />
      <path fill="#368989" d="M0 43L15 22L29 26L50 10L75 36L96 18L110 42Z" />
      <path fill="#176071" d="M0 36L30 32L40 43L70 39L83 27L110 36V48H0Z" />
      <path
        fill="#fff9d9"
        stroke="#24404c"
        stroke-width="1.2"
        d="M21 35L25 10H37L41 35Z"
      />
      <path fill="#df6342" d="M22 28L39 21L38 15L23 22Z" />
      <path
        fill="#ffdb75"
        stroke="#233c50"
        stroke-width="2"
        d="M24 11V6H38V11Z"
      />
      <path fill="#e65041" stroke="#542b2f" d="M21 6L31 1L41 6Z" />
      <path
        d="M7 40H22M28 42H59M61 45H86M72 41H79"
        stroke="#a7eee3"
        stroke-width="2"
      />
      <path fill="#ffebce" d="M49 16L73 14L67 17L58 17L54 24L51 19L44 18Z" />
    </svg>
  );
}

const EFFECT: Record<Card, string> = {
  lamp: "干地上每回合 1 分",
  coral: "水下每回合 1 分",
  stone: "挡住身后的水",
  boat: "挪一枚子 2 格",
  net: "收走相邻敌子",
  wave: "对方潮位 +1",
};
const OUTCOME: Record<Outcome, string> = {
  ok: "",
  clash: "撞格落空",
  blocked: "格子被占",
  missed: "没网到",
  timeout: "超时弃牌",
  discard: "弃牌",
};

export default function Tide(p: GameProps) {
  const send = useGame(p);
  return (
    <TideBoard
      d={p.view.data}
      seat={p.seat}
      profiles={p.room.profiles}
      now={p.now}
      disabled={p.disabled}
      send={send}
      runKey={p.view.run}
      compact
    />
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
  /** 房间里的实时对局：空间紧，结算浮在棋盘上几秒后淡出 */
  compact?: boolean;
}

/** 潮汐曲线：12 回合的潮位，当前回合标出数字 */
function TideChart({ tides, turn }: { tides: number[]; turn: number }) {
  const W = 240,
    H = 56,
    x = (i: number) => ((i + 0.5) / TURNS) * W,
    y = (t: number) => H - 15 - (t * (H - 30)) / 3;
  const line = tides.map((t, i) => `${i ? "L" : "M"}${x(i)} ${y(t)}`).join(" ");
  const now = Math.min(turn, TURNS - 1);
  return (
    <div
      class="tide-chart"
      aria-label={`潮汐表，这一回合潮位 ${tides[now]}，下一回合 ${tides[now + 1] ?? "—"}`}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d={`${line} L${x(TURNS - 1)} ${H} L${x(0)} ${H}Z`}
          class="tide-chart-water"
        />
        <path d={line} class="tide-chart-line" />
        <rect
          x="0"
          y="0"
          width={x(now) - W / TURNS / 2}
          height={H}
          class="tide-chart-past"
        />
      </svg>
      <span class="tide-chart-label" aria-hidden="true">
        潮位
      </span>
      <span
        class="tide-chart-now"
        style={{
          left: `${((now + 0.5) / TURNS) * 100}%`,
          top: `${(y(tides[now]) / H) * 100}%`,
        }}
      >
        {tides[now]}
      </span>
    </div>
  );
}

export function TideBoard(p: TideBoardProps) {
  const d = p.d,
    send = p.send,
    me = p.seat,
    other = (1 - me) as Seat;
  const [trim, setTrim] = useState<0 | -1 | 1>(0);
  const [shell, shield] = useState(false);
  const race = d.helm ? tideRace(d.turn) : null;
  const [card, setCard] = useState<number | null>(null),
    [from, setFrom] = useState<number | null>(null),
    [target, setTarget] = useState<number | null>(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setCard(null);
    setTrim(0);
    shield(false);
    setFrom(null);
    setTarget(null);
  }, [d.turn, p.runKey]);

  const board: (Piece | null)[] = d.board;
  const last: TurnRecord | null = d.last;
  const name = (seat: Seat) =>
    seat === me ? "你" : p.profiles[seat]?.nickname || "TA";
  const color = (seat: Seat) => p.profiles[seat]?.color || "#FF6B6B";
  const chosen: Card | null = card !== null ? d.hand[card] : null;
  // Forecast from public pieces, known tides and our own hand only.
  const state: TideState = {
    board,
    helm: d.helm,
    shells: d.shells,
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
  }, [chosen, from, d.turn, d.pick]);

  const finished = d.turn >= TURNS;
  const level = d.tides[Math.min(d.turn, TURNS - 1)];

  const rows = me === 0 ? [6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6];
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
  if (plan && trim && !discard && d.helm?.[me]) plan.trim = trim;
  const shieldable =
    d.shells?.[me] && !discard && (chosen === "coral" || chosen === "lamp");
  if (plan && shell && shieldable) plan.shell = true;
  const trial = plan
    ? resolve(state, me === 0 ? [plan, null] : [null, plan])
    : null;
  const next =
    trial && trial.turn < TURNS
      ? resolve(trial, [null, null]).history.at(-1)
      : null;
  const reveal = !!last && !chosen && !d.pick;
  const forecast = trial?.history.at(-1);
  const water = (i: number) =>
    flooded(forecast?.board ?? board, i, forecast?.tide ?? [level, level]);

  // 结算后：哪些棋子刚得了分（按结算时的潮位）
  const scored = useMemo(() => {
    if (!last) return new Set<number>();
    return new Set(
      last.board.flatMap((x, i) => {
        if (!x || x.kind === "stone") return [];
        const wet = flooded(last.board, i, last.tide);
        return (x.kind === "lamp" && !wet) || (x.kind === "coral" && wet)
          ? [i]
          : [];
      }),
    );
  }, [last?.turn, p.runKey]);
  // 分数变化时数字跳一下
  const prev = useRef<[number, number]>(d.scores);
  const [pop, setPop] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const gain: [number, number] = [
      d.scores[0] - prev.current[0],
      d.scores[1] - prev.current[1],
    ];
    prev.current = d.scores;
    if (gain[0] || gain[1]) setPop(gain);
    const t = setTimeout(() => setPop([0, 0]), 1600);
    return () => clearTimeout(t);
  }, [d.scores[0], d.scores[1]]);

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
      ? "弃掉这张"
      : chosen === "wave"
        ? "出牌 · 浪"
        : chosen === "boat" && from === null
          ? "点你要挪的棋子"
          : chosen === "boat" && target === null
            ? "点船要去的格子"
            : target === null
              ? "点一个亮着的格子"
              : "出牌 · " + CARD_NAMES[chosen];

  const scoreSide = (seat: Seat) => (
    <div
      class={"tide-side" + (seat === me ? " me" : "")}
      style={{ "--player": color(seat) }}
    >
      <span class="tide-avatar">
        <Critter
          avatar={p.profiles[seat]?.avatar}
          color={color(seat)}
          mood={d.picked[seat] ? "joy" : "normal"}
          size={40}
          shadow={false}
        />
        {seat !== me && !finished && (
          <i
            class={"tide-status" + (d.picked[seat] ? " done" : "")}
            aria-label={d.picked[seat] ? "已出牌" : "在想"}
          >
            {d.picked[seat] ? "✓" : "…"}
          </i>
        )}
      </span>
      <span class="tide-name">{name(seat)}</span>
      <b
        class={"tide-score" + (pop[seat] ? " pop" : "")}
        key={seat + ":" + d.scores[seat]}
      >
        {d.scores[seat]}
      </b>
      {pop[seat] > 0 && <em class="tide-gain">+{pop[seat]}</em>}
    </div>
  );

  const revealCard = reveal && (
    <div class="tide-reveal" role="status" key={"r" + last!.turn}>
      <h4>第 {last!.turn + 1} 回合</h4>
      <div class="tide-reveal-cards">
        {([me, other] as Seat[]).map((s) => {
          const play = last!.plays[s];
          return (
            <div
              class={"tide-mini" + (s === me ? " me" : "")}
              style={{ "--player": color(s) }}
            >
              <span class="tide-mini-card">
                {play ? <CardArt card={play.card} /> : <CardBack />}
              </span>
              <span class="tide-mini-text">
                <b>{name(s)}</b>
                <span>
                  {play ? CARD_NAMES[play.card] : "没出牌"}
                  {play?.shell ? " 贝盾" : ""}
                  {play?.trim ? (play.trim > 0 ? " 涨潮" : " 退潮") : ""}
                </span>
                {!!last!.pearls?.[s] && <em>金标 +{last!.pearls[s]}</em>}
                {OUTCOME[last!.outcomes[s]] && (
                  <em>{OUTCOME[last!.outcomes[s]]}</em>
                )}
              </span>
              <strong>+{last!.gained[s]}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      class={
        "tide-stage" +
        (p.back ? " overlay" : "") +
        (p.compact ? " compact" : "") +
        (race ? " tr-race tr-race-" + race.bonus : "")
      }
      data-testid="tide-stage"
    >
      <header class="tide-hud">
        {p.back && (
          <button class="tide-round" aria-label="收起棋盘" onClick={p.back}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        )}
        <div class="tide-scoreboard">
          {scoreSide(me)}
          <span class="tide-vs">:</span>
          {scoreSide(other)}
        </div>
        <div class="tide-turn">
          <b>
            {Math.min(d.turn + 1, TURNS)}
            <small>/{TURNS}</small>
          </b>
          {d.deadline > 0 && !finished && (
            <span
              class={"tide-clock" + (left <= 5 ? " urgent" : "")}
              style={{ "--left": left / 30 }}
            >
              {left}
            </span>
          )}
          {p.extra}
        </div>
      </header>

      {race && (
        <div class="tr-cape">
          <Cape stage={race.bonus} />
          <b>{race.title}</b>
          <span>
            {race.task} +{race.bonus}
          </span>
        </div>
      )}
      <div class="tide-main">
        <TideChart tides={d.tides} turn={d.turn} />
        <div class="tide-bay-wrap">
          {p.compact && revealCard}
          <div
            class={"tide-bay" + (options.size ? " choosing" : "")}
            role="grid"
            aria-label="潮汐棋盘"
            style={{ "--cols": COLS, "--rows": ROWS }}
          >
            {race && <Coastline rows={rows} wet={water} stage={race.bonus} />}
            {rows.flatMap((r) =>
              Array.from({ length: COLS }, (_, c) => {
                const i = r * COLS + c,
                  piece = board[i],
                  s = side(i),
                  wet = water(i),
                  isOption = options.has(i),
                  mineLast =
                    reveal &&
                    (last!.plays[me]?.at === i || last!.plays[me]?.to === i),
                  theirLast =
                    reveal &&
                    (last!.plays[other]?.at === i ||
                      last!.plays[other]?.to === i),
                  caught = reveal && last!.captured.includes(i),
                  picked =
                    (d.pick && (d.pick.at === i || d.pick.to === i)) ||
                    i === target ||
                    i === from;
                const active = piece
                  ? piece.kind === "lamp"
                    ? !wet
                    : piece.kind === "coral"
                      ? wet
                      : false
                  : false;
                return (
                  <button
                    key={i}
                    data-cell={i}
                    class={[
                      "tide-cell",
                      s === null ? "flat" : s === me ? "mine" : "theirs",
                      wet && "wet",
                      r === FLAT && "flat-row",
                      isOption && "option",
                      race?.cells.includes(i) && "tr-goal",
                      picked && "picked",
                      picked && (d.pick?.shell || plan?.shell) && "tr-shield",
                      mineLast && "last-mine",
                      theirLast && "last-theirs",
                      caught && "caught",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{ "--me": color(me), "--them": color(other) }}
                    aria-label={`${r + 1}行${c + 1}列${wet ? " 水下" : ""}${piece ? " " + (piece.owner === me ? "你的" : name(other) + "的") + CARD_NAMES[piece.kind] + (active ? " 得分中" : "") : ""}`}
                    disabled={!isOption}
                    onClick={() => tap(i)}
                  >
                    {race?.cells.includes(i) && <Buoy />}
                    {piece && (
                      <span
                        class={
                          "tide-token" +
                          (active ? " active" : "") +
                          (piece.owner === me ? " own" : "")
                        }
                        style={{ "--owner": color(piece.owner) }}
                      >
                        <PieceArt
                          kind={piece.kind}
                          active={piece.kind === "stone" || active}
                        />
                      </span>
                    )}
                    {!piece &&
                      picked &&
                      (chosen || d.pick) &&
                      (d.pick?.card ?? chosen) !== "net" &&
                      (d.pick?.card ?? chosen) !== "boat" && (
                        <span class="tide-ghost">
                          <PieceArt kind={(d.pick?.card ?? chosen) as "lamp"} />
                        </span>
                      )}
                    {reveal && scored.has(i) && piece && (
                      <em class="tide-plus" key={"p" + last!.turn}>
                        +1
                      </em>
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </div>

        <aside class="tide-panel">
          {p.note && <p class="tide-note">{p.note}</p>}
          {reveal && !p.compact && revealCard}
          {finished ? null : d.pick ? (
            <div class="tide-waiting">
              <span class="tide-played">
                <CardBack />
                <span class="tide-played-face">
                  <CardArt card={d.pick.card} />
                </span>
              </span>
              <span class="tide-waiting-text">
                <b>已出{CARD_NAMES[d.pick.card as Card]}</b>
                <span>
                  {d.picked[other] ? "马上揭晓" : "等 " + name(other) + " 出牌"}
                </span>
              </span>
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
              <div class="tide-hand" role="listbox" aria-label="手牌">
                {d.hand.map((c: Card, i: number) => (
                  <button
                    data-hand={c}
                    role="option"
                    aria-selected={card === i}
                    aria-label={CARD_NAMES[c] + "：" + EFFECT[c]}
                    class={"tide-card" + (card === i ? " selected" : "")}
                    disabled={p.disabled}
                    onClick={() => {
                      setCard(card === i ? null : i);
                      setTrim(0);
                      shield(false);
                      setFrom(null);
                      setTarget(null);
                    }}
                  >
                    <CardArt card={c} />
                    <b>{CARD_NAMES[c]}</b>
                    <small>{EFFECT[c]}</small>
                  </button>
                ))}
                {d.deck > 0 && (
                  <span class="tide-deck" aria-label={`牌堆还有 ${d.deck} 张`}>
                    <CardBack />
                    <b>{d.deck}</b>
                  </span>
                )}
              </div>
              {race && (
                <div class="tr-sail">
                  <span>
                    {!chosen
                      ? "灯和珊瑚可加贝盾"
                      : discard
                        ? "弃牌不消耗风帆"
                        : EFFECT[chosen]}
                    <small>
                      {shell
                        ? "抢位优先，防网"
                        : d.helm[me]
                          ? "每段一次调潮"
                          : "风帆已用"}{" "}
                      · 潮位 {forecast?.tide[me] ?? level}
                    </small>
                  </span>
                  {d.shells && (
                    <button
                      data-shell
                      disabled={p.disabled || !shieldable || busy}
                      aria-pressed={shell}
                      onClick={() => {
                        setTrim(0);
                        shield(!shell);
                      }}
                    >
                      {d.shells[me] ? "贝盾" : "已用"}
                    </button>
                  )}
                  {([-1, 1] as const).map((n) => (
                    <button
                      data-trim={n}
                      disabled={
                        p.disabled || !d.helm[me] || !chosen || discard || busy
                      }
                      aria-pressed={n === trim}
                      onClick={() => {
                        shield(false);
                        setTrim(trim === n ? 0 : n);
                      }}
                    >
                      {n < 0 ? "退潮 −1" : "涨潮 +1"}
                    </button>
                  ))}
                </div>
              )}
              {(trial || (from !== null && chosen === "boat")) && (
                <div class="tide-future" role="status">
                  {trial && (
                    <span>
                      预估 你 +{trial.scores[me]} / TA +{trial.scores[other]}
                      {!!forecast?.pearls?.[me] && (
                        <b>（含金标 {forecast.pearls[me]}）</b>
                      )}
                      {next && <strong> · 下轮不动 +{next.gained[me]}</strong>}
                    </span>
                  )}
                  {from !== null && chosen === "boat" && (
                    <button
                      disabled={busy || p.disabled}
                      onClick={() => {
                        setFrom(null);
                        setTarget(null);
                      }}
                    >
                      重选起点
                    </button>
                  )}
                </div>
              )}
              <button
                class={"tide-go" + (busy ? " busy" : "")}
                disabled={p.disabled || !ready || busy}
                onClick={() => void play()}
              >
                {hint}
              </button>
            </>
          )}
          {p.footer}
        </aside>
      </div>
    </section>
  );
}
