import { useEffect, useRef, useState } from "preact/hooks";
import { useFrame, typing } from "../common";
import {
  BOUNDS,
  BUILDINGS,
  ROADS,
  blocked,
} from "../../../../shared/mini/campus-map";
import { WALK, PHOTO_R } from "../../../../shared/mini/games/campus";
import { mat, project, renderer, type Mesh } from "./gl";
import { campusMesh, markerMesh, walkerMesh } from "./campus-scene";
import "./campus-trip.css";
import type { ArenaProps } from "./util";

// 华科打卡: a third-person walk around a low-poly 华中科技大学.
// Left half of the screen: drag to walk. Right half: drag to look around.
// Keyboard: WASD or arrows to walk, Q / E to turn.
const COLORS = [0xff7aa2, 0x6aa8ff],
  CSS = ["#ff7aa2", "#6aa8ff"];

interface Spot {
  id: string;
  name: string;
  x: number;
  z: number;
  hint: string;
  done: boolean;
}
type R = NonNullable<ReturnType<typeof renderer>>;

const turnTo = (from: number, to: number) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export default function Campus({ d, send, off, now }: ArenaProps) {
  const me: number = d.me,
    them = 1 - me,
    list: Spot[] = d.list;
  const nextSpot = list.find((s) => !s.done);
  const wrap = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    mini = useRef<HTMLCanvasElement>(null),
    tags = useRef<(HTMLSpanElement | null)[]>([]),
    clockEl = useRef<HTMLSpanElement>(null),
    knob = useRef<HTMLDivElement>(null),
    gfx = useRef<{
      r: R;
      scene: Mesh;
      walkers: Mesh[][];
      next: Mesh;
      spot: Mesh;
    } | null>(null),
    pos = useRef({ x: d.pos[me][0], z: d.pos[me][1], a: d.pos[me][2] || 0 }),
    mate = useRef({
      x: d.pos[them][0],
      z: d.pos[them][1],
      a: d.pos[them][2] || 0,
    }),
    // Look at the meeting point from the first frame, including on reconnect.
    yaw = useRef(
      Math.atan2(
        pos.current.x - (nextSpot?.x ?? pos.current.x),
        pos.current.z - (nextSpot?.z ?? pos.current.z - 1),
      ),
    ),
    joy = useRef<{
      id: number;
      x0: number;
      y0: number;
      x: number;
      y: number;
    } | null>(null),
    look = useRef<{ id: number; x: number } | null>(null),
    keys = useRef(new Set<string>()),
    sent = useRef({ x: 0, z: 0, at: 0, flying: false }),
    last = useRef<number | null>(null),
    [broken, setBroken] = useState(false),
    [flat, setFlat] = useState(false),
    distance = useRef<HTMLSpanElement>(null);
  const mapOnly = broken || flat;
  const data = useRef(d);
  data.current = d;

  // The rules can pull a walker back (too fast, or a stale message).
  const server = d.pos[me];
  if (Math.hypot(server[0] - pos.current.x, server[1] - pos.current.z) > 10)
    pos.current = { x: server[0], z: server[1], a: server[2] || 0 };

  useEffect(() => {
    const clear = () => {
      keys.current.clear();
      joy.current = null;
      look.current = null;
      if (knob.current) knob.current.style.display = "none";
    };
    const down = (e: KeyboardEvent) => {
      if (!typing(e.target) && !document.querySelector("dialog[open]"))
        keys.current.add(e.key.toLowerCase());
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    const detach = () => {
      clear();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
    };
    const r = canvas.current && renderer(canvas.current);
    if (!r) {
      setBroken(true);
      return detach;
    }
    gfx.current = {
      r,
      scene: r.mesh(campusMesh()),
      walkers: COLORS.map((c) =>
        [-1, 0, 1, 2].map((v) => r.mesh(walkerMesh(c, v))),
      ),
      next: r.mesh(markerMesh(0xffc83d)),
      spot: r.mesh(markerMesh(0xff9ac0)),
    };
    return detach;
  }, []);

  function walk(dt: number) {
    const k = keys.current;
    let jx = 0,
      jy = 0;
    if (joy.current) {
      jx = (joy.current.x - joy.current.x0) / 50;
      jy = (joy.current.y - joy.current.y0) / 50;
    }
    if (k.has("a") || k.has("arrowleft")) jx -= 1;
    if (k.has("d") || k.has("arrowright")) jx += 1;
    if (k.has("w") || k.has("arrowup")) jy -= 1;
    if (k.has("s") || k.has("arrowdown")) jy += 1;
    if (k.has("q")) yaw.current += dt * 2;
    if (k.has("e")) yaw.current -= dt * 2;
    const len = Math.hypot(jx, jy);
    if (len < 0.15 || off) return;
    if (len > 1) {
      jx /= len;
      jy /= len;
    }
    const t = mapOnly ? 0 : yaw.current,
      fx = -Math.sin(t),
      fz = -Math.cos(t),
      rx = Math.cos(t),
      rz = -Math.sin(t),
      mx = (fx * -jy + rx * jx) * WALK * dt,
      mz = (fz * -jy + rz * jx) * WALK * dt;
    const p = pos.current;
    if (!blocked(p.x + mx, p.z, 1.2)) p.x += mx;
    if (!blocked(p.x, p.z + mz, 1.2)) p.z += mz;
    p.a += turnTo(p.a, Math.atan2(-mx, -mz)) * Math.min(1, dt * 12);
    // Walking forward slowly turns the camera to follow.
    if (jy < -0.3)
      yaw.current += turnTo(yaw.current, p.a) * Math.min(1, dt * 1.2);
  }

  function report(t: number) {
    const p = pos.current,
      s = sent.current;
    if (s.flying || t - s.at < 120 || Math.hypot(p.x - s.x, p.z - s.z) < 0.3)
      return;
    s.flying = true;
    s.at = t;
    s.x = p.x;
    s.z = p.z;
    send("move", {
      x: +p.x.toFixed(2),
      z: +p.z.toFixed(2),
      a: +p.a.toFixed(2),
    }).finally(() => (s.flying = false));
  }

  useFrame((t) => {
    const g = gfx.current,
      c = canvas.current,
      dd = data.current;
    if (!c) return;
    const dt = Math.min(0.05, (t - (last.current ?? t)) / 1000);
    last.current = t;
    if (!dd.over && !off && dd.live && now() >= dd.start && !document.hidden) {
      walk(dt);
      report(t);
    }
    // The other walker glides toward where the rules last saw them.
    const m = mate.current,
      target = dd.pos[them];
    m.x += (target[0] - m.x) * Math.min(1, dt * 8);
    m.z += (target[1] - m.z) * Math.min(1, dt * 8);
    m.a += turnTo(m.a, target[2] || 0) * Math.min(1, dt * 8);

    const p = pos.current;
    const destination: Spot | undefined = dd.list.find((s: Spot) => !s.done);
    if (destination && distance.current) {
      const range = (a: { x: number; z: number }) =>
        Math.hypot(a.x - destination.x, a.z - destination.z);
      const desc = (n: number) =>
        n <= PHOTO_R ? "已到" : Math.round(n) + " 米";
      distance.current.textContent =
        "我 " + desc(range(p)) + " · TA " + desc(range(m));
    }
    if (clockEl.current) {
      const left = dd.start ? Math.max(0, dd.dur - (now() - dd.start)) : dd.dur,
        sec = Math.ceil(left / 1000);
      clockEl.current.textContent =
        dd.start && now() < dd.start
          ? "准备"
          : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    }
    drawMap(mini.current, p, m, mapOnly ? 0 : yaw.current, dd.list, me);
    if (!g || mapOnly) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2),
      w = Math.round(c.clientWidth * ratio),
      h = Math.round(c.clientHeight * ratio);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    const y = yaw.current,
      eye = [p.x + Math.sin(y) * 17, 11, p.z + Math.cos(y) * 17];
    const vp = mat.mul(
      mat.perspective(0.95, w / h, 0.5, 600),
      mat.lookAt(eye, [p.x, 2.5, p.z]),
    );
    g.r.frame(w, h, vp);
    g.r.draw(g.scene, mat.place(0, 0, 0));
    g.r.draw(g.walkers[me][dd.poses[me] + 1], mat.place(p.x, 0, p.z, p.a));
    g.r.draw(g.walkers[them][dd.poses[them] + 1], mat.place(m.x, 0, m.z, m.a));
    const nextId = dd.list.find((s: Spot) => !s.done)?.id,
      spin = t / 600;
    for (const s of dd.list as Spot[])
      if (!s.done)
        g.r.draw(
          s.id === nextId ? g.next : g.spot,
          mat.place(s.x, 0, s.z, spin),
        );
    // Name tags over each spot on the list.
    (dd.list as Spot[]).forEach((s, i) => {
      const el = tags.current[i];
      if (!el) return;
      const q = project(vp, s.x, 14, s.z, c.clientWidth, c.clientHeight);
      const far = Math.hypot(s.x - p.x, s.z - p.z);
      if (!q || far > 170) {
        el.style.display = "none";
        return;
      }
      el.style.display = "";
      el.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -100%)`;
    });
  });

  const [expanded, expand] = useState(false);
  const poses = ["挥手", "拍照", "欢呼"];
  const at = (e: PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, half: r.width / 2 };
  };

  return (
    <div class="arena arena-campus cp-journal">
      <div class="cp-film">
        <b>春日胶片</b>
        {Array.from({ length: 6 }, (_, i) => (
          <i
            title={list.find((l) => l.id === d.album[i]?.id)?.name}
            class={i < d.album.length ? "cp-taken" : ""}
          >
            {i < d.album.length ? "✓" : i + 1}
          </i>
        ))}
      </div>
      <div
        ref={wrap}
        class={"campus-view" + (mapOnly ? " cp-flat" : "")}
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          const q = at(e);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          if (q.x < q.half && !joy.current) {
            joy.current = { id: e.pointerId, x0: q.x, y0: q.y, x: q.x, y: q.y };
            if (knob.current) {
              knob.current.style.display = "block";
              knob.current.style.left = q.x + "px";
              knob.current.style.top = q.y + "px";
            }
          } else if (!look.current) look.current = { id: e.pointerId, x: q.x };
        }}
        onPointerMove={(e) => {
          const q = at(e);
          if (joy.current?.id === e.pointerId) {
            const j = joy.current,
              dx = q.x - j.x0,
              dy = q.y - j.y0,
              l = Math.hypot(dx, dy),
              k = l > 50 ? 50 / l : 1;
            j.x = j.x0 + dx * k;
            j.y = j.y0 + dy * k;
            if (knob.current)
              (knob.current.style.setProperty("--kx", `${dx * k}px`),
                knob.current.style.setProperty("--ky", `${dy * k}px`));
          } else if (look.current?.id === e.pointerId) {
            yaw.current -= (q.x - look.current.x) * 0.008;
            look.current.x = q.x;
          }
        }}
        onPointerUp={(e) => {
          if (joy.current?.id === e.pointerId) {
            joy.current = null;
            if (knob.current) knob.current.style.display = "none";
          }
          if (look.current?.id === e.pointerId) look.current = null;
        }}
        onPointerCancel={() => {
          joy.current = null;
          look.current = null;
          if (knob.current) knob.current.style.display = "none";
        }}
      >
        <canvas ref={canvas} aria-label="华中科技大学校园，3D 画面" />
        {list.map((s, i) => (
          <span
            key={s.id}
            ref={(el) => {
              tags.current[i] = el;
            }}
            class={
              "campus-tag" + (s.done ? " done" : s === nextSpot ? " next" : "")
            }
          >
            {s.done ? "📸 " : ""}
            {s.name}
          </span>
        ))}
        <span class="campus-clock" ref={clockEl} />
        <canvas
          ref={mini}
          class="campus-map"
          width={450}
          height={306}
          aria-hidden="true"
        />
        <div ref={knob} class="campus-knob" />
      </div>
      <div class="cp-trip">
        <span ref={distance} />
        {!broken && (
          <button onClick={() => setFlat(!flat)}>
            {flat ? "回到 3D" : "展开地图"}
          </button>
        )}
        {!mapOnly && nextSpot && (
          <button
            onClick={() =>
              (yaw.current = Math.atan2(
                pos.current.x - nextSpot.x,
                pos.current.z - nextSpot.z,
              ))
            }
          >
            朝向目标
          </button>
        )}
      </div>
      <div class="cp-poses">
        {poses.map((name, i) => (
          <button
            aria-pressed={d.poses[me] === i}
            disabled={off || !d.live || d.poses[me] === i}
            onClick={() => void send("pose", { v: i, n: d.album.length })}
          >
            {name}
            {d.poses[them] === i ? " · TA" : ""}
          </button>
        ))}
      </div>
      <div class="cp-fold">
        <span>{d.last || "左拖走路 · 右拖转向"}</span>
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
          {expanded ? "收起" : "地标册"}
        </button>
      </div>
      {expanded && (
        <ol class="campus-list">
          {list.map((s) => (
            <li
              key={s.id}
              class={s.done ? "done" : s === nextSpot ? "next" : ""}
            >
              <button
                disabled={s.done || off || s === nextSpot}
                onClick={() => send("guide", { id: s.id })}
              >
                <b>
                  {s.done ? "📸 " : s === nextSpot ? "集合 · " : ""}
                  {s.name}
                </b>{" "}
                {s.hint}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** A small map in the corner: roads, buildings, the two of you and the spots. */
function drawMap(
  c: HTMLCanvasElement | null,
  p: { x: number; z: number },
  m: { x: number; z: number },
  yaw: number,
  list: Spot[],
  me: number,
) {
  if (!c) return;
  const ctx = c.getContext("2d")!,
    W = 150,
    H = 102,
    sx = W / (BOUNDS.maxX - BOUNDS.minX),
    sz = H / (BOUNDS.maxZ - BOUNDS.minZ),
    X = (x: number) => (x - BOUNDS.minX) * sx,
    Z = (z: number) => (z - BOUNDS.minZ) * sz;
  ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
  ctx.fillStyle = "#b8de8f";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#e9dfc8";
  for (const r of ROADS)
    ctx.fillRect(
      X(r.x - r.w / 2),
      Z(r.z - r.d / 2),
      r.w * sx,
      Math.max(1.5, r.d * sz),
    );
  ctx.fillStyle = "#9c8f80";
  for (const b of BUILDINGS)
    if (!b.soft)
      ctx.fillRect(X(b.x - b.w / 2), Z(b.z - b.d / 2), b.w * sx, b.d * sz);
  const next = list.find((s) => !s.done);
  if (next) {
    ctx.save();
    ctx.strokeStyle = "#fffcd6";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([2, 1]);
    ctx.beginPath();
    ctx.moveTo(X(p.x), Z(p.z));
    ctx.lineTo(X(next.x), Z(next.z));
    ctx.lineTo(X(m.x), Z(m.z));
    ctx.stroke();
    ctx.restore();
  }
  for (const s of list) {
    ctx.fillStyle = s.done ? "#4f9a45" : s === next ? "#ffb400" : "#ff7aa2";
    ctx.beginPath();
    ctx.arc(X(s.x), Z(s.z), s === next ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const dot = (x: number, z: number, col: string) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = "#4a2e1d";
    ctx.beginPath();
    ctx.arc(X(x), Z(z), 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  dot(m.x, m.z, CSS[1 - me]);
  dot(p.x, p.z, CSS[me]);
  ctx.strokeStyle = CSS[me];
  ctx.beginPath();
  ctx.moveTo(X(p.x), Z(p.z));
  ctx.lineTo(X(p.x - Math.sin(yaw) * 14), Z(p.z - Math.cos(yaw) * 14));
  ctx.stroke();
}
