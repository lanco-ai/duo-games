import { useRef, useState } from "preact/hooks";
import { useFrame } from "../common";
import {
  ST_BASE,
  stOffset,
  type Slab,
} from "../../../../shared/mini/games/arena";
import { fit, LINE, label, type ArenaProps } from "./util";

// 叠叠高: the tower drawn at an angle, like a stack of cake layers.
const W = 320,
  H = 420,
  K = 1.05, // pixels per unit
  SLAB = 14; // slab thickness in pixels

interface Drop {
  n: number;
  off: number;
}

export default function Stack({ d, send, off, now }: ArenaProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    dropped = useRef<Drop | null>(null),
    cam = useRef(0),
    flash = useRef<{ n: number; at: number } | null>(null),
    lastN = useRef(d.n),
    [, redraw] = useState(0);
  const slabs: Slab[] = d.slabs,
    n: number = d.n;
  // A new slab arrived: was it a perfect one?
  if (lastN.current !== n) {
    const a = slabs[slabs.length - 1],
      b = slabs[slabs.length - 2];
    if (a && b && a.w >= b.w && a.d >= b.d && n > 1)
      flash.current = { n, at: performance.now() };
    lastN.current = n;
  }
  const canDrop = d.mine && d.live && !off && dropped.current?.n !== n;

  function drop(steady = false) {
    if (!canDrop) return;
    const t = now() - d.since;
    dropped.current = { n, off: stOffset(n, t) * (steady ? 0.45 : 1) };
    redraw((x) => x + 1);
    void send("drop", { t, steady }).then((ok) => {
      if (!ok && dropped.current?.n === n) {
        dropped.current = null;
        redraw((x) => x + 1);
      }
    });
  }

  useFrame(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = fit(c, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#fff3d6");
    g.addColorStop(1, "#ffe0ec");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // The camera rises with the tower.
    cam.current += (n * SLAB - cam.current) * 0.12;
    const baseY = H * 0.62 + cam.current,
      cx = W / 2;
    const P = (x: number, z: number, y: number): [number, number] => [
      cx + (x - z) * 0.87 * K,
      baseY + (x + z - ST_BASE) * 0.5 * K - y,
    ];
    const box = (s: Slab, level: number, deep = SLAB, alpha = 1) => {
      const x0 = s.x,
        x1 = s.x + s.w,
        z0 = s.z,
        z1 = s.z + s.d,
        top = level * SLAB,
        bot = top - deep;
      const hue = (190 + level * 11) % 360;
      const face = (pts: [number, number][], fill: string) => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.stroke();
      };
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.strokeStyle = LINE;
      face(
        [P(x1, z0, top), P(x1, z1, top), P(x1, z1, bot), P(x1, z0, bot)],
        `hsl(${hue} 55% 62%)`,
      );
      face(
        [P(x0, z1, top), P(x1, z1, top), P(x1, z1, bot), P(x0, z1, bot)],
        `hsl(${hue} 60% 70%)`,
      );
      face(
        [P(x0, z0, top), P(x1, z0, top), P(x1, z1, top), P(x0, z1, top)],
        `hsl(${hue} 75% 82%)`,
      );
      ctx.globalAlpha = 1;
    };
    const first = n - slabs.length;
    slabs.forEach((s, j) => {
      const level = first + j;
      // The lowest slab on screen reaches down past the bottom edge.
      box(s, level, j === 0 ? SLAB + 400 : SLAB);
    });
    // The slab that slides.
    const top = slabs[slabs.length - 1];
    if (top && d.live && !d.over) {
      const ax = n % 2,
        o =
          dropped.current?.n === n
            ? dropped.current.off
            : stOffset(n, now() - d.since);
      const moving =
        ax === 0 ? { ...top, x: top.x + o } : { ...top, z: top.z + o };
      box(moving, n, SLAB, 0.95);
    }
    label(ctx, `${n - 1} 层`, 16, 28, 20, "left");
    const f = flash.current;
    if (f && performance.now() - f.at < 900)
      label(ctx, "完美！", W / 2, 70, 30);
  });

  return (
    <div class="arena arena-stack">
      <canvas
        ref={canvas}
        style={{ aspectRatio: `${W} / ${H}` }}
        onPointerDown={(e) => {
          e.preventDefault();
          drop();
        }}
        aria-label="叠叠高的塔"
      />
      <div class="stack-metre">
        <b>{n < 5 ? "地基" : n < 10 ? "高楼" : "云端"}</b>
        <span>
          底座 {Math.round(slabs.at(-1)!.w)} × {Math.round(slabs.at(-1)!.d)}
        </span>
      </div>
      <div class="mini-buttons">
        <button disabled={!canDrop || !d.assist} onClick={() => drop(true)}>
          {d.assist ? "稳住再落 ×1" : "已用稳落"}
        </button>
        <button disabled={!canDrop} onClick={() => drop()}>
          放下
        </button>
      </div>
    </div>
  );
}
