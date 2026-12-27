import "./heartbeat-arc.css";
import { localStore } from "../storage";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  chart,
  padFor,
  grade,
  type TrackId,
  type RhythmDifficulty,
} from "../../../shared/games/heartbeat/chart";
import {
  useGame,
  useEvents,
  useFrame,
  useLatest,
  typing,
  type GameProps,
} from "./common";
import { audioContext, unlockMusic, scheduleBeat } from "./audio";
import { drawCritter, kindOf } from "../art/critter";
import { INK, chunkyText, fitCanvas, heart } from "../art/paint";
import {
  drawFloor,
  drawPulseLine,
  drawVenue,
  venues,
} from "./heartbeat-scenes";
const LANE_COLORS = [
  ["#FF8FB1", "#FF4D7E"],
  ["#8FD3FF", "#3FA9F5"],
  ["#ffda77","#ff9742"],
];
export default function Heartbeat(p: GameProps) {
  const d = p.view.data,
    song = useMemo(
      () => chart(d.track as TrackId, d.difficulty as RhythmDifficulty),
      [d.track, d.difficulty],
    ),
    send = useGame(p),
    latest = useLatest(p),
    canvas = useRef<HTMLCanvasElement>(null),
    flashes = useRef([0, 0, 0]),
    pops = useRef<{ lane: number; text: string; at: number }[]>([]),
    coach = useRef({ chain: 0, label: "" }),
    judged = useRef(new Map<number, number>(d.own)),
    pending = useRef<number[][]>([]),
    held = useRef(
      new Map<number, { id: number; grade: number; delta: number }>(),
    ),
    pointers = useRef(new Map<number, number>()),
    anchor = useRef<number | null>(null),
    nextSound = useRef(0),
    [feedback, setFeedback] = useState(""),
    [sync, setSync] = useState(false),
    [score, setScore] = useState(
      (d.own as [number, number][]).reduce((n, x) => n + x[1], 0),
    ),
    [muted, setMuted] = useState(localStore.getItem("duo.sound") === "off"),
    events = useMemo(() => song.notes.filter((n) => n.crossing), [song]),
    chorusBars = useMemo(
      () =>
        new Set(
          song.notes
            .filter((n) => n.sync && !n.crossing)
            .map((n) => Math.floor(n.ms / (song.beat * 4))),
        ),
      [song],
    ),
    chorusSeen = useRef(-1),
    banner = useRef({ text: "", at: -1e9 }),
    [progress, setProgress] = useState(0);
  const elapsed = () => {
    const ctx = audioContext();
    return ctx?.state === "running" && anchor.current !== null
      ? (ctx.currentTime - anchor.current) * 1000
      : latest.current.transport.now() - latest.current.view.data.startAt;
  };
  useEffect(() => {
    const ctx = audioContext();
    if (ctx) {
      anchor.current =
        ctx.currentTime +
        (latest.current.view.data.startAt - latest.current.transport.now()) /
          1000;
      const align = () => {
        if (ctx.state === "running")
          anchor.current =
            ctx.currentTime +
            (latest.current.view.data.startAt -
              latest.current.transport.now()) /
              1000;
      };
      ctx.addEventListener("statechange", align);
      return () => ctx.removeEventListener("statechange", align);
    }
  }, [d.startAt]);
  useEffect(() => {
    const interval = setInterval(() => {
      if (latest.current.disabled) return;
      const ctx = audioContext();
      if (ctx?.state === "running") {
        const now = elapsed(),
          half = song.beat / 2;
        nextSound.current = Math.max(nextSound.current, Math.floor(now / half));
        while (
          nextSound.current * half < now + 100 &&
          nextSound.current * half < song.duration - 1000
        ) {
          const ms = nextSound.current * half;
          if (ms >= now - 10)
            scheduleBeat(
              ctx,
              Math.max(ctx.currentTime, ctx.currentTime + (ms - now) / 1000),
              nextSound.current,
              song.bpm,
            );
          nextSound.current++;
        }
      }
    }, 25);
    return () => clearInterval(interval);
  }, [p.view.run]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (pending.current.length && !latest.current.disabled) {
        const entries = pending.current.splice(0, 32);
        void send("results", { entries }).then((ok) => {
          if (!ok) pending.current.unshift(...entries);
        });
      }
    }, 250);
    return () => clearInterval(timer);
  }, [p.view.run]);
  useEvents(p, (e) => {
    if (e.kind === "sync") {
      setSync(true);
      setTimeout(() => setSync(false), 450);
    }
  });
  // delta is how far the tap landed from the beat, in ms; the server
  // compares both players' deltas to decide whether a shared beat was
  // really hit together.
  function judge(id: number, g: number, delta?: number) {
    if (judged.current.has(id)) return;
    judged.current.set(id, g);
    const drift = Math.round(delta ?? 0);
    coach.current = {
      chain: g ? coach.current.chain + 1 : 0,
      label: !g
        ? delta === undefined
          ? "漏拍"
          : "未按满"
        : Math.abs(drift) <= 15
          ? "正拍"
          : (drift < 0 ? "早 " : "晚 ") + Math.abs(drift) + "ms",
    };
    pending.current.push(
      g > 0 && delta !== undefined ? [id, g, Math.round(delta)] : [id, g],
    );
    setScore((v) => v + g);
  }
  function release(lane: number, eventTime = performance.now()) {
    const holding = held.current.get(lane);
    if (!holding) return;
    held.current.delete(lane);
    if (latest.current.disabled) {
      judge(holding.id, 0);
      return;
    }
    const n = song.notes[holding.id],
      time = elapsed() - (Number(localStore.getItem("duo.inputOffset")) || 0);
    judge(
      n.id,
      time >= n.ms + (n.duration || 0) - 135
        ? Math.min(holding.grade, grade(time - n.ms - (n.duration || 0)))
        : 0,
      holding.delta,
    );
  }
  function finishPointer(e: PointerEvent) {
    const lane = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (lane !== undefined && ![...pointers.current.values()].includes(lane))
      release(lane, e.timeStamp);
  }
  function hit(lane: number, eventTime = performance.now()) {
    if (held.current.has(lane)) return;
    if (latest.current.disabled || document.hidden) return;
    const ctx = audioContext();
    if (
      typeof AudioContext !== "undefined" &&
      (!ctx || ctx.state !== "running")
    ) {
      // Try to bring the music back, but still judge this tap: elapsed()
      // falls back to the shared clock while the audio is not running, and
      // dropping the tap left notes missing with no feedback at all.
      unlockMusic();
      if (ctx)
        anchor.current =
          ctx.currentTime +
          (latest.current.view.data.startAt - latest.current.transport.now()) /
            1000;
    }
    const offset = Number(localStore.getItem("duo.inputOffset")) || 0,
      ts =
        Math.abs(eventTime - performance.now()) < 10000
          ? eventTime
          : performance.now(),
      time = elapsed() - (performance.now() - ts) - offset;
    const candidate = song.notes
      .filter(
        (n) =>
          n.seats.includes(p.seat) &&
          (n.sync ? 2 : padFor(n, p.seat)) === lane &&
          !judged.current.has(n.id) &&
          Math.abs(n.ms - time) <= 135,
      )
      .sort((a, b) => Math.abs(a.ms - time) - Math.abs(b.ms - time))[0];
    flashes.current[lane] = performance.now();
    if (candidate) {
      const g = grade(time - candidate.ms);
      if (candidate.kind === "hold")
        held.current.set(lane, {
          id: candidate.id,
          grade: g,
          delta: time - candidate.ms,
        });
      else judge(candidate.id, g, time - candidate.ms);
      const label = ["Miss", "Good", "Great", "Perfect"][g];
      setFeedback(label);
      pops.current.push({ lane, text: label, at: performance.now() });
    } else setFeedback("Miss");
  }
  useEffect(() => {
    if (!p.disabled) return;
    for (const holding of held.current.values()) judge(holding.id, 0);
    held.current.clear();
    pointers.current.clear();
  }, [p.disabled]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e.target) || e.repeat) return;
      if (["f", "F", "j", "J", " "].includes(e.key)) {
        e.preventDefault();
        hit(e.key===" "?2:e.key.toLowerCase() === "f" ? 0 : 1, e.timeStamp);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (["f", "F", "j", "J", " "].includes(e.key))
        release(e.key===" "?2:e.key.toLowerCase() === "f" ? 0 : 1, e.timeStamp);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
    };
  }, [p.view.run]);
  useFrame(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    if (latest.current.disabled) return;
    const time = elapsed();
    for (const [lane, h] of held.current) {
      const n = song.notes[h.id];
      if (time >= n.ms + (n.duration || 0)) {
        judge(n.id, h.grade, h.delta);
        held.current.delete(lane);
      }
    }
    for (const n of song.notes)
      if (
        n.seats.includes(p.seat) &&
        !judged.current.has(n.id) &&
        ![...held.current.values()].some((h) => h.id === n.id) &&
        time - (Number(localStore.getItem("duo.inputOffset")) || 0) > n.ms + 135
      )
        judge(n.id, 0);
    const w = 360,
      h = 440,
      line = 352,
      g = fitCanvas(canvas.current!, w, h),
      now = performance.now(),
      beatPhase = (((time % song.beat) + song.beat) % song.beat) / song.beat,
      pulse = time > 0 ? Math.max(0, 1 - beatPhase * 3) : 0;
    const bar = Math.floor(time / (song.beat * 4)),
      chorus = time > 0 && chorusBars.has(bar);
    if (chorus && !chorusBars.has(chorusSeen.current)) {
      banner.current = { text: "副歌！一起点亮爱心", at: now };
    }
    chorusSeen.current = bar;
    const k = Math.max(0, Math.min(1, time / song.duration));
    if (Math.abs(k - progress) > 0.01) setProgress(k);
    drawVenue(g, d.track, w, h, now, pulse, chorus);
    g.save();
    const veil = g.createLinearGradient(0, 0, 0, line);
    veil.addColorStop(0, "#140742d9");
    veil.addColorStop(0.7, "#120c4055");
    veil.addColorStop(1, "#301349");
    g.fillStyle = veil;
    g.fillRect(0, 0, w, line);
    // A festival canopy and three drums. The middle path belongs to both players.
    const night=g.createLinearGradient(0,0,0,line)
    night.addColorStop(0,"#231136");night.addColorStop(.48,"#883f4c");night.addColorStop(1,"#24142f")
    g.fillStyle=night;g.fillRect(0,0,w,line)
    g.fillStyle="#ffd285";g.beginPath();g.arc(180,98,58+pulse*3,0,Math.PI*2);g.fill()
    for(let j=0;j<4;j++){
      const y=line-155+j*39
      g.fillStyle=["#602c43","#4f213b","#3c1c34","#291330"][j]
      g.beginPath();g.moveTo(0,y+12);for(let x=0;x<380;x+=20)g.lineTo(x,y+Math.sin(x/55+j)*21);g.lineTo(360,line);g.lineTo(0,line);g.fill()
    }
    for(let i=0;i<5;i++){
      const x=i*86+8,y=line-174+Math.sin(i*3.6)*64
      for(let j=0;j<4;j++){
        const h=y+j*31,r=21+j*8
        g.fillStyle="#241736";g.beginPath();g.moveTo(x-r,h);g.quadraticCurveTo(x-5,h+6,x,h-21);g.quadraticCurveTo(x+5,h+6,x+r,h);g.lineTo(x+r-3,h+8);g.lineTo(x-r+3,h+8);g.fill()
        g.fillRect(x-r*.62,h+6,r*1.24,27)
        g.fillStyle="#ffbd6b";for(const m of [-1,0,1])g.fillRect(x+m*9-2,h+9,5,10)
      }
    }
    for(let i=0;i<60;i++){g.fillStyle=i%2?"#ffc885":"#875261";g.fillRect(i*47%360,i*61%330,2,2)}
    for(let i=0;i<6;i++){
      const x=30+i*60,y=18+Math.sin(i)*8;
      g.fillStyle="#fcca76";g.fillRect(x-1,0,2,y+24);
      g.fillStyle=i%2?"#d54f46":"#e8a442";g.beginPath();g.ellipse(x,y,12,16+pulse*3,0,0,2*Math.PI);g.fill();
      g.fillStyle="#ffe39c";g.fillRect(x-7,y+13,14,3)
    }
    g.restore();
    for (let lane = 0; lane < 3; lane++) {
      const cx = [64,296,180][lane],
        [light, deep] = LANE_COLORS[lane],
        flash = Math.max(0, 1 - (now - flashes.current[lane]) / 220);
      const lg = g.createLinearGradient(0, 0, 0, line);
      lg.addColorStop(0, "#110e3a44");
      lg.addColorStop(0.5, lane===2?"#e68b3166":lane ? "#236fa68f" : "#97265c8f");
      lg.addColorStop(1, "#241d46cd");
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(cx - 18, 0);
      g.lineTo(cx + 18, 0);
      g.lineTo(cx + 49, line);
      g.lineTo(cx - 49, line);
      g.closePath();
      g.fill();
      if (flash) {
        g.fillStyle = "rgba(255,255,255," + flash * 0.35 + ")";
        g.fill();
      }
      g.strokeStyle = light + "AA";
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = "#FFFFFF";
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx, line, 46 + flash * 6, 16 + flash * 3, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = deep;
      g.beginPath();
      g.ellipse(cx, line, 36 + flash * 6, 10 + flash * 3, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.save();
    for (let i = 0; i < 9; i++) {
      const y = line - ((i - beatPhase + 9) % 9) * song.beat * 0.16;
      if (y < 0) continue;
      const width = 24 + (y / line) * 34;
      for (const x of [64, 180, 296]) {
        g.fillStyle = "#ffffff44";
        g.fillRect(x - width, y, width * 2, 1.4);
        for (const side of [-1, 1]) {
          g.fillStyle = "#ffe49a";
          g.fillRect(x + side * (width + 4) - 2, y - 3, 4, 6);
        }
      }
    }
    g.restore();
    // The judgement line glows on every beat, gold during the chorus.
    g.save();
    g.shadowColor = chorus ? "#FFD23F" : "#FFFFFF";
    g.shadowBlur = 10 + pulse * 14;
    g.fillStyle = chorus ? "#FFE066" : "rgba(255,255,255,.85)";
    g.fillRect(0, line - 2, w, 4);
    g.restore();
    for (const note of song.notes) {
      if (!note.seats.includes(p.seat) || judged.current.has(note.id)) continue;
      const lane = note.sync ? 2 : padFor(note, p.seat);
      const y =
        held.current.get(lane)?.id === note.id
          ? line
          : line - (note.ms - time) * 0.16;
      if (y < -30 || y > h) continue;
      const k = Math.max(0.55, Math.min(1, 0.55 + (y / line) * 0.45)),
        x = [64,296,180][lane];
      if (note.kind === "hold") {
        g.strokeStyle = "#fbd777";
        g.lineWidth = 16 * k;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, line - (note.ms + (note.duration || 0) - time) * 0.16);
        g.stroke();
      }
      if (note.kind.startsWith("relay")) {
        g.fillStyle = "#99ffdd";
        g.font = "22px sans-serif";
        g.fillText(note.kind === "relay-head" ? "↗" : "↘", x, y - 18);
      }
      if (note.crossing) {
        g.save();
        g.translate(x, y);
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const t = (i * Math.PI) / 5 - Math.PI / 2,
            r = (i % 2 ? 15 : 29) * k;
          g.lineTo(Math.cos(t) * r, Math.sin(t) * r);
        }
        g.closePath();
        g.shadowColor = "#ffd55d";
        g.shadowBlur = 18;
        g.fillStyle = "#ffe056";
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = "#643259";
        g.stroke();
        heart(g, 0, 0, 8 * k, "#dd4264", "#8a3661");
        g.restore();
      } else if (note.sync) {
        g.save();
        g.shadowColor = "#FF4D6A";
        g.shadowBlur = 16;
        heart(g, x, y, 17 * k, "#FF4D6A", INK);
        g.restore();
      } else {
        const [light, deep] = LANE_COLORS[lane];
        g.fillStyle = deep;
        g.strokeStyle = INK;
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(x - 26 * k, y - 11 * k, 52 * k, 22 * k, 11 * k);
        g.fill();
        g.stroke();
        g.fillStyle = light;
        g.beginPath();
        g.roundRect(x - 20 * k, y - 8 * k, 40 * k, 7 * k, 4 * k);
        g.fill();
      }
    }
    drawFloor(g, d.track, w, h, 388);
    drawPulseLine(g, w, time, song.beat, sync);
    [p.seat, 1 - p.seat].forEach((seat, i) => {
      const prof = p.room.profiles[seat as 0 | 1],
        hop = pulse * (i ? 6 : 9);
      drawCritter(
        g,
        kindOf(prof?.avatar),
        prof?.color || (seat ? "#4D9DFF" : "#FF6B6B"),
        i ? 312 : 48,
        434 - hop,
        i ? 56 : 66,
        {
          mood: sync ? "joy" : "normal",
          pose: pulse > 0.5 ? "up" : "stand",
          facing: i ? -1 : 1,
          sx: 1 + pulse * 0.05,
          sy: 1 - pulse * 0.05,
        },
      );
    });
    pops.current = pops.current.filter((e) => now - e.at < 600);
    for (const e of pops.current) {
      const k = (now - e.at) / 600;
      g.globalAlpha = 1 - k;
      chunkyText(
        g,
        e.text,
        [64,296,180][e.lane],
        line - 46 - k * 30,
        e.text === "Perfect" ? 22 : 18,
        e.text === "Miss"
          ? "#C9C3D6"
          : e.text === "Perfect"
            ? "#FFE066"
            : "#FFFFFF",
        "#5B3A26",
      );
      g.globalAlpha = 1;
    }
    if (sync) {
      heart(g, w / 2, 210, 38 + pulse * 6, "#FF4D6A", INK);
      chunkyText(g, "心跳同步！", w / 2, 270, 26, "#FFE066", "#7A1E2E");
    }
    const ago = now - banner.current.at;
    if (ago < 1800) {
      g.globalAlpha = ago < 1400 ? 1 : (1800 - ago) / 400;
      chunkyText(g, banner.current.text, w / 2, 120, 24, "#FFE066", "#7A1E2E");
      g.globalAlpha = 1;
    }
    if (time < 0) {
      const count = Math.ceil(-time / song.beat);
      if (count <= 4)
        chunkyText(g, String(count), w / 2, 200, 64, "#FFFFFF", "#5B3A26");
    }
    g.fillStyle = "rgba(255,255,255,.75)";
    g.font = '13px "DuoLatin", "DuoDisplay", sans-serif';
    g.textAlign = "center";
    for (const lane of [0, 2, 1]) {
      const hold = held.current.get(lane);
      const x = [64,296,180][lane];
      g.fillStyle = hold ? "#ffe680" : "#fff";
      g.fillText(hold ? "按住" : lane===2?"合拍":lane === 0 ? "F · 左" : "J · 右", x, 380);
      if (hold) {
        const note = song.notes[hold.id];
        const progress = Math.max(
          0,
          Math.min(1, (time - note.ms) / (note.duration || 1)),
        );
        g.fillStyle = "#422e53";
        g.fillRect(x - 32, 385, 64, 5);
        g.fillStyle = "#ffe680";
        g.fillRect(x - 32, 385, 64 * progress, 5);
      }
    }
    const { chain, label } = coach.current;
    if (label)
      chunkyText(
        g,
        label + "  ·  " + chain + " 连击",
        180,
        414,
        16,
        "#fffce8",
        "#422e53",
      );
  });
  const gateIdx = Math.max(
    0,
    events.filter((n) => n.ms <= progress * song.duration + 700).length - 1,
  );
  const nextStar = events.find((n) => n.ms + d.startAt > p.now + 300);
  const cast = d.encore?.[p.seat] ?? -1;
  const peerCast = d.encore?.[1 - p.seat] ?? -1;
  const chapter = ["初遇", "牵手", "合奏", "谢幕"][gateIdx];
  return (
    <section
      class="extra-stage heartbeat-stage arcbeat"
      data-testid="heartbeat-stage"
    >
      <div class="arcbeat-panel">
        <div>
          <b>
            {chapter} · {venues[d.track]?.name}
          </b>
          <strong>{score} 分</strong>
        </div>
        <div>
          <span>
            {song.bpm} BPM · 接力 {d.relays.length}
          </span>
          <div class="arcbeat-gates" aria-label="交叉星">
            {events.map((n, i) => (
              <i
                data-lit={
                  d.stars?.includes(i + 1)
                    ? "on"
                    : i === gateIdx
                      ? "active"
                      : ""
                }
              >
                ★
              </i>
            ))}
          </div>
        </div>
        <div class="beat-progress" aria-label="曲目进度">
          <i style={{ width: progress * 100 + "%" }} />
        </div>
      </div>
      <div class={"rhythm-field " + (sync ? "in-sync" : "")}>
        <canvas
          width={360}
          height={440}
          ref={canvas}
          aria-label="心跳节拍三鼓道"
          onPointerDown={(e) => {
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect(),
              lane = [0,2,1][Math.min(2,Math.floor((e.clientX-rect.left)*3/rect.width))];
            pointers.current.set(e.pointerId, lane);
            e.currentTarget.setPointerCapture(e.pointerId);
            hit(lane, e.timeStamp);
          }}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
          onLostPointerCapture={finishPointer}
        />
        <div class="rhythm-feedback sr-only" aria-live="polite">
          {sync ? "♥ 心跳同步！" : feedback}
        </div>
      </div>
      <div class="drum-lanterns">{d.chorus.map((n:number,i:number)=><span class={n>=d.targets[i]?"lit":""}>{["初灯","游园","满城"][i]} {n}/{d.targets[i]}</span>)}<b>+{d.festival}</b></div>
      <div class="arcbeat-pads">
        {[0, 2, 1].map((lane) => (
          <button
            class="arcbeat-pad"
            aria-label={lane===2?"合拍鼓":lane ? "右鼓" : "左鼓"}
            disabled={p.disabled}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              pointers.current.set(e.pointerId, lane);
              hit(lane, e.timeStamp);
            }}
            onPointerUp={finishPointer}
            onLostPointerCapture={finishPointer}
            onPointerCancel={finishPointer}
          >
            {["F 左鼓","J 右鼓","空格 合拍"][lane]}
          </button>
        ))}
      </div>
      <div class="arcbeat-bid">
        <button
          disabled={cast >= 0 || !nextStar || p.disabled}
          onClick={() => nextStar && send("encore", { id: nextStar.id })}
        >
          {cast >= 0
            ? "已押第 " + (events.findIndex((n) => n.id === cast) + 1) + " 星"
            : nextStar
              ? "押第 " + nextStar.crossing + " 星"
              : "安可结束"}
        </button>
        <span>
          {peerCast >= 0
            ? "TA 押第 " +
              (events.findIndex((n) => n.id === peerCast) + 1) +
              " 星 · 安可 +" +
              d.bonus
            : "合拍 +10 · 同押合拍 +30"}
        </span>
      </div>
      <p class="arcbeat-info">
        {p.now >= d.startAt + song.duration
          ? "正在汇总节拍…"
          : "星和爱心敲中央 · 长条按住 · 箭头接力"}
      </p>
      <div class="arcbeat-sound">
        <button
          class="text-button light"
          onClick={() => {
            setMuted(!muted);
            localStore.setItem("duo.sound", muted ? "on" : "off");
            if (typeof AudioContext !== "undefined") unlockMusic();
          }}
        >
          {muted ? "开启音乐" : "静音"}
        </button>
        {typeof AudioContext !== "undefined" &&
          audioContext()?.state !== "running" && (
            <button
              class="secondary"
              onClick={() => {
                const ctx = unlockMusic();
                anchor.current =
                  ctx.currentTime +
                  (latest.current.view.data.startAt -
                    latest.current.transport.now()) /
                    1000;
              }}
            >
              启用声音
            </button>
          )}
      </div>
    </section>
  );
}
