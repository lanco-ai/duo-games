import "./action-paper.css";
import { aimPath, aimPull } from "./sling-aim";
import { useRef, useState } from "preact/hooks";
import * as sim from "../../../shared/games/puck-sling/sim";
import { useFrame, useGame, nickname, type GameProps } from "./common";
import { INK, chunkyText, fitCanvas } from "../art/paint";
interface Drag {
  id: number;
  x: number;
  y: number;
  pointer: number;
}
const W = sim.WIDTH,
  H = sim.HEIGHT,
  R = sim.RADIUS;
export default function Sling(p: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    send = useGame(p),
    data = useRef(p.view.data);
  data.current = p.view.data;
  const pending = useRef<sim.Shot[]>([]),
    cache = useRef<{ key: unknown; n: number; state: sim.State } | null>(null),
    shown = useRef<{ x: number; y: number }[]>([]),
    drag = useRef<Drag | null>(null),
    lastShot = useRef(-sim.COOLDOWN),
    [armed, arm] = useState(-1),
    [hud, setHud] = useState({
      mine: sim.PER_SIDE,
      theirs: sim.PER_SIDE,
      left: 0,
      stage: 0,
    }),
    mySeat = p.seat,
    flip = mySeat === 1;
  const color = (seat: number) =>
    p.room.profiles[seat as 0 | 1]?.color || (seat ? "#4D9DFF" : "#FF6B6B");
  function tickNow() {
    const d = data.current;
    if (d.paused || p.disabled)
      return d.pausedTick || cache.current?.state.tick || 0;
    return Math.max(0, Math.floor((p.transport.now() - d.startAt) * 0.06));
  }
  /** Board state at `tick`, advanced incrementally and rebuilt whenever the server's shot list changes. */
  function stateAt(tick: number) {
    const d = data.current,
      shots = [...d.shots, ...pending.current].sort((a, b) => a.tick - b.tick);
    let c = cache.current;
    if (
      !c ||
      c.key !== d ||
      c.n !== pending.current.length ||
      c.state.tick > tick
    )
      c = cache.current = {
        key: d,
        n: pending.current.length,
        state: sim.clone(d.base),
      };
    const target = Math.min(tick, c.state.tick + 1200, d.limit);
    while (c.state.tick < target) sim.step(c.state, shots);
    return c.state;
  }
  const toBoard = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * W,
      y = ((e.clientY - r.top) / r.height) * H;
    return flip ? { x: W - x, y: H - y } : { x, y };
  };
  function down(e: PointerEvent) {
    if (p.disabled || data.current.paused || drag.current) return;
    const at = toBoard(e),
      s = stateAt(tickNow());
    let best = -1,
      bestD = (R + 18) ** 2;
    s.pucks.forEach((q, i) => {
      if (!sim.grabbable(q, mySeat)) return;
      const d = (q.x / sim.Q - at.x) ** 2 + (q.y / sim.Q - at.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id: best, ...at, pointer: e.pointerId };
  }
  function move(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    Object.assign(d, toBoard(e));
  }
  function cancel(e: PointerEvent) {
    if (drag.current?.pointer === e.pointerId) drag.current = null;
  }
  function up(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (p.disabled || data.current.paused) return;
    const tick = tickNow(),
      s = stateAt(tick),
      q = s.pucks[d.id];
    if (!sim.grabbable(q, mySeat) || tick - lastShot.current < sim.COOLDOWN)
      return;
    const pull = aimPull(mySeat, d.x - q.x / sim.Q, d.y - q.y / sim.Q);
    if (!pull) return;
    const v = data.current,
      shot: sim.Shot = {
        tick,
        seat: mySeat,
        id: d.id,
        power: armed === sim.rink(tick).stage,
        ...pull,
      };
    arm(-1);
    lastShot.current = tick;
    pending.current = [...pending.current, shot];
    void send("shot", { epoch: v.epoch, ...shot }).then(() => {
      pending.current = pending.current.filter((x) => x !== shot);
    });
  }
  useFrame(() => {
    const c = canvas.current;
    if (!c) return;
    const d = data.current,
      tick = tickNow(),
      s = stateAt(tick),
      g = fitCanvas(c, W, H);
    g.save();
    if (flip) {
      g.translate(W, H);
      g.rotate(Math.PI);
    }
    const gap = sim.rink(s.tick);
    drawTable(g, gap);
    if (shown.current.length !== s.pucks.length)
      shown.current = s.pucks.map((q) => ({ x: q.x / sim.Q, y: q.y / sim.Q }));
    // Paint from the far rail to the near one so nearer pucks overlap.
    const order = s.pucks
      .map((_, i) => i)
      .sort((a, b) => (s.pucks[a].y - s.pucks[b].y) * (flip ? -1 : 1));
    for (const i of order) {
      const q = s.pucks[i],
        r = shown.current[i],
        tx = q.x / sim.Q,
        ty = q.y / sim.Q;
      // Snap on big corrections, glide on small ones.
      const k = Math.hypot(tx - r.x, ty - r.y) > 40 ? 1 : 0.55;
      r.x += (tx - r.x) * k;
      r.y += (ty - r.y) * k;
      const tint = color(sim.sideOf(q));
      if (q.vx || q.vy) {
        g.save();
        g.strokeStyle = tint;
        g.globalAlpha = 0.48;
        g.lineWidth = 10;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(r.x, r.y);
        g.lineTo(r.x - (9 * q.vx) / sim.Q, r.y - (9 * q.vy) / sim.Q);
        g.stroke();
        g.restore();
      }
      drawPuck(g, r.x, r.y, tint, drag.current?.id === i);
      if (q.returnUntil && q.returnUntil > s.tick) {
        g.strokeStyle = "#f79520";
        g.lineWidth = 4;
        g.beginPath();
        g.arc(
          r.x,
          r.y,
          R + 5,
          -Math.PI / 2,
          -Math.PI / 2 +
            (2 * Math.PI * (q.returnUntil - s.tick)) / (sim.HZ * 3),
        );
        g.stroke();
      }
    }
    const dr = drag.current;
    if (dr) {
      const q = shown.current[dr.id],
        puck = s.pucks[dr.id],
        pull =
          sim.grabbable(puck, mySeat) && tick - lastShot.current >= sim.COOLDOWN
            ? aimPull(mySeat, dr.x - puck.x / sim.Q, dr.y - puck.y / sim.Q)
            : null,
        px = q.x + (pull?.dx ?? dr.x - q.x),
        py = q.y + (pull?.dy ?? dr.y - q.y);
      g.strokeStyle = pull ? "#E8573C" : "rgba(120,80,50,.6)";
      g.lineWidth = 4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(q.x - R, q.y);
      g.lineTo(px, py);
      g.lineTo(q.x + R, q.y);
      g.stroke();
      if (pull) {
        const power = Math.hypot(pull.dx, pull.dy) / sim.MAX_PULL;
        g.fillStyle = "#17436c";
        g.fillRect(66, H - 24, 228, 9);
        g.fillStyle = power > 0.8 ? "#ffd275" : "#5ef0c8";
        g.fillRect(66, H - 24, 228 * power, 9);
        g.setLineDash([3, 7]);
        g.strokeStyle = "rgba(255,255,255,.85)";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(q.x, q.y);
        const points = aimPath(s, {
          tick: s.tick,
          seat: mySeat,
          id: dr.id,
          power: armed === gap.stage,
          ...pull,
        });
        const end = points.at(-1)!;
        g.strokeStyle = end.crossed ? "#60ffc2" : "#ffe375";
        for (const point of points) g.lineTo(point.x, point.y);
        g.stroke();
        g.setLineDash([]);
        g.beginPath();
        g.arc(end.x, end.y, 6, 0, Math.PI * 2);
        g.fillStyle = end.crossed ? "#46dbb8" : "#fff1ce";
        g.fill();
        g.stroke();
        g.fillStyle =
          power > 0.8 ? "#FF5A5F" : power > 0.45 ? "#FFB21E" : "#7BD389";
        g.beginPath();
        g.arc(px, py, 7, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 2;
        g.stroke();
      }
    }
    g.restore();
    const [c0, c1] = sim.counts(s),
      mine = mySeat ? c1 : c0,
      theirs = mySeat ? c0 : c1,
      left = Math.max(0, Math.ceil((d.limit - tick) / sim.HZ));
    if (!mine) chunkyText(g, "清空啦！守住它", W / 2, H * 0.72, 24, "#FFE066");
    else if (!theirs)
      chunkyText(g, "TA 快清空了！", W / 2, H * 0.72, 22, "#FFB3C1");
    if (tick - lastShot.current < sim.COOLDOWN && tick >= lastShot.current) {
      g.fillStyle = "rgba(58,38,24,.35)";
      g.fillRect(
        W / 2 - 40,
        H - 40,
        80 * (1 - (tick - lastShot.current) / sim.COOLDOWN),
        5,
      );
    }
    if (
      hud.mine !== mine ||
      hud.theirs !== theirs ||
      hud.left !== left ||
      hud.stage !== gap.stage
    )
      setHud({ mine, theirs, left, stage: gap.stage });
  });
  const clock = `${Math.floor(hud.left / 60)}:${String(hud.left % 60).padStart(2, "0")}`;
  return (
    <section class="action-game sling-game action-paper">
      <div class="game-mini-stats">
        <span class="rink-side" style={{ "--team": color(mySeat) }}>
          <i/><span>你的半场</span><b>{hud.mine}</b>
        </span>
        <strong>
          {["定门", "漂移", "急流"][hud.stage]} · {clock}
        </strong>
        <span class="rink-side" style={{ "--team": color(1 - mySeat) }}>
          <i/><span>{nickname(p, 1 - mySeat)}</span><b>{hud.theirs}</b>
        </span>
      </div>
      <div class="bounce-stage sling-stage">
        <canvas
          ref={canvas}
          aria-label="弹射冰球球桌：按住自己半场的冰球往后拉，松手弹出"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        />
      </div>
      <div class="rink-control">
        <button
          class="secondary small"
          aria-pressed={armed === hud.stage}
          disabled={p.disabled || p.view.data.used?.[mySeat] >= hud.stage}
          onClick={() => arm(armed === hud.stage ? -1 : hud.stage)}
        >
          {p.view.data.used?.[mySeat] >= hud.stage
            ? "本段已加速"
            : armed === hud.stage
              ? "已装填 · 取消"
              : "强击 +25% ×1"}
        </button>
        <b>
          后拉发射 ·{" "}
          {p.view.data.used?.[1 - mySeat] >= hud.stage
            ? "TA 已强击"
            : "TA 可强击"}
        </b>
      </div>
    </section>
  );
}
function drawTable(
  g: CanvasRenderingContext2D,
  gap: ReturnType<typeof sim.rink>,
) {
  const paint = g.createLinearGradient(0, 0, 0, H);
  paint.addColorStop(0, "#142f56");
  paint.addColorStop(0.5, "#165c72");
  paint.addColorStop(1, "#512f55");
  g.fillStyle = paint;
  g.fillRect(0, 0, W, H);
  g.save();
  g.lineWidth = 1;
  g.strokeStyle = "#a2ddff22";
  for (let i = 0; i <= H; i += 24) {
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(W, i);
    g.stroke();
  }
  for (let i = 0; i <= W; i += 24) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, H);
    g.stroke();
  }
  for (let end = 0; end < 2; end++) {
    g.save();
    if (end) {
      g.translate(W, H);
      g.rotate(Math.PI);
    }
    const neon = end ? "#ffa1ab" : "#78dbff";
    g.shadowBlur = 9;
    g.shadowColor = neon;
    g.strokeStyle = neon;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(8, 212);
    g.lineTo(120, 212);
    g.lineTo(155, 249);
    g.lineTo(205, 249);
    g.lineTo(240, 212);
    g.lineTo(W - 8, 212);
    g.stroke();
    for (const x of [60, 300]) {
      for (let j = 0; j < 3; j++) {
        const y = 226 + j * 16;
        g.beginPath();
        g.moveTo(x - 23, y);
        g.lineTo(x, y + 11);
        g.lineTo(x + 23, y);
        g.stroke();
      }
      g.beginPath();
      g.arc(x, 80, 40, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.arc(180, 7, 50, 0, Math.PI);
    g.stroke();
    g.restore();
  }
  g.strokeStyle = "#9df9ef85";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(W / 2, H / 2, 72, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = "#7df5ea";
  g.setLineDash([5, 7]);
  g.lineWidth = 1.6;
  for (const y of [296, 344]) {
    g.beginPath();
    g.moveTo(8, y);
    g.lineTo(W - 8, y);
    g.stroke();
  }
  g.setLineDash([]);
  for (const [x0, x1] of [
    [0, gap.left],
    [gap.right, W],
  ]) {
    g.fillStyle = "#2c6985";
    g.strokeStyle = "#112e52";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x0, sim.MID - sim.WALL, x1 - x0, sim.WALL * 2, 4);
    g.fill();
    g.stroke();
    g.strokeStyle = "#a9f4ff";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 + 6, 317);
    g.lineTo(x1 - 6, 317);
    g.stroke();
  }
  for (let x of [gap.left, gap.right]) {
    g.fillStyle = ["#0cbd8e", "#fda634", "#d94668"][gap.stage];
    g.beginPath();
    g.arc(x, 320, 6, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "#103854";
  g.lineWidth = 8;
  g.strokeRect(4, 4, W - 8, H - 8);
  g.restore();
}
function drawPuck(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  tint: string,
  held: boolean,
) {
  g.save();
  g.shadowColor = tint;
  g.shadowBlur = 10;
  g.fillStyle = held ? "#4A3A34" : "#111e36";
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y, R, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.strokeStyle = "#e2fcff";
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(x, y, R - 3, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = tint;
  g.beginPath();
  g.arc(x, y, R * 0.63, 0, Math.PI * 2);
  g.fill();
  g.restore();
  if (held) {
    g.strokeStyle = "#FFE066";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, R + 5, 0, Math.PI * 2);
    g.stroke();
  }
}
