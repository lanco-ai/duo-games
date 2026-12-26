import { useState, useRef } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Block, MiniView, Cell } from "../../../shared/mini/kit";
import "./workshop.css";
import { evaluate } from "../../../shared/mini/games/coop";
import "./play-surface.css";
import { Patchwork, Switchboard } from "./RelayLab";
import "./fieldwork.css";
import "./depth.css";
import { Balance, FuseNumbers, FuseRelay, Loom } from "./SignalGames";
import { Radio } from "./Radio";
import { PipeBoard, ArrowBoard } from "./FlowBoards";
import { WildCards, TravelSlider } from "./PhotoTables";

type Grid = Extract<Block, { b: "grid" }>;
type Props = {
  id: string;
  v: MiniView;
  off: boolean;
  seat: 0 | 1;
  act: (cmd: string, payload?: any) => Promise<void>;
  renderBlock: (b: Block, n: number) => ComponentChildren;
};
const coord = (n: number, w: number) =>
  String.fromCharCode(65 + (n % w)) + (Math.floor(n / w) + 1);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export default function Workshop(props: Props) {
  const { id, v, off, renderBlock, act, seat } = props;
  const [magnify, lens] = useState(-1);
  const suppress = useRef(false);
  const slide = useRef<{
    start: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const [mode, setMode] = useState(0),
    [chosen, pick] = useState(-1);
  const boards = v.blocks.filter((b): b is Grid => b.b === "grid"),
    grid = boards[0];
  const input = v.blocks.find((b) => b.b === "input"),
    text = v.blocks.find((b) => b.b === "text")?.text ?? "";
  const buttons = v.blocks.find((b) => b.b === "buttons");

  const remain = (...types: string[]) =>
    v.blocks.map((b, i) => (types.includes(b.b) ? renderBlock(b, i) : null));
  const send = (cmd: string, payload?: any) => {
    pick(-1);
    void act(cmd, payload);
  };
  const tap = (g: Grid, i: number) => {
    if (g.cells[i]?.on && !off) send(g.cmd, { i });
  };
  const confirm = (
    txt: string,
    cmd: string,
    data: any = { i: chosen },
    ok = true,
  ) => (
    <button class="wk-go" disabled={off || !ok} onClick={() => send(cmd, data)}>
      {txt}
    </button>
  );
  const toggle = (labels: string[]) => (
    <div class="wk-tabs">
      {labels.map((l, i) => (
        <button
          key={i}
          aria-pressed={mode === i}
          onClick={() => {
            setMode(i);
            pick(-1);
          }}
        >
          {l}
        </button>
      ))}
    </div>
  );
  const board = (
    g: Grid,
    draw: (c: Cell, i: number) => ComponentChildren,
    width = g.cols,
  ) => (
    <div
      class="wk-board"
      style={{ gridTemplateColumns: "repeat(" + width + ",minmax(0,1fr))" }}
    >
      {g.cells.map(draw)}
    </div>
  );
  const cell = (
    g: Grid,
    c: Cell,
    i: number,
    content: ComponentChildren,
    cls = "",
    click = () => tap(g, i),
    label?: string,
  ) => (
    <button
      key={i}
      aria-label={label || coord(i, g.cols) + " " + (c.t || "")}
      disabled={!c.on || off}
      class={"wk-cell " + cls}
      onClick={(e) => {
        if (!e.detail || !suppress.current) click();
        suppress.current = false;
      }}
    >
      {content}
    </button>
  );
  const n = v.round ?? 1;
  const render = () => {
    switch (id) {
      case "m-24":
        return (
          <>
            {v.workbench && (
              <MathTable
                hand={text}
                off={off}
                act={act}
                relay={v.workbench}
                round={n + 1}
              />
            )}
            {remain("buttons", "log")}
          </>
        );
      case "m-numbomb":
        return (
          <>
            <FuseNumbers {...props} key={v.charge?.attempts} />
            {remain("log")}
          </>
        );
      case "m-wavelength":
        return v.radio ? (
          <Radio v={v} off={off} act={act}>
            {input && input.cmd !== "guess" && remain("input")}
            {remain("log")}
          </Radio>
        ) : (
          remain("log")
        );
      case "m-hotpotato":
        return (
          <>
            <FuseRelay {...props} />
            {remain("input", "buttons", "log")}
          </>
        );
      case "m-spot":
        return (
          <WildCards
            safari={v.safari!}
            boards={boards}
            round={n}
            info={text}
            off={off}
            act={act}
          />
        );
      case "m-hanzi": {
        const ink = v.ink!;
        return (
          <div
            class="ink-scroll"
            data-print={ink.need}
            onPointerDown={(e) => {
              suppress.current = false;
              const t = (e.target as Element).closest(".wk-cell");
              if (e.isPrimary && t) {
                lens([...t.parentElement!.children].indexOf(t));
                t.setPointerCapture(e.pointerId);
                slide.current = {
                  start: 0,
                  x: e.clientX,
                  y: e.clientY,
                  moved: false,
                };
              }
            }}
            onPointerMove={(e) => {
              const g = slide.current;
              if (!g || !e.isPrimary) return;
              if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 12)
                g.moved = true;
              const t = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest(".ink-scroll .wk-cell");
              lens(t ? [...t.parentElement!.children].indexOf(t) : -1);
            }}
            onPointerUp={(e) => {
              if (!slide.current || !e.isPrimary) return;
              suppress.current = slide.current.moved;
              slide.current = null;
              lens(-1);
            }}
            onPointerCancel={() => {
              slide.current = null;
              lens(-1);
            }}
          >
            <div class="ink-hills" aria-hidden="true">
              <svg viewBox="0 0 320 85">
                <circle cx="227" cy="33" r="27" fill="#e87354" />
                <path
                  d="M0 73L58 26L74 40 100 18 138 53 172 37 210 60 273 21 320 56V85H0"
                  fill="#95b2a5"
                />
                <path
                  d="M0 67L37 42 78 72 132 45 161 63 210 76 257 52 320 21V85H0"
                  fill="#417571"
                />
                <path
                  d="M0 43Q45 34 69 71L116 80H0M156 85L226 69 245 70 281 46 320 50V85"
                  fill="#193f41"
                />
                <path
                  d="M180 18q8-1 11 5q2-6 10-9M155 26q6 1 8 5q1-6 6-7M9 20Q28 33 26 70M0 24Q10 39 18 40"
                  stroke="#243d35"
                  stroke-width="2"
                  fill="none"
                />
                {[14, 29, 44, 61, 22, 32, 46, 62].map((x, i) => (
                  <path
                    fill="#1e4d43"
                    d="M0 0Q13 -18 34 -9Q18 4 0 0"
                    transform={
                      "translate(" +
                      x +
                      " " +
                      ((i % 4) * 7 + 15) +
                      ") rotate(" +
                      i * 48 +
                      ")"
                    }
                  />
                ))}
              </svg>
              {magnify >= 0 && <b>{grid.cells[magnify]?.t}</b>}
            </div>
            <div class="ink-title">
              <span>第 {n} 轮</span>
              <b>{["", "独印", "双生", "三重影"][ink.need]}</b>
              <button
                aria-pressed={!!mode}
                onClick={() => setMode(mode ? 0 : 1)}
              >
                {mode ? "收起田字格" : "田字格"}
              </button>
            </div>
            <div class="ink-race">
              {[ink.found.length, ink.rival].map((count, j) => (
                <div>
                  {j ? "TA" : "我"}{" "}
                  {range(ink.need).map((i) => (
                    <i class={count > i ? "stamped" : ""}>印</i>
                  ))}
                </div>
              ))}
            </div>
            {board(grid, (c, i) =>
              cell(
                grid,
                c,
                i,
                c.t,
                (mode ? "guide " : "") +
                  (ink.found.includes(i)
                    ? "stamp"
                    : i === ink.miss
                      ? "miss"
                      : ""),
                () => tap(grid, i),
                coord(i, grid.cols) + " " + c.t,
              ),
            )}
            <small>按住放大 · 滑过查字，点一下盖印</small>
            {remain("text")}
          </div>
        );
      }
      case "m-bomb":
        return v.panel && <Switchboard key={v.panel.module} {...props} />;
      case "m-coins":
        return <Balance key={v.round} {...props} />;
      case "m-sweeper": {
        const flag = buttons?.items[0].t.startsWith("现在：插旗");
        const d = v.dive!;
        const count = grid.cells.filter((c) => c.k === "w").length;
        const preview = d.ping && chosen >= 0;
        const pingArea = (i: number) => {
          if (!preview) return d.area.includes(i);
          const dy = Math.abs(Math.floor(i / 8) - Math.floor(chosen / 8)),
            dx = Math.abs((i % 8) - (chosen % 8));
          return d.depth === 1
            ? dy === 0
            : d.depth === 2
              ? Math.max(dx, dy) <= 1
              : i === chosen;
        };
        return (
          <>
            <div class="depth-meter" data-sea={d.depth}>
              <svg viewBox="0 0 320 55" aria-hidden="true">
                <path
                  fill="#2e8cac"
                  d="M0 32Q49 7 108 32T210 27T320 28V55H0Z"
                />
                <path
                  fill="#0d4467"
                  d="M0 40Q49 14 110 40T216 36T320 44V55H0Z"
                />
                <g
                  transform={"translate(" + (10 + count * 4.4) + " 4)"}
                  stroke="#203450"
                  stroke-width="2.5"
                >
                  <path d="M25 20V5H37V9H31V20" fill="#ffd171" />
                  <path d="M16 24L2 16V41L16 33" fill="#e78c40" />
                  <rect
                    x="10"
                    y="15"
                    width="50"
                    height="27"
                    rx="14"
                    fill="#ffbb51"
                  />
                  <path d="M14 34H55" stroke="#e27636" />
                  {[25, 41].map((x) => (
                    <circle cx={x} cy="27" r="6" fill="#ccffff" />
                  ))}
                  {[0, 1, 2].map((i) => (
                    <circle
                      cx={64 + i * 8}
                      cy={19 - i * 6}
                      r={2 + i}
                      fill="none"
                      stroke="white"
                      stroke-width="1.5"
                    />
                  ))}
                </g>
              </svg>
              <strong>
                {["", "浅滩", "珊瑚礁", "海沟"][d.depth]}　{count} / 54
              </strong>
            </div>
            <div class="wk-caption">
              <span>
                旗 {grid.cells.filter((c) => c.t === "🚩").length} / 10
              </span>
              <b>
                {preview
                  ? "预览范围"
                  : d.area.length
                    ? "黄框内有 " + d.count + " 颗雷"
                    : d.rescue === 1
                      ? "气囊待命"
                      : count
                        ? "已下潜"
                        : "首挖安全"}
              </b>
              <span>声呐 ×{d.scans}</span>
            </div>
            {board(grid, (c, i) => (
              <button
                disabled={off || (!d.ping && !c.on)}
                aria-label={coord(i, 8) + " " + (c.t || "")}
                class={
                  "wk-cell " +
                  (c.k === "w" ? "open count" + c.t : c.t ? "flag" : "earth") +
                  (pingArea(i) ? " ping" : "")
                }
                onClick={() => (d.ping ? pick(i) : tap(grid, i))}
              >
                {c.t === "🚩" ? (
                  <svg viewBox="0 0 32 32">
                    <path
                      d="M9 29V4L27 12L9 17"
                      stroke="#603527"
                      fill="#e64a3a"
                      stroke-width="2"
                    />
                    <path stroke="#4b4133" stroke-width="3" d="M3 28H17" />
                  </svg>
                ) : c.k === "w" ? (
                  c.t
                ) : (
                  <svg viewBox="0 0 40 40" aria-hidden="true">
                    <g fill="none" stroke="#92fff1" opacity=".58">
                      <circle cx="20" cy="20" r={i % 3 === 0 ? 14 : 11} />
                      <path d="M20 3V11M20 29V37M3 20H11M29 20H37" />
                    </g>
                    <circle cx="20" cy="20" r="3" fill="#c7ffef" />
                  </svg>
                )}
              </button>
            ))}
            {d.ping && d.depth >= 2 && !d.rescue && (
              <button
                disabled={off}
                class="dive-guard"
                onClick={() => send("guard")}
              >
                用 1 次声呐给全队装防雷气囊
              </button>
            )}
            {!!d.rescue && (
              <strong>
                {d.rescue === 1
                  ? "气囊就绪 · 踩雷时自动标旗"
                  : "气囊已救援 · 注意红旗"}
              </strong>
            )}
            {d.ping ? (
              <div class="wk-row">
                <button onClick={() => pick(-1)}>取消</button>
                {confirm(
                  preview
                    ? "扫描" + ["", "整行", "邻域", "单格"][d.depth]
                    : "选一格来定位",
                  "ping",
                  { i: chosen },
                  preview,
                )}
              </div>
            ) : v.turn !== seat ? (
              <small>换手后可继续探测。每挖开 18 格增加一次声呐。</small>
            ) : (
              <div class="wk-tabs">
                {["挖开", "插旗 / 撤旗"].map((t, i) => (
                  <button
                    aria-pressed={!!i === flag}
                    disabled={off}
                    onClick={() => {
                      if (!!i !== flag) send("mode");
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            <small>
              {d.ping
                ? "扫描结果双方可见，声呐也会统计插旗处"
                : flag
                  ? "插旗不换手，再点一次取消"
                  : "数字周围旗数对上时可连开，标错会踩雷"}
            </small>
          </>
        );
      }
      case "m-lights": {
        const l = v.lantern!;
        const preview = grid.cells[chosen]?.on ? chosen : -1;
        const affected = (i: number) => {
          const x = Math.abs((i % 5) - (preview % 5)),
            y = Math.abs(Math.floor(i / 5) - Math.floor(preview / 5));
          return preview >= 0 && (l.mode ? x === y && x <= 1 : x + y <= 1);
        };
        const lit = grid.cells.filter((c) => c.t).length;
        const after = grid.cells.filter((c, i) => !!c.t !== affected(i)).length;
        return (
          <>
            <div class="wk-caption">
              <b>
                {["", "萤池", "莲庭", "月楼"][l.stage]} · {l.stage}/3
              </b>
              <span>{text}</span>
              <span>
                亮灯 {lit}
                {preview >= 0 ? " → " + after : ""}
              </span>
            </div>
            {board(grid, (c, i) =>
              cell(
                grid,
                c,
                i,
                <svg viewBox="0 0 54 54" aria-hidden="true">
                  <path
                    d="M46 44Q29 57 11 44T9 11Q26 -2 44 11Q55 20 50 35L29 30Z"
                    fill={c.hl ? "#186256" : "#254761"}
                    stroke={c.hl ? "#a2edbb" : "#597887"}
                    stroke-width="1.7"
                  />
                  {Array.from({ length: 7 }, (_, k) => (
                    <path
                      transform={"rotate(" + (k * 360) / 7 + " 27 27)"}
                      d="M27 28C18 21 22 13 27 6Q39 16 27 28"
                      fill="currentColor"
                      stroke="#4b364f"
                      stroke-width="1.1"
                    />
                  ))}
                  <circle
                    cx="27"
                    cy="27"
                    r="8"
                    fill={!!c.t !== affected(i) ? "#fff59c" : "#6e7895"}
                  />
                  {l.hint === i && (
                    <path
                      d="M20 26H34M27 19V33"
                      stroke="#1c5756"
                      stroke-width="4"
                    />
                  )}
                </svg>,
                (l.hint === i ? "guided " : "") +
                  (!!c.t !== affected(i) ? "lit " : "") +
                  (c.hl ? "mine " : "") +
                  (affected(i) ? "ghost " : "") +
                  (preview === i ? "focus" : ""),
                () => (preview === i ? tap(grid, i) : pick(i)),
                coord(i, 5) + (c.t ? " 亮" : " 灭"),
              ),
            )}
            {v.turn === seat ? (
              <div class="wk-row">
                {l.undo ? (
                  <button disabled={off} onClick={() => send("rewind")}>
                    撤回 TA 上一步
                  </button>
                ) : (
                  <button onClick={() => pick(-1)}>取消</button>
                )}
                {confirm(
                  preview >= 0 ? "确认按下 " + coord(preview, 5) : "点绿叶预览",
                  "press",
                  { i: preview },
                  preview >= 0,
                )}
              </div>
            ) : (
              <button
                class="wk-go"
                disabled={off || !l.invite}
                onClick={() => send("guide")}
              >
                {l.hint >= 0
                  ? "已给 TA 标出一盏灯"
                  : "引路 · 帮 TA 找一盏 ×" + (2 - l.spent)}
              </button>
            )}
          </>
        );
      }
      case "m-slider":
        return (
          <TravelSlider
            grid={grid}
            act={act}
            off={off}
            info={text}
            key={v.voyage!.stage}
            trip={v.voyage!}
            scene={v.scene ?? 0}
          />
        );
      case "m-nonogram":
        return v.weave && <Patchwork key={v.weave.round} {...props} />;
      case "m-pixeltrace":
        return <Loom {...props} />;
      case "m-pipes":
        return <PipeBoard grid={grid} v={v} seat={seat} act={act} off={off} />;
      case "m-blockduo": {
        const piece = boards[1],
          cargo = v.cargo!;
        const phase = cargo.round < 7 ? 0 : cargo.round < 15 ? 1 : 2;
        const bonus = [2, 4, 8][phase];
        const picked = chosen >= 0 && grid.cells[chosen]?.on;
        const cover =
          piece && picked
            ? piece.cells.flatMap((c, i) =>
                c.k
                  ? [chosen + Math.floor(i / piece.cols) * 8 + (i % piece.cols)]
                  : [],
              )
            : [];
        const full = (i: number) => !!grid.cells[i].k || cover.includes(i);
        const clear = (i: number) =>
          !!cover.length &&
          (range(8).every((j) => full((i % 8) + 8 * j)) ||
            range(8).every((j) => full(i - (i % 8) + j)));
        return (
          <>
            <div class="cargo-title">
              <b>
                {["星尘港", "双子星", "孤星带"][phase]} · 第 {cargo.round} 手
              </b>
              <span>每星 +{bonus} · 接力 +3 / +2</span>
            </div>
            <div
              class="cargo-field"
              data-space={phase}
              data-aim={!!piece}
              onPointerDown={(e) => {
                suppress.current = false;
                if (
                  piece &&
                  e.isPrimary &&
                  e.button === 0 &&
                  (e.target as Element).closest(".legal")
                ) {
                  slide.current = {
                    start: chosen,
                    x: e.clientX,
                    y: e.clientY,
                    moved: false,
                  };
                  (e.target as Element)
                    .closest(".legal")!
                    .setPointerCapture(e.pointerId);
                }
              }}
              onPointerMove={(e) => {
                const g = slide.current;
                if (!g || !e.isPrimary) return;
                if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 9)
                  g.moved = true;
                if (!g.moved) return;
                const t = document
                  .elementFromPoint(e.clientX, e.clientY)
                  ?.closest(".cargo-field .legal");
                pick(t ? [...t.parentElement!.children].indexOf(t) : -1);
              }}
              onPointerCancel={() => {
                if (slide.current) pick(slide.current.start);
                slide.current = null;
              }}
              onPointerUp={(e) => {
                if (e.isPrimary && slide.current) {
                  suppress.current = slide.current.moved;
                  slide.current = null;
                }
              }}
            >
              <svg class="star-port" viewBox="0 0 320 320" aria-hidden="true">
                <circle cx="266" cy="82" r="78" fill="#ec8aaa" />
                <path
                  d="M185 86Q270 26 332 38M195 121Q270 69 346 68"
                  stroke="#8d528a"
                  stroke-width="17"
                  fill="none"
                />
                <ellipse
                  cx="266"
                  cy="82"
                  rx="144"
                  ry="25"
                  transform="rotate(-28 266 82)"
                  stroke="#ffe9a3"
                  fill="none"
                  stroke-width="9"
                />
                <path
                  d="M0 275L54 229 128 306 164 274 279 310 320 244V320H0Z"
                  fill="#589bb3"
                />
                {range(87).map((i) => (
                  <circle
                    cx={(i * 61) % 319}
                    cy={(i * i * 17) % 320}
                    r={(i % 3) * 0.5 + 0.55}
                    fill="#fff"
                  />
                ))}
              </svg>
              {board(grid, (c, i) =>
                cell(
                  grid,
                  c,
                  i,
                  cargo.stars.includes(i) ? (
                    <svg class="cargo-star" viewBox="0 0 32 32">
                      <path
                        fill="#ffe479"
                        stroke="#ff8b40"
                        stroke-width="2"
                        d="M16 2L20 11L30 13L23 20L25 30L16 25L7 30L9 20L2 13L12 11Z"
                      />
                    </svg>
                  ) : null,
                  (c.k || "") +
                    (c.on ? " legal" : "") +
                    (cover.includes(i) ? " projected" : "") +
                    (clear(i) ? " burn" : ""),
                  () => (chosen === i ? tap(grid, i) : pick(i)),
                ),
              )}
            </div>
            <div class="cargo-offer">
              {v.blocks
                .find((b) => b.b === "choices")
                ?.items.map((it, j) => {
                  const shape = cargo.shapes[j];
                  return (
                    <div>
                      <button
                        disabled={off || !it.on}
                        aria-pressed={!!it.hl}
                        onClick={() => send("pick", { v: j })}
                      >
                        <svg viewBox="-1 -1 44 44">
                          {shape.map(([r, c]) => (
                            <rect
                              x={
                                c * 10 +
                                16 -
                                Math.max(...shape.map((p) => p[1])) * 5
                              }
                              y={
                                r * 10 +
                                16 -
                                Math.max(...shape.map((p) => p[0])) * 5
                              }
                              width="9"
                              height="9"
                              rx="2"
                              fill={it.hl ? "#ffdc71" : "#61d4cf"}
                              stroke="#18435e"
                            />
                          ))}
                        </svg>
                        {cargo.loan && j === 2 ? "接力 · " : ""}
                        {it.t}
                      </button>
                      {v.turn === seat && (
                        <button
                          aria-pressed={cargo.carry === j}
                          disabled={off || it.hl}
                          onClick={() => send("pass", { v: j })}
                        >
                          {cargo.carry === j ? "留给 TA ✓" : "传给 TA"}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
            {piece && (
              <div class="wk-row">
                {board(piece, (c) => (
                  <i class={c.k ? "filled" : ""} />
                ))}
                {v.turn === seat &&
                  confirm(
                    picked ? "确认放在 " + coord(chosen, 8) : "点亮点预览",
                    "place",
                    { i: chosen },
                    !!picked,
                  )}
              </div>
            )}
            {remain("log")}
          </>
        );
      }
      case "m-arrows":
        return <ArrowBoard grid={grid} v={v} seat={seat} act={act} off={off} />;
      default:
        return v.blocks.map(renderBlock);
    }
  };
  return <div class={"wk wk-" + id.slice(2)}>{render()}</div>;
}
type Tool = Pick<Props, "off" | "act">;
// In SVG a positive rotation lowers the right pan, which always holds 24.
export function balanceAngle(n: number, d: number) {
  return n === 24 * d ? 0 : n / d < 24 ? 9 : -9;
}
function MathTable({
  hand,
  off,
  act,
  relay,
  round,
}: Tool & {
  hand: string;
  relay: NonNullable<MiniView["workbench"]>;
  round: number;
}) {
  const numbers = hand.trim().split(/\s+/);
  const [parts, set] = useState<(number | string)[]>([]);
  const expr = parts
    .map((v) => (typeof v === "number" ? numbers[v] : v))
    .join("");
  const depth = parts.reduce<number>(
    (n, t) => n + Number(t === "(") - Number(t === ")"),
    0,
  );
  const end = parts.at(-1),
    value = typeof end === "number" || end === ")";
  const ready =
    value && depth === 0 && numbers.every((_, i) => parts.includes(i));
  const add = (x: number | string) => set([...parts, x]);
  let tilt = 0,
    total = "";
  if (value && !depth)
    try {
      const [a, b] = evaluate(expr).value;
      tilt = balanceAngle(a, b);
      total = b === 1 ? String(a) : a + "/" + b;
    } catch {
      total = "无法计算";
    }
  return (
    <div class="wk-calc" data-band={relay.band}>
      <header class="wk-caption">
        <b>
          第 {round}/5 题 · {["", "速算桌", "对子局", "分数局"][relay.band]}
        </b>
        <span>合算成功 {relay.last} 次</span>
      </header>
      <aside class="twenty-balance">
        <svg viewBox="0 -23 300 127" aria-hidden="true">
          <path
            d="M104 100H196L150 22Z"
            fill="#edab42"
            stroke="#723e25"
            stroke-width="4"
            stroke-linejoin="round"
          />
          <g transform={"rotate(" + tilt + " 150 41)"}>
            <path
              stroke="#ffd77b"
              stroke-width="7"
              d="M32 41H268"
              stroke-linecap="round"
            />
            <circle
              cx="150"
              cy="41"
              r="10"
              fill="#fff6bc"
              stroke="#a95a24"
              stroke-width="4"
            />
            {[total || "?", "24"].map((t, i) => (
              <g transform={"translate(" + (i ? 247 : 53) + " 41)"}>
                <path d="M-43 0H43L33 15H-33Z" fill="#ffc65d" />
                <rect
                  x="-43"
                  y="-40"
                  width="86"
                  height="40"
                  rx="13"
                  fill={i ? "#fc735b" : total === "24" ? "#66e590" : "#b8f2ed"}
                />
                <text
                  text-anchor="middle"
                  font-size={t.length > 5 ? 13 : 23}
                  y="-13"
                  font-weight="900"
                  fill="#162337"
                >
                  {t}
                </text>
              </g>
            ))}
          </g>
          <text
            x="150"
            y="91"
            fill="#412511"
            text-anchor="middle"
            font-size="18"
          >
            {parts.filter((x) => typeof x === "number").length}/4
          </text>
        </svg>
      </aside>
      <output>{expr || "选一张牌开始试算"}</output>
      <div>
        {numbers.map((num, i) => (
          <button
            disabled={off || value || parts.includes(i)}
            onClick={() => add(i)}
          >
            <span aria-hidden="true">{["♠", "♥", "♣", "♦"][i]}</span>
            {num}
          </button>
        ))}
      </div>
      <div>
        {["+", "-", "×", "÷", "(", ")"].map((k) => (
          <button
            disabled={
              off ||
              parts.length >= 24 ||
              (k === "(" ? value : !value || (k === ")" && !depth))
            }
            onClick={() => add(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <section class="math-pass">
        <button
          disabled={
            off ||
            !!relay.sent ||
            !value ||
            depth !== 0 ||
            parts.filter((x) => typeof x === "number").length !== 2 ||
            expr.length > 16
          }
          onClick={() => act("offer", { text: expr })}
        >
          {relay.sent ? "已传 " + relay.sent : "传出半式"}
        </button>
        {relay.given && (
          <button
            class="wk-go"
            disabled={off}
            onClick={() => {
              const used = new Set<number>();
              const chips = (relay.given.match(/\d+|[^\d]/g) ?? []).map((t) => {
                if (!/^\d+$/.test(t)) return t;
                const i = numbers.findIndex(
                  (num, j) => t === num && !used.has(j),
                );
                used.add(i);
                return i;
              });
              set(["(", ...chips, ")"]);
            }}
          >
            接 TA 的 {relay.given}
          </button>
        )}
      </section>
      <div>
        <button
          disabled={!parts.length}
          onClick={() => set(parts.slice(0, -1))}
        >
          退格
        </button>
        <button onClick={() => set([])}>清空</button>
        <button
          class="wk-go"
          disabled={!ready || off}
          onClick={() => act("answer", { text: expr })}
        >
          提交算式
        </button>
      </div>
    </div>
  );
}
