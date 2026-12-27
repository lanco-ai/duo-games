import { PairLine } from "./PairLine";
import "./duet-aids.css";
import "./wish.css";
import "./social-orbit.css";
import { Gem } from "./Gem";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import {
  symbols,
  strip,
  stripAt,
  reelClock,
  symbolNames,
  reactions,
  STOP1,
  STOP2,
  AUTO_STOP,
  pace,
} from "../../../shared/games/love-slots/rules";
import {
  useGame,
  useEvents,
  useFrame,
  nickname,
  type GameProps,
} from "./common";
import { sfx } from "./sfx";
export default function Slots(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [, setFrame] = useState(0),
    [bet, setBet] = useState(1),
    [floats, setFloats] = useState<{ id: number; emoji: string; x: number }[]>(
      [],
    ),
    [flash, setFlash] = useState(""),
    floatId = useRef(0),
    lastSymbol = useRef("");
  const puller = d.turn as Seat,
    partner = (1 - puller) as Seat,
    controls = (seat: Seat) => seat === p.seat || !!p.local,
    act = (cmd: string, payload: any, seat: Seat) =>
      seat === p.seat
        ? send(cmd, payload)
        : p.local!.send({
            type: "game",
            run: p.view.run,
            command: cmd,
            payload,
          }),
    now = p.transport.now(),
    elapsed = now - d.spinAt,
    spinning = d.phase === "spinning";
  useFrame(() => {
    if (spinning) setFrame((f) => f + 1);
  });
  useEffect(() => {
    if (bet > d.coins) setBet(Math.max(1, Math.min(3, d.coins)));
  }, [d.coins]);
  const [lamp, choose] = useState(strip[0]),
    stage = d.stage ?? 0;
  const sequence = stage ? [strip[0], ...strip.slice(1).reverse()] : strip;
  const clock = reelClock(elapsed, d.brake ?? null);
  const third = spinning ? stripAt(d.offset, clock, stage) : d.reels[2];
  useEffect(() => {
    if (spinning && third !== lastSymbol.current && elapsed > STOP2) sfx.tick();
    lastSymbol.current = third;
  });
  useEvents(p, (e) => {
    if (e.kind === "stopped") {
      if (e.data.jackpot) sfx.jackpot();
      else if (e.data.delta > 0) sfx.coin();
      else if (e.data.delta < 0 || e.data.reels.includes("💔")) sfx.sad();
      else sfx.stop();
      setFlash(e.data.jackpot ? "jackpot" : e.data.delta > 0 ? "win" : "");
      setTimeout(() => setFlash(""), 1600);
    }
    if (e.kind === "react") {
      const id = ++floatId.current;
      setFloats((list) => [
        ...list.slice(-8),
        { id, emoji: e.data.emoji, x: e.data.seat ? 70 : 20 },
      ]);
      setTimeout(
        () => setFloats((list) => list.filter((x) => x.id !== id)),
        1800,
      );
    }
  });
  const reel = (i: number) => {
    if (i < 2) {
      const shown = d.reels[i];
      if (shown || !spinning) return shown || "❔";
      return symbols[Math.floor((elapsed + i * 37) / 70) % symbols.length];
    }
    return third || "❔";
  };
  const turning = (i: number) =>
    spinning && (i === 2 || elapsed < (i ? STOP2 : STOP1));
  const neighbour = (step: number) =>
    spinning ? stripAt(d.offset, clock + step * pace(stage), stage) : "";
  const o = d.outcome,
    doer =
      o?.card.target === "puller"
        ? puller
        : o?.card.target === "partner"
          ? partner
          : null,
    verifier = doer === null ? null : ((1 - doer) as Seat),
    who = (seat: Seat | null) =>
      seat === null
        ? "两个人一起"
        : seat === p.seat && !p.local
          ? "你"
          : nickname(p, seat);
  return (
    <section
      class="couple-new-stage paper-table slots-stage sp-slots"
      data-phase={d.phase}
      data-stage={stage}
      data-testid="slots-stage"
    >
      <PairLine game={p} role={i => i === puller ? "拉杆" : "喊停"} />
      <header class="couple-bar">
        <b>
          第 {Math.min(d.pull + 1, d.maxPulls)}/{d.maxPulls} 次
        </b>
        <b class="slots-coins">爱心币 {d.coins}</b>
        <span>
          心愿券 {d.wishes[p.seat]}
          {p.local ? " / " + d.wishes[1 - p.seat] : ""}
        </span>
      </header>
      <div class={"slot-machine " + flash}>
        <div class="so-caption">
          <b>{["初夜 · 顺转", "午夜 · 逆转", "破晓 · 极速逆转"][stage]}</b>
          <div class="so-stars" aria-label="三站集星">
            {d.lamps.map((lit: boolean, i: number) => (
              <svg
                viewBox="0 0 40 40"
                aria-label={lit ? "本站已完成" : "未点亮"}
              >
                <path
                  d="M20 3L25 14L38 16L28 25L31 37L20 31L9 37L12 25L2 16L15 14Z"
                  stroke={i === stage ? "#ffef9c" : "#9888c6"}
                  fill={lit ? "#ffbe4e" : "#342351"}
                  stroke-width="2"
                />
              </svg>
            ))}
          </div>
        </div>
        <div
          class={
            "so-orbit " +
            (d.phase === "bet" && controls(puller) ? "wish-picker" : "")
          }
        >
          <svg viewBox="0 0 310 310" aria-hidden="true" class="so-ring">
            <circle
              cx="155"
              cy="155"
              r="124"
              fill="#302454"
              stroke="#8973b4"
              stroke-width="14"
            />
            <circle
              cx="155"
              cy="155"
              r="124"
              fill="none"
              stroke="#ffe699"
              stroke-width="3"
              stroke-dasharray="3 14"
            />
            <circle
              cx="155"
              cy="155"
              r="94"
              fill="none"
              stroke="#b382b6"
              stroke-width="1.8"
              stroke-dasharray="2 4"
            />
            {Array.from({ length: 8 }, (_, i) => (
              <path
                transform={"rotate(" + (i * 45 + 22.5) + " 155 155)"}
                d="M149 23L162 31L149 39Z"
                fill="#ffe595"
              />
            ))}
          </svg>
          {sequence.map((t, i) => {
            const theta = (i * Math.PI) / 4,
              chosen =
                d.phase === "bet"
                  ? controls(puller) && t === lamp
                  : t === d.marked;
            return (
              <button
                class="so-gem"
                style={{
                  left: 50 + 40 * Math.sin(theta) + "%",
                  top: 50 - 40 * Math.cos(theta) + "%",
                }}
                disabled={p.disabled || !controls(puller) || d.phase !== "bet"}
                aria-label={symbolNames[t]}
                aria-pressed={chosen}
                data-here={third === t}
                onClick={() => choose(t)}
              >
                <Gem s={t} />
              </button>
            );
          })}
          <section class="so-core">
            <small>
              {spinning
                ? d.brake !== null
                  ? "半速运行"
                  : "对准亮格"
                : d.phase === "task"
                  ? "本轮结果"
                  : "心愿转盘"}
            </small>
            <div class="slot-window">
              {[0, 1, 2].map((i) => (
                <div
                  class={
                    "slot-reel" +
                    (turning(i) ? " turning" : "") +
                    (i === 2 ? " fate" : "")
                  }
                  aria-label={"转轮" + (i + 1)}
                >
                  {i === 2 && spinning && (
                    <small class="slot-peek">{neighbour(1)}</small>
                  )}
                  <span class="slot-symbol">
                    <Gem
                      s={
                        reel(i) === "❔"
                          ? i === 2
                            ? lamp
                            : strip[i + 2]
                          : reel(i)
                      }
                    />
                  </span>
                  {i === 2 && spinning && (
                    <small class="slot-peek">{neighbour(-1)}</small>
                  )}
                </div>
              ))}
            </div>
            <b>
              {spinning
                ? elapsed < STOP2
                  ? "等前两轮停稳"
                  : Math.max(0, Math.ceil((AUTO_STOP - elapsed) / 1000)) + " 秒"
                : d.phase === "task"
                  ? d.bonus
                    ? "心愿 +" + d.bonus
                    : "未点亮"
                  : controls(puller)
                    ? symbolNames[lamp] + " +" + (stage + 2)
                    : "等搭档选灯"}
            </b>
          </section>
        </div>
        {spinning && (
          <progress
            max={AUTO_STOP - STOP2}
            value={Math.max(
              0,
              Math.min(AUTO_STOP - STOP2, AUTO_STOP - elapsed),
            )}
          />
        )}
        <div class="so-message">
          {spinning
            ? "追 " +
              (symbolNames[d.marked] || "三连") +
              " · 金框是心愿，绿框是当前格"
            : d.phase === "bet"
              ? controls(puller)
                ? "点外圈选心愿灯，每站命中一次得星"
                : "看外圈绿框，TA 拉杆后由你按停"
              : "两人已点亮 " + d.lamps.filter(Boolean).length + " / 3 颗星"}
        </div>
        <div class="slot-floats" aria-hidden="true">
          {floats.map((f) => (
            <span key={f.id} style={{ left: f.x + "%" }}>
              {f.emoji}
            </span>
          ))}
        </div>
      </div>
      {d.phase === "bet" &&
        (controls(puller) ? (
          <div class="slot-controls">
            <p>
              {p.local ? nickname(p, puller) + "，" : ""}
              轮到你拉杆！押几枚爱心币？
            </p>
            <div class="game-actions">
              {[1, 2, 3].map((n) => (
                <button
                  class={"chip" + (bet === n ? " selected" : "")}
                  aria-pressed={bet === n}
                  disabled={n > d.coins}
                  onClick={() => setBet(n)}
                >
                  押 {n}
                </button>
              ))}
            </div>
            <small>
              拉杆后余 {Math.max(0, d.coins - bet)} 枚 · 完成任务 {d.sweet} 次
            </small>
            <button
              class="primary slot-lever" aria-label="拉下拉杆 🎰"
              disabled={p.disabled || bet > d.coins}
              onClick={() => {
                sfx.lever();
                void act("spin", { pull: d.pull, bet, marked: lamp }, puller);
              }}
            >
              拉下拉杆
            </button>
          </div>
        ) : (
          <p class="slot-wait">
            等 {nickname(p, puller)} 拉杆…你等下要负责喊停哦
          </p>
        ))}
      {spinning &&
        (controls(partner) ? (
          <div class="slot-controls">
            <p>
              {p.local ? nickname(p, partner) + "：" : ""}
              {elapsed < STOP2
                ? "看前两个转轮停在什么…"
                : elapsed >= AUTO_STOP
                  ? "正在自动停轮…"
                  : "跟着亮格，在心愿灯或三连图案上按停"}
            </p>
            <div class="so-stop">
              <button
                class="so-brake"
                disabled={
                  p.disabled ||
                  !d.brakes[partner] ||
                  elapsed < STOP2 ||
                  elapsed >= AUTO_STOP
                }
                onClick={() => void act("brake", { pull: d.pull }, partner)}
              >
                {d.brake !== null
                  ? "半速中"
                  : d.brakes[partner]
                    ? "半速 ×1"
                    : "已用半速"}
              </button>
              <button
                class={
                  "primary slot-stop" +
                  (d.reels[0] &&
                  d.reels[1] &&
                  d.reels.slice(0, 2).includes(third)
                    ? " ct-align"
                    : "")
                }
                disabled={p.disabled || elapsed < STOP2 || elapsed >= AUTO_STOP}
                onClick={() => {
                  sfx.stop();
                  void act(
                    "stop",
                    { pull: d.pull, at: p.transport.now() },
                    partner,
                  );
                }}
              >
                停！
              </button>
            </div>
          </div>
        ) : (
          <p class="slot-wait">
            第三个转轮的命运在 {nickname(p, partner)} 手里…🙏
          </p>
        ))}
      {d.phase === "task" && o && (
        <div class={"slot-result" + (o.jackpot ? " jackpot" : "")}>
          <h3>
            {o.name}{" "}
            <span class={o.delta > 0 ? "plus" : o.delta < 0 ? "minus" : ""}>
              {o.delta > 0 ? "+" : ""}
              {o.delta} 🪙
            </span>
          </h3>
          <div class="fate-card">
            <small>命运卡 · {who(doer)}</small>
            <p>{o.card.text}</p>
          </div>
          <div class="game-actions">
            {(verifier === null ? true : controls(verifier)) && (
              <button
                class="primary"
                disabled={p.disabled}
                onClick={() =>
                  void act("done", { pull: d.pull }, verifier ?? p.seat)
                }
              >
                {verifier === null ? "我们做到啦 +1🪙" : "TA 做到了 +1🪙"}
              </button>
            )}
            {(doer === null || controls(doer)) && (
              <button
                class="secondary"
                disabled={p.disabled}
                onClick={() =>
                  void act("skip", { pull: d.pull }, doer ?? p.seat)
                }
              >
                耍赖跳过 -2🪙
              </button>
            )}
          </div>
          {verifier !== null && !controls(verifier) && (
            <p class="muted">做完后由 {nickname(p, verifier)} 来确认</p>
          )}
        </div>
      )}
      <details class="slot-cheers">
      <summary>给转盘加油</summary>
      <div class="slot-reactions" aria-label="表情">
        {reactions.map((emoji) => (
          <button
            class="chip"
            disabled={p.disabled}
            onClick={() => void send("react", { emoji })}
          >
            {emoji}
          </button>
        ))}
      </div>
      </details>
      {d.log.length > 0 && (
        <ol class="slot-log" aria-label="最近的转动">
          {[...d.log].reverse().map((x: any) => (
            <li>
              <span>{nickname(p, x.seat)}</span>
              <b>{x.reels.join("")}</b>
              <span>
                {x.name} {x.delta > 0 ? "+" : ""}
                {x.delta}
              </span>
            </li>
          ))}
        </ol>
      )}
      <p class="muted slot-legend">
        {symbols.map((s) => s + symbolNames[s]).join(" · ")}
      </p>
    </section>
  );
}
