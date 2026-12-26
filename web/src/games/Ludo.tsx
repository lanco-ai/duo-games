import "./duet-aids.css";
import { useState, useEffect, useRef } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { Critter } from "../art/ui";
import { critterSVG, kindOf } from "../art/critter";
import { sfx } from "./sfx";
import "./ludo.css";
import { Panorama, StopIcon } from "./LudoTown";
import {
  ludoBoard,
  relayCap,
  relayPaths,
  cellInfo,
  pathPoint,
  zoneScenes,
  LUDO_W,
  LUDO_H,
} from "../../../shared/games/couple-ludo/board";
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
function Die({ n, rolling }: { n: number; rolling?: boolean }) {
  return (
    <span class={"ludo-die" + (rolling ? " rolling" : "")} aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <i class={PIPS[n]?.includes(i) ? "on" : ""} />
      ))}
    </span>
  );
}
/** A smooth road through every tile, with rounded U-turns between zones. */
function roadPath() {
  let d = "";
  for (let i = 0; i < 36; i++) {
    const p = pathPoint(i);
    if (!i) d = `M${p.x},${p.y}`;
    else {
      const q = pathPoint(i - 1);
      if (q.y !== p.y) {
        const side = p.x > 180 ? 1 : -1,
          cx = q.x + side * 34;
        d += ` C${cx},${q.y} ${p.x + side * 34},${p.y} ${p.x},${p.y}`;
      } else d += ` L${p.x},${p.y}`;
    }
  }
  return d;
}
const ROAD = roadPath();
export default function Ludo(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [draft, setDraft] = useState(""),
    [wordSeat, setWordSeat] = useState(0),
    [rolling, setRolling] = useState(false),
    [chapter, setChapter] = useState(""),
    [plan, setPlan] = useState<number | null>(null),
    lastZone = useRef<number[]>(
      d.positions.map((x: number) => ludoBoard[x].zone),
    );
  useEffect(() => {
    setWordSeat(0);
    setDraft("");
  }, [d.task?.id]);
  useEffect(() => {
    if (!d.dice.length) return;
    setRolling(true);
    sfx.lever();
    const t = setTimeout(() => setRolling(false), 650);
    return () => clearTimeout(t);
  }, [d.moves]);
  useEffect(() => {
    d.positions.forEach((x: number, seat: number) => {
      const zone = ludoBoard[x].zone;
      if (zone > lastZone.current[seat]) {
        setChapter(
          `${nickname(p, seat)} 进入「${zoneScenes[zone].name} · ${zoneScenes[zone].sub}」`,
        );
        sfx.heart();
        setTimeout(() => setChapter(""), 2200);
      }
      lastZone.current[seat] = zone;
    });
  }, [d.positions[0], d.positions[1]]);
  useEffect(() => setPlan(null), [d.turn, d.moves, d.phase]);
  const actor = p.local ? d.turn : p.seat,
    can = p.seat === d.turn || !!p.local;
  const act = (cmd: string, payload: any = {}, seat = actor) =>
    seat === p.seat
      ? send(cmd, payload)
      : p.local!.send({ type: "game", run: p.view.run, command: cmd, payload });
  const land = (die: number) =>
    Math.min(35, d.positions[d.turn] + die + d.bank[d.turn]);
  const preview =
    plan !== null
      ? [land(plan)]
      : d.phase === "choose" && can
        ? d.dice.map(land)
        : [];
  const forecast = (n: number) => {
    const to = land(n),
      kind = ludoBoard[to].kind;
    const effect: Record<string, string> = {
      finish: "抵达终点",
      truth: "回答后按评分再走 1 到 3 格",
      challenge: "配合完成可一起走 2 格",
      memory: "写下回忆，留在这一格",
      redline:
        Math.abs(to - d.positions[1 - d.turn]) > 10
          ? "落后的一方再走 3 格"
          : "相距未超过 10 格，不会触发",
      fork: "稳走 1 格或搏一次前进 4 格",
    };
    return to + " 格 · " + effect[kind];
  };
  const zoneIndex = ludoBoard[d.positions[d.turn]].zone;
  const routes = relayPaths(d.positions, d.dice, d.bank, d.turn);
  const partner = 1 - d.turn;
  const relay = d.phase === "relay";
  const choosing = relay ? partner : d.turn;
  const canSplit = p.local || partner === p.seat;
  const [splitPlan, pickSplit] = useState(0);
  const zoneTop = (z: number) => pathPoint(z * 7).y - 42;
  // Keep the chapter title clear of the player avatars.
  const labelStart = (zone: number) => {
    const xs = d.positions
      .filter((n: number) => n < 35 && ludoBoard[n].zone === zone)
      .map((n: number) => pathPoint(n).x);
    const preferred = zone % 2 ? [244, 119, 27] : [12, 116, 221];
    return (
      preferred.find((x) =>
        xs.every((p: number) => p < x - 27 || p > x + 125),
      ) ?? preferred[1]
    );
  };
  const who = (seat: number) =>
    seat === p.seat && !p.local ? "你" : nickname(p, seat);
  const taskKind =
    d.phase === "truth"
      ? "truth"
      : d.phase === "challenge"
        ? "challenge"
        : d.phase === "memory"
          ? "memory"
          : d.phase === "rate"
            ? "rate"
            : d.phase === "fork"
              ? "fork"
              : "";
  return (
    <section
      class="couple-new-stage ludo-stage lr-town"
      data-testid="ludo-stage"
      data-phase={d.phase}
      data-turn={d.turn}
      data-task={d.task?.kind || ""}
      data-state={JSON.stringify([
        d.phase,
        d.turn,
        d.positions,
        d.dice,
        d.checks,
        d.submitted,
      ])}
    >
      <header class="ludo-players">
        {[0, 1].map((seat) => {
          const profile = p.room.profiles[seat as 0 | 1],
            zone = ludoBoard[d.positions[seat]].zone;
          return (
            <div class={"ludo-player" + (choosing === seat ? " active" : "")}>
              <Critter
                avatar={profile?.avatar}
                color={profile?.color || (seat ? "#4D9DFF" : "#FF6B6B")}
                mood={d.turn === seat ? "joy" : "normal"}
                shadow={false}
                size={42}
              />
              <div>
                <b>{nickname(p, seat)}</b>
                <small>
                  {zoneScenes[zone].name} · {d.positions[seat]}/35
                </small>
                {d.bank[seat] > 0 && (
                  <small class="gift">🎁 TA 送的 +{d.bank[seat]} 步</small>
                )}
              </div>
              {choosing === seat && (
                <em>{relay ? "分骰子" : "轮到" + who(seat)}</em>
              )}
            </div>
          );
        })}
      </header>
      <div class="ludo-meta">
        <span>
          {d.victory === "versus" ? "较量" : "合作"} · 第{" "}
          {d.phase === "roll" ? d.moves + 1 : d.moves} 回合
        </span>
        <span>回忆 {d.memories.length}</span>
        <span>接力 {d.stamps[0].length + d.stamps[1].length} 次</span>
      </div>
      <div class="ludo-board-wrap">
        <svg
          class="ludo-board"
          viewBox={`0 0 ${LUDO_W} ${LUDO_H}`}
          aria-label="五个区域的三十六格心动路线"
        >
          <defs>
            {zoneScenes.map((z, i) => (
              <linearGradient id={"zone-sky-" + i} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color={z.sky[1]} />
                <stop offset="1" stop-color={z.sky[0]} />
              </linearGradient>
            ))}
          </defs>
          <rect width={LUDO_W} height="76" fill="#1d1640" />
          {Array.from({ length: 14 }, (_, i) => (
            <circle
              cx={(i * 53) % LUDO_W}
              cy={8 + ((i * 29) % 60)}
              r={i % 3 ? 1 : 1.8}
              fill="#fff"
              opacity=".8"
            />
          ))}
          {zoneScenes.map((z, i) => (
            <g class={"ludo-zone zone-" + i}>
              <rect
                y={zoneTop(i)}
                width={LUDO_W}
                height="84"
                fill={`url(#zone-sky-${i})`}
              />
              <Panorama zone={i} y={zoneTop(i)} />
              <text
                x={labelStart(i)}
                y={zoneTop(i) + 16}
                text-anchor="start"
                class="zone-label"
              >
                {z.name} · {z.sub}
                {d.stamps[d.turn].includes(i) ? " ✓" : ""}
              </text>
            </g>
          ))}
          <path d={ROAD} class="ludo-road-edge" />
          <path d={ROAD} class="ludo-road" />
          <text x="18" y="34" font-size="15" font-weight="bold" fill="#ffe7b8">
            承诺之旅
          </text>
          <path
            fill="#ffdf9e"
            d="M118 8Q102 32 133 31Q119 43 106 32Q91 15 118 8Z"
          />
          {ludoBoard.map((c, i) => {
            const at = pathPoint(i),
              finish = c.kind === "finish",
              target = relay
                ? routes[splitPlan]?.lead === i
                : preview.includes(i),
              partnerHere = relay && routes[splitPlan]?.companion === i;
            return (
              <g
                class={
                  "ludo-tile" +
                  (target ? " target" : "") +
                  (partnerHere ? " partner-target" : "")
                }
                transform={`translate(${at.x} ${at.y})`}
              >
                {finish ? (
                  <circle
                    r="20"
                    fill={cellInfo.finish.color}
                    class="tile-shape"
                  />
                ) : (
                  <rect
                    x="-16"
                    y="-16"
                    width="32"
                    height="32"
                    rx="9"
                    fill={cellInfo[c.kind].color}
                    class="tile-shape"
                  />
                )}
                <StopIcon kind={c.kind} />
                {partnerHere && (
                  <path
                    d="M-13 -20H13L0 -12Z"
                    fill="#86fff4"
                    stroke="#06584c"
                    stroke-width="2"
                  />
                )}
                {!finish && (
                  <text y="12" x="16" text-anchor="middle" class="tile-no">
                    {i}
                  </text>
                )}
              </g>
            );
          })}
          {[0, 1].map((seat) => {
            const at = pathPoint(d.positions[seat]),
              profile = p.room.profiles[seat as 0 | 1],
              same = d.positions[0] === d.positions[1],
              dx = same ? (seat ? 10 : -10) : 0;
            return (
              <g
                class={"ludo-token" + (d.turn === seat ? " active" : "")}
                style={{
                  transform: `translate(${at.x + dx - 22}px, ${at.y - 44}px)`,
                }}
              >
                <ellipse
                  cx="22"
                  cy="42"
                  rx="13"
                  ry="4"
                  fill="rgba(0,0,0,.25)"
                />
                <svg
                  width="44"
                  height="44"
                  viewBox="-4 -8 108 108"
                  dangerouslySetInnerHTML={{
                    __html: critterSVG(
                      kindOf(profile?.avatar),
                      profile?.color || (seat ? "#4D9DFF" : "#FF6B6B"),
                      d.turn === seat ? "joy" : "normal",
                      "stand",
                      false,
                    ),
                  }}
                />
              </g>
            );
          })}
        </svg>
        {chapter && <div class="ludo-chapter">{chapter}</div>}
      </div>
      {d.phase === "roll" && (
        <div class="ct-ludo">
          <div class="ct-tools" aria-label="预演骰子落点">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                aria-label={"预览 " + n + " 点落点"}
                aria-pressed={plan === n}
                onClick={() => setPlan(plan === n ? null : n)}
              >
                <Die n={n} />
              </button>
            ))}
          </div>
          <small>
            {plan === null ? "点小骰子看落点 · 不会走棋" : forecast(plan)}
          </small>
        </div>
      )}
      {d.event && d.event.length > 2 && (
        <p class="ludo-event" aria-live="polite">
          {d.event}
        </p>
      )}
      <div class="ludo-console">
        {d.phase === "roll" && (
          <div class="ludo-roll">
            <p>
              {can
                ? (p.local ? nickname(p, d.turn) + "，" : "") +
                  "摇一摇，投两颗骰子，只用其中一颗"
                : `等 ${nickname(p, d.turn)} 投骰子…`}
            </p>
            <button
              class="primary ludo-roll-button"
              aria-label="🎲 投掷两颗骰子"
              disabled={!can || p.disabled}
              onClick={() => void act("roll")}
            >
              投掷两颗骰子
            </button>
          </div>
        )}
        {relay && (
          <div class="lr-split">
            <p>
              {canSplit
                ? "你来分骰子，旅伴最多走 " + relayCap[zoneIndex] + " 格"
                : "等待 " + who(partner) + " 分骰子"}
            </p>
            <div class="lr-options">
              {routes.map(({ lead, companion }, i) => (
                <button
                  data-split={i}
                  aria-pressed={i === splitPlan}
                  disabled={p.disabled || !canSplit}
                  onClick={() => pickSplit(i)}
                >
                  <Die n={d.dice[i]} />
                  <b>
                    领队到 {lead} 格 · {cellInfo[ludoBoard[lead].kind].name}
                  </b>
                  <span>旅伴到 {companion} 格</span>
                </button>
              ))}
            </div>
            <div class="lr-split-actions">
              <button
                disabled={p.disabled}
                onClick={() =>
                  void act("passRelay", { moves: d.moves }, p.seat)
                }
              >
                返回选骰
              </button>
              {canSplit && (
                <button
                  class="primary lr-commit"
                  disabled={p.disabled}
                  onClick={() =>
                    void act(
                      "split",
                      { moves: d.moves, index: splitPlan },
                      partner,
                    )
                  }
                >
                  确认分配
                </button>
              )}
            </div>
            <small>只触发领队格的事件。旅伴不使用存步。</small>
          </div>
        )}
        {d.phase === "choose" && (
          <div class="ludo-choose">
            <p>
              {can
                ? plan === null
                  ? "选一颗骰子走，或者把大的那颗送给 TA"
                  : forecast(plan)
                : `${nickname(p, d.turn)} 正在挑骰子…`}
            </p>
            <div class="ludo-dice-row">
              {d.dice.map((n: number, index: number) => {
                const to = land(n),
                  cell = ludoBoard[to];
                return (
                  <button
                    class="ludo-die-card"
                    aria-label={`选 ${n} 点`}
                    disabled={!can || p.disabled}
                    onPointerEnter={() => setPlan(n)}
                    onPointerLeave={() => setPlan(null)}
                    onClick={() => void act("choose", { index })}
                  >
                    <Die n={n} rolling={rolling} />
                    <span>选 {n} 点</span>
                    <small>
                      → 第 {to} 格 {cellInfo[cell.kind].name}
                    </small>
                  </button>
                );
              })}
              <button
                class="ludo-die-card gift"
                aria-label="让一步 · 把大的那颗给 TA"
                disabled={!can || p.disabled}
                onClick={() => void act("gift")}
              >
                <svg viewBox="-16 -16 32 32" class="lr-present">
                  <StopIcon kind="memory" />
                </svg>
                <span>让一步</span>
                <small>
                  送出 +
                  {Math.min(
                    24 - d.bank[1 - d.turn],
                    Math.max(d.dice[0], d.dice[1]),
                  )}{" "}
                  步，TA 共存{" "}
                  {Math.min(
                    24,
                    d.bank[1 - d.turn] + Math.max(d.dice[0], d.dice[1]),
                  )}{" "}
                  步
                </small>
              </button>
            </div>
            {d.canRelay && can && (
              <button
                class="lr-invite"
                disabled={p.disabled}
                onClick={() => {
                  pickSplit(0);
                  void act("inviteRelay", { moves: d.moves });
                }}
              >
                邀请接力 · 让 TA 分两颗骰子
                <small>
                  {zoneScenes[zoneIndex].name}区每人一次，旅伴最多走{" "}
                  {relayCap[zoneIndex]} 格
                </small>
              </button>
            )}
          </div>
        )}
        {taskKind && (
          <div class={"ludo-card card-" + taskKind}>
            <div class="card-tag">
              {
                {
                  truth: "💬 真心话 · " + who(d.turn) + " 来回答",
                  challenge:
                    d.task?.kind === "word"
                      ? "🎯 默契挑战 · 两人同时写"
                      : "🎯 小挑战 · 一起完成",
                  memory: "🎁 回忆格 · 写下一段共同回忆",
                  rate: "💗 打分时间 · TA 的回答",
                  fork: "🌀 岔路口 · 选一条路",
                }[taskKind]
              }
            </div>
            {d.task && <p class="card-text">{d.task.text}</p>}
            {d.phase === "memory" && (
              <p class="card-text">
                在「{zoneScenes[ludoBoard[d.positions[d.turn]].zone].name}
                」这一站，你们有什么难忘的事？
              </p>
            )}
            {(((d.phase === "truth" || d.phase === "memory") && can) ||
              (d.phase === "challenge" &&
                d.task?.kind === "word" &&
                !d.submitted[p.local ? wordSeat : p.seat])) && (
              <div class="card-input">
                <label>
                  写一句
                  <input
                    aria-label="写一句"
                    maxLength={d.phase === "challenge" ? 20 : 120}
                    value={draft}
                    placeholder={
                      d.phase === "challenge"
                        ? "一个词，别让 TA 看到"
                        : "认真写哦"
                    }
                    onInput={(e) => setDraft(e.currentTarget.value)}
                  />
                </label>
                <button
                  class="primary"
                  disabled={p.disabled || !draft.trim()}
                  onClick={() => {
                    void act(
                      d.phase === "truth"
                        ? "answer"
                        : d.phase === "memory"
                          ? "memory"
                          : "word",
                      { text: draft },
                      d.phase === "challenge" && p.local ? wordSeat : actor,
                    );
                    setDraft("");
                  }}
                >
                  提交
                </button>
              </div>
            )}
            {(d.phase === "truth" || d.phase === "memory") && !can && (
              <p class="muted">{nickname(p, d.turn)} 正在写…</p>
            )}
            {d.phase === "rate" && (
              <>
                <blockquote>{d.answer}</blockquote>
                {!can || p.local ? (
                  <div class="rate-row">
                    {[1, 2, 3].map((hearts) => (
                      <button
                        disabled={p.disabled}
                        aria-label={"❤️".repeat(hearts)}
                        onClick={() => {
                          sfx.heart();
                          void act("rate", { hearts }, 1 - d.turn);
                        }}
                      >
                        {"❤️".repeat(hearts)}
                        <small>前进 {hearts} 格</small>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p class="muted">等 TA 给你的回答打分…</p>
                )}
              </>
            )}
            {d.phase === "challenge" && d.task?.kind !== "word" && (
              <div class="game-actions">
                {(p.local ? [0, 1] : [p.seat]).map((seat) => (
                  <button
                    class={d.checks[seat] ? "done" : "primary"}
                    aria-label={`玩家 ${seat + 1}：一起完成了`}
                    disabled={d.checks[seat] || p.disabled}
                    onClick={() => void act("confirm", {}, seat)}
                  >
                    {d.checks[seat] ? "✓ " : ""}
                    {nickname(p, seat)}：一起完成了
                  </button>
                ))}
                <small class="muted">两人都确认后，一起前进 2 格</small>
              </div>
            )}
            {d.phase === "challenge" &&
              d.task?.kind === "word" &&
              p.local &&
              d.submitted[0] &&
              !d.submitted[1] &&
              wordSeat === 0 && (
                <button
                  onClick={() => {
                    setWordSeat(1);
                    setDraft("");
                  }}
                >
                  请交给玩家二，别偷看
                </button>
              )}
            {d.phase === "challenge" &&
              d.task?.kind === "word" &&
              d.submitted.some(Boolean) && (
                <p class="muted">
                  已写好：{d.submitted.filter(Boolean).length}/2 ·
                  写出同一个词一起前进 2 格
                </p>
              )}
            {d.phase === "fork" && (
              <div class="fork-row">
                <button
                  class="fork-sign short"
                  aria-label="近路 · 两颗新骰子总和 ≥7"
                  disabled={!can || p.disabled}
                  onClick={() => void act("route", { route: "short" })}
                >
                  <b>⚡ 近路</b>
                  <small>
                    再投两颗，和 ≥7 到 {Math.min(35, d.positions[d.turn] + 4)}{" "}
                    格，否则退到 {Math.max(0, d.positions[d.turn] - 2)} 格
                  </small>
                </button>
                <button
                  class="fork-sign long"
                  aria-label="远路 · 稳走一步"
                  disabled={!can || p.disabled}
                  onClick={() => void act("route", { route: "long" })}
                >
                  <b>🌿 远路</b>
                  <small>
                    稳稳前进 1 格，到 {Math.min(35, d.positions[d.turn] + 1)} 格
                  </small>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {d.lastWords && (
        <p class="ludo-event">默契词揭晓：{d.lastWords.join(" / ")}</p>
      )}
      <ul class="ludo-legend" aria-label="格子说明">
        {["truth", "challenge", "memory", "fork", "redline"].map((k) => (
          <li>
            <svg
              width="20"
              height="20"
              viewBox="-16 -16 32 32"
              style={{ background: cellInfo[k].color }}
            >
              <StopIcon kind={k} />
            </svg>
            {cellInfo[k].name}
          </li>
        ))}
      </ul>
      {d.memories.length > 0 && (
        <p class="muted">
          已留下 {d.memories.length} 条回忆，打开问答本可查看。
        </p>
      )}
    </section>
  );
}
