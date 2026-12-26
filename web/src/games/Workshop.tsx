import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Block, MiniView, Cell } from "../../../shared/mini/kit";
import "./workshop.css";
import "./fieldwork.css";
import "./depth.css";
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
  const [mode, setMode] = useState(0),
    [chosen, pick] = useState(-1),
    [notes, note] = useState<number[]>([]);
  const boards = v.blocks.filter((b): b is Grid => b.b === "grid"),
    grid = boards[0];
  const input = v.blocks.find((b) => b.b === "input"),
    text = v.blocks.find((b) => b.b === "text")?.text ?? "";
  const buttons = v.blocks.find((b) => b.b === "buttons");
  const pair = v.blocks.find((b) => b.b === "pair");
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
      onClick={click}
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
      case "m-numbomb": {
        const [low, high] = text.split("～").map(Number);
        if (!high) return <b>{text}</b>;
        return (
          <>
            <b class="wk-caption">
              第 {n} 局 · 还剩 {high - low + 1} 个数字
            </b>
            <Dial
              key={text}
              low={low}
              high={high}
              label="报数"
              off={off}
              act={act}
              command={input?.cmd}
            />
            {remain("log")}
          </>
        );
      }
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
            <div class={"wk-fuse " + (input ? "ticking" : "")}>
              <b>{input ? "接住！" : "传出去了"}</b>
              <span>💣</span>
              <small>说过的词不能重复</small>
            </div>
            {remain("input", "buttons", "log")}
          </>
        );
      case "m-spot":
        return (
          <WildCards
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
          <div class="ink-scroll" data-print={ink.need}>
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
            {remain("text")}
          </div>
        );
      }
      case "m-bomb": {
        if (seat === 1) {
          const books = v.blocks.filter(
            (b): b is Extract<Block, { b: "log" }> =>
              b.b === "log" && !!b.title,
          );
          const page = books[mode];
          return (
            <>
              <b>拆弹手册 · 让对方报根数</b>
              {toggle(books.map((_, i) => i + 3 + " 根"))}
              <div class="wk-manual">
                <strong>从上往下，按第一条符合的操作</strong>
                {page?.lines.map((line, i) => (
                  <button aria-pressed={chosen === i} onClick={() => pick(i)}>
                    <b>{i + 1}</b>
                    {line}
                  </button>
                ))}
              </div>
              {v.blocks.map((b, i) =>
                b.b === "log" && !b.title ? renderBlock(b, i) : null,
              )}
            </>
          );
        }
        return (
          <>
            <b>{grid.title}</b>
            <div class="wk-wires">
              {grid.cells.map((c, i) => (
                <button
                  key={i}
                  disabled={off || !c.on}
                  aria-pressed={chosen === i}
                  onClick={() => pick(i)}
                >
                  <span>{c.t}</span>
                  <i style={{ background: c.bg }} />
                  <b>{!c.on ? "断" : chosen === i ? "✂" : "○"}</b>
                </button>
              ))}
            </div>
            {confirm(
              chosen < 0
                ? "先选一根线，确认后再剪"
                : "剪断第 " + (chosen + 1) + " 根线",
              "cut",
              { i: chosen },
              !!grid.cells[chosen]?.on,
            )}
            {remain("log")}
          </>
        );
      }
      case "m-coins": {
        const count = (k: string) => grid.cells.filter((c) => c.k === k).length;
        const delta = count("a") - count("b");
        return (
          <>
            <div class="wk-scale">
              <div>{pair?.left}</div>
              <i
                style={{
                  transform: "rotate(" + -Math.sign(delta) * 9 + "deg)",
                }}
              >
                ━
              </i>
              <div>{pair?.right}</div>
            </div>
            {toggle(["放上天平", "挑出假币"])}
            {board(
              grid,
              (c, i) =>
                cell(
                  grid,
                  mode ? { ...c, on: 1 } : c,
                  i,
                  <>
                    {i + 1}
                    <small>
                      {c.k === "a" ? "左盘" : c.k === "b" ? "右盘" : "待选"}
                    </small>
                  </>,
                  (chosen === i ? "marked " : "") + (c.k || ""),
                  () => (mode ? pick(i) : tap(grid, i)),
                  "硬币 " + (i + 1),
                ),
              3,
            )}
            {mode ? (
              confirm(
                chosen < 0
                  ? "选出偏重的一枚"
                  : "确认是 " + (chosen + 1) + " 号",
                "guess",
                { v: chosen },
                chosen >= 0,
              )
            ) : (
              <>
                <small>点硬币轮换位置 · 两侧枚数必须相等</small>
                {remain("buttons")}
              </>
            )}
            {remain("log")}
          </>
        );
      }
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
            <div class="depth-meter">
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
                ) : (
                  c.t
                )}
              </button>
            ))}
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
                {["", "水巷", "竹庭", "月楼"][l.stage]} · {l.stage}/3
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
                    stroke="#f0c079"
                    stroke-width="2"
                    d="M27 0V12M27 39V51M24 45V51M30 45V51"
                  />
                  <rect
                    x="19"
                    y="9"
                    width="16"
                    height="34"
                    rx="3"
                    fill="#e5a04e"
                  />
                  <ellipse
                    cx="27"
                    cy="26"
                    rx="19"
                    ry="15"
                    fill="currentColor"
                  />
                  <ellipse
                    cx="27"
                    cy="26"
                    rx="10"
                    ry="15"
                    fill="none"
                    stroke="#5a2b3f"
                    stroke-opacity=".35"
                    stroke-width="2"
                  />
                  <path
                    d="M12 24Q13 17 21 16"
                    stroke="#fffbd0"
                    stroke-opacity=".72"
                    stroke-width="3"
                    stroke-linecap="round"
                    fill="none"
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
                <button onClick={() => pick(-1)}>取消</button>
                {confirm(
                  preview >= 0
                    ? "确认按下 " + coord(preview, 5)
                    : "点自己的灯预览",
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
      case "m-nonogram": {
        const list = grid.cells;
        const fits = (i: number) => {
          const line = range(5)
            .map((j) => (list[i + (j + 1) * (i < 6 ? 6 : 1)].k ? "1" : "0"))
            .join("");
          return (
            (line
              .match(/1+/g)
              ?.map((r) => r.length)
              .join(" ") || "0") === list[i].t
          );
        };
        return (
          <>
            {toggle(["涂色 / 擦除", "标记排除 ×"])}
            {board(grid, (c, i) =>
              i < 6 || i % 6 === 0 ? (
                <b class={i && fits(i) ? "fit" : ""}>{c.t}</b>
              ) : (
                cell(
                  grid,
                  c,
                  i,
                  c.k ? "" : notes.includes(i) ? "×" : "",
                  c.k ? "filled" : "",
                  () => {
                    note((a) =>
                      a.includes(i)
                        ? a.filter((k) => k !== i)
                        : mode && !c.k
                          ? a.concat(i)
                          : a,
                    );
                    if (!mode) tap(grid, i);
                  },
                )
              ),
            )}
            <small>绿底表示当前排列符合线索，叉号仅自己可见。</small>
          </>
        );
      }
      case "m-pixeltrace":
        return (
          <>
            <div class="wk-drawings">
              {boards.map((g) => (
                <div>
                  <b>{g.title}</b>
                  {board(g, (c, i) =>
                    cell(
                      g,
                      c,
                      i,
                      <small>{coord(i, 5)}</small>,
                      c.k ? "filled" : "",
                    ),
                  )}
                </div>
              ))}
            </div>
            <small>横向 A 到 E，纵向 1 到 5。用坐标告诉对方。</small>
            {seat === 0 && remain("buttons")}
          </>
        );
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
            <div class="cargo-field" data-space={phase}>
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
  return (
    <div class="wk-calc" data-band={relay.band}>
      <header class="wk-caption">
        <b>
          第 {round}/5 题 · {["", "速算桌", "对子局", "分数局"][relay.band]}
        </b>
        <span>合算成功 {relay.last} 次</span>
      </header>
      <output>{expr || "拼出 24"}</output>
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
          {relay.sent ? "已传 " + relay.sent : "用两张牌传半式"}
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
function Dial({
  low,
  high,
  command,
  label,
  off,
  act,
  target,
}: Tool & {
  low: number;
  high: number;
  command?: string;
  label: string;
  target?: number;
}) {
  const [val, set] = useState(target ?? Math.floor((low + high) / 2));
  const active = !!command && !off;
  return (
    <div class="wk-dial">
      <output>
        {target != null
          ? "目标 " + target
          : command
            ? val
            : low + " ～ " + high}
      </output>
      <input
        type="range"
        aria-label={label}
        min={low}
        max={high}
        value={val}
        disabled={!active}
        onInput={(e) => set(+e.currentTarget.value)}
      />
      <div>
        <span>{low}</span>
        <span>{high}</span>
      </div>
      {command && (
        <div class="wk-row">
          <button
            aria-label="减一"
            disabled={!active || val <= low}
            onClick={() => set(val - 1)}
          >
            −
          </button>
          <button
            class="wk-go"
            disabled={!active}
            onClick={() => act(command, { text: String(val) })}
          >
            {label} {val}
          </button>
          <button
            aria-label="加一"
            disabled={!active || val >= high}
            onClick={() => set(val + 1)}
          >
            ＋
          </button>
        </div>
      )}
    </div>
  );
}
