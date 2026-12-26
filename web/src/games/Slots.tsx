import "./duet-aids.css";
import "./wish.css";
import { Gem } from "./Gem";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import {
  symbols,
  strip,
  stripAt,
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
  const third = spinning ? stripAt(d.offset, elapsed, stage) : d.reels[2];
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
    spinning ? stripAt(d.offset, elapsed + step * pace(stage), stage) : "";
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
    <section class="couple-new-stage slots-stage" data-testid="slots-stage">
      <header class="couple-bar">
        <b>
          第 {Math.min(d.pull + 1, d.maxPulls)}/{d.maxPulls} 次
        </b>
        <b class="slots-coins">🪙 {d.coins}</b>
        <span>
          🎫 {d.wishes[p.seat]}
          {p.local ? " / " + d.wishes[1 - p.seat] : ""}
        </span>
      </header>
      <div class={"slot-machine " + flash}>
        <div class="slot-marquee" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <i style={{ "--i": i }} />
          ))}
        </div>
        <h2 class="slot-title">
          {["初夜 · 顺转", "午夜 · 逆转", "破晓 · 极速逆转"][stage]}
        </h2>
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
                    reel(i) === "❔" ? (i === 2 ? lamp : strip[i + 2]) : reel(i)
                  }
                />
              </span>
              {i === 2 && spinning && (
                <small class="slot-peek">{neighbour(-1)}</small>
              )}
            </div>
          ))}
        </div>
        {spinning ? (
          <div class="ct-reel" aria-label="第三个转轮的顺序">
            <div>
              {sequence.map((s) => (
                <span
                  class={
                    (s === third ? "here " : "") +
                    (s === d.marked ? "wished " : "") +
                    (d.reels.slice(0, 2).includes(s) ? "target" : "")
                  }
                >
                  <Gem s={s} />
                </span>
              ))}
            </div>
            <progress
              max={AUTO_STOP - STOP2}
              value={Math.max(
                0,
                Math.min(AUTO_STOP - STOP2, AUTO_STOP - elapsed),
              )}
            />
            <b>
              {elapsed < STOP2
                ? "等前两轮停稳"
                : elapsed >= AUTO_STOP
                  ? "正在停轮"
                  : "瞄准「" +
                    (symbolNames[d.marked] || "三连") +
                    "」 · 剩 " +
                    Math.ceil((AUTO_STOP - elapsed) / 1000) +
                    " 秒"}
            </b>
          </div>
        ) : d.phase === "bet" && controls(puller) ? (
          <div class="wish-picker">
            <b>
              点亮心愿灯 · TA 停中{symbolNames[lamp]} +{stage + 2} 币
            </b>
            <div>
              {sequence.map((t) => (
                <button
                  aria-label={symbolNames[t]}
                  aria-pressed={t === lamp}
                  onClick={() => choose(t)}
                >
                  <Gem s={t} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p class="wish-note">
            {d.phase === "task"
              ? (d.bonus ? "命中！额外 +" + d.bonus + " 币" : "这次擦肩而过") +
                " · 累计点亮 " +
                d.hits +
                " 盏"
              : "等对方选灯，轮到你时按停"}
          </p>
        )}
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
              class="primary slot-lever"
              disabled={p.disabled || bet > d.coins}
              onClick={() => {
                sfx.lever();
                void act("spin", { pull: d.pull, bet, marked: lamp }, puller);
              }}
            >
              拉下拉杆 🎰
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
            <button
              class={
                "primary slot-stop" +
                (d.reels[0] && d.reels[1] && d.reels.slice(0, 2).includes(third)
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
