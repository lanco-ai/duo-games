import { useState } from "preact/hooks";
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
          接力 {d.links} · 传片 {d.assists}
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
            onClick={() => setKey(i === sel ? -1 : i)}
          >
            {i === d.pass?.piece && <b>{active ? "接" : "传"}</b>}
          </button>
        ))}
      </div>
      {sel !== -1 ? (
        <>
          <header>
            {wait ? "位置没对上，稍等再试" : "点格归位 · 已连片会一起移动"}
            <button
              class="offer"
              disabled={active || off || wait}
              onClick={() => send("pass", payload)}
            >
              {active
                ? "TA 传来了"
                : d.pass?.piece === sel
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
                style={placed.has(i) || d.links >= 3 ? style(i) : {}}
                class={band(i) === phase ? "candidate" : ""}
                aria-label={
                  Math.floor(i / d.cols) + 1 + "行" + ((i % d.cols) + 1) + "列"
                }
                disabled={off || wait || placed.has(i)}
                onClick={() => send("fit", { ...payload, cell: i })}
              >
                {placed.has(i) ? "" : band(i) === phase ? "·" : ""}
              </button>
            ))}
          </div>
        </>
      ) : (
        <small>
          {active
            ? "点「接」字拼片，接住 TA 的传球"
            : "点拼片再选格，或拖下方散件。交替放好三次点亮底图。"}
        </small>
      )}
    </section>
  );
}
