import { useRef, useState } from "preact/hooks";
import { tileBand } from "./ClassicTools";
import "./piece-tray.css";
export function PieceTray({
  d,
  img,
  seat,
  send,
  off,
  now,
}: {
  d: any;
  img: HTMLImageElement;
  seat: number;
  send: (cmd: string, p: any) => Promise<boolean>;
  off: boolean;
  now: number;
}) {
  const [key, setKey] = useState(-1),
    [first, start] = useState(0);
  const drag = useRef<number | null>(null),
    skip = useRef(false);
  const [float, setFloat] = useState<{ x: number; y: number } | null>(null);
  const ids = Array.from({ length: d.cols * d.rows }, (_, i) => i),
    placed = new Set<number>(),
    groups = new Map<number, number>();
  for (const g of d.groups)
    for (const t of g.pieces)
      if (g.placed) placed.add(t);
      else if (g.lockedBy === null) groups.set(t, g.id);
  const band = (i: number) =>
    ["corner", "edge", "inside"].indexOf(tileBand(i, d.cols, d.rows));
  const phase = Math.min(2, ...ids.filter((i) => !placed.has(i)).map(band));
  const list = ids
    .filter((i) => groups.has(i) && band(i) === phase)
    .sort((a, b) => Math.sin(a * 17 + d.seed) - Math.sin(b * 17 + d.seed));
  const active = d.pass && d.pass.by !== seat;
  const offset = first >= list.length ? 0 : first;
  const shown = list.slice(offset, offset + 4);
  if (d.pass && groups.has(d.pass.piece) && !shown.includes(d.pass.piece))
    shown.unshift(d.pass.piece);
  const sel = groups.has(key) ? key : -1,
    payload = { piece: sel, gid: groups.get(sel) };
  const wait = d.retry[seat] > now;
  const style = (i: number) => ({
    backgroundImage: "url(" + JSON.stringify(img.src) + ")",
    backgroundPosition:
      (100 * (i % d.cols)) / (d.cols - 1) +
      "% " +
      (100 * Math.floor(i / d.cols)) / (d.rows - 1) +
      "%",
    backgroundSize: d.cols * 100 + "% " + d.rows * 100 + "%",
  });
  return (
    <section class="piece-tray">
      <header>
        <b>
          {["01 四角", "02 边线", "03 中心"][phase]} · 余 {list.length}
        </b>
        <span>
          接力 {d.links} · {d.cushion ? "有保护" : "传片 " + d.assists}
        </span>
        {list.length > 4 && (
          <button onClick={() => start(offset + 4)}>换一排</button>
        )}
      </header>
      <div>
        {shown.map((i) => (
          <button
            class="swatch"
            data-piece={i}
            aria-label={"拼片 " + (i + 1)}
            style={style(i)}
            aria-pressed={i === sel}
            onPointerDown={(e) => {
              if (!e.isPrimary || off || wait) return;
              drag.current = i;
              skip.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current !== i || !e.isPrimary) return;
              if (
                e.clientY > e.currentTarget.getBoundingClientRect().bottom ||
                float
              ) {
                skip.current = true;
                setKey(i);
                setFloat({ x: e.clientX, y: e.clientY });
              }
            }}
            onPointerCancel={() => {
              drag.current = null;
              setFloat(null);
            }}
            onPointerUp={(e) => {
              if (!e.isPrimary || drag.current !== i) return;
              drag.current = null;
              setFloat(null);
              const cell = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest("[data-spot]")
                ?.getAttribute("data-spot");
              if (cell != null && !off && !wait && !placed.has(+cell))
                void send("fit", { gid: groups.get(i), piece: i, cell: +cell });
            }}
            onClick={(e) => {
              if (!skip.current || !e.detail) setKey(i === sel ? -1 : i);
              skip.current = false;
            }}
          >
            {i === d.pass?.piece && <b>{active ? "接" : "传"}</b>}
          </button>
        ))}
      </div>
      {float && sel >= 0 && (
        <span
          class="floating-piece"
          style={{ ...style(sel), left: float.x, top: float.y }}
        />
      )}
      <header>
        {wait
          ? "未对准，稍等再试"
          : sel < 0
            ? active
              ? "点「接」字拼片接力"
              : "拖下拼片，或选片后点格"
            : "传片成功下次错放免罚"}
        <button
          class="offer"
          disabled={sel < 0 || active || off || wait}
          onClick={() => send("pass", payload)}
        >
          {active
            ? "TA 传来了"
            : sel >= 0 && d.pass?.piece === sel
              ? "撤回"
              : "传给 TA"}
        </button>
      </header>
      <div
        class="fit-grid"
        style={{ gridTemplateColumns: "repeat(" + d.cols + ",1fr)" }}
      >
        {ids.map((i) => (
          <button
            data-spot={i}
            style={{
              ...style(i),
              opacity: placed.has(i) ? 1 : d.links >= 3 ? 0.85 : 0.54,
            }}
            class={band(i) === phase ? "candidate" : ""}
            aria-label={
              Math.floor(i / d.cols) + 1 + "行" + ((i % d.cols) + 1) + "列"
            }
            disabled={sel < 0 || off || wait || placed.has(i)}
            onClick={() => send("fit", { ...payload, cell: i })}
          >
            {placed.has(i) ? "✓" : band(i) === phase ? "◇" : ""}
          </button>
        ))}
      </div>
      <small>交替放好三次点亮底图。接住 TA 的传片可抵消一次错放。</small>
    </section>
  );
}
