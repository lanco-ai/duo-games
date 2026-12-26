import { useRef, useState, useEffect } from "preact/hooks";
import type { GameProps } from "./common";
import { useGame, nickname } from "./common";
import { landingAdvice } from "./play-assist";
import { JUMP_SCALE } from "../../../shared/games/couple-jump/levels";
import { critterSVG, kindOf } from "../art/critter";
import { sfx } from "./sfx";
import "./jump.css";
const scenes = [
  {
    title: "春日野餐",
    tip: "第一段路，先熟悉彼此的力度",
    sky: ["#54b8db", "#fff4c0"],
    below: "#41b9b5",
    belowName: "小溪",
    pad: "#9a6a3e",
    top: "#7cc655",
    other: "#ffb3c7",
  },
  {
    title: "雪山小屋",
    tip: "冰面站不久，两秒内必须起跳",
    sky: ["#a9c8ea", "#eef6ff"],
    below: "#bfe3ff",
    belowName: "冰湖",
    pad: "#cfe9ff",
    top: "#ffffff",
    other: "#d6ccff",
  },
  {
    title: "云端城堡",
    tip: "云朵会飘，看准了再松手",
    sky: ["#c9b6ff", "#ffe2f1"],
    below: "#f3eaff",
    belowName: "云海",
    pad: "#ffffff",
    top: "#ffffff",
    other: "#ffe0ef",
  },
  {
    title: "鹊桥星河",
    tip: "金色爱心平台，同步完美落地能回一颗心",
    sky: ["#0d1238", "#3b2a6b"],
    below: "#1a1f4f",
    belowName: "银河",
    pad: "#ffd97a",
    top: "#fff3c4",
    other: "#b7a6ff",
  },
];
type GroundControl = {
  down: (e: PointerEvent) => void;
  up: (e: PointerEvent) => void;
};
function Charge({
  controls,
  seat,
  label,
  disabled,
  sequence,
  attempt,
  send,
  onPreview,
  onHold,
}: {
  controls: { current: (GroundControl | null)[] };
  seat: number;
  label: string;
  disabled: boolean;
  sequence: number;
  attempt: number;
  send: (c: string, p: any) => Promise<boolean>;
  onPreview: (ms: number) => void;
  onHold: (held: boolean) => void;
}) {
  const pointer = useRef(-1),
    held = useRef(false),
    at = useRef(0),
    n = useRef(0),
    press = useRef<Promise<boolean>>(),
    [active, setActive] = useState(false);
  const up = (e: PointerEvent) => {
    if (!held.current || pointer.current !== e.pointerId) return;
    held.current = false;
    setActive(false);
    onHold(false);
    if (disabled) return;
    const sequence = n.current;
    const heldMs = performance.now() - at.current;
    onPreview(heldMs);
    sfx.lever();
    void Promise.resolve(press.current).then(
      (ok) => ok && send("release", { n: sequence, heldMs }),
    );
  };
  useEffect(() => {
    held.current = false;
    setActive(false);
    onHold(false);
  }, [disabled, attempt]);
  useEffect(
    () => () => {
      held.current = false;
    },
    [],
  );
  const down = (e: PointerEvent) => {
    if (disabled || held.current) return;
    pointer.current = e.pointerId;
    e.preventDefault();

    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    held.current = true;
    at.current = performance.now();
    n.current = Math.max(n.current + 1, sequence + 1);
    setActive(true);
    onHold(true);
    press.current = send("press", { n: n.current });
  };
  controls.current[seat] = { down, up };
  useEffect(
    () => () => {
      controls.current[seat] = null;
    },
    [],
  );
  return (
    <button
      class={"charge-button jump-pad" + (active ? " is-held" : "")}
      disabled={disabled}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
    >
      {active ? "蓄力中…" : label}
    </button>
  );
}
type Flight = { distance: number; at: number; platforms: any[] };
function Platform({
  level,
  x,
  y,
  width,
  heart,
  index,
}: {
  level: number;
  x: number;
  y: number;
  width: number;
  heart: boolean;
  index: number;
}) {
  const s = scenes[level],
    fill = index ? s.other : s.pad,
    left = x - width / 2;
  if (level === 0)
    return (
      <g transform={"translate(" + x + " " + y + ")"}>
        <ellipse cy="60" rx={width * 0.42} ry="8" fill="#18455544" />
        <path
          d="M-10 10L-15 57Q0 63 15 57L10 10Z"
          fill="#ffdfaa"
          stroke="#763c32"
          stroke-width="3"
        />
        <path
          d={
            "M" +
            -width / 2 +
            " 10Q0 -26 " +
            width / 2 +
            " 10Q0 28 " +
            -width / 2 +
            " 10"
          }
          fill={index ? "#f19332" : "#e95347"}
          stroke="#6d332e"
          stroke-width="3"
        />
        <ellipse cy="6" rx={width * 0.39} ry="6" fill="#ff9581" />
        {[-1, 1].map((s) => (
          <g>
            <ellipse
              cx={s * width * 0.27}
              cy="4"
              rx="6"
              ry="3"
              fill="#fff5ca"
            />
            <circle cx={s * 5} cy="33" r="2" fill="#673e2c" />
          </g>
        ))}
        <path
          d="M-3 37Q0 42 3 37"
          fill="none"
          stroke="#673e2c"
          stroke-width="1.6"
        />
      </g>
    );
  if (level === 1)
    return (
      <g>
        <rect
          x={left}
          y={y}
          width={width}
          height="26"
          rx="6"
          fill={fill}
          stroke="#5a7fa8"
          stroke-width="2.5"
        />
        <rect
          x={left + 6}
          y={y + 4}
          width={width - 12}
          height="5"
          rx="2"
          fill="#fff"
          opacity=".8"
        />
        <path
          d={`M${left + 8},${y + 26} l4,8 l4,-8 M${left + width - 18},${y + 26} l3,6 l3,-6`}
          fill="#e9f6ff"
        />
      </g>
    );
  if (level === 2)
    return (
      <g>
        {[-0.3, 0, 0.3].map((k, i) => (
          <circle
            cx={x + k * width}
            cy={y + 8 - (i === 1 ? 6 : 0)}
            r={width / (i === 1 ? 3.4 : 4.4)}
            fill={fill}
            stroke="#b9a6e8"
            stroke-width="2"
          />
        ))}
      </g>
    );
  return (
    <g class={heart ? "jump-glow" : ""}>
      <ellipse
        cx={x}
        cy={y + 10}
        rx={width / 2}
        ry="11"
        fill={heart ? "#ffd23f" : fill}
        stroke="#5B3A26"
        stroke-width="2.5"
      />
      <ellipse
        cx={x}
        cy={y + 6}
        rx={width / 2 - 6}
        ry="5"
        fill="#fff"
        opacity=".5"
      />
      {heart && (
        <text x={x} y={y - 6} text-anchor="middle" font-size="18">
          💖
        </text>
      )}
    </g>
  );
}
function Scenery({ level, time }: { level: number; time: number }) {
  const s = scenes[level];
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id={"jump-sky-" + level} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={s.sky[0]} />
          <stop offset="1" stop-color={s.sky[1]} />
        </linearGradient>
      </defs>
      <rect y="-46" width="500" height="430" fill={`url(#jump-sky-${level})`} />
      {level === 0 && (
        <>
          <circle cx="335" cy="53" r="58" fill="#fff3b2" opacity=".36" />
          <circle cx="335" cy="53" r="43" fill="#fff0a6" />
          <g opacity=".82" fill="#fffff1">
            {[0, 1, 2, 3].map((i) => (
              <path
                d="M-61 0Q-51 -16 -32 -13C-25 -46 1 -41 13 -18Q45 -20 52 0Z"
                transform={
                  "translate(" +
                  (((i * 176 + time * 0.009) % 690) - 90) +
                  " " +
                  (5 + 25 * (i % 3)) +
                  ")"
                }
              />
            ))}
          </g>
          <path
            d="M0 143L65 74L123 111L198 48L274 108L335 83L426 114L503 78V240H0Z"
            fill="#83bbb0"
          />
          <path
            d="M151 88L198 48L241 82L203 68L182 82L181 72Z"
            fill="#ecf0cd"
          />
          <path
            d="M0 174Q73 82 192 158T394 143T520 139V250H0Z"
            fill="#589c82"
          />
          <path
            d="M0 173Q92 149 188 194T386 170T500 181V280H0"
            fill="#a9ce65"
          />
          <path d="M0 203Q96 185 213 204T500 186V281H0" fill="#5da565" />
          <path
            d="M300 189L310 160H464L486 209L489 248L330 236Z"
            fill="#539459"
          />
          {[345, 415, 467].map((x, i) => (
            <g
              transform={
                "translate(" +
                x +
                " " +
                (151 - 12 * (i % 2)) +
                ") scale(" +
                (0.65 + i * 0.06) +
                ")"
              }
              stroke="#764138"
              stroke-width="3"
              stroke-linejoin="round"
            >
              <path d="M-37 40V0L0 -39L37 0V40Z" fill="#ffebad" />
              <path
                d="M-47 0L-4 -55H18L49 4L0 -22Z"
                fill={i === 1 ? "#c7503c" : "#d9783a"}
              />
              <path d="M-9 40V17Q0 5 9 17V40" fill="#a45431" />
              <circle cy="-4" r="7" fill="#8fc6c1" />
            </g>
          ))}
          {Array.from({ length: 14 }, (_, i) => (
            <g
              transform={
                "translate(" +
                (i * 42 - 11) +
                " " +
                (186 + 19 * Math.sin(i * 2)) +
                ")"
              }
            >
              <path d="M0 -5V23" stroke="#7f5535" stroke-width="7" />
              <path
                d="M-23 4L0 -56L24 4Z"
                fill={i % 2 ? "#448565" : "#2b7663"}
              />
            </g>
          ))}
          <path d="M0 239Q121 186 236 232T500 221V288H0Z" fill="#418054" />
          <path d="M0 238Q112 194 208 235L183 260H0Z" fill="#8cc351" />
          <path
            d="M315 268C352 166 439 178 521 238V320H470Q399 202 348 311Z"
            fill="#944233"
            stroke="#522f34"
            stroke-width="3"
          />
          <path
            d="M310 258C354 146 436 164 516 223"
            stroke="#db6945"
            stroke-width="8"
            fill="none"
          />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              d="M0 -14V16"
              stroke-width="6"
              stroke="#a34234"
              transform={
                "translate(" +
                (315 + i * 17) +
                " " +
                (196 + Math.pow(i - 6, 2) * 1.45) +
                ")"
              }
            />
          ))}
          {Array.from({ length: 15 }, (_, i) => (
            <circle
              cx={i * 17}
              cy={227 + Math.sin(i * 4) * 10}
              r={i % 3 ? 3 : 4}
              fill={i % 2 ? "#fff4db" : "#ffcb57"}
            />
          ))}
        </>
      )}
      {level === 1 && (
        <>
          <path
            d="M0 220 L90 110 L170 200 L260 90 L360 190 L440 120 L500 170 V320 H0Z"
            fill="#8fb3d9"
          />
          <path
            d="M90 110 l-18 22 h36Z M260 90 l-22 26 h44Z M440 120 l-16 20 h32Z"
            fill="#fff"
          />
          <g stroke="#69444a" stroke-width="3">
            <path d="M342 155L389 114L431 155V204H342Z" fill="#c78256" />
            <path
              d="M333 150L389 104L443 150L434 159L389 120L339 160Z"
              fill="#fffefa"
            />
            <path d="M377 203V172H396V203" fill="#844c44" />
            <rect x="354" y="166" width="16" height="18" fill="#ffd373" />
            <rect x="402" y="166" width="16" height="18" fill="#ffd373" />
          </g>
          {Array.from({ length: 24 }, (_, i) => (
            <circle
              cx={(i * 47 + time * 0.01 * ((i % 3) + 1)) % 500}
              cy={(i * 31 + time * 0.03 * ((i % 2) + 1)) % 320}
              r={i % 3 ? 1.6 : 2.4}
              fill="#fff"
              opacity=".85"
            />
          ))}
        </>
      )}
      {level === 2 && (
        <>
          <path
            d="M40 260 A200 200 0 0 1 460 260"
            fill="none"
            stroke="#ff9aa8"
            stroke-width="8"
            opacity=".5"
          />
          <path
            d="M52 260 A188 188 0 0 1 448 260"
            fill="none"
            stroke="#ffd36e"
            stroke-width="8"
            opacity=".5"
          />
          <path
            d="M64 260 A176 176 0 0 1 436 260"
            fill="none"
            stroke="#8ce99a"
            stroke-width="8"
            opacity=".5"
          />
          <path
            d="M76 260 A164 164 0 0 1 424 260"
            fill="none"
            stroke="#74c0fc"
            stroke-width="8"
            opacity=".5"
          />
          <g stroke="#71495b" stroke-width="3">
            {[0, 1, 2].map((i) => (
              <g
                transform={
                  "translate(" +
                  (346 + i * 33) +
                  " " +
                  (i === 1 ? 72 : 100) +
                  ")"
                }
              >
                <rect width="33" height="72" fill="#ffe8b3" />
                <path d="M-6 0L16 -39L39 0Z" fill="#fa789f" />
                <path d="M12 27V16a5 5 0 0 1 10 0V27Z" fill="#835795" />
              </g>
            ))}
          </g>
          {[0, 1, 2].map((i) => (
            <ellipse
              cx={((i * 190 + time * 0.012) % 620) - 60}
              cy={60 + i * 40}
              rx="46"
              ry="16"
              fill="#fff"
              opacity=".8"
            />
          ))}
        </>
      )}
      {level === 3 && (
        <>
          <path
            d="M-20 260 Q200 40 520 80"
            fill="none"
            stroke="rgba(200,180,255,.25)"
            stroke-width="60"
          />
          {Array.from({ length: 40 }, (_, i) => (
            <circle
              cx={(i * 73) % 500}
              cy={(i * 41) % 260}
              r={i % 5 ? 1.2 : 2.2}
              fill={i % 7 ? "#fff" : "#ffe58a"}
              opacity={0.4 + 0.6 * Math.abs(Math.sin(time / 600 + i))}
            />
          ))}
          <g stroke="#ffe993" stroke-width="2.5" fill="#ffffcf">
            <path d="M342 82L386 39L429 100L454 68" fill="none" />
            {[
              [342, 82],
              [386, 39],
              [429, 100],
              [454, 68],
            ].map(([x, y]) => (
              <circle cx={x} cy={y} r="5" />
            ))}
          </g>
        </>
      )}
      <rect y="262" width="500" height="122" fill={s.below} />
      {Array.from({ length: 24 }, (_, i) => (
        <path
          d="M0 0q14 4 24 0"
          stroke={level === 3 ? "#9788dc" : "#f2ffff"}
          stroke-width={i % 3 ? 2 : 4}
          opacity=".56"
          fill="none"
          transform={
            "translate(" +
            (((i * 77 + time * 0.035) % 566) - 35) +
            " " +
            (270 + ((i * 19) % 99)) +
            ")"
          }
        />
      ))}
      {level === 0 && (
        <>
          {[0, 1].map((i) => (
            <g
              transform={
                "translate(" +
                (i ? 500 : 0) +
                " 375) scale(" +
                (i ? -1 : 1) +
                " 1)"
              }
            >
              <path d="M0 -84Q49 -72 67 -28L154 14H0" fill="#2b8060" />
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <path
                  transform={
                    "translate(" + k * 20 + " 8) rotate(" + k * 6 + ")"
                  }
                  d="M-12 0Q-37 -41 -11 -64Q10 -47 4 0"
                  fill={k % 2 ? "#63a953" : "#92c752"}
                  stroke="#316c4a"
                  stroke-width="3"
                />
              ))}
              {[0, 1, 2].map((k) => (
                <g
                  transform={
                    "translate(" + (30 + k * 32) + " " + (-54 + k * 16) + ")"
                  }
                >
                  {[0, 72, 144, 216, 288].map((a) => (
                    <circle
                      transform={"rotate(" + a + ")"}
                      cy="-10"
                      r="6"
                      fill={k === 1 ? "#ffd655" : "#fff4db"}
                    />
                  ))}
                  <circle r="6" fill="#dc813a" />
                </g>
              ))}
            </g>
          ))}
        </>
      )}
      <path
        d={`M0 266 ${Array.from({ length: 26 }, (_, i) => `Q${i * 20 + 10} ${262 + Math.sin(time / 400 + i) * 4} ${(i + 1) * 20} 266`).join(" ")}`}
        fill="none"
        stroke="#fff"
        stroke-width="2"
        opacity=".6"
      />
    </g>
  );
}
import "./signal42.css";
export default function Jump(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [flights, setFlights] = useState<(Flight | null)[]>([null, null]),
    [frame, setFrame] = useState(performance.now()),
    [holding, setHolding] = useState([false, false]),
    controls = useRef<(GroundControl | null)[]>([null, null]),
    holdStart = useRef([0, 0]),
    clock = useRef(p.transport.now()),
    lastAttempt = useRef(d.attempt);
  if (!p.disabled) clock.current = p.transport.now();
  useEffect(() => {
    let id: number;
    const draw = () => {
      setFrame(performance.now());
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (p.disabled) setFlights([null, null]);
  }, [p.disabled]);
  useEffect(() => {
    if (d.attempt === lastAttempt.current) return;
    lastAttempt.current = d.attempt;
    const last = d.last;
    if (!last) return;
    setTimeout(
      () =>
        last.perfect
          ? sfx.jackpot()
          : last.center
            ? sfx.heart()
            : last.landed
              ? sfx.coin()
              : sfx.fall(),
      last.landings ? 600 : 0,
    );
  }, [d.attempt]);
  useEffect(() => {
    const last = d.last;
    if (!last?.landings || last.attempt !== d.attempt - 1 || p.disabled) return;
    const elapsed = Math.max(0, p.transport.now() - last.at);
    if (elapsed >= 650) return;
    setFlights((old) => {
      const next = [...old];
      (last.seats || [p.seat]).forEach((seat: number, i: number) => {
        const prior = old[seat],
          fresh = prior && performance.now() - prior.at < 550;
        next[seat] = {
          distance: last.landings[i].distance,
          at: fresh ? prior.at : performance.now() - elapsed,
          platforms: last.platforms || d.platforms,
        };
      });
      return next;
    });
  }, [d.attempt]);
  const active = (f: Flight | null) => (f && frame - f.at < 650 ? f : null),
    flight = flights.map(active).find(Boolean),
    platforms = d.platforms.map((t: any, i: number) =>
        (d.mode === "sync" ? active(flights[i]) : flight)?.platforms[i] ?? ({
          ...t,
          x:
            t.baseX +
            Math.sin((clock.current - d.startAt) / 1300 + t.phase) *
              t.amplitude,
        })),
    animals = [0, 1].map((seat) => {
      const f = d.mode === "sync" ? active(flights[seat]) : flight,
        k = f ? Math.max(0, Math.min(1, (frame - f.at) / 650)) : 0,
        target = platforms[d.mode === "sync" ? seat : 0],
        offset = (seat ? 25 : -25) * (d.mode === "sync" ? 1 - k : 1);
      return {
        x: 70 + offset + (f ? f.distance * k : 0),
        y:
          225 +
          ((target?.y || 225) - 225) * k -
          Math.sin(k * Math.PI) * (seat ? 90 : 100),
        flying: !!f,
      };
    });
  const level = d.level as number,
    scene = scenes[level],
    total = d.total ?? 10,
    guide =
      d.navigator === p.seat
        ? send
        : p.local?.seat === d.navigator
          ? (cmd: string, payload: any) =>
              p.local!.send({
                type: "game",
                run: p.view.run,
                command: cmd,
                payload,
              })
          : null,
    result =
      d.last &&
      clock.current - d.last.at < 1500 &&
      d.last.attempt === d.attempt - 1
        ? d.last
        : null,
    relaySeat = d.step % 2;
  const releaseGround = (e: PointerEvent) =>
    controls.current.forEach((c) => c?.up(e));
  return (
    <section
      class={"couple-new-stage jump-stage jump-level-" + level}
      data-testid="jump-stage"
    >
      <header class="jump-top">
        <div class="jump-title">
          <b>
            {d.levelName} · {scene.title}
          </b>
          <small>
            {d.mode === "sync" ? "同步蓄力" : "轮流接力"} · {d.points} 分
            {d.combo >= 2 ? ` · 🔥 连续正中 ×${d.combo}` : ""}
          </small>
        </div>
        <span class="jump-lives" aria-label={"剩余生命 " + d.lives}>
          {"❤️".repeat(d.lives)}
          {"🤍".repeat(Math.max(0, 3 - d.lives))}
        </span>
      </header>
      <div class="jump-track" aria-label={`第 ${d.step}/${d.total ?? "∞"} 跳`}>
        {Array.from({ length: total }, (_, i) => (
          <i
            class={
              i < d.step % total ? "done" : i === d.step % total ? "now" : ""
            }
          />
        ))}
        <b>
          {d.levelName} {d.step}/{d.total ?? "∞"}
        </b>
      </div>
      <div class="jump-view">
        <svg
          viewBox="0 -46 500 430"
          role="img"
          aria-label="按住场景蓄力，松手跳跃"
          onPointerDown={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const which = !p.local
              ? p.seat
              : d.mode === "relay"
                ? relaySeat
                : e.clientX < box.left + box.width * 0.5
                  ? p.seat
                  : p.local.seat;
            controls.current[which]?.down(e);
          }}
          onPointerUp={releaseGround}
          onPointerCancel={releaseGround}
          onLostPointerCapture={releaseGround}
        >
          <Scenery level={level} time={frame} />
          <g pointer-events="none">
            <g transform={"translate("+(310+Math.sin(frame/3500)*100)+" 59)"}>
              <path fill="#f36745" stroke="#713940" stroke-width="3" d="M-10 15C-73 -48 72 -47 10 15Z"/>
              <path fill="#ffe18d" d="M-5 15C-35 -48 35 -47 5 15Z"/>
              <path d="M-10 15L-8 27H8L10 15M-9 27H9V38H-9Z" fill="#97512e" stroke="#713940" stroke-width="2"/>
            </g>
            <g transform="translate(355 342)">
              <path d="M-41 0L-25 18H30L51 0Z" fill="#a54932" stroke="#52392a" stroke-width="3"/>
              <path d="M3 -2V-68L43 -7H7ZM-4 -55L-35 -7H-5Z" fill="#fff1ab"/>
            </g>
            {d.net&&<g stroke="#ffdf68" stroke-width="5" fill="none">
              <path d="M95 277Q270 378 464 277M95 265Q270 351 464 265"/>
              {Array.from({length:17},(_,i)=><path d={"M"+(100+i*22)+" "+(267+i*(16-i)*.65)+"l10 19"}/>)}
            </g>}
          </g>
          {!result && (
            <g transform="translate(250 -17)">
              <rect
                x="-123"
                y="-18"
                width="246"
                height="36"
                rx="18"
                fill="#163c42e6"
              />
              <text
                text-anchor="middle"
                y="7"
                font-size="20"
                font-weight="bold"
                fill="#fff4ce"
              >
                {d.mode === "sync"
                  ? d.released[1 - p.seat]
                    ? "TA 已松手"
                    : d.charging[1 - p.seat]
                      ? "TA 正在蓄力"
                      : "各自瞄准，一起松手"
                  : !p.local && relaySeat !== p.seat
                    ? "等 TA 起跳 · 你可改道"
                    : "按住画面 · 松手起跳"}
              </text>
            </g>
          )}
          <g>
            <ellipse cx="67" cy="289" rx="62" ry="8" fill="#28433e55" />
            <path
              d="M0 225H128L111 281L86 290H0Z"
              fill={scene.pad}
              stroke="#432f38"
              stroke-width="3"
            />
            {level === 0 && (
              <path
                d="M9 250L22 270L38 254M56 259L66 279L95 246"
                fill="#c48046"
              />
            )}
            <path
              d="M0 222H134Q128 240 109 236Q96 256 77 238Q48 253 38 238Q15 251 0 239Z"
              fill={scene.top}
              stroke="#345451"
              stroke-width="3"
            />
          </g>
          {platforms
            .slice(0, d.mode === "sync" ? 2 : 1)
            .map((t: any, i: number) => {
              const s = d.mode === "sync" ? i : relaySeat,
                selected = holding[s] && !(d.mode === "sync" ? active(flights[s]) : flight),
                jump = selected
                  ? Math.min(
                      420,
                      Math.max(0, frame - holdStart.current[s]) * JUMP_SCALE,
                    )
                  : t.x;
              return (
                <g>
                  <path
                    d={
                      "M70 225 Q" +
                      (70 + jump / 2) +
                      " " +
                      (t.y - 189) +
                      " " +
                      (70 + jump) +
                      " " +
                      t.y
                    }
                    fill="none"
                    stroke={
                      selected ? "#bf3351" : level === 3 ? "#fff9da" : "#395f78"
                    }
                    stroke-width={selected ? 5 : 3}
                    stroke-dasharray={selected ? "9 6" : "4 9"}
                    opacity={selected ? 1 : 0.58}
                  />
                  {selected && (
                    <circle
                      cx={70 + jump}
                      cy={t.y - 5}
                      r={8}
                      fill={
                        Math.abs(t.x - jump) < t.width / 2
                          ? "#1d8766"
                          : "#bd3749"
                      }
                      stroke="#fffbe8"
                      stroke-width="3"
                    />
                  )}
                  {d.trail === "gold" && !flight && (
                    <g
                      transform={
                        "translate(" + (70 + t.x) + " " + (t.y - 24) + ")"
                      }
                    >
                      <circle
                        r="14"
                        fill="#ffe066"
                        stroke="#bf6835"
                        stroke-width="3"
                      />
                      <path
                        d="M0 -10L3 -3L10 -2L5 3L6 10L0 6L-6 10L-5 3L-10 -2L-3 -3Z"
                        fill="#d77a24"
                      />
                    </g>
                  )}
                </g>
              );
            })}
          {platforms
            .slice(0, d.mode === "sync" ? 2 : 1)
            .map((t: any, i: number) => (
              <g>
                <rect
                  data-testid={"jump-platform-" + i}
                  data-distance={t.x}
                  x={70 + t.x - t.width / 2}
                  y={t.y}
                  width={t.width}
                  height="1"
                  fill="none"
                />
                <Platform
                  level={level}
                  x={70 + t.x}
                  y={t.y}
                  width={t.width}
                  heart={t.heart}
                  index={i}
                />
                <g transform={"translate(" + (70 + t.x) + " " + t.y + ")"}>
                  <path
                    d={"M" + -t.width / 2 + " -8V0H" + t.width / 2 + "V-8"}
                    fill="none"
                    stroke="#fff9c9"
                    stroke-width="7"
                    stroke-linejoin="round"
                  />
                  <path
                    d={"M" + -t.width / 2 + " -8V0H" + t.width / 2 + "V-8"}
                    fill="none"
                    stroke={i ? "#aa3876" : "#126951"}
                    stroke-width="4"
                    stroke-linejoin="round"
                  />
                  <rect
                    x={-t.width * 0.08}
                    y="-5"
                    width={t.width * 0.16}
                    height="9"
                    rx="3"
                    fill="#ffd637"
                    stroke="#994c2c"
                    stroke-width="1.4"
                  />
                  {d.trail === "wide" && (
                    <path
                      d={"M" + -t.width / 2 + " 10h" + t.width}
                      stroke="#bb762d"
                      stroke-width="8"
                      stroke-dasharray="10 2"
                    />
                  )}
                </g>
                {d.mode === "sync" && (
                  <text
                    x={70 + t.x}
                    y={t.y + 46}
                    text-anchor="middle"
                    class="jump-tag"
                  >
                    {nickname(p, i)}
                  </text>
                )}
              </g>
            ))}
          <path
            d={`M${animals[0].x},${animals[0].y - 18} Q${(animals[0].x + animals[1].x) / 2},${Math.max(animals[0].y, animals[1].y) + 6} ${animals[1].x},${animals[1].y - 18}`}
            fill="none"
            stroke="#ed6684"
            stroke-width="3"
            stroke-linecap="round"
          />
          {animals.map((a, seat) => {
            const prof = p.room.profiles[seat as 0 | 1],
              charging = (holding[seat] || d.charging[seat]) && !a.flying,
              squash = charging
                ? !holding[seat]
                  ? 0.17
                  : Math.min(
                      0.28,
                      (performance.now() - holdStart.current[seat]) / 6000,
                    )
                : 0;
            return (
              <g
                data-testid={"jump-animal-" + seat}
                transform={`translate(${a.x} ${a.y})`}
              >
                <ellipse cx="0" cy="2" rx="14" ry="4" fill="rgba(0,0,0,.2)" />
                <g transform={`scale(${1 + squash * 0.5} ${1 - squash})`}>
                  <svg
                    x="-36"
                    y="-69"
                    width="72"
                    height="72"
                    viewBox="-4 -8 108 108"
                    dangerouslySetInnerHTML={{
                      __html: critterSVG(
                        kindOf(prof?.avatar),
                        prof?.color || (seat ? "#4D9DFF" : "#FF6B6B"),
                        a.flying ? "wow" : charging ? "normal" : "joy",
                        a.flying ? "up" : "stand",
                        false,
                      ),
                    }}
                  />
                </g>
              </g>
            );
          })}
          {result && (
            <g class="jump-result">
              <text x="250" y="17" text-anchor="middle">
                {result.perfect
                  ? "💖 心有灵犀！"
                  : result.center
                    ? "✨ 正中靶心！"
                    : result.landed
                      ? d.last.trail === "gold"
                        ? "稳稳落地 · 金章 +1"
                        : "稳稳落地"
                      : "扑通！掉进" + scene.belowName}
              </text>
            </g>
          )}
          {d.iceDeadline && !flight && (
            <g>
              <rect
                x="35"
                y="268"
                width="70"
                height="6"
                rx="3"
                fill="rgba(255,255,255,.5)"
              />
              <rect
                x="35"
                y="268"
                width={
                  70 *
                  Math.max(
                    0,
                    Math.min(1, (d.iceDeadline - clock.current) / 2000),
                  )
                }
                height="6"
                rx="3"
                fill="#4dabf7"
              />
            </g>
          )}
        </svg>
      </div>
      <div class="jump-nav">
        <small>
          {d.net?"网已架好 · 失手不扣心":d.last?.saved?"网接住了 · 再试一次":d.trail
            ? d.trail === "wide"
              ? "已加宽 · 距离缩短"
              : "金章路线 · 落地额外 +3 分"
            : guide
              ? "蓄力前可为搭档改道"
              : "TA 可在蓄力前改道"}{" "}
          · 金章 {d.medals}
        </small>
        <div>
          {["wide", "gold","net"].map((choice, i) => (
            <button
              class="jump-trail"
              aria-pressed={d.trail === choice}
              disabled={
                !guide ||
                p.disabled ||
                d.charging.some(Boolean) ||
                d.released.some(Boolean) ||
                !!d.trail || d.net || (i===2&&!d.nets) ||
                (!i && !d.planks)
              }
              onClick={() => guide?.("trail", { attempt: d.attempt, choice })}
            >
              {i === 0 ? "加宽板 ×" + d.planks : i===1?"金章 +3":"救生网 ×"+d.nets}
            </button>
          ))}
        </div>
      </div>
      <p class="jump-hint">
        {d.mode === "sync"
          ? p.local
            ? "左半屏玩家一，右半屏玩家二"
            : "各自瞄准对应平台，听口令一起松手"
          : "轮到玩家 " + (relaySeat + 1) + "，看距离蓄力"}
      </p>
      {d.iceDeadline && <p class="jump-ice">❄️ 冰面即将融化，快跳！</p>}
      <p aria-live="polite" class="jump-feedback">
        {d.last
          ? d.last.perfect
            ? "💖 心有灵犀！"
            : d.last.landed
              ? d.last.trail === "gold"
                ? "稳稳落地 · 金章 +1"
                : "稳稳落地"
              : (result && landingAdvice(result, p.seat)) ||
                "再试一次，我们还有机会"
          : "蓄力到绿带，瞄准中间松手"}
      </p>
      <div class="jump-measures" aria-label="蓄力预估，绿带是平台">
        {[p.seat, ...(p.local ? [p.local.seat] : [])].map((s) => {
          const platform = platforms[d.mode === "sync" ? s : 0];
          if (!platform || (d.mode === "relay" && relaySeat !== s)) return null;
          const distance = holding[s]
            ? Math.max(0, frame - holdStart.current[s]) * JUMP_SCALE
            : 0;
          return (
            <div class="jump-measure">
              <span>{p.local ? "玩家 " + (s + 1) : "蓄力"}</span>
              <div>
                <i
                  style={{
                    left: (platform.x - platform.width / 2) / 4 + "%",
                    width: platform.width / 4 + "%",
                  }}
                />
                <b style={{ left: Math.min(100, distance / 4) + "%" }} />
              </div>
              <span>
                {distance > platform.x + platform.width / 2
                  ? "过头"
                  : distance >= platform.x - platform.width / 2
                    ? "到台"
                    : holding[s]
                      ? "蓄力中"
                      : "绿带"}
              </span>
            </div>
          );
        })}
      </div>
      <div class="jump-pads">
        {[p.seat, ...(p.local ? [p.local.seat] : [])].map((s) => (
          <Charge
            key={s}
            controls={controls}
            seat={s}
            sequence={d.inputN?.[s] ?? -1}
            attempt={d.attempt}
            label={
              p.local
                ? s
                  ? "🟥 玩家二：按住蓄力"
                  : "🟦 玩家一：按住蓄力"
                : "按住蓄力 · 松开起跳"
            }
            disabled={
              p.disabled ||
              (d.last?.landings &&
                d.last.attempt === d.attempt - 1 &&
                clock.current < d.last.at + 650) ||
              (d.mode === "sync" ? !!active(flights[s]) : !!flight) ||
              (d.mode === "relay" && s !== d.step % 2) ||
              d.released[s]
            }
            onHold={(on) => {
              if (on) holdStart.current[s] = performance.now();
              setHolding((old) => {
                const next = [...old];
                next[s] = on;
                return next;
              });
            }}
            send={(c, payload) =>
              s === p.seat
                ? send(c, payload)
                : p.local!.send({
                    type: "game",
                    run: p.view.run,
                    command: c,
                    payload,
                  })
            }
            onPreview={(ms) =>
              setFlights((old) => {
                const next = [...old];
                next[s] = {
                  distance: Math.min(ms, 2200) * JUMP_SCALE,
                  at: performance.now(),
                  platforms,
                };
                return next;
              })
            }
          />
        ))}
      </div>
    </section>
  );
}
