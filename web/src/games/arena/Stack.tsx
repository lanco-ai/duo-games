import { useRef, useState } from "preact/hooks";
import { useFrame } from "../common";
import {
  ST_BASE,
  stTrack,
  stWindow,
  ST_RANGE,
  type Slab,
} from "../../../../shared/mini/games/arena";
import { fit, label, type ArenaProps } from "./util";
import { port } from "./skyPort";
import "./harbor.css";

// 叠叠高: the tower drawn at an angle, like a stack of cake layers.
const W = 320,
  H = 364,
  K = 1.05, // pixels per unit
  SLAB = 19; // slab thickness in pixels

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

  const canLight = !d.mine && d.live && !off && d.beacon === "ready";
  function light() {
    if (canLight)
      void send("signal", { t: Math.max(0, now() - d.since), level: n });
  }
  function drop(steady = false) {
    if (!canDrop) return;
    const t = now() - d.since;
    dropped.current = {
      n,
      off:
        stTrack(n, t) * (steady ? 0.45 : 1) * (d.beacon === "lit" ? 0.55 : 1),
    };
    redraw((x) => x + 1);
    void send("drop", { t, steady, level: n }).then((ok) => {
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
    port(ctx, n, performance.now());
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
      const brass = level % 4 === 0;
      const side = brass ? "#9d4d34" : s.by === 0 ? "#aa4246" : "#205577",
        front = brass ? "#d1884b" : s.by === 0 ? "#ea775d" : "#3c929a";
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
      ctx.strokeStyle = "#302d41";
      ctx.lineWidth = 1.4;
      face(
        [P(x1, z0, top), P(x1, z1, top), P(x1, z1, bot), P(x1, z0, bot)],
        side,
      );
      face(
        [P(x0, z1, top), P(x1, z1, top), P(x1, z1, bot), P(x0, z1, bot)],
        front,
      );
      face(
        [P(x0, z0, top), P(x1, z0, top), P(x1, z1, top), P(x0, z1, top)],
        brass ? "#ffd47a" : s.by === 0 ? "#ffb597" : "#93ece0",
      );
      // Two glazed facades, each projected along its own axis.
      for (const right of [true, false]) {
        const [x, y] = P(right ? x1 : x0, right ? z0 : z1, top);
        const width = (right ? s.d : s.w) * 0.87 * K;
        ctx.save();
        ctx.transform(right ? -1 : 1, 0.5 / 0.87, 0, 1, x, y);
        if (width > 5) {
          ctx.fillStyle = "#fff1b6";
          ctx.fillRect(1, 1, width - 2, 2);
          const count = Math.floor(width / 14);
          for (let row = 0; row < Math.min(10, deep / SLAB); row++)
            for (let j = 0; j < count; j++) {
              const xx = ((j + 0.5) * width) / count - 3.5,
                yy = SLAB * row + 6;
              ctx.fillStyle = "#28324d";
              ctx.fillRect(xx, yy, 7, 9);
              ctx.fillStyle =
                (j + row + level) % 3 === 0 ? "#ffe7a3" : "#9ac8cd";
              ctx.fillRect(xx + 1, yy + 1, 5, 5);
            }
        }
        ctx.restore();
      }
      if (Math.min(s.w, s.d) > 16) {
        ctx.save();
        const [x, y] = P(x0 + s.w / 2, z0 + s.d / 2, top);
        ctx.transform(0.87 * K, 0.5 * K, -0.87 * K, 0.5 * K, x, y);
        ctx.strokeStyle = "#fffbea";
        ctx.lineWidth = 2.4;
        ctx.strokeRect(-s.w / 2 + 5, -s.d / 2 + 5, s.w - 10, s.d - 10);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(s.w, s.d) * 0.19, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = "#fffbea";
        ctx.fillRect(-4, -1, 8, 2);
        ctx.fillRect(-1, -4, 2, 8);
        ctx.restore();
      }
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
            : stTrack(n, Math.max(0, now() - d.since));
      const moving =
        ax === 0 ? { ...top, x: top.x + o } : { ...top, z: top.z + o };
      // Suspend the real load above its footprint. The dashed edges show the cut before release.
      const lift = 50,
        x = moving.x + moving.w / 2,
        z = moving.z + moving.d / 2;
      const [hookX, hookY] = P(x, z, n * SLAB + lift);
      ctx.save();
      ctx.strokeStyle = "#233147";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      for (const k of [-1, 1]) {
        const a = x + (k * moving.w) / 2,
          b = z - (k * moving.d) / 2;
        ctx.beginPath();
        ctx.moveTo(...P(a, b, n * SLAB + lift));
        ctx.lineTo(...P(a, b, (n - 1) * SLAB));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.translate(0, -lift);
      box({ ...moving, by: d.turn }, n);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "#3b2c32";
      ctx.lineWidth = 2;
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(
          ...P(x + k * moving.w * 0.4, z - k * moving.d * 0.4, n * SLAB + lift),
        );
        ctx.lineTo(hookX, hookY - 42);
        ctx.lineTo(hookX + k * 3, 42);
        ctx.stroke();
      }
      ctx.fillStyle = d.beacon === "lit" ? "#76ffbb" : "#ffbe28";
      ctx.fillRect(hookX - 12, hookY - 50, 24, 16);
      ctx.strokeRect(hookX - 12, hookY - 50, 24, 16);
      ctx.fillRect(0, 32, 320, 15);
      ctx.strokeRect(-1, 32, 322, 15);
      for (let i = 0; i < 320; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i, 46);
        ctx.lineTo(i + 12, 33);
        ctx.lineTo(i + 24, 46);
        ctx.stroke();
      }
      ctx.fillStyle = "#313745";
      ctx.fillRect(hookX - 15, 34, 30, 16);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#0b253de6";
      ctx.beginPath();
      ctx.roundRect(14, H - 43, 292, 32, 14);
      ctx.fill();
      const span = stWindow(n);
      ctx.fillStyle = "#607687";
      ctx.fillRect(30, H - 30, 260, 6);
      ctx.fillStyle = d.beacon === "lit" ? "#57ffd2" : "#ffd472";
      ctx.fillRect(160 - span, H - 33, span * 2, 12);
      ctx.fillStyle = "#1d4447";
      ctx.fillRect(158, H - 34, 4, 14);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(
        160 + Math.max(-ST_RANGE, Math.min(ST_RANGE, o)),
        H - 27,
        7.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    label(ctx, `${n - 1} 层`, 16, 17, 16, "left");
    label(
      ctx,
      n < 5 ? "晴港" : n < 9 ? "晚风 · 变速" : "星海 · 逆风",
      W - 15,
      17,
      15,
      "right",
    );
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
          if (d.mine) drop();
          else light();
        }}
        aria-label="叠叠高的塔"
      />
      <div class="port-dash">
        <span>合力 {d.links} 次</span>
        <div>
          {[0, 1, 2, 3].map((i) => (
            <i class={i < (n - 1) % 4 ? "built" : ""} />
          ))}
        </div>
        <span>
          接面 {Math.round(slabs.at(-1)!.w)} × {Math.round(slabs.at(-1)!.d)}
        </span>
      </div>
      {d.mine ? (
        <div class="port-actions">
          <button disabled={!canDrop || !d.assist} onClick={() => drop(true)}>
            {d.assist ? "稳住再落 ×1" : "已用稳落"}
          </button>
          <button disabled={!canDrop} onClick={() => drop()}>
            放下
          </button>
        </div>
      ) : (
        <div class="port-actions">
          {d.beacon === "miss" && d.cable ? (
            <button disabled={off} onClick={() => send("brace", { level: n })}>
              换安全绳 · 重试一次
            </button>
          ) : (
            <button disabled={!canLight} onClick={light}>
              {d.beacon === "ready"
                ? "点亮航标"
                : d.beacon === "lit"
                  ? "磁吸已生效"
                  : "错过了 · 等待轮换"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
