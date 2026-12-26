import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Block, Cell, MiniView } from "../../../shared/mini/kit";
import "./flow-boards.css";
import "./garden.css";
import { Mill, FlowerBed, gardenCell } from "./Mill";
type Grid = Extract<Block, { b: "grid" }>;
type Props = {
  grid: Grid;
  v: MiniView;
  seat: 0 | 1;
  off: boolean;
  act: (cmd: string, payload?: any) => Promise<void>;
};
const coord = (i: number, w: number) =>
  String.fromCharCode(65 + (i % w)) + (1 + Math.floor(i / w));
const directions = ["上", "右", "下", "左"];
const angle: Record<string, number> = {
  "┃": 0,
  "━": 1,
  "┗": 0,
  "┏": 1,
  "┓": 2,
  "┛": 3,
  "┣": 0,
  "┳": 1,
  "┫": 2,
  "┻": 3,
};
const straight = (t: string) => t === "┃" || t === "━";
function step(i: number, d: number, w: number) {
  const n = i + [-w, 1, w, -1][d];
  return n < 0 ||
    n >= w * w ||
    (d === 1 && i % w === w - 1) ||
    (d === 3 && i % w === 0)
    ? -1
    : n;
}
const fork = (t: string) => "┣┳┫┻".includes(t) && !!t;
function exitsOf(t: string) {
  const a = angle[t];
  if (!t) return [];
  return fork(t)
    ? [a, (a + 1) % 4, (a + 2) % 4]
    : [a, (a + (straight(t) ? 2 : 1)) % 4];
}
// Walk the actual supplied network, following every fork; never show a
// solution. Distinguish a live outlet from a wet but disconnected tile.
export function flowRun({ cells, cols: w }: Grid, targets:number[] = []) {
  const wet = new Map<number, boolean>(),
    incoming = new Map<number, number>();
  const queue = [[w * Math.floor(w / 2), 3]];
  const fronts = new Set<number>(),
    exits: number[] = [];
  for (const [i, entry] of queue) {
    if (wet.has(i)) continue;
    const openings = exitsOf(cells[i]?.t ?? "");
    if (!cells[i]?.hl || !openings.includes(entry)) {
      if (openings.length) fronts.add(i);
      continue;
    }
    wet.set(i, entry === openings[1]);
    incoming.set(i, entry);
    for (const d of openings) {
      if (d === entry) continue;
      if (d === 1 && i % w === w - 1) {
        exits.push(i);
        continue;
      }
      const next = step(i, d, w);
      if (next < 0 || !cells[next].t) fronts.add(i);
      else queue.push([next, (d + 2) % 4]);
    }
  }
  // A short route may reach just one outlet with no dangling pipe.
  // Highlight the still dry outlets to start tracing their branch back.
  if(!fronts.size)for(const col of targets){
    const i=(w-1-col)*w+w-1;
    if(!exits.includes(i)) fronts.add(i);
  }
  return {
    wet,
    incoming,
    fronts,
    exits,
    focus: fronts.values().next().value ?? -1,
  };
}
const porcelain = [
  "#662c1c",
  "#a74c2c",
  "#f6924c",
  "#ffd895",
  "#fff4c9",
  "#ffc16e",
  "#ed8549",
  "#ad552c",
  "#642c20",
];
const bronze = [
  "#173e3e",
  "#37857d",
  "#61c8af",
  "#d6fff0",
  "#8dd9c2",
  "#3c9a93",
  "#206f72",
  "#10464d",
  "#469188",
];
const steel = [
  "#2a343a",
  "#758790",
  "#dbe5e7",
  "#fffdee",
  "#e6d4b5",
  "#b69e7f",
  "#857460",
  "#56483e",
  "#dbccb2",
];
const stops = (palette: string[]) =>
  palette.map((s, i) => <stop offset={i / 8} stop-color={s} />);
function Plumbing({ id }: { id: string }) {
  return (
    <svg width="0" height="0" class="fl-defs" aria-hidden="true">
      <defs>
        {[porcelain, bronze, steel].map((colors, i) => (
          <g>
            <linearGradient
              id={id + "bar" + i}
              gradientUnits="userSpaceOnUse"
              x1={i === 2 ? 21 : 28}
              x2={i === 2 ? 79 : 72}
            >
              {stops(colors)}
            </linearGradient>
            <radialGradient
              id={id + "bend" + i}
              gradientUnits="userSpaceOnUse"
              cx="100"
              cy="0"
              r="72"
            >
              {colors.map((s, j) => (
                <stop offset={(28 + (44 * j) / 8) / 72} stop-color={s} />
              ))}
            </radialGradient>
          </g>
        ))}
        <g id={id + "band"}>
          <path d="M25 0H75V18H25Z" fill="#152c32" opacity=".68" />
          <rect
            x="22"
            y="1"
            width="56"
            height="13"
            rx="2.5"
            fill={"url(#" + id + "bar2)"}
            stroke="#302e28"
            stroke-width="2"
          />
          <path d="M25 16H75" stroke="#994720" stroke-width="4" />
          <path d="M24 4H76" stroke="#fffadd" opacity=".6" stroke-width="1.6" />
          {[29, 71].map((x) => (
            <g>
              <circle cx={x} cy="7.5" r="3.9" fill="#423d37" />
              <circle cx={x} cy="7" r="2.7" fill="#e8dbb8" />
              <path
                d={"M" + (x - 2) + " 9l4 -4"}
                stroke="#4a4741"
                stroke-width="1.7"
              />
            </g>
          ))}
        </g>
      </defs>
    </svg>
  );
}
function Pipe({
  id,
  t,
  reverse,
  inlet,
  ccw,
}: {
  id: string;
  t: string;
  reverse?: boolean;
  inlet?: number;
  ccw: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null),
    prev = useRef(t);
  const a = (angle[t] + 1) % 4,
    bar = straight(t),
    water = reverse !== undefined;
  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = t;
    if (t === before || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const turn = bar
      ? ccw
        ? -1
        : 1
      : ((angle[t] - angle[before] + 5) % 4) - 1;
    const anim = ref.current?.animate?.(
      [
        { transform: "rotate(" + -turn * 90 + "deg) scale(.93)" },
        { transform: "rotate(0deg) scale(1)" },
      ],
      { duration: 240, easing: "cubic-bezier(.21,.8,.3,1.2)" },
    );
    return () => anim?.cancel();
  }, [t]);
  if (fork(t))
    return (
      <svg ref={ref} viewBox="0 0 100 100" aria-hidden="true">
        <g transform={"rotate(" + a * 90 + " 50 50)"} fill="none">
          {[0, 1, 2].map((k) => (
            <g transform={"rotate(" + k * 90 + " 50 50)"}>
              <path d="M50 0V50" stroke="#362d29" stroke-width="52" />
              <path
                d="M50 0V50"
                stroke={"url(#" + id + "bar" + Number(water) + ")"}
                stroke-width="45"
              />
              <use href={"#" + id + "band"} />
              <path
                d="M50 1V50"
                stroke={water ? "#24d6ff" : "#76391c"}
                stroke-width="16"
              />
              {water && (
                <path
                  class={
                    "fl-stream" +
                    (inlet === (k + angle[t]) % 4 ? "" : " fl-back")
                  }
                  d="M50 0V50"
                  stroke="white"
                  stroke-width="4"
                  stroke-dasharray="9 7"
                />
              )}
            </g>
          ))}
          <circle
            cx="50"
            cy="50"
            r="28"
            fill={water ? "#007cac" : "#ae4b15"}
            stroke="#442d23"
            stroke-width="4"
          />
          <circle cx="50" cy="50" r="24" stroke="#ffda7b" stroke-width="5" />
          <path
            d="M50 32V68M50 50H68"
            stroke={water ? "#bcffff" : "#fff1b4"}
            stroke-width="10"
            stroke-linecap="round"
          />
        </g>
      </svg>
    );
  const path = bar ? "M50 0V100" : "M50 0 A50 50 0 0 0 100 50";
  return (
    <svg ref={ref} viewBox="0 0 100 100" aria-hidden="true">
      <g transform={"rotate(" + a * 90 + " 50 50)"} fill="none">
        <path d={path} stroke="#081e25" stroke-width="53" />
        <path
          d={path}
          stroke={"url(#" + id + (bar ? "bar" : "bend") + Number(water) + ")"}
          stroke-width="44"
        />
        <path
          d={bar ? "M41 16V84" : "M41 16A61 61 0 0 0 84 59"}
          stroke="#fff6cb"
          stroke-opacity=".47"
          stroke-width="3.5"
        />
        <use href={"#" + id + "band"} />
        <use
          href={"#" + id + "band"}
          transform={"rotate(" + (bar ? 180 : 90) + " 50 50)"}
        />
        {!water && (
          <>
            <path
              d={bar ? "M50 20V80" : "M54 20A49 49 0 0 0 80 46"}
              stroke="#622d19"
              stroke-width="17"
              stroke-linecap="round"
            />
            <path
              d={bar ? "M50 20V80" : "M54 20A49 49 0 0 0 80 46"}
              stroke="#8a4735"
              stroke-width="10"
              stroke-linecap="round"
            />
          </>
        )}
        {water && (
          <g class="fl-water">
            <path d={path} stroke="#084b72" stroke-width="23" />
            <path d={path} stroke="#00a7ed" stroke-width="18" />
            <path d={path} stroke="#4edfff" stroke-width="11" />
            <path
              class={"fl-stream" + (reverse ? " fl-back" : "")}
              d={path}
              stroke="#efffff"
              stroke-linecap="round"
              stroke-width="5"
              stroke-dasharray="11 11 1 9"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
export function PipeBoard({ grid, off, act, v, seat }: Props) {
  const w = v.works!;
  const [gear, arm] = useState(false);
  const linked = Math.floor(w.link / 2);
  const pairable = (i: number) =>
    !!grid.cells[i].t &&
    !w.clear &&
    w.link >= 0 &&
    w.link % 2 !== seat &&
    Math.abs((i % 5) - (linked % 5)) +
      Math.abs(Math.floor(i / 5) - Math.floor(linked / 5)) ===
      1;
  const spin = (i: number, ccw: boolean) => {
    if (gear) {
      arm(false);
      void act("link", { i });
      return;
    }
    void act("turn", { i, ccw, ...(pairable(i) ? { joint: w.link } : {}) });
  };
  const id = useId(),
    [ccw, setCCW] = useState(false);
  const { wet, fronts, incoming } = flowRun(grid,w.targets);
  const gesture = useRef<{
    x: number;
    id: number;
    index: number;
    dragged: boolean;
  } | null>(null);
  const [preview, show] = useState<{ i: number; left: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const stageTitle = ["", "花圃", "山谷", "梯田"];
  const last = w.stage === 3;
  return (
    <div class="fl-game pump-station" data-stage={w.stage}>
      <Plumbing id={id} />
      <div class="mill-land">
        <Mill stage={w.stage} count={w.bloom.length} total={w.targets.length} />
        <div class="fl-pipes">
          {grid.cells.map((c, i) => {
            if (!c.t)
              return (
                <div
                  class="garden-rock"
                  aria-hidden="true"
                  style={{
                    gridRow: Math.floor(gardenCell(i) / 5) + 1,
                    gridColumn: (gardenCell(i) % 5) + 1,
                  }}
                >
                  <svg viewBox="0 0 80 80">
                    <ellipse cx="40" cy="58" rx="31" ry="9" fill="#163e3a44" />
                    <path
                      fill="#204f3a"
                      d="M42 56Q2 57 4 20Q25 23 32 40Q22 13 44 4Q58 22 47 44Q58 18 76 19Q70 55 42 56"
                    />
                    <path
                      fill="#91be51"
                      d="M37 58Q15 40 20 18Q40 24 37 58M43 51Q48 19 64 12Q69 36 43 51"
                    />
                    <path
                      fill="#4a494a"
                      d="M4 55L14 34L36 27L56 40L62 58L36 67L12 64Z"
                    />
                    <path
                      fill="#788189"
                      d="M9 54L17 36L34 31L52 42L54 57L35 62L17 60Z"
                    />
                    <path
                      fill="#bdc7b5"
                      d="M9 54L17 36L34 31L52 42L30 43L16 56Z"
                    />
                    {i % 2 === 0 ? (
                      <path
                        fill="#accc55"
                        d="M10 42L16 30L36 23L51 36L44 38L31 35L22 43Z"
                      />
                    ) : (
                      <g fill="#fff3aa">
                        {[0, 1, 2, 3, 4].map((j) => (
                          <ellipse
                            cx="54"
                            cy="29"
                            rx="5"
                            ry="8"
                            transform={"rotate(" + j * 72 + " 54 37)"}
                          />
                        ))}
                        <circle cx="54" cy="37" r="5" fill="#f78b30" />
                      </g>
                    )}
                  </svg>
                </div>
              );
            const focus = fronts.has(i) && !w.clear;
            const t = c.t!,
              a = (angle[t] + 1) % 4,
              b = (a + (straight(t) ? 2 : 1)) % 4;
            return (
              <button
                key={i}
                data-valve={i}
                disabled={off || !c.on}
                class={
                  (c.hl ? "fl-wet " : "") +
                  (focus ? "fl-front" : "") +
                  (linked === i ? " gear-pin" : pairable(i) ? " gear-near" : "")
                }
                style={{
                  gridRow: Math.floor(gardenCell(i) / 5) + 1,
                  gridColumn: (gardenCell(i) % 5) + 1,
                }}
                onPointerDown={(e) => {
                  if (!e.isPrimary || e.button !== 0) return;
                  ignoreClick.current = false;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  gesture.current = {
                    x: e.clientX,
                    id: e.pointerId,
                    index: i,
                    dragged: false,
                  };
                }}
                onPointerMove={(e) => {
                  const g = gesture.current;
                  if (!g || g.id !== e.pointerId || g.index !== i) return;
                  const dx = e.clientX - g.x;
                  if (Math.abs(dx) > 16) {
                    g.dragged = true;
                    show({ i, left: dx < 0 });
                  } else if (g.dragged) show(null);
                }}
                onPointerCancel={() => {
                  gesture.current = null;
                  show(null);
                }}
                onPointerUp={(e) => {
                  const g = gesture.current;
                  if (!g || g.id !== e.pointerId || g.index !== i) return;
                  gesture.current = null;
                  show(null);
                  const dx = e.clientX - g.x;
                  ignoreClick.current = g.dragged || Math.abs(dx) > 16;
                  if (Math.abs(dx) > 16 && !off && c.on) spin(i, dx < 0);
                }}
                onClick={(e) => {
                  if (!e.detail || !ignoreClick.current) spin(i, ccw);
                  ignoreClick.current = false;
                }}
                aria-label={
                  coord(gardenCell(i), 5) +
                  " " +
                  directions[a] +
                  directions[b] +
                  (fork(t)
                    ? directions[(a + 2) % 4] + "三通管"
                    : straight(t)
                      ? "直管"
                      : "弯管") +
                  (c.hl ? " 已通水" : "") +
                  (focus ? " 水流断点" : "") +
                  (i === w.need && !w.used ? " 红阀" : "")
                }
              >
                <span
                  class="mill-joint"
                  style={{
                    transform:
                      preview?.i === i
                        ? "rotate(" +
                          (preview.left ? -90 : 90) +
                          "deg) scale(.88)"
                        : "",
                  }}
                >
                  <Pipe
                    id={id}
                    t={t}
                    inlet={incoming.get(i)}
                    reverse={preview?.i === i ? undefined : wet.get(i)}
                    ccw={ccw}
                  />
                </span>
                {focus && <i class="leak-drop" aria-hidden="true" />}
                {linked === i && !w.clear && (
                  <svg class="gear-lock" viewBox="0 0 48 48" aria-hidden="true">
                    <circle
                      cx="24"
                      cy="24"
                      r="17"
                      fill="none"
                      stroke="#814323"
                      stroke-width="8"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="19"
                      fill="none"
                      stroke="#ffcf58"
                      stroke-width="9"
                      stroke-dasharray="6 4"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="15"
                      fill="none"
                      stroke="#ffe493"
                      stroke-width="4"
                    />
                  </svg>
                )}
                {i === w.need && !w.used && !w.clear && (
                  <svg class="pump-valve" viewBox="0 0 40 40">
                    <circle
                      r="16"
                      cx="20"
                      cy="20"
                      fill="#922f24"
                      stroke="#631720"
                      stroke-width="5"
                    />
                    <path
                      stroke="#ffbe80"
                      stroke-width="4"
                      d="M20 4V36M4 20H36"
                    />
                    <circle
                      r="16"
                      cx="20"
                      cy="20"
                      fill="none"
                      stroke="#ff7858"
                      stroke-width="4"
                    />
                    <circle
                      r="6"
                      cx="20"
                      cy="20"
                      fill="#ffe984"
                      stroke="#5b3027"
                      stroke-width="2"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
        <FlowerBed stage={w.stage} bloom={w.bloom} targets={w.targets} />
      </div>
      {w.clear ? (
        <section class="garden-celebration" role="status">
          <div>
            <strong>
              {last ? "三站全部通关！" : stageTitle[w.stage] + "通关！"}
            </strong>
            <span>
              {w.bloom.length} 盆盛开 · 本站 {w.spent} 次
            </span>
          </div>
          <button
            class="garden-next"
            disabled={off || w.ready[seat]}
            onClick={() => void act("continue", { r: w.stage })}
          >
            {w.ready[seat]
              ? "已确认，等搭档"
              : last
                ? "确认查看成绩"
                : "下一站 · " + stageTitle[w.stage + 1]}
          </button>
          <small>
            {w.ready[1 - seat]
              ? "搭档已准备好，等你确认"
              : "双方确认后继续，同屏可交接手机"}
          </small>
        </section>
      ) : (
        <>
          <div class="mill-tools">
            <button
              class="gear-mode"
              aria-pressed={gear}
              disabled={w.joined || off}
              onClick={() => arm(!gear)}
            >
              {w.joined
                ? "联动已用"
                : gear
                  ? "选一节"
                  : linked < 0
                    ? "装齿轮"
                    : w.link % 2 !== seat
                      ? "转邻管"
                      : "改装"}
            </button>
            <div class="fl-keys">
              {[false, true].map((back) => (
                <button
                  aria-pressed={ccw === back}
                  onClick={() => setCCW(back)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    style={{ transform: back ? "scaleX(-1)" : "" }}
                  >
                    <path
                      d="M21 10A9 9 0 1 0 18 19M21 3V10H14"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.6"
                      stroke-linejoin="round"
                      stroke-linecap="round"
                    />
                  </svg>
                  {back ? "逆时针" : "顺时针"}
                </button>
              ))}
            </div>

            <button
              class="pump-team"
              disabled={w.used || off}
              aria-pressed={w.helpers[seat] >= 0}
              onClick={() => void act("align")}
            >
              {w.used
                ? "红阀已校正"
                : w.helpers[seat] >= 0
                  ? "撤回邀请"
                  : w.helpers[1 - seat] >= 0
                    ? "确认合拧"
                    : "合拧红阀"}
            </button>
          </div>
          <small role="status">
            {gear
              ? "选管节，让 TA 拧相邻管，齿轮会反转。"
              : linked >= 0
                ? w.link % 2 === seat
                  ? "等 TA 拧邻管，联动只算一步。"
                  : "拧青框管，金齿轮会同时反转。"
                : preview
                  ? (preview.left ? "逆转" : "顺转") +
                    "一格 · 松开落管，滑回取消"
                  : w.bloom.length
                    ? "保持已开的花有水，继续接通其他花盆"
                    : "点按转管 · 金色三通分流，岩石不能转"}
          </small>
        </>
      )}
    </div>
  );
}

const arrowDir = (c: Cell) => ["⬆", "➡", "⬇", "⬅"].indexOf(c.t?.[0] ?? "");
export function arrowRay({ cells, cols }: Grid, i: number) {
  const d = arrowDir(cells[i]),
    path: number[] = [];
  let hit = step(i, d, cols);
  while (hit >= 0 && !cells[hit].t) {
    path.push(hit);
    hit = step(hit, d, cols);
  }
  return { d, path, hit };
}
// Scanning follows the dependency chain to the first arrow that can leave.
// Re-evaluate after the partner moves, without spending another probe.
export function arrowOrder(grid: Grid, i: number) {
  const result: number[] = [];
  // Several arrows can obstruct a single lane. Remove each one on a local
  // copy and recheck the lane, including perpendicular dependencies.
  const board = { ...grid, cells: grid.cells.slice() };
  const stack = [i];
  while (stack.length) {
    const current = stack[stack.length - 1];
    const next = arrowRay(board, current).hit;
    if (next >= 0) {
      if (stack.includes(next)) return [];
      stack.push(next);
    } else {
      result.push(current);
      board.cells[current] = {};
      stack.pop();
    }
  }
  return result;
}
function Dart({ c }: { c: Cell }) {
  return (
    <svg class={"fl-dart fl-" + c.k} viewBox="0 0 100 100" aria-hidden="true">
      <g
        transform={"rotate(" + arrowDir(c) * 90 + " 50 50)"}
        stroke-linejoin="round"
      >
        <path
          d="M39 72L50 97 61 72"
          fill="#ffad42"
          stroke="#ffeea5"
          stroke-width="3"
        />
        <path
          d="M50 4L94 79 50 63 6 79Z"
          fill="var(--paint)"
          stroke="#fffbde"
          stroke-width="5"
        />
        <path d="M50 10V60L87 74Z" fill="var(--shade)" />
        <path d="M50 13L35 59 16 73Z" fill="var(--glint)" />
        <path d="M50 27L60 48 50 43 40 48Z" fill="white" />
        <path
          d="M31 80L26 90M69 80L74 90"
          stroke="var(--paint)"
          stroke-width="4"
          stroke-linecap="round"
        />
      </g>
    </svg>
  );
}
function AirRoute({ wave }: { wave: number }) {
  return (
    <svg class="flight-art" viewBox="0 0 320 320" aria-hidden="true">
      {Array.from({ length: 58 }, (_, i) => (
        <circle
          cx={(i * 73) % 320}
          cy={(i * i * 37) % 319}
          r={i % 4 === 0 ? 1.8 : 0.8}
          fill="#fff7d8"
        />
      ))}
      <g
        transform={
          "translate( " +
          [0, 260, 55, 135][wave] +
          " " +
          [0, 68, 135, 244][wave] +
          ") rotate(-24)"
        }
        opacity=".72"
      >
        <circle r="58" fill={["", "#8e6cca", "#ce604d", "#51b18d"][wave]} />
        <path
          d="M-54-21Q0-6 54-21M-57-11Q-15 4 57-11M-50 24Q20 46 50 24"
          stroke="#ffdee565"
          stroke-width="6"
          fill="none"
        />
        <ellipse
          rx="91"
          ry="13"
          fill="none"
          stroke="#ffda99"
          stroke-width="4"
        />
      </g>
    </svg>
  );
}
function Flight({ c, i }: { c: Cell; i: number }) {
  const d = arrowDir(c),
    x = i % 6,
    y = Math.floor(i / 6),
    dx = d === 1 ? 6 - x : d === 3 ? -1 - x : 0,
    dy = d === 0 ? -1 - y : d === 2 ? 6 - y : 0;
  return (
    <div
      class="fl-flight"
      style={{
        left: (x * 100) / 6 + "%",
        top: (y * 100) / 6 + "%",
        "--dx": dx * 100 + "%",
        "--dy": dy * 100 + "%",
      }}
    >
      <Dart c={c} />
    </div>
  );
}
function Route({ i, hit, d }: { i: number; hit: number; d: number }) {
  const x = (i % 6) * 100 + 50,
    y = Math.floor(i / 6) * 100 + 50;
  const bx =
    hit < 0
      ? d === 1
        ? 614
        : d === 3
          ? -14
          : x
      : (hit % 6) * 100 + 50 + [0, -45, 0, 45][d];
  const by =
    hit < 0
      ? d === 0
        ? -14
        : d === 2
          ? 614
          : y
      : Math.floor(hit / 6) * 100 + 50 + [45, 0, -45, 0][d];
  const color = hit < 0 ? "#098456" : "#d02f38";
  return (
    <svg class="fl-route" viewBox="0 0 600 600" fill="none" aria-hidden="true">
      <path
        d={"M" + x + " " + y + "L" + bx + " " + by}
        stroke="#fff"
        stroke-width="14"
      />
      <path
        d={"M" + x + " " + y + "L" + bx + " " + by}
        stroke={color}
        stroke-width="9"
        stroke-dasharray="16 8"
        class="fl-trail"
      />
      <g transform={"translate(" + bx + " " + by + ") rotate(" + d * 90 + ")"}>
        {hit < 0 ? (
          <path
            d="M-18 15L0 -10L18 15Z"
            fill={color}
            stroke="#fff"
            stroke-width="4"
          />
        ) : (
          <>
            <circle r="21" fill={color} stroke="white" stroke-width="4" />
            <path
              d="M-8 -8L8 8M8 -8L-8 8"
              stroke="white"
              stroke-width="6"
              stroke-linecap="round"
            />
          </>
        )}
      </g>
    </svg>
  );
}
export function ArrowBoard({ grid, v, seat, off, act }: Props) {
  const [choice, select] = useState(-1),
    [flights, setFlights] = useState<{ i: number; c: Cell }[]>([]);
  const swipe = useRef<{
      x: number;
      y: number;
      id: number;
      cell: number;
    } | null>(null),
    swiped = useRef(false);
  const prev = useRef(grid.cells);
  const chart = useRef<HTMLDivElement>(null);
  const lastScore = useRef(v.scoreLabel);
  const { cells } = grid,
    mine = seat ? "b" : "a",
    own = cells.filter((c) => c.k === mine).length;
  const key = cells.map((c) => c.t || "-").join("");
  useLayoutEffect(() => {
    const gone = prev.current.flatMap((c, i) =>
      c.t && !cells[i]?.t ? [{ i, c }] : [],
    );
    prev.current = cells;
    if (gone.length) setFlights((old) => [...old, ...gone]);
    else if (
      v.scoreLabel !== lastScore.current &&
      v.blocks.some((b) => b.b === "text" && b.text.includes("撞")) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      chart.current?.animate?.(
        [0, -5, 5, -3, 2, 0].map((x) => ({
          transform: "translateX(" + x + "px)",
        })),
        { duration: 290 },
      );
    }
    lastScore.current = v.scoreLabel;
  }, [key, v.scoreLabel]);
  useLayoutEffect(() => {
    if (!flights.length) return;
    const timer = setTimeout(() => setFlights([]), 560);
    return () => clearTimeout(timer);
  }, [flights]);
  const origin = cells[choice]?.on ? choice : -1,
    ray = origin >= 0 ? arrowRay(grid, origin) : null;
  const hit = ray?.hit ?? -1,
    probe = origin >= 0 && v.probe === origin;
  const order = probe ? arrowOrder(grid, origin) : [],
    lead = order[0] ?? -1;
  const opens =
    probe && hit < 0
      ? cells.flatMap((c, j) =>
          c.t && arrowRay(grid, j).hit === origin ? [j] : [],
        )
      : [];
  const position = (i: number) => coord(i, 6);
  const whose = (i: number) => (cells[i].k === mine ? "你" : "TA");
  const free = cells.some((c, i) => c.on && arrowRay(grid, i).hit < 0);
  const last = v.blocks.find((b) => b.b === "text")?.text;
  const hint = ray
    ? hit >= 0
      ? "前方 " + position(hit) + " 有" + whose(hit) + "的箭挡路"
      : position(origin) + " 向" + directions[ray.d] + "，可以飞出"
    : !own
      ? "你的箭已清空，帮 TA 看看路线"
      : !free
        ? "你的箭都被挡住了，等 TA 先拔"
        : seat
          ? "点蓝箭看路线，再确认拔出"
          : "点橙箭看路线，再确认拔出";
  return (
    <div class="fl-game relay-chart" data-wave={v.flock?.wave}>
      {v.flock && (
        <div class="fl-level">
          <b>
            {["", "星环启航", "火星重力井", "极光穿越"][v.flock.wave]}　
            {v.flock.wave}/3
          </b>
          <span>
            剩 {v.flock.remaining} 支 · 连飞 {v.flock.chains} 次
          </span>
        </div>
      )}
      <div class="fl-legend">
        {[mine, seat ? "a" : "b"].map((k, n) => (
          <b class={"fl-" + k}>
            <Dart c={{ k: k as Cell["k"], t: "➡" }} />
            {n ? "TA" : "我"} · {k === "a" ? "橙" : "蓝"}箭{" "}
            {cells.filter((c) => c.k === k).length}
          </b>
        ))}
      </div>
      <div class="fl-sky">
        <div class="fl-chart" ref={chart}>
          {cells.map((c, i) => (
            <button
              key={i}
              data-armed={v.flock?.waiting.includes(i) ? "yes" : undefined}
              data-col={String.fromCharCode(65 + (i % 6))}
              aria-pressed={origin === i}
              disabled={off || !c.on}
              aria-label={
                position(i) +
                (c.t
                  ? " " + whose(i) + "的箭 向" + directions[arrowDir(c)]
                  : " 空位")
              }
              class={
                (c.on ? "fl-own " : "") +
                (origin === i ? "fl-picked " : "") +
                (i === hit ? "fl-hit " : "") +
                (probe && (hit >= 0 ? i === lead : opens.includes(i))
                  ? "fl-lead"
                  : "")
              }
              onPointerDown={(e) => {
                if (!e.isPrimary || !c.on || off) return;
                swipe.current = {
                  x: e.clientX,
                  y: e.clientY,
                  id: e.pointerId,
                  cell: i,
                };
                swiped.current = false;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerCancel={() => {
                swipe.current = null;
              }}
              onPointerUp={(e) => {
                const a = swipe.current;
                if (!a || a.id !== e.pointerId || a.cell !== i) return;
                swipe.current = null;
                const dx = e.clientX - a.x,
                  dy = e.clientY - a.y;
                if (Math.hypot(dx, dy) < 20) return;
                swiped.current = true;
                select(i);
                if (!c.on || off) return;
                const dir =
                  Math.abs(dx) > Math.abs(dy)
                    ? dx > 0
                      ? 1
                      : 3
                    : dy > 0
                      ? 2
                      : 0;
                if (arrowDir(c) === dir) {
                  if (arrowRay(grid, i).hit < 0) void act("pull", { i });
                  else if (v.flock?.waiting[seat] !== i)
                    void act("link", { i });
                }
              }}
              onClick={(e) => {
                if (!swiped.current || !e.detail) select(i === origin ? -1 : i);
                swiped.current = false;
              }}
            >
              {c.t ? <Dart c={c} /> : <i />}
            </button>
          ))}
          <AirRoute wave={v.flock?.wave ?? 1} />
          {ray && <Route i={origin} hit={hit} d={ray.d} />}
          {flights.map((f) => (
            <Flight key={f.i} {...f} />
          ))}
        </div>
      </div>
      <div role="status" class={"fl-hint " + (hit >= 0 ? "fl-stop" : "")}>
        <b>{hint}</b>
        {!ray && <small>也可顺箭头滑动，畅通即飞，有阻挡则待命。</small>}
        {probe && (
          <small>
            {hit >= 0
              ? lead < 0
                ? "换一条路线试试"
                : "先" +
                  (whose(lead) === "TA" ? "请 TA 拔 " : "拔 ") +
                  position(lead) +
                  "，顺序 " +
                  (order.length > 4
                    ? order.slice(0, 3).map(position).join(" → ") +
                      "…共 " +
                      order.length +
                      " 步"
                    : order.map(position).join(" → "))
              : opens.length
                ? "拔出后，给 " + opens.map(position).join("、") + " 让路"
                : "这支箭后面没有等着通行的箭"}
          </small>
        )}
        {!probe && hit >= 0 && (
          <small>
            {v.scan
              ? "点探路查清障顺序，或换一支箭"
              : "先移开红叉处的箭，或换一支箭"}
          </small>
        )}
        {!ray && last?.includes("撞") && <small>{last}</small>}
        {v.flock && v.flock.waiting.some((i) => i >= 0) && (
          <small>
            {v.flock.waiting
              .map((i, q) =>
                i < 0
                  ? ""
                  : (q === seat ? "我" : "TA") + " · " + position(i) + " 待飞 ",
              )
              .join("")}
            　对方清障后自动飞出
          </small>
        )}
      </div>
      <div class="fl-keys fl-fire">
        {hit >= 0 && (
          <button
            class="arm"
            disabled={off}
            onClick={() => void act("link", { i: origin })}
          >
            {v.flock?.waiting[seat] === origin ? "撤销联飞" : "联飞待命"}
          </button>
        )}
        {v.flock?.boost && hit >= 0 ? (
          <button disabled={off} onClick={() => act("boost", { i: origin })}>
            跃迁 ×1
          </button>
        ) : (
          <button
            disabled={off || !ray || !v.scan || probe}
            onClick={() => void act("scan", { i: origin })}
          >
            探路 ×{v.scan}
          </button>
        )}
        <button
          disabled={off || !ray || (probe && hit >= 0)}
          class={hit >= 0 ? "fl-caution" : "fl-launch"}
          onClick={() => {
            if (hit >= 0) select(-1);
            void act("pull", { i: origin });
          }}
        >
          {!ray
            ? "先选自己的箭"
            : hit >= 0
              ? probe
                ? "先清障，再拔箭"
                : "强拔会撞 · 记 1 次"
              : "拔出 " + position(origin)}
        </button>
      </div>
    </div>
  );
}
