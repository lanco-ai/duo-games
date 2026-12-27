import "./action-paper.css";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import "./case57.css"
import type { ComponentChildren } from "preact";
import { api } from "../api";
import { HeldControls } from "./held-controls";
import { RollbackSession, type Frame } from "../../../shared/rollback";
import { createLevel } from "../../../shared/games/red-thread/levels";
import * as sim from "../../../shared/games/red-thread/sim";
import {
  useEvents,
  useFrame,
  useGame,
  useLatest,
  typing,
  type GameProps,
} from "./common";
import { drawCritter, kindOf, type Mood } from "../art/critter";
import {
  INK,
  bridgeTile,
  chunkyText,
  cloud,
  crumbleBlock,
  door,
  fitCanvas,
  flag,
  groundTile,
  heart,
  iceBlock,

  plate,
  rope,
  spikes,
  spring,
  stars,
} from "../art/paint";
import "./play-assist.css";
import "./knot.css";
const cliff = new Image();
cliff.src = new URL("./album/lago-di-braies.webp", import.meta.url).href;
const SKIES = [
  ["#5ca9bf", "#f9dbbc", "#ffefc4"],
  ["#8C86FF", "#FFA6C9", "#FFD9A8"],
  ["#141B45", "#2B3479", "#4D4FA3"],
];
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)),
    pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return (
    "rgb(" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",") + ")"
  );
}
function skyAt(progress: number) {
  const k = progress < 0.5 ? 0 : 1,
    t = progress < 0.5 ? progress / 0.5 : (progress - 0.5) / 0.5;
  return SKIES[0].map((_, i) => mix(SKIES[k][i], SKIES[k + 1][i], t));
}
export default function RedThread(p: GameProps) {
  const d = p.view.data,
    level = useMemo(
      () => createLevel(String(d.level), d.seed),
      [d.level, d.seed],
    ),
    canvas = useRef<HTMLCanvasElement>(null),
    session = useRef<RollbackSession>(),
    controls = useRef(new HeldControls()),
    jumpTap = useRef(false),
    current = useLatest(p),
    epoch = useRef(d.epoch),
    pending = useRef<Frame[]>([]),
    lastFlush = useRef(0),
    lastHash = useRef(-1),
    buffer = useRef<any[]>([]),
    loading = useRef(false),
    alive = useRef(true),
    [message, setMessage] = useState("正在牵好红线…"),
    [stats, setStats] = useState(sim.read(sim.init(level))),
    lastUi = useRef(0),
    camera = useRef<number>(),
    send = useGame(p),
    lastError = useRef(0);
  const offsets = useRef([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);
  const box = useRef<HTMLDivElement>(null),
    viewH = useRef(440),
    facing = useRef([1, -1]),
    prevVy = useRef([0, 0]),
    squash = useRef([0, 0]),
    spawnY = level.spawn[0].y,
    goalY = level.goals.length
      ? Math.min(...level.goals.map((g) => g.y))
      : spawnY - 3000;
  useEffect(() => {
    const el = box.current!;
    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0)
        viewH.current = Math.max(
          340,
          Math.min(700, Math.round((320 * r.height) / r.width)),
        );
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  function paintWorld(
    ctx: CanvasRenderingContext2D,
    raw: Int32Array,
    state: ReturnType<typeof sim.read>,
    top: number,
    W: number,
    H: number,
    time: number,
  ) {
    const progress = level.endless
      ? 0.5 - 0.5 * Math.cos((state.height / 260) * Math.PI * 2)
      : Math.max(
          0,
          Math.min(
            1,
            (spawnY - (top + H * 0.56)) / Math.max(1, spawnY - goalY),
          ),
        );
    const colors = skyAt(progress),
      g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.62, colors[1]);
    g.addColorStop(1, colors[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (progress > 0.55) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (progress - 0.55) / 0.35);
      stars(ctx, W, H, time, -top * 0.08);
      ctx.restore();
      if (progress > 0.75) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (progress - 0.75) / 0.2);
        ctx.fillStyle = "#FFE58A";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(W - 46, 52, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    const cloudAlpha = 1 - Math.max(0, (progress - 0.55) / 0.45) * 0.75;
    for (let i = 0; i < 7; i++) {
      const span = H + 180,
        y = ((((i * 137 - top * 0.35) % span) + span) % span) - 90,
        x = ((i * 97) % 280) - 40 + Math.sin(time / 5000 + i) * 12;
      cloud(ctx, x, y, 64 + (i % 3) * 24, cloudAlpha * (i % 2 ? 0.85 : 1));
    }
    if (cliff.naturalWidth) {
      const scale = Math.max(
        W / cliff.naturalWidth,
        (H * 1.25) / cliff.naturalHeight,
      );
      ctx.save();
      ctx.globalAlpha = 0.94 - 0.52 * progress;
      ctx.drawImage(
        cliff,
        (W - cliff.naturalWidth * scale) / 2,
        (H - cliff.naturalHeight * scale) * (0.55 + 0.25 * Math.sin(top / 400)),
        cliff.naturalWidth * scale,
        cliff.naturalHeight * scale,
      );
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#1b3a57";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    } else mountains(ctx, W, H, top, time, progress);
    ctx.save();
    const glow=ctx.createLinearGradient(0,0,0,H)
    glow.addColorStop(0,"#131144aa")
    glow.addColorStop(.65,"#7e345766")
    glow.addColorStop(1,"#fda26055")
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,H)
    ctx.fillStyle="#ffdfa1";ctx.beginPath();ctx.arc(W-62,63,28,0,Math.PI*2);ctx.fill()
    for(let i=0;i<9;i++){
      const x=21+i*35,y=H*.8-29*Math.cos(i+top/350)
      ctx.fillStyle="#34294899"
      ctx.fillRect(x-16,y,32,H)
      for(let j=0;j<3;j++){
        const w=24-j*4,roof=y-j*19
        ctx.beginPath();ctx.moveTo(x-w,roof);ctx.quadraticCurveTo(x,roof+4,x,roof-22)
        ctx.quadraticCurveTo(x,roof+4,x+w,roof);ctx.lineTo(x+w-3,roof+6);ctx.lineTo(x-w+3,roof+6);ctx.fill()
        ctx.fillRect(x-w*.5,roof+2,w,13)
        ctx.fillStyle="#ffca7caa"
        for(const dx of [-6,0,6])ctx.fillRect(x+dx-1,roof+7,2.5,5)
        ctx.fillStyle="#34294899"
      }
    }
    for(let i=0;i<16;i++){
      const span=H+40,x=(i*137)%280+20+Math.sin(time/2000+i)*6,y=((i*101-time/72-top*.6)%span+span)%span-20
      ctx.save();ctx.translate(x,y);ctx.scale(.65+(i%3)*.2,.65+(i%3)*.2)
      ctx.fillStyle="#ffcf7833";ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill()
      ctx.fillStyle="#ff7659";ctx.fillRect(-6,-8,12,14);ctx.fillStyle="#ffdd83";ctx.fillRect(-4,-5,8,10)
      ctx.fillStyle="#883333";ctx.fillRect(-5,6,10,2);ctx.restore()
    }
    ctx.translate(0, -top);
    const y0 = Math.floor(top / 16) - 1,
      y1 = Math.ceil((top + H) / 16) + 1;
    const solid = (x: number, y: number) =>
      y >= level.height - 1 || sim.renderTile(raw, level, x, y) === "#";
    for (let y = y0; y <= y1; y++)
      for (let x = 0; x < level.width; x++) {
        const t = sim.renderTile(raw, level, x, y),
          px = x * 16,
          py = y * 16;
        if (t === "#" && (x === 0 || x === level.width - 1)) {
          wallStone(ctx, px, py, x === 0, y);
          continue;
        }
        if (t === "#")
          groundTile(ctx, x, y, 16, {
            top: !solid(x, y - 1),
            bottom: !solid(x, y + 1),
            left: x > 0 && !solid(x - 1, y),
            right: x < level.width - 1 && !solid(x + 1, y),
          });
        else if (t === "=") {
          ctx.fillStyle = "#192433";
          ctx.fillRect(px, py - 1.5, 16, 10);
          ctx.fillStyle="#993d37"
          ctx.fillRect(px,py,16,7)
          ctx.fillStyle="#ffc36f"
          ctx.fillRect(px,py+6,16,1)
          ctx.fillRect(px+6,py+2,3,3)
          if(x%3===0){
            ctx.fillStyle="#3b2536";ctx.fillRect(px+6,py+7,2,7)
            ctx.fillStyle="#f75143";ctx.beginPath();ctx.ellipse(px+7,py+17,4,6,0,0,Math.PI*2);ctx.fill()
            ctx.fillStyle="#fecd6b";ctx.fillRect(px+5,py+16,4,2);ctx.fillRect(px+6,py+23,2,4)
          }
          ctx.fillStyle = state.guard ? "#6dffcf" : "#ffe997";
          ctx.fillRect(px, py - 0.4, 16, 1.4);
          if (
            sim.renderTile(raw, level, x - 1, y) !== "=" ||
            sim.renderTile(raw, level, x + 1, y) !== "="
          ) {
            ctx.strokeStyle = "#3c8263";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px + 5, py + 6);
            ctx.quadraticCurveTo(px + 9, py + 9, px + 6, py + 15);
            ctx.stroke();
            ctx.fillStyle = "#5b9b61";
            ctx.beginPath();
            ctx.ellipse(px + 9, py + 10, 4, 2, -0.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (t === "I") iceBlock(ctx, px, py, 16);
        else if (t === "C") crumbleBlock(ctx, px, py, 16);
        else if (t === "S")
          spring(
            ctx,
            px,
            py,
            16,
            state.players.some(
              (v) => Math.abs(v.x - px - 8) < 12 && Math.abs(v.y + 7 - py) < 3,
            )
              ? 1
              : 0,
          );
        else if (t === "^") spikes(ctx, px, py, 16);
        else if (t === "F")
          flag(
            ctx,
            px,
            py,
            16,
            Math.abs(state.checkpoint.x - px - 8) < 40 &&
              Math.abs(state.checkpoint.y - py - 8) < 40,
            time,
          );
        else if (t === "H")
          heart(ctx, px + 8, py + 8 + Math.sin(time / 280 + x) * 1.6, 5.8);
        else if (t === "G") bridgeTile(ctx, px, py, 16, x);
        else if (t === "P")
          plate(
            ctx,
            px,
            py,
            16,
            state.doorsOpen ||
              state.players.some(
                (v) =>
                  Math.abs(v.x - px - 8) < 12 && Math.abs(v.y + 7 - py) < 4,
              ),
          );
        else if (t === "D") door(ctx, px, py, 16);
      }
    const groundTop = (level.height - 2) * 16;
    const campY = level.spawn[0].y - 16 * state.nextKnot;
    if (campY > top && campY < top + H) {
      ctx.save();
      ctx.fillStyle = "#ffe596";
      ctx.strokeStyle = "#854339";
      ctx.lineWidth = 1.4;
      for (const cx of [22, W - 22]) {
        ctx.beginPath();
        ctx.roundRect(cx - 5, campY - 12, 10, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e2533e";
        ctx.fillRect(cx - 2, campY + 1, 4, 5);
        ctx.fillRect(cx - 4, campY - 14, 8, 2);
        ctx.fillStyle = "#ffe596";
      }
      if (state.nextKnot > 0) {
        ctx.strokeStyle = "rgba(253,241,158,.8)";
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.moveTo(29, campY - 3);
        ctx.lineTo(W - 29, campY - 3);
        ctx.stroke();
      }
      ctx.restore();
    }
    if(state.liftCharge||state.liftTrail){
      ctx.save()
      for(const player of state.players){
        const r=state.liftCharge?state.liftCharge*1.2:state.liftTrail
        ctx.fillStyle="#fff08baa";ctx.beginPath();ctx.ellipse(player.x,player.y+8,r,4,0,0,Math.PI*2);ctx.fill()
        if(state.liftTrail){ctx.beginPath();ctx.moveTo(player.x-7,player.y+9);ctx.lineTo(player.x,player.y+9+r);ctx.lineTo(player.x+7,player.y+9);ctx.fill()}
      }
      ctx.restore()
    }
    if (state.guard || state.weave) {
      const cx = (state.players[0].x + state.players[1].x) / 2,
        cy = (state.players[0].y + state.players[1].y) / 2 - 30;
      ctx.save();
      ctx.strokeStyle = "#994048";
      ctx.fillStyle = "#ffd05e";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        8,
        -Math.PI / 2,
        -Math.PI / 2 +
          Math.PI * 2 * (state.guard ? 1 : state.weave / sim.WEAVE_FRAMES),
      );
      ctx.lineTo(cx, cy);
      ctx.fill();
      ctx.stroke();
      if (state.guard) heart(ctx, cx, cy, 4, "#ef5460", "#9e3849");
      ctx.restore();
    }

    if (y1 * 16 > groundTop + 16) {
      const soilTop = groundTop + 16;
      ctx.fillStyle = "#A8703F";
      ctx.fillRect(0, soilTop, W, y1 * 16 - soilTop + 16);
      ctx.fillStyle = "#8E5A31";
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.ellipse(
          (i * 53) % W,
          soilTop + 10 + ((i * 37) % 90),
          2,
          1.4,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    level.moving.forEach((_, i) => {
      const v = sim.platformPosition(level, i, state.tick);
      cloud(ctx, v.x / 256 - 5, v.y / 256 + 1, v.width / 256 + 10);
    });
    const players = state.players.map((v, i) => {
      offsets.current[i].x *= 0.78;
      offsets.current[i].y *= 0.78;
      return {
        ...v,
        x: v.x + offsets.current[i].x,
        y: v.y + offsets.current[i].y,
      };
    });
    rope(
      ctx,
      players[0].x,
      players[0].y - 1,
      players[1].x,
      players[1].y - 1,
      level.ropeLength,
      time,
    );
    players.forEach((v, i) => {
      const prof = p.room.profiles[i as 0 | 1];
      if (Math.abs(v.vx) > 0.15) facing.current[i] = v.vx > 0 ? 1 : -1;
      if (prevVy.current[i] > 2.2 && v.grounded) squash.current[i] = 1;
      prevVy.current[i] = v.vy;
      squash.current[i] *= 0.8;
      const air = !v.grounded,
        mood: Mood = v.hanging
          ? "wow"
          : air && v.vy > 3
            ? "wow"
            : v.grabbing
              ? "normal"
              : "joy",
        bob =
          v.grounded && Math.abs(v.vx) > 0.2
            ? -Math.abs(Math.sin(time / 85)) * 1.6
            : 0,
        sq = squash.current[i];
      drawCritter(
        ctx,
        kindOf(prof?.avatar),
        prof?.color || (i ? "#4D9DFF" : "#FF6B6B"),
        v.x,
        v.y + 7.5 + bob,
        38,
        {
          mood,
          pose: v.hanging || (air && v.vy < -0.4) ? "up" : "stand",
          facing: facing.current[i],
          sx: 1 + sq * 0.2,
          sy: 1 - sq * 0.16,
        },
      );
      if (level.stamina && v.stamina < sim.STAMINA) {
        ctx.strokeStyle = "rgba(58,38,24,.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(v.x, v.y - 33, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = v.stamina < 80 ? "#F04E5E" : "#6CCB2E";
        ctx.beginPath();
        ctx.arc(
          v.x,
          v.y - 33,
          5,
          -Math.PI / 2,
          -Math.PI / 2 + (Math.PI * 2 * v.stamina) / sim.STAMINA,
        );
        ctx.stroke();
      } else if (i === p.seat) {
        const ty = v.y - 35 + Math.sin(time / 220) * 1.2;
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(v.x - 4, ty);
        ctx.lineTo(v.x + 4, ty);
        ctx.lineTo(v.x, ty + 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    });
    ctx.restore();
    if (state.deathDelay) {
      ctx.fillStyle = "rgba(255,240,245,.55)";
      ctx.fillRect(0, 0, W, H);
      chunkyText(
        ctx,
        "拉住你，再来一次！",
        W / 2,
        H * 0.42,
        24,
        "#FF6B8B",
        "#7A1E2E",
      );
    } else if (state.won)
      chunkyText(ctx, "鹊桥相会！", W / 2, H * 0.3, 34, "#FFD23F", "#8A3F0A");
  }
  function flush() {
    const s = session.current;
    if (!s || current.current.disabled) return;
    while (pending.current.length) {
      current.current.transport.send({
        t: "stream",
        run: p.view.run,
        kind: "rt",
        data: { epoch: epoch.current, frames: pending.current.splice(0, 8) },
      });
    }
  }
  async function restore() {
    if (loading.current) return;
    loading.current = true;
    setMessage("正在对齐两个人的位置…");
    try {
      const old = session.current,
        expected = epoch.current;
      const data = await api(
        "rooms/" + p.code + "/game-data?run=" + p.view.run + "&kind=replay",
        "GET",
        undefined,
        p.token,
      );
      if (
        !alive.current ||
        data.epoch !== expected ||
        epoch.current !== expected
      )
        return;
      const history = data.frames as [Frame[], Frame[]],
        tick = data.tick;
      // Preserve locally emitted inputs while the HTTP snapshot was in flight.
      if (old)
        for (const frame of old.history()[p.seat])
          if (
            frame[0] >= tick &&
            !history[p.seat].some((x) => x[0] === frame[0])
          )
            history[p.seat].push(frame);
      const s = new RollbackSession(
        Int32Array.from(data.state),
        (state, input) => sim.step(state, input, level),
        {
          seat: p.seat,
          inputDelay: d.inputDelay,
          maxRollback: d.maxRollback,
          send: (f) => pending.current.push(f),
        },
      );
      s.reset(Int32Array.from(data.state), history, false);
      for (let t = tick; t < tick + s.inputDelay; t++)
        if (!s.inputs[p.seat].has(t)) {
          s.receive(p.seat, t, 0);
          pending.current.push([t, 0]);
        }
      session.current = s;
      loading.current = false;
      for (const event of buffer.current.splice(0)) receive(event);
      lastHash.current = -1;
      setMessage("");
    } catch {
      lastError.current = performance.now();
      setMessage("网络正在恢复，稍等一下…");
    } finally {
      loading.current = false;
    }
  }
  function receive(data: any) {
    const s = session.current;
    if (data.epoch !== epoch.current) return;
    if (!s || loading.current) {
      buffer.current.push(data);
      return;
    }
    const before = sim.read(s.state).players;
    try {
      for (const [tick, b] of data.frames) s.receive(data.seat, tick, b);
    } catch {
      s.needsResync = true;
    }
    const after = sim.read(s.state).players;
    for (let i = 0; i < 2; i++) {
      offsets.current[i].x += before[i].x - after[i].x;
      offsets.current[i].y += before[i].y - after[i].y;
    }
  }
  useEvents(p, (e) => {
    if (e.kind === "rt") receive(e.data);
    if (e.kind === "resync") void restore();
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    epoch.current = d.epoch;
    session.current = undefined;
    pending.current = [];
    buffer.current = [];
    controls.current.clear();
    jumpTap.current = false;
    void restore();
  }, [d.epoch]);
  useEffect(() => {
    if (p.disabled) {
      controls.current.clear();
      jumpTap.current = false;
    }
  }, [p.disabled]);
  useEffect(() => {
    const key = (e: KeyboardEvent, on: boolean) => {
      if (on && (typing(e.target) || current.current.disabled)) return;
      const b = (
        {
          ArrowLeft: 1,
          a: 1,
          A: 1,
          ArrowRight: 2,
          d: 2,
          D: 2,
          ArrowUp: 4,
          w: 4,
          W: 4,
          " ": 4,
          ArrowDown: 16,
          s: 16,
          S: 16,
          Shift: 16,f:sim.LIFT_INPUT,F:sim.LIFT_INPUT,
        } as Record<string, number>
      )[e.key];
      if (b) {
        if (!typing(e.target)) e.preventDefault();
        controls.current.key(e.code || e.key, b, on);
        if (b === sim.JUMP_KEY && on && !e.repeat) jumpTap.current = true;
      }
    };
    const down = (e: KeyboardEvent) => key(e, true),
      up = (e: KeyboardEvent) => key(e, false),
      blur = () => {
        controls.current.clear();
        jumpTap.current = false;
      };
    const focus = (e: FocusEvent) => {
      if (typing(e.target)) controls.current.clear();
    };
    window.addEventListener("focusin", focus);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("focusin", focus);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);
  useFrame((time) => {
    const s = session.current,
      c = canvas.current,
      ctx = c?.getContext("2d");
    if (!s || !ctx || !c) {
      if (!loading.current && time - lastError.current > 3000) void restore();
      return;
    }
    if (!p.disabled && !loading.current) {
      const target = Math.max(
        0,
        Math.floor((p.transport.now() - d.startAt) * 0.06),
      );
      // A short touch may begin and end between two rendering frames.
      s.advance(Math.min(target, s.tick + 120), () => {
        const bits =
          controls.current.bits | (jumpTap.current ? sim.JUMP_KEY : 0);
        jumpTap.current = false;
        return bits;
      });
      if (time - lastFlush.current >= 30) {
        flush();
        lastFlush.current = time;
      }
      if (s.needsResync) void restore();
      const confirmed = s.confirmedState();
      if (confirmed) {
        const checkTick = Math.floor(confirmed.tick / 60) * 60,
          state = s.stateAt(checkTick);
        if (state && checkTick !== lastHash.current) {
          lastHash.current = checkTick;
          void send("chk", {
            epoch: epoch.current,
            tick: checkTick,
            hash: sim.hash(state),
          });
        }
      }
    }
    const state = sim.read(s.state),
      mid = (state.players[0].y + state.players[1].y) / 2,
      W = 320,
      H = viewH.current;
    const ctx2 = fitCanvas(c, W, H);
    camera.current ??= mid;
    camera.current += (mid - camera.current) * 0.12;
    const groundTop = (level.height - 2) * 16,
      top = Math.min(camera.current - H * 0.56, groundTop + 104 - H);
    paintWorld(ctx2, s.state, state, top, W, H, time);
    if (time - lastUi.current > 250) {
      setStats(state);
      setMessage(
        s.frozen
          ? "网络有点慢，等红线另一端跟上…"
          : loading.current
            ? "正在对齐两个人的位置…"
            : "",
      );
      Object.assign(p.transport.debug, s.stats, {
        inputDelay: s.inputDelay,
        desyncs: d.desyncs,
      });
      lastUi.current = time;
    }
  });
  const button = (
    bit: number,
    label: string,
    content: ComponentChildren,
    cls: string,
  ) => (
    <button
      class={"pad-button " + cls}
      aria-label={label}
      disabled={p.disabled}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        controls.current.pointer(e.pointerId, bit, true);
        if (bit === sim.JUMP_KEY) jumpTap.current = true;
      }}
      onPointerUp={(e) => {
        controls.current.pointer(e.pointerId, bit, false);
      }}
      onPointerCancel={(e) => {
        controls.current.pointer(e.pointerId, bit, false);
      }}
      onLostPointerCapture={(e) => {
        controls.current.pointer(e.pointerId, bit, false);
      }}
    >
      {content}
    </button>
  );
  const self = stats.players[p.seat],
    peer = stats.players[1 - p.seat];
  const length = Math.min(
    1,
    Math.hypot(self.x - peer.x, self.y - peer.y) / level.ropeLength,
  );
  const call = self.hanging
    ? "按住跳，沿线收紧"
    : peer.hanging
      ? "抓稳，等 TA 上来"
      : level.stamina && self.grabbing && self.stamina < 80
        ? "抓力快用完，找落点"
        : self.grabbing
          ? "抓稳了，TA 可以跳"
          : peer.grabbing
            ? stats.guard
              ? "TA 抓稳了 · 蓄力跳"
              : "TA 已抓稳，你先跳"
            : length > 0.88
              ? "线快绷紧，靠近 TA"
              : "一起向上";
  return (
    <section class="action-game red-game knotted lantern57 action-paper">
      <div class="game-mini-stats">
        <span>↑ {stats.height} 米</span>
        <span class="heart-pill">♥ {stats.hearts}</span>
        <span>
          {stats.guard ? "护绳已亮" : "结绳 " + stats.knots + " 次"} · 摔落{" "}
          {stats.deaths}
        </span>
      </div>
      <div class="thread-meter" aria-label="红线与抓力">
        <span>绳长</span>
        <i>
          <b
            style={{
              width: length * 100 + "%",
              background: length > 0.88 ? "#e75742" : "#187566",
            }}
          />
        </i>
        <strong>{call}</strong>
        {level.stamina && (
          <span>抓力 {Math.ceil((self.stamina * 100) / sim.STAMINA)}%</span>
        )}
      </div>
      <div class="thread-guide">
        <div class="knot-route">
          <b>
            {level.name} · {stats.guard ? "有护绳" : "无护绳"}
          </b>
          <span>
            {stats.weave
              ? "合力结绳 " +
                Math.floor((stats.weave * 100) / sim.WEAVE_FRAMES) +
                "%"
              : stats.nextKnot > stats.bothHeight
                ? "两人到 " + stats.nextKnot + " 米可再结绳"
                : "同高站稳，双人按住「抓」结绳"}
          </span>
        </div>
        <div class="lift57-route">{stats.liftTrail?"起飞 · 左右调整落点":stats.nextLift>stats.bothHeight?"合跃 "+stats.lifts+" 次 · 两人到 "+stats.nextLift+" 米再充能":"两人站稳 · 同时按住合跃，越过多层台阶"}</div>
      </div>
      <div class="red-stage" ref={box}>
        <canvas ref={canvas} aria-label="一线牵攀登画面" />
        {message && (
          <p class="stage-banner" role="status">
            {message}
          </p>
        )}
        <div class="action-controls">
          <div class="pad">
            {button(1, "向左", "◀", "move")}
            {button(2, "向右", "▶", "move")}
          </div>
          {button(sim.LIFT_INPUT,"双人升空",<><b>合跃</b><small>{stats.liftCharge?Math.floor(stats.liftCharge*100/sim.LIFT_FRAMES)+"%":stats.liftHeld?"等搭档":"同按"}</small></>,"lift57")}
          <div class="pad">
            {button(16, "抓", "抓", "grab")}
            {button(4, "跳", "跳", "jump")}
          </div>
        </div>
      </div>
      <p class="keyboard-help">
        F 合跃 · A/D 移动，空格跳，Shift 抓
      </p>
      {d.level === "endless" && (
        <button
          class="secondary"
          disabled={p.disabled}
          onClick={() => void send("finish")}
        >
          把这次的高度记下来
        </button>
      )}
    </section>
  );
}
type Brush = CanvasRenderingContext2D;
function mountains(
  ctx: Brush,
  w: number,
  h: number,
  top: number,
  time: number,
  progress: number,
) {
  ctx.save();
  ctx.globalAlpha = 1 - progress * 0.55;
  const sun = ctx.createRadialGradient(225, h * 0.23, 8, 225, h * 0.23, 62);
  sun.addColorStop(0, "#fff7b6");
  sun.addColorStop(0.55, "#fff2b2");
  sun.addColorStop(0.56, "#ffedad66");
  sun.addColorStop(1, "#ffe2a100");
  ctx.fillStyle = sun;
  ctx.fillRect(158, h * 0.23 - 62, 132, 125);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ["#8eaeae", "#64848c", "#345d69"][i];
    const y = h * (0.48 + i * 0.14) + Math.sin(top / 240 + i) * 29;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let j = 0; j < 6; j++) {
      const left = j * 78 - 57,
        tip = y - 60 * Math.sin(j * 2 + i * 0.85);
      ctx.bezierCurveTo(left + 22, y + 50, left + 32, tip - 12, left + 41, tip);
      ctx.bezierCurveTo(
        left + 60,
        tip + 17,
        left + 52,
        y + 40,
        left + 78,
        y + 33,
      );
    }
    ctx.lineTo(w, h);
    ctx.fill();
    if (i === 1) {
      ctx.save();
      ctx.translate(263, y - 34);
      ctx.fillStyle = "#546e73";
      ctx.beginPath();
      ctx.moveTo(-26, 30);
      ctx.lineTo(26, 30);
      ctx.lineTo(62, 193);
      ctx.lineTo(-87, 186);
      ctx.closePath();
      ctx.fill();
      for (let k = 0; k < 4; k++) {
        const width = 17 - k * 2,
          dy = 9 - k * 17;
        ctx.fillStyle = "#67484d";
        ctx.fillRect(-width, dy, width * 2, 22);
        ctx.fillStyle = "#ffe0a8";
        for (let x = -1; x < 2; x++) ctx.fillRect(x * 7 - 2, dy + 5, 3, 8);
        ctx.fillStyle = "#284551";
        ctx.beginPath();
        ctx.moveTo(-width - 9, dy + 2);
        ctx.quadraticCurveTo(-7, dy, 0, dy - 10);
        ctx.quadraticCurveTo(7, dy, width + 9, dy + 2);
        ctx.lineTo(0, dy + 5);
        ctx.fill();
      }
      ctx.fillRect(-1, -60, 2, 12);
      ctx.restore();
    }
    const mist = ctx.createLinearGradient(0, y, 0, y + 100);
    mist.addColorStop(0, "#f1ebc800");
    mist.addColorStop(1, "#cdedef88");
    ctx.fillStyle = mist;
    ctx.fillRect(0, y, w, 120);
  }
  for (let j = 0; j < 6; j++) {
    const x = ((time / 80 + j * 16) % (w + 110)) - 60,
      y = h * 0.19 + Math.sin(j * 5 + time / 1300) * 12;
    ctx.strokeStyle = "#344150";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 2);
    ctx.lineTo(x, y + Math.cos(time / 220 + j) * 2);
    ctx.lineTo(x + 5, y - 2);
    ctx.stroke();
  }
  ctx.restore();
}
function wallStone(
  ctx: Brush,
  x: number,
  y: number,
  left: boolean,
  row: number,
) {
  ctx.save();
  ctx.translate(x + (left ? 0 : 16), y);
  ctx.scale(left ? 1 : -1, 1);
  ctx.fillStyle = row % 3 === 0 ? "#516a6f" : "#465959";
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = "#729589";
  ctx.fillRect(13, 0, 3, 16);
  ctx.fillRect(1, 1, 13, 2);
  ctx.fillStyle = "#34434d";
  ctx.fillRect(0, 15, 16, 1);
  if (row % 4 === 0) {
    ctx.fillStyle = "#7db57b";
    ctx.beginPath();
    ctx.ellipse(17, 5, 6, 3, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b5d886";
    ctx.beginPath();
    ctx.ellipse(11, 5, 5, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
