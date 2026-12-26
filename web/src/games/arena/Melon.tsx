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
  stepJar,
  type Fruit,
  type Point,
} from "./melon-sim";
import { bladeTrail, burst, fruit, jarBackdrop, type Burst } from "./melon-art";
import {
  confirmMerges,
  loadJar,
  mergeBatch,
  receiveJunk,
  saveJar,
} from "./melon-save";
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
  const [jar] = useState(() => loadJar(d));
  const canvas = useRef<HTMLCanvasElement>(null),
    aim = useRef(W / 2),
    acc = useRef(0),
    last = useRef<number | null>(null),
    saved = useRef(jar.clock),
    nextAttack = useRef(0),
    flying = useRef(false),
    told = useRef(false),
    stroke = useRef<Gesture | null>(null),
    pending = useRef(false),
    events = useRef<Burst[]>([]),
    messages = useRef<Notice[]>([]),
    [blade, setBlade] = useState(false);
  const blades = Math.floor(d.charge / BLADE_COST);
  const running = d.live && !off && !d.over;
  const ready = () => running && now() >= d.start && now() < d.start + d.dur;
  const save = () => {
    saveJar(d, jar);
    saved.current = jar.clock;
  };
  useEffect(() => {
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
      save();
    };
  }, []);
  function notice(message: string, x = W / 2, y = 147) {
    messages.current.push({ message, at: jar.clock, x, y });
  }
  useEffect(() => {
    if (!running) stroke.current = null;
    if (!blades) setBlade(false);
  }, [running, blades]);

  function flush() {
    confirmMerges(jar, d.mergeSeq);
    if (flying.current || !jar.queue.length) return;
    const batch = mergeBatch(jar)!;
    save();
    flying.current = true;
    send("merge", batch)
      .then((ok) => {
        if (ok) confirmMerges(jar, batch.seq + 1);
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
    const fs = jar.fruit;
    const run = ready();
    if (run) {
      if (jar.junkSeen < d.junk && jar.clock >= nextAttack.current) {
        const extra = receiveJunk(jar, d.junk);
        nextAttack.current = jar.clock + 0.5;
        notice("TA 送来 " + extra + " 个水果", W / 2, 203);
        save();
      }
      const delta = Math.min(Math.max(0, (t - prev) / 1000), 0.1);
      acc.current += delta;
      while (acc.current >= STEP) {
        stepJar(fs, STEP, jar.clock, (lv, x, y) => {
          jar.queue.push(lv);
          jar.high = Math.max(jar.high, lv);
          events.current.push({
            x,
            y,
            lv: Math.min(lv, 10),
            slice: false,
            at: jar.clock,
          });
          notice("+" + MELON_POINTS[lv], x, y - 20);
        });
        jar.clock += STEP;
        acc.current -= STEP;
      }
      jar.danger = overflowing(fs, jar.clock) ? jar.danger + delta : 0;
      if (jar.danger > 2 && !told.current) {
        told.current = true;
        void send("over").then((ok) => {
          if (!ok) told.current = false;
        });
      }
      flush();
      if (jar.clock - saved.current >= 0.25) save();
    }

    const ctx = fit(c, W, H);
    jarBackdrop(ctx, blade, jar.danger);
    if (d.shield) {
      ctx.strokeStyle = "#1e9797";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(8, 87, 284, 342, 15);
      ctx.stroke();
    }
    const g = stroke.current;
    const targets = g?.blade ? g.hits.filter((f) => fs.includes(f)) : [];
    const r = RAD[jar.held],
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
    fruit(ctx, 56, 18, jar.next, 12);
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
      ctx.globalAlpha = jar.clock - jar.lastDrop < 0.45 ? 0.4 : 1;
      fruit(ctx, x, DROP_Y, jar.held);
      ctx.restore();
    }
    if (g?.blade) bladeTrail(ctx, g.path);
    events.current = events.current.filter((b) => jar.clock - b.at < 0.53);
    for (const b of events.current) burst(ctx, b, (jar.clock - b.at) / 0.53);
    messages.current = messages.current.filter((b) => jar.clock - b.at < 0.95);
    for (const n of messages.current) {
      const age = jar.clock - n.at;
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
    if (jar.danger > 0)
      label(
        ctx,
        "快清理！" + (2 - Math.min(2, jar.danger)).toFixed(1) + "s",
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
      g.hits = sliceHits(jar.fruit, [prev, end], MAX_CUT, g.hits);
      g.length = Math.min(420, g.length + step);
      g.path.push(end);
    }
  }
  function drop() {
    if (jar.clock - jar.lastDrop < 0.45) return;
    jar.lastDrop = jar.clock;
    const r = RAD[jar.held];
    jar.fruit.push({
      x: Math.max(LEFT + r, Math.min(RIGHT - r, aim.current)),
      y: DROP_Y,
      vx: 0,
      vy: 0,
      lv: jar.held,
      born: jar.clock,
    });
    jar.held = jar.next;
    jar.next = Math.floor(
      rand(jar) * Math.min(5, 3 + Math.floor(jar.high / 3)),
    );
    save();
  }
  async function slice(g: Gesture) {
    const fs = jar.fruit;
    const hits = g.hits.filter((f) => fs.includes(f));
    if (g.length < 14 || !hits.length || performance.now() - g.at > 1800) {
      notice("快速划过水果 · 不扣刀");
      return;
    }
    pending.current = true;
    // Remove on release for immediate response. A rejected command restores
    // the fruit; scores, charges and incoming attacks come from the room.
    jar.fruit = fs.filter((f) => !hits.includes(f));
    jar.cut = { seq: d.cuts, hits };
    save();
    events.current.push(
      ...hits.map((f) => ({ ...f, at: jar.clock, slice: true })),
    );
    setBlade(false);
    try {
      const ok = await send("slice", { seq: d.cuts, count: hits.length });
      jar.cut = null;
      if (!ok) {
        jar.fruit.push(...hits);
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
