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
import "./souvenir42.css";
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
  const [photos, setPhotos] = useState<Record<string, string>>({}),
    taken = useRef(0),
    [inspect, choose] = useState(""),
    bearing = useRef<HTMLSpanElement>(null),
    wrap = useRef<HTMLDivElement>(null),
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
      n: data.current.album.length,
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
    if (dd.lock && !dd.over && !off && dd.live && now() >= dd.start && !document.hidden) {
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
    if (bearing.current && destination) {
      const turn = turnTo(
        mapOnly ? 0 : yaw.current,
        Math.atan2(p.x - destination.x, p.z - destination.z),
      );
      bearing.current.style.transform = "rotate(" + -turn + "rad)";
      bearing.current.hidden =
        Math.hypot(p.x - destination.x, p.z - destination.z) <= PHOTO_R;
    }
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
    if (!g || (mapOnly && taken.current >= dd.album.length)) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2),
      w = Math.round(c.clientWidth * ratio),
      h = Math.round(c.clientHeight * ratio);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    // Capture the two selected poses with the actual landmark behind them.
    // Read directly after drawing; WebGL may drop its buffer between frames.
    if (dd.album.length > taken.current && w && h) {
      const shot = dd.album[taken.current],
        s = dd.list.find((v: Spot) => v.id === shot.id);
      taken.current++;
      if (s) {
        const face = ["gate", "nanyi", "dongjiu", "xishier"].includes(s.id)
          ? 0
          : Math.PI;
        // Some landmarks sit flush against a facade. Keep both subjects
        // on open ground, in front of the building rather than inside it.
        const z =
          [3, 0, -3, -6]
            .map((offset) => s.z + Math.cos(face) * offset)
            .find(
              (depth) =>
                !blocked(s.x - 2, depth, 1.5) && !blocked(s.x + 2, depth, 1.5),
            ) ?? s.z;
        const wide = mat.mul(
          mat.perspective(0.88, w / h, 0.5, 600),
          mat.lookAt([s.x, 6, z - Math.cos(face) * 20], [s.x, 5.3, z]),
        );
        g.r.frame(w, h, wide);
        g.r.draw(g.scene, mat.place(0, 0, 0));
        shot.pair.forEach((pose: number, i: number) =>
          g.r.draw(
            g.walkers[i][pose + 1],
            mat.place(s.x + (i ? 2 : -2), 0, z, face, 1.34),
          ),
        );
        const image = c.toDataURL("image/jpeg", 0.88);
        setPhotos((old) => ({ ...old, [s.id]: image }));
      }
    }
    if (mapOnly) return;
    const y = yaw.current,
      eye = [p.x + Math.sin(y) * 18.8, 9.5, p.z + Math.cos(y) * 18.8];
    const vp = mat.mul(
      mat.perspective(0.95, w / h, 0.5, 600),
      mat.lookAt(eye, [p.x, 5.7, p.z]),
    );
    g.r.frame(w, h, vp);
    g.r.draw(g.scene, mat.place(0, 0, 0));
    g.r.draw(
      g.walkers[me][dd.poses[me] + 1],
      mat.place(p.x, 0, p.z, p.a, 1.23),
    );
    g.r.draw(
      g.walkers[them][dd.poses[them] + 1],
      mat.place(m.x, 0, m.z, m.a, 1.23),
    );
    const nextId = dd.list.find((s: Spot) => !s.done)?.id,
      spin = t / 600;
    for (const s of dd.list as Spot[])
      if (!s.done)
        g.r.draw(
          s.id === nextId ? g.next : g.spot,
          mat.place(s.x, 0, s.z, spin),
        );
    // Project within the actual CSS viewport. Off-screen labels used to
    // leave slivers of letters behind the compass and minimap on small phones.
    const viewW = c.clientWidth, viewH = c.clientHeight;
    (dd.list as Spot[]).forEach((s, i) => {
      const el = tags.current[i];
      if (!el) return;
      const q = project(vp, s.x, 14, s.z, viewW, viewH);
      const far = Math.hypot(s.x - p.x, s.z - p.z);
      const half = Math.ceil(s.name.length * 7.5 + 14);
      if (
        !q || s.done || far > 120 || (s !== destination && far > 50) ||
        q.x < half || q.x + half > viewW || q.y < 32 || q.y > viewH ||
        (q.y < 100 && (q.x < 58 + half || q.x > viewW - 92 - half))
      ) {
        el.style.display = "none";
        return;
      }
      el.style.display = "";
      el.style.visibility = "visible";
      el.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -100%)`;
    });
  });

  const [expanded, expand] = useState(false);
  const poses = ["挥手", "拍照", "欢呼"];
  const poseTarget=(d.album.length+(me===1&&Math.floor(d.album.length/2)!==1?1:0))%3;
  const at = (e: PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, half: r.width / 2 };
  };

  return (
    <div class={"arena arena-campus cp-journal "+(d.lock?"cp-track":"cp-focus")}>
      <div class="cp-film">
        <b>邮戳 ×{d.stamps}</b>
        {list.map((_, i) => {
          const shot = d.album[i],
            name = list.find((l) => l.id === shot?.id)?.name;
          return (
            <button
              aria-label={name ? "回看" + name : "第" + (i + 1) + "张胶片"}
              disabled={!shot || !photos[shot.id]}
              onClick={() => choose(shot.id)}
              class={shot ? "cp-taken" : ""}
            >
              {shot && photos[shot.id] ? (
                <img src={photos[shot.id]} alt={name} />
              ) : shot ? (
                "✓"
              ) : (
                i + 1
              )}
            </button>
          );
        })}
      </div>
      <div
        ref={wrap}
        class={"campus-view" + (mapOnly ? " cp-flat" : "")}
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          if(!d.lock)return;
          const q = at(e);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          if (mapOnly) {
            const box = mini.current!.getBoundingClientRect();
            const nx = (e.clientX - box.left) / box.width,
              nz = (e.clientY - box.top) / box.height;
            const tapped = list.find(
              (s) =>
                !s.done &&
                Math.hypot(
                  (s.x - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX) - nx,
                  (s.z - BOUNDS.minZ) / (BOUNDS.maxZ - BOUNDS.minZ) - nz,
                ) < 0.054,
            );
            if (tapped && !off && d.live) {
              if (tapped !== nextSpot) void send("guide", { id: tapped.id });
              yaw.current = Math.atan2(
                pos.current.x - tapped.x,
                pos.current.z - tapped.z,
              );
              if (!broken) setFlat(false);
              return;
            }
          }
          if ((mapOnly || q.x < q.half) && !joy.current) {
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
        <div class="cp-compass" aria-hidden="true">
          <span ref={bearing}>▲</span>
        </div>
        {!mapOnly && (
          <div class="cp-hand" aria-hidden="true">
            <i>走</i>
            <i>转</i>
          </div>
        )}
        {inspect && photos[inspect] && (
          <button
            class="cp-print"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => choose("")}
          >
            <img src={photos[inspect]} alt="两人合影" />
            <b>{list.find((s) => s.id === inspect)?.name} · 点击收起</b>
          </button>
        )}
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
      <div class="stamp-target"><span>加时合影</span> 我{poses[poseTarget]} · TA{poses[(d.album.length+(me===0&&Math.floor(d.album.length/2)!==1?1:0))%3]} <b>+10 秒</b></div>
      <div class="cp-poses">
        {poses.map((name, i) => (
          <button
            class={i===poseTarget?"stamp-highlight":""}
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
        <span>
          {mapOnly ? "点地标集合 · 拖动走路" : d.last || "左拖走路 · 右拖转向"}
        </span>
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
      {!d.lock && d.last && (
        <div class="cp-collected" role="status">
          <span>✓ {d.last}</span>
          <b>邮戳 ×{d.stamps}</b>
        </div>
      )}
      {!d.lock && <details open class="focus-station">
        <summary class="focus-label"><b>光圈 {d.album.length+1}/6</b><span>{d.gear?"齿轮联动 · 镜像":d.mirror?"镜像取景":"双轴取景"} · 收放</span></summary>
        <svg viewBox="0 0 330 152" aria-label="取景校准">
          <rect x="6" y="24" width="318" height="121" fill="#d5af75" rx="12"/>
          <path d="M84 27L107 3H219L243 27H106" fill="#c99653"/>
          <rect x="13" y="33" width="303" height="102" rx="7" fill="#22443d"/>
          <circle cx="289" cy="52" r="11" fill="#e88354"/>
          <path d="M21 47H98M21 54H98M21 61H98" stroke="#619788" stroke-width="3"/>
          <circle cx="165" cy="80" r="71" fill="#e5d5b1" stroke="#784a2e" stroke-width="3"/>
          <circle cx="165" cy="80" r="61" fill="#153032" stroke="#3d786c" stroke-width="7"/>
          {Array.from({length:5},(_,i)=><g stroke="#cce8cd" stroke-opacity=".38"><path d={"M"+(129+i*18)+" 44V116"}/><path d={"M129 "+(44+i*18)+"h72"}/></g>)}
          {d.shutter[0]>=0&&<path d={"M"+(129+18*d.shutter[0])+" 40V120"} stroke="#fc8657" stroke-width="3"/>}
          {d.shutter[1]>=0&&<path d={"M125 "+(44+18*d.shutter[1])+"h80"} stroke="#70d8f7" stroke-width="3"/>}
          <circle cx={129+18*d.focus[0]} cy={44+18*d.focus[1]} r="9" fill="none" stroke="#fdda70" stroke-width="3"/>
          <text x="46" y="105" fill="#fc8657" font-size="21">横 {d.shutter[0]>=0?d.shutter[0]+1:"·"}</text>
          <text x="252" y="105" fill="#70d8f7" font-size="21">竖 {d.shutter[1]>=0?d.shutter[1]+1:"·"}</text>
        </svg>
        <strong>{me===0?"你调横向 · 红线":"你调纵向 · 蓝线"} · 对准金圈</strong>
        <div class="focus-dial">{[0,1,2,3,4].map(i=><button aria-pressed={d.shutter[me]===(d.mirror?4-i:i)} disabled={off||!d.live} onClick={()=>send("frame",{i,n:d.album.length})}>{i+1}</button>)}</div>
        <small>{d.gear?"未对齐的另一轴会前进一格，镜像数值反向":d.mirror?"刻度反向，最左调到第五格":"两人对准后打开镜头，去地标合影"}</small>
      </details>}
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
    if (c.clientWidth > 190 && !s.done) {
      const sx = X(s.x),
        sy = Z(s.z);
      ctx.font = "bold 4.5px sans-serif";
      ctx.fillStyle = "#184e43";
      ctx.textAlign = "center";
      ctx.fillText(
        s.name,
        Math.max(13, Math.min(137, sx)),
        sy > 90 ? sy - 6 : sy + 8,
      );
    }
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
