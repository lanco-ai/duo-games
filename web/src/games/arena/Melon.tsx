import { useEffect, useRef, useState } from "preact/hooks";
import { useFrame } from "../common";
import {
  BLADE_COST,
  MAX_CUT,
  MELON_POINTS,
  cutReward,
} from "../../../../shared/mini/games/arena";
import { rand } from "../../../../shared/mini/kit";
import { fit, LINE, label, type ArenaProps } from "./util";
import {
  FLOOR,
  H,
  LEFT,
  RAD,
  RIGHT,
  W,
  overflowing,
  sliceHits,
  starterFruit,
  stepJar,
  type Fruit,
  type Point,
} from "./melon-sim";
import { bladeTrail, burst, fruit, jarBackdrop, type Burst } from "./melon-art";
import "./melon.css";

const DROP_Y = 59,
  STEP = 1 / 120;
type Gesture = {
  id: number;
  blade: boolean;
  path: Point[];
  hits: Fruit[];
  length: number;
  at: number;
};
type Notice = { message: string; at: number; x: number; y: number };

export default function Melon({ d, send, off, now }: ArenaProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    jar = useRef<Fruit[] | null>(null),
    aim = useRef(W / 2),
    supply = useRef({ r: d.seed as number }),
    held = useRef(0),
    next = useRef(0),
    lastDrop = useRef(-1000),
    clock = useRef(0),
    acc = useRef(0),
    last = useRef<number | null>(null),
    queue = useRef<number[]>([]),
    flying = useRef(false),
    junkSeen = useRef<number>(d.junk),
    high = useRef(0),
    told = useRef(false),
    danger = useRef(0),
    stroke = useRef<Gesture | null>(null),
    pending = useRef(false),
    events = useRef<Burst[]>([]),
    messages = useRef<Notice[]>([]),
    [blade, setBlade] = useState(false);
  const blades = Math.floor(d.charge / BLADE_COST);
  const running = d.live && !off && !d.over;
  const ready = () => running && now() >= d.start && now() < d.start + d.dur;
  if (jar.current === null) {
    jar.current = starterFruit();
    held.current = Math.floor(rand(supply.current) * 3);
    next.current = Math.floor(rand(supply.current) * 4);
  }
  function notice(message: string, x = W / 2, y = 147) {
    messages.current.push({ message, at: clock.current, x, y });
  }
  useEffect(() => {
    if (!running) stroke.current = null;
    if (!blades) setBlade(false);
  }, [running, blades]);

  useEffect(() => {
    const extra = d.junk - junkSeen.current;
    junkSeen.current = d.junk;
    if (extra > 0) notice("TA 送来 " + extra + " 个水果", W / 2, 203);
    for (let k = 0; k < Math.min(extra, 12); k++) {
      jar.current!.push({
        x: LEFT + 30 + Math.random() * (RIGHT - LEFT - 60),
        y: 10 - k * 30,
        vx: 0,
        vy: 0,
        lv: Math.floor(Math.random() * 3),
        born: clock.current,
      });
    }
  }, [d.junk]);

  function flush() {
    if (flying.current || !queue.current.length) return;
    const lvs = queue.current.splice(0, 40);
    flying.current = true;
    send("merge", { lvs })
      .then((ok) => {
        if (!ok) queue.current.unshift(...lvs);
      })
      .finally(() => {
        flying.current = false;
      });
  }

  useFrame((t) => {
    const c = canvas.current;
    if (!c) return;
    const prev = last.current ?? t;
    last.current = t;
    const fs = jar.current!;
    const run = ready();
    if (run) {
      const delta = Math.min(Math.max(0, (t - prev) / 1000), 0.1);
      acc.current += delta;
      while (acc.current >= STEP) {
        stepJar(fs, STEP, clock.current, (lv, x, y) => {
          queue.current.push(lv);
          high.current = Math.max(high.current, lv);
          events.current.push({
            x,
            y,
            lv: Math.min(lv, 10),
            slice: false,
            at: clock.current,
          });
          notice("+" + MELON_POINTS[lv], x, y - 20);
        });
        clock.current += STEP;
        acc.current -= STEP;
      }
      danger.current = overflowing(fs, clock.current)
        ? danger.current + delta
        : 0;
      if (danger.current > 2 && !told.current) {
        told.current = true;
        void send("over").then((ok) => {
          if (!ok) told.current = false;
        });
      }
      flush();
    }

    const ctx = fit(c, W, H);
    jarBackdrop(ctx, blade, danger.current);
    if (d.shield) {
      ctx.strokeStyle = "#1e9797";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(8, 87, 284, 342, 15);
      ctx.stroke();
    }
    const g = stroke.current;
    const targets = g?.blade ? g.hits.filter((f) => fs.includes(f)) : [];
    const r = RAD[held.current],
      x = Math.max(LEFT + r, Math.min(RIGHT - r, aim.current));
    if (!blade && run) {
      ctx.save();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "#61483670";
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(x, DROP_Y + r);
      ctx.lineTo(x, FLOOR);
      ctx.stroke();
      ctx.restore();
    }
    for (const f of fs)
      fruit(ctx, f.x, f.y, f.lv, RAD[f.lv], targets.includes(f));
    const remaining = Math.max(0, d.dur - Math.max(0, now() - d.start));
    const sec = Math.ceil(remaining / 1000);
    ctx.fillStyle = LINE;
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("下个", 15, 17);
    fruit(ctx, 56, 18, next.current, 12);
    ctx.fillText("TA 最大", W - 77, 17);
    if (d.top) fruit(ctx, W - 19, 18, d.top, 12);
    else ctx.fillText("–", W - 22, 17);
    label(
      ctx,
      Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"),
      W / 2,
      14,
      16,
    );
    if (blade) {
      label(
        ctx,
        targets.length ? "连切 × " + targets.length : "划过水果 · 最多 4 个",
        W / 2,
        55,
        17,
      );
    } else if (run) {
      ctx.save();
      ctx.globalAlpha = t - lastDrop.current < 450 ? 0.4 : 1;
      fruit(ctx, x, DROP_Y, held.current);
      ctx.restore();
    }
    if (g?.blade) bladeTrail(ctx, g.path);
    events.current = events.current.filter((b) => clock.current - b.at < 0.53);
    for (const b of events.current)
      burst(ctx, b, (clock.current - b.at) / 0.53);
    messages.current = messages.current.filter(
      (b) => clock.current - b.at < 0.95,
    );
    for (const n of messages.current) {
      const age = clock.current - n.at;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (0.95 - age) * 3);
      label(
        ctx,
        n.message,
        Math.max(22, Math.min(W - 22, n.x)),
        n.y - age * 42,
        n.message.startsWith("+") ? 17 : 19,
      );
      ctx.restore();
    }
    if (danger.current > 0)
      label(
        ctx,
        "快清理！" + (2 - Math.min(2, danger.current)).toFixed(1) + "s",
        W / 2,
        96,
        17,
      );
    if (!run && !d.over) label(ctx, off ? "已暂停" : "准备", W / 2, 211, 25);
  });

  function point(e: PointerEvent): Point {
    const box = canvas.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(W, ((e.clientX - box.left) / box.width) * W)),
      y: Math.max(0, Math.min(H, ((e.clientY - box.top) / box.height) * H)),
    };
  }
  function move(e: PointerEvent) {
    const g = stroke.current;
    if (!g || g.id !== e.pointerId) return;
    const p = point(e);
    if (!g.blade) {
      aim.current = p.x;
      return;
    }
    const prev = g.path[g.path.length - 1];
    const step = Math.hypot(p.x - prev.x, p.y - prev.y);
    if (step >= 2 && g.length < 420 && g.path.length < 130) {
      const fraction = Math.min(1, (420 - g.length) / step);
      const end = {
        x: prev.x + fraction * (p.x - prev.x),
        y: prev.y + fraction * (p.y - prev.y),
      };
      g.hits = sliceHits(jar.current!, [prev, end], MAX_CUT, g.hits);
      g.length = Math.min(420, g.length + step);
      g.path.push(end);
    }
  }
  function drop() {
    const t = performance.now();
    if (t - lastDrop.current < 450) return;
    lastDrop.current = t;
    const r = RAD[held.current];
    jar.current!.push({
      x: Math.max(LEFT + r, Math.min(RIGHT - r, aim.current)),
      y: DROP_Y,
      vx: 0,
      vy: 0,
      lv: held.current,
      born: clock.current,
    });
    held.current = next.current;
    next.current = Math.floor(
      rand(supply.current) * Math.min(5, 3 + Math.floor(high.current / 3)),
    );
  }
  async function slice(g: Gesture) {
    const fs = jar.current!;
    const hits = g.hits.filter((f) => fs.includes(f));
    if (g.length < 14 || !hits.length || performance.now() - g.at > 1800) {
      notice("快速划过水果 · 不扣刀");
      return;
    }
    pending.current = true;
    // Remove on release for immediate response. A rejected command restores
    // the fruit; scores, charges and incoming attacks come from the room.
    jar.current = fs.filter((f) => !hits.includes(f));
    events.current.push(
      ...hits.map((f) => ({ ...f, at: clock.current, slice: true })),
    );
    setBlade(false);
    try {
      const ok = await send("slice", { seq: d.cuts, count: hits.length });
      if (!ok) {
        jar.current!.push(...hits);
        notice("未切中 · 再试一次");
        return;
      }
      const reward = cutReward(hits.length);
      notice(
        hits.length +
          " 连切  +" +
          reward.points +
          (reward.attack ? "  送 TA " + reward.attack + " 个" : ""),
      );
    } finally {
      pending.current = false;
    }
  }
  return (
    <div class="arena arena-melon">
      <div class="juice-order">
        <b>
          {d.order === 3
            ? "订单完成"
            : "合出" + ["葡萄", "橙子", "番茄"][d.order] + " 奖一刀"}{" "}
          · {d.order}/3
        </b>
        <button
          disabled={!ready() || !blades || !!d.shield || blade}
          onClick={() => void send("guard", {})}
        >
          {d.shield ? "可拦 " + d.shield : "用一刀挡两果"}
        </button>
      </div>
      <div class="melon-tools" role="group" aria-label="水果操作">
        <button
          type="button"
          aria-pressed={!blade}
          disabled={!ready()}
          onClick={() => {
            if (!stroke.current) setBlade(false);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5" r="3" />
            <path d="M12 10v11m-5-5 5 5 5-5" />
          </svg>
          落果
        </button>
        <button
          type="button"
          class="melon-slice"
          aria-pressed={blade}
          disabled={!ready() || !blades}
          onClick={() => {
            if (!pending.current && !stroke.current) setBlade(true);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m3 20 13-16 4 4-13 12zM12 6l7 7M16 5l3-3 3 3-3 3" />
          </svg>
          切果 ×{blades}
        </button>
        <span>
          {blades >= 2
            ? "刀已充满"
            : "充能 " + (d.charge % BLADE_COST) + "/" + BLADE_COST}
          <i
            style={{
              width:
                (blades >= 2
                  ? 100
                  : ((d.charge % BLADE_COST) * 100) / BLADE_COST) + "%",
            }}
          />
        </span>
      </div>
      <canvas
        ref={canvas}
        style={{ aspectRatio: W + " / " + H, touchAction: "none" }}
        aria-label={
          blade ? "划过要切的水果，最多连切 4 个" : "左右拖动瞄准，松手落果"
        }
        onPointerDown={(e) => {
          if (!ready() || stroke.current || pending.current || e.button !== 0)
            return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = point(e);
          stroke.current = {
            id: e.pointerId,
            blade,
            path: [p],
            hits: [],
            length: 0,
            at: performance.now(),
          };
          if (!blade) aim.current = p.x;
        }}
        onPointerMove={move}
        onPointerCancel={(e) => {
          if (stroke.current?.id === e.pointerId) stroke.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (stroke.current?.id === e.pointerId) stroke.current = null;
        }}
        onPointerUp={(e) => {
          const g = stroke.current;
          if (!g || g.id !== e.pointerId) return;
          move(e);
          stroke.current = null;
          if (!ready() || pending.current) return;
          if (g.blade) void slice(g);
          else drop();
        }}
      />
      <div class="melon-tip">
        {blade
          ? "一刀连切 3 个送 1 个，连切 4 个送 2 个"
          : "拖动瞄准，松手落果 · 合成 5 次充一刀"}
      </div>
    </div>
  );
}
