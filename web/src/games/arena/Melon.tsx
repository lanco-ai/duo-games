import { useEffect, useRef, useState } from "preact/hooks";
import { useFrame } from "../common";
import { FRUITS } from "../../../../shared/mini/games/arena";
import { fit, LINE, label, type ArenaProps } from "./util";
import { DANGER, FLOOR, H, LEFT, RAD, RIGHT, W, overflowing, stepJar, type Fruit } from "./melon-sim";

// 合成大西瓜: a jar of fruit with simple physics that runs on this phone.
// Merges are sent to the rules, which keep the score and pass extra fruit
// to the other jar.
const DROP_Y = 46,
  TINT = ["#e8475b", "#ff6f7d", "#9b6cd6", "#ffa53a", "#8fc95b", "#f2554a", "#ffb1a3", "#f7cf4a", "#c9a27a", "#b8e07a", "#4fae5a"];


export default function Melon({ d, send, off, now }: ArenaProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    jar = useRef<Fruit[]>([]),
    aim = useRef(W / 2),
    held = useRef(Math.floor(Math.random() * 3)),
    next = useRef(Math.floor(Math.random() * 4)),
    lastDrop = useRef(0),
    clock = useRef(0),
    acc = useRef(0),
    last = useRef<number | null>(null),
    queue = useRef<number[]>([]),
    flying = useRef(false),
    junkSeen = useRef<number>(d.junk),
    high = useRef(0),
    told = useRef(false),
    [, redraw] = useState(0);
  const running = d.live && !off && !d.over;

  // Fruit sent over from the other jar falls in from the top.
  useEffect(() => {
    const extra = d.junk - junkSeen.current;
    junkSeen.current = d.junk;
    for (let k = 0; k < Math.min(extra, 12); k++)
      jar.current.push({
        x: LEFT + 30 + Math.random() * (RIGHT - LEFT - 60),
        y: 10 - k * 30,
        vx: 0,
        vy: 0,
        lv: Math.floor(Math.random() * 3),
        born: clock.current,
      });
  }, [d.junk]);

  function flush() {
    if (flying.current || !queue.current.length) return;
    const lvs = queue.current.splice(0, 40);
    flying.current = true;
    send("merge", { lvs })
      .then((ok) => {
        if (!ok) queue.current.unshift(...lvs);
      })
      .finally(() => (flying.current = false));
  }

  const danger = useRef(0);

  useFrame((t) => {
    const c = canvas.current;
    if (!c) return;
    const prev = last.current ?? t;
    last.current = t;
    if (running) {
      acc.current = Math.min(acc.current + (t - prev) / 1000, 0.1);
      while (acc.current >= 1 / 120) {
        stepJar(jar.current, 1 / 120, clock.current, (lv) => {
          queue.current.push(lv);
          high.current = Math.max(high.current, lv);
        });
        clock.current += 1 / 120;
        acc.current -= 1 / 120;
      }
      danger.current = overflowing(jar.current, clock.current) ? danger.current + (t - prev) / 1000 : 0;
      if (danger.current > 2 && !told.current) {
        told.current = true;
        void send("over");
      }
      flush();
    }
    const ctx = fit(c, W, H);
    ctx.fillStyle = "#fff6dc";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.strokeRect(LEFT - 2, 4, RIGHT - LEFT + 4, FLOOR - 2);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = danger.current > 0 ? "#e8475b" : "#e8a0a8";
    ctx.beginPath();
    ctx.moveTo(LEFT, DANGER);
    ctx.lineTo(RIGHT, DANGER);
    ctx.stroke();
    ctx.setLineDash([]);
    const ball = (x: number, y: number, lv: number, alpha = 1) => {
      const r = RAD[lv];
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = TINT[lv];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = LINE;
      ctx.stroke();
      ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(FRUITS[lv], x, y + 1);
      ctx.globalAlpha = 1;
    };
    for (const f of jar.current) ball(f.x, f.y, f.lv);
    if (d.live && !d.over) {
      const r = RAD[held.current],
        x = Math.max(LEFT + r, Math.min(RIGHT - r, aim.current));
      ball(x, DROP_Y, held.current, performance.now() - lastDrop.current < 450 ? 0.35 : 1);
    }
    // Time left and the next fruit.
    const left = d.start ? Math.max(0, d.dur - (now() - d.start)) : d.dur;
    const sec = Math.ceil(left / 1000);
    label(ctx, d.start && now() < d.start ? "准备" : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, RIGHT - 8, 22, 18, "right");
    ctx.font = "18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`下一个 ${FRUITS[next.current]}`, LEFT + 8, 22);
    if (d.top) {
      ctx.textAlign = "left";
      ctx.font = "13px sans-serif";
      ctx.fillStyle = LINE;
      ctx.fillText(`TA 最大 ${FRUITS[d.top]}`, LEFT + 8, 44);
    }
  });

  function aimAt(e: PointerEvent) {
    const c = canvas.current!,
      r = c.getBoundingClientRect();
    aim.current = ((e.clientX - r.left) / r.width) * W;
  }
  function drop() {
    const t = performance.now();
    if (!running || t - lastDrop.current < 450 || (d.start && now() < d.start)) return;
    lastDrop.current = t;
    const r = RAD[held.current];
    jar.current.push({
      x: Math.max(LEFT + r, Math.min(RIGHT - r, aim.current)),
      y: DROP_Y,
      vx: 0,
      vy: 0,
      lv: held.current,
      born: clock.current,
    });
    held.current = next.current;
    next.current = Math.floor(Math.random() * Math.min(5, 3 + Math.floor(high.current / 3)));
    redraw((x) => x + 1);
  }

  return (
    <div class="arena arena-melon">
      <canvas
        ref={canvas}
        style={{ aspectRatio: `${W} / ${H}`, touchAction: "none" }}
        aria-label="水果罐子：左右移动瞄准，松手放下"
        onPointerDown={(e) => {
          e.preventDefault();
          aimAt(e);
        }}
        onPointerMove={aimAt}
        onPointerUp={(e) => {
          aimAt(e);
          drop();
        }}
      />
    </div>
  );
}
