import { useRef, useState } from "preact/hooks";
import type { JSX } from "preact";
import type { Expedition } from "../../../shared/mini/expedition";
import type { Cell } from "../../../shared/mini/kit";
import type { Grid, Game } from "./StrategyTables";
import { Icon, Crown, Jewel, Vista, ranks, names } from "./ExpeditionArt";
import "./expedition.css";
import {
  Battlefield,
  Breeze,
  Crest,
  Isles,
  Circuit,
  LensTable,
} from "./FieldScapes";
import "./fieldscapes.css";
import { LagoonArt, Lantern, Pearl } from "./BoardLandscapes";
import { breaths } from "./board-sight";
import "./board-scenes.css";

type Props = Game & { grids: Grid[]; scene: Expedition };
type Event = JSX.TargetedPointerEvent<HTMLButtonElement>;
type Reading = { removed: number[]; gain: number; liberties: number };
const space = (i: number, w: number) =>
  String.fromCharCode(65 + (i % w)) + (1 + Math.floor(i / w));
const fieldName = (c: Cell, name: string) => {
  if (!c.k)
    return c.t === "🏠"
      ? "兽穴"
      : c.t === "🕳️"
        ? "陷阱"
        : c.dim
          ? "海面"
          : "空位";
  if (name === "darkchess")
    return c.k === "c" ? "暗子" : (c.k === "a" ? "红" : "黑") + c.t;
  if (name === "isolation") return c.k === "a" ? "企鹅" : "北极熊";
  if (name === "breakthrough") return c.k === "a" ? "兔队" : "熊队";
  return (
    (c.k === "a" ? "粉方" : "蓝方") +
    (name === "jungle" ? names[ranks.indexOf(c.t!)] : c.t ? "王" : "子")
  );
};
function line(cells: Cell[], at: number, owner: string) {
  return [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]
    .map(([dr, dc]) => {
      const run = [at];
      for (const sign of [-1, 1]) {
        let r = Math.floor(at / 11),
          c = at % 11;
        while (true) {
          r += sign * dr;
          c += sign * dc;
          if (
            r < 0 ||
            r > 10 ||
            c < 0 ||
            c > 10 ||
            cells[r * 11 + c].k !== owner
          )
            break;
          run.push(r * 11 + c);
        }
      }
      return run;
    })
    .sort((a, b) => b.length - a.length)[0];
}

export function ExpeditionBoards(props: Props) {
  const { id, scene, v } = props,
    name = id.slice(2);
  const rule = v.blocks.find((b) => b.b === "text");
  const stage = name === "darkchess" || name === "capturego";
  return (
    <div
      class={"ex-game ex-" + name}
      data-stage={scene.stage}
      data-expedition={name}
    >
      {stage ? (
        <div class="bl-marquee">
          <b>{scene.title}</b>
          <span>{scene.event}</span>
        </div>
      ) : (
        <>
          <div class="ex-head">
            <Vista name={name} />
            <div class="ex-state">
              <b>{scene.title}</b>
              <span aria-label={"阶段 " + (scene.stage + 1)}>
                {[0, 1, 2].map((n) => (
                  <i class={n <= scene.stage ? "done" : ""} />
                ))}
              </span>
            </div>
            <div>{scene.rule}</div>
          </div>
          <div class="ex-event" aria-live="polite">
            {scene.event}
          </div>
        </>
      )}
      {name === "quarto" ? (
        <Hall {...props} key={scene.hand} />
      ) : (
        <Arena {...props} name={name} key={stage?v.turn??"end":name} />
      )}
      <details>
        <summary>展开基本规则</summary>
        {stage && <p>{scene.rule}</p>}
        <p>{rule?.b === "text" ? rule.text : ""}</p>
      </details>
    </div>
  );
}

import "./table42.css";
import {NightView} from "./TableSkies";
function Arena({
  name,
  grids,
  scene,
  v,
  seat,
  off,
  act,
}: Props & { name: string }) {
  const { cols: w, cells, cmd } = grids[0],
    mine = seat ? "b" : "a",
    active = v.turn === seat;
  const [at, set] = useState(-1),
    [held, setHeld] = useState(-1),
    [hover, setHover] = useState(-1);
  const drag = useRef<{
    pointer: number;
    start: number;
    x: number;
    y: number;
    travel: boolean;
  } | null>(null);
  const skip = useRef(false);
  const tactical = v as typeof v & {
    maneuvers?: Record<number, number[]>;
    prism?: boolean;
    lampSwap?:boolean;
    pearlShell?:number[];
    anchors?: Record<number, [number, number]>;
  };
  const [charged, arm] = useState(false);
  const routes = scene.routes,
    from = held < 0 ? (scene.source ?? -1) : held,
    extras = tactical.maneuvers?.[from] ?? [],
    moves = [...(routes?.[from] ?? []), ...extras];
  const options = (i: number) => [
    ...(routes?.[i] ?? []),
    ...(tactical.maneuvers?.[i] ?? []),
  ];
  const mirrorAt=(i:number)=>!!tactical.lampSwap&&i>=0&&cells[i]?.k==="c"&&cells[i^7]?.k==="c";
  const shellAt=(i:number)=>tactical.pearlShell?.[seat]===-1&&scene.marks.includes(i);
  const send = (i: number, origin: number) => {
    const maneuver = tactical.maneuvers?.[origin]?.includes(i);
    const anchor = charged && !!tactical.anchors;
    const cross = charged && tactical.prism && scene.marks.includes(i);
    arm(false);
    void act(cmd, {
      i,
      ...(origin >= 0 ? { from: origin } : {}),
      ...(charged && mirrorAt(i)?{mirror:true}:{}),
      ...(charged && shellAt(i)?{shell:true}:{}),
      ...(maneuver ? { maneuver } : {}),
      ...(anchor ? { anchor } : {}),
      ...(cross ? { cross } : {}),
    });
  };
  const linking = charged&&mirrorAt(at)?[at,at^7]:scene.links?.[at] ?? [];
  const choose = (i: number) => {
    if (off || (!cells[i].on && !extras.includes(i))) return;
    if (i !== at && (dark || capture)) arm(false);
    if ((!routes || cells[i].k === "c") && i !== at) {
      set(i);
      return;
    }
    set(-1);
    send(i, extras.includes(i) ? from : -1);
  };
  const board = useRef<HTMLDivElement>(null);
  const locate = (e: Event) => {
    const el = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-index]");
    return el && board.current?.contains(el) ? Number(el.dataset.index) : -1;
  };
  const start = (e: Event, i: number) => {
    if (!e.isPrimary || e.button !== 0 || !routes?.[i]?.length || off) return;
    skip.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointer: e.pointerId,
      start: i,
      x: e.clientX,
      y: e.clientY,
      travel: false,
    };
  };
  const move = (e: Event) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    if (!d.travel && Math.hypot(d.x - e.clientX, d.y - e.clientY) < 7) return;
    d.travel = true;
    const rect = board.current!.getBoundingClientRect();
    board.current!.style.setProperty(
      "--finger-x",
      e.clientX - rect.left + "px",
    );
    board.current!.style.setProperty("--finger-y", e.clientY - rect.top + "px");
    const i = locate(e);
    setHeld(d.start);
    setHover(options(d.start).includes(i) ? i : -1);
  };
  const end = (e: Event, cancel = false) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    drag.current = null;
    setHeld(-1);
    setHover(-1);
    if (!d.travel || cancel) return;
    skip.current = true;
    window.setTimeout(() => (skip.current = false), 360);
    const i = locate(e);
    if (!off && options(d.start).includes(i)) {
      set(-1);
      send(i, d.start);
    }
  };
  const capture = name === "capturego",
    six = name === "connect6",
    ice = name === "isolation",
    dark = name === "darkchess";
  const forecast = v as typeof v & {
    reading?: Record<number, Reading>;
    floes?: Record<number, [number, number]>;
  };
  const verdict = forecast.reading?.[at],
    freedom =
      charged && tactical.anchors ? tactical.anchors[at] : forecast.floes?.[at];
  const row = six && at >= 0 ? line(cells, at, mine) : [],
    block = six && at >= 0 ? line(cells, at, seat ? "a" : "b").length - 1 : 0;
  const highlighted =
    verdict?.removed ??
    (six
      ? row
      : dark
        ? linking
        : name === "checkers"
          ? moves
              .filter((i) => Math.abs(i - from) >= 14)
              .map((i) => (i + from) / 2)
          : []);
  const air =
    capture && verdict ? breaths(cells, at, seat, verdict.removed, w) : null;
  const rival = dark
    ? (scene.covered ?? []).map((team) => team.reduce((a, b) => a + b, 0))
    : [];
  const captures = moves.filter((i) => cells[i].k);
  const label = at < 0 ? "" : space(at, w) + " · ";
  let note =
    from < 0
      ? "拖动亮边棋子，或点选后走子"
      : moves.length +
        " 个落点" +
        (captures.length ? "，可吃 " + captures.length + " 枚" : "");
  if (!active) note = "等待对方行动";
  else if (capture)
    note = verdict
      ? label +
        "吃 " +
        verdict.removed.length +
        " 子 / 得 " +
        verdict.gain +
        " 分 / 剩 " +
        verdict.liberties +
        " 气"
      : (seat ? "蓝方" : "粉方") + " · 点交叉口试算提子与气";
  else if (six)
    note =
      at < 0
        ? (seat ? "蓝方" : "粉方") + " · 选点后可微调"
        : label +
          row.length +
          " 连" +
          (block >= 3 ? " · 拦下 " + block + " 子" : "") +
          (scene.marks.includes(at) ? " · 牵制" : "");
  else if (ice)
    note = freedom
      ? label + "你还可走 " + freedom[0] + " 格，TA 有 " + freedom[1] + " 格"
      : (seat ? "北极熊" : "企鹅") + " · 选冰块看双方后路";
  else if (dark)
    note = linking.length
      ? "再点一次，点亮 " + linking.length + " 枚"
      : from < 0
        ? "试点一枚暗子，或拖动己方明子"
        : "可吃 " + captures.length + " 枚 · 点原处取消";
  else if (name === "checkers" && highlighted.length)
    note = "必跳吃 · 金圈是会被跳过的棋子";
  else if (
    name === "breakthrough" &&
    moves.some((i) => Math.abs(i - from) === 12)
  )
    note = "双箭头落点能直冲两格";
  else if (name === "breakthrough" && from < 0) {
    const front = (k: string) =>
      Math.min(
        ...cells.map((c, i) =>
          c.k !== k ? 6 : k === "a" ? Math.floor(i / 6) : 5 - Math.floor(i / 6),
        ),
      );
    note =
      (seat ? "熊队 ↓" : "兔队 ↑") +
      " · 距底线你 " +
      front(mine) +
      " 排，TA " +
      front(seat ? "a" : "b") +
      " 排";
  } else if (name === "jungle" && from < 0)
    note = (seat ? "蓝方 ↓" : "粉方 ↑") + " · 拖动动物，大吃小，鼠吃象";
  if (extras.length)
    note =
      name === "jungle"
        ? "青菱形 · 藤蔓斜荡到陆地，日落补充"
        : name === "checkers"
          ? "紫箭头 · 后撤一步，新增金冠时补充"
          : "青箭头 · 横向变道，开新风道时补充";
  const star = six && scene.marks.includes(at);
  const ghost = cells.flatMap((c, i) =>
    !c.k &&
    i !== at &&
    star &&
    (charged
      ? Math.abs((i % w) - (at % w)) ===
        Math.abs(Math.floor(i / w) - Math.floor(at / w))
      : i % w === at % w || Math.floor(i / w) === Math.floor(at / w))
      ? [i]
      : [],
  );
  const canTry = !routes || (dark && at >= 0);
  const adjust = (offset: number) => {
    if (at < 0) return -1;
    let i = at;
    do {
      const j = i + offset;
      if (
        !cells[j] ||
        (Math.abs(offset) === 1 && Math.floor(j / w) !== Math.floor(i / w))
      )
        return -1;
      i = j;
    } while (!cells[i].on);
    return i;
  };
  return (
    <>
      {(dark || capture) && <NightView theme={dark?"festival":"ocean"} stage={scene.stage} />}
      <div
        class="ex-board"
        ref={board}
        style={{ "--cols": w }}
        data-field={name}
      >
        {name === "jungle" && <Battlefield stage={scene.stage} />}
        {name === "breakthrough" && <Breeze stage={scene.stage} />}
        {ice && <Isles stage={scene.stage} />}
        {six && <Circuit stage={scene.stage} />}
        {capture && <LagoonArt />}
        {dark && (
          <svg
            class="bl-links"
            viewBox="0 0 8 4"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {linking
              .filter((i) => i !== at)
              .map((i) => (
                <line
                  x1={(at % 8) + 0.5}
                  y1={Math.floor(at / 8) + 0.5}
                  x2={(i % 8) + 0.5}
                  y2={Math.floor(i / 8) + 0.5}
                />
              ))}
          </svg>
        )}
        {cells.map((c, i) => {
          const marked = scene.marks.includes(i),
            extra = scene.secondary?.includes(i),
            last = scene.last?.includes(i),
            target = moves.includes(i);
          const place = i === at && (capture || six),
            k = place ? mine : c.k;
          const path = (ice && c.on) || target;
          const ground =
            name === "jungle"
              ? c.bg === "#bfe3f5"
                ? "water"
                : c.t === "🏠"
                  ? "den"
                  : c.t === "🕳️"
                    ? "trap"
                    : "grass"
              : name === "checkers"
                ? (Math.floor(i / w) + (i % w)) % 2
                  ? "black"
                  : "ivory"
                : ice
                  ? c.dim
                    ? "water"
                    : "floe"
                  : "";
          const edge =
            name === "breakthrough"
              ? i < w
                ? "north"
                : i >= 30
                  ? "south"
                  : ""
              : "";
          const norm = name === "jungle" && c.k ? ranks.indexOf(c.t!) + 1 : 0;
          const draggable = !!routes?.[i]?.length;
          const who = fieldName(c, name);
          return (
            <button
              key={i}
              class={[
                "ex-cell",
                extras.includes(i) ? "fs-skill" : "",
                ghost.includes(i) ? "fs-track" : "",
                charged && ice && c.k === mine ? "fs-anchor" : "",
                air?.joined.has(i) ? "bl-group" : "",
                dark && c.k === "c" ? "bl-secret" : "",
                ground,
                edge,
                marked ? "mark" : "",
                extra ? "ray" : "",
                last ? "trail" : "",
                draggable ? "drag" : "",
                target && c.k ? "attack" : "",
                highlighted.includes(i) ? "hot" : "",
                from === i ? "origin" : "",
                i === at || hover === i ? "picked" : "",
              ].join(" ")}
              aria-label={
                space(i, w) +
                " " +
                who +
                (marked ? " 特殊格" : "") +
                (air?.empty.has(i) ? " 气" : "") +
                (c.on ? " 可选" : "")
              }
              disabled={off || (!c.on && !extras.includes(i))}
              data-index={i}
              onPointerDown={(e) => {
                skip.current = false;
                start(e, i);
              }}
              onPointerMove={move}
              onPointerUp={(e) => end(e)}
              onPointerCancel={(e) => end(e, true)}
              onLostPointerCapture={(e) => end(e, true)}
              onClick={() => {
                if (!skip.current) choose(i);
              }}
            >
              {ground === "floe" && (
                <svg
                  class="ex-iceblock"
                  style={{
                    transform: "rotate(" + (((i * 17) % 19) - 9) + "deg)",
                  }}
                  viewBox="0 0 50 50"
                  aria-hidden="true"
                >
                  <path
                    d="M3 14L13 6L39 7L47 15V39L39 47H10L3 40Z"
                    fill="#67c6df"
                    stroke="#22799e"
                  />
                  <path
                    d="M3 11L13 3L39 4L47 12V32L39 40H10L3 33Z"
                    fill={marked ? "#ffe1ba" : "#e3fbff"}
                    stroke="#fff"
                    stroke-width="2"
                  />
                  {marked ? (
                    <path
                      d="M20 3L30 17L20 19L27 29L17 41M27 29L40 31"
                      fill="none"
                      stroke="#ad4929"
                      stroke-width="2.6"
                    />
                  ) : (
                    <path
                      d="M10 15L18 8M17 15L25 8"
                      stroke="#b3e0f6"
                      stroke-width="3"
                      stroke-linecap="round"
                    />
                  )}
                </svg>
              )}
              {ground === "den" && (
                <svg viewBox="0 0 40 40" class="ex-icon">
                  <path
                    d="M2 33L10 12L20 5L31 10L39 33Z"
                    fill="#9e6642"
                    stroke="#5e3821"
                    stroke-width="2"
                  />
                  <path d="M11 33V22Q20 6 29 22V33Z" fill="#492d27" />
                </svg>
              )}
              {ground === "trap" && <span class="ex-trap" />}
              {marked && name === "jungle" && (
                <span class="ex-altar">{extra ? 2 : "◆"}</span>
              )}
              {marked && name === "checkers" && (
                <span class="ex-crest">
                  <Crown />
                </span>
              )}
              {marked && name === "breakthrough" && (
                <svg viewBox="0 0 50 50" class="ex-boost" aria-hidden="true">
                  <path
                    d="M12 17L25 5L38 17M12 26L25 14L38 26M12 32L25 44L38 32"
                    fill="none"
                    stroke="#fff4a1"
                    stroke-width="4"
                    stroke-linejoin="round"
                  />
                </svg>
              )}
              {marked &&
                (capture || six) &&
                !k &&
                (capture ? <Pearl /> : <span class="ex-star">✦</span>)}
              {k && (
                <span
                  class={
                    "ex-piece " +
                    k +
                    (place ? " trial" : "") +
                    (last || (dark && marked) ? " just" : "")
                  }
                >
                  {dark && c.k === "c" ? (
                    <Lantern on={highlighted.includes(i)} />
                  ) : name === "checkers" ? (
                    <Crest blue={c.k === "b"} king={!!c.t} />
                  ) : (
                    <Icon name={name} cell={c} />
                  )}
                </span>
              )}
              {air?.empty.has(i) && <i class="bl-breath" aria-hidden="true" />}
              {(tactical.pearlShell?.includes(i) || (charged&&i===at&&shellAt(i)))&&<b class="t42-shell">盾</b>}
              {norm > 0 && <small class={"ex-rank " + c.k}>{norm}</small>}
              {extras.includes(i) ? (
                <b class="fs-special" data-special={name} aria-label="特殊走法">
                  {name === "jungle" ? "◆" : i % w < from % w ? "←" : "→"}
                </b>
              ) : (
                path &&
                !c.k && (
                  <span
                    class={
                      "ex-point" +
                      (name === "breakthrough" && Math.abs(i - from) === 12
                        ? seat
                          ? " dash down"
                          : " dash"
                        : "")
                    }
                  />
                )
              )}
            </button>
          );
        })}
        {held >= 0 && (
          <div aria-hidden="true" class="ex-finger">
            <span class={"ex-piece " + cells[held].k}>
              <Icon name={name} cell={cells[held]} />
            </span>
          </div>
        )}
      </div>
      <div class="ex-note" aria-live="polite">
        {note}
        {capture && (
          <div class="bl-guide">
            {verdict
              ? "青色气泡是这块棋剩下的气"
              : "围住贝壳上的子得 2 分，先得 3 分获胜"}
          </div>
        )}
      </div>
      {active && (dark || capture) && <div class="fs-choices">
        <span>{dark?(!tactical.lampSwap?"镜灯不可用":"改翻同排镜像暗子"):tactical.pearlShell?.[seat]===-1?"金珠加盾，被吃只丢 1 分":"贝盾已用"}</span>
        <button class="t42-mirror" aria-pressed={charged} disabled={off||!(dark?mirrorAt(at):shellAt(at))} onClick={()=>arm(!charged)}>{charged?"取消":dark?"镜像双灯":"保护金珠"}</button>
      </div>}
      {active && (ice || six) && (
        <div class="fs-choices">
          {ice ? (
            <>
              <span>保住起跳冰块 · 加速时补充</span>
              <button
                disabled={off || !tactical.anchors}
                aria-pressed={charged}
                onClick={() => arm(!charged)}
              >
                {!tactical.anchors
                  ? "冰锚已用"
                  : charged
                    ? "收起冰锚"
                    : "抛下冰锚"}
              </button>
            </>
          ) : (
            <>
              <span>
                {star
                  ? "亮线限制 TA 首子 · " + ghost.length + " 格"
                  : "抢星可改斜线 · 增星时补充"}
              </span>
              <button
                disabled={off || !star || !tactical.prism}
                aria-pressed={charged && star}
                onClick={() => arm(!charged)}
              >
                {!tactical.prism
                  ? "折光已用"
                  : charged && star
                    ? "改回十字"
                    : "斜线折光"}
              </button>
            </>
          )}
        </div>
      )}
      {active && canTry && (
        <div class="ex-tools">
          {six || capture ? (
            [-1, -w, w, 1].map((d, j) => (
              <button
                aria-label={["向左", "向上", "向下", "向右"][j] + "微调"}
                disabled={off || adjust(d) < 0}
                onClick={() => {arm(false);set(adjust(d))}}
              >
                {["←", "↑", "↓", "→"][j]}
              </button>
            ))
          ) : (
            <button disabled={off || at < 0} onClick={() => {arm(false);set(-1)}}>
              取消
            </button>
          )}
          <button
            class="ex-confirm"
            disabled={off || at < 0}
            onClick={() => choose(at)}
          >
            {ice ? "跳过去" : dark ? "确认翻开" : "确认落子"}
          </button>
        </div>
      )}
      {dark && scene.covered && (
        <div class="ex-lamps">
          <b class="bl-duel">
            <span>暗红 {rival[0]}</span>
            <span>
              {scene.stage === 0
                ? "翻满四枚开启连灯"
                : scene.stage === 1
                  ? "对称连灯"
                  : rival[0] + rival[1]
                    ? "四面连灯"
                    : "明棋决战"}
            </span>
            <span>暗黑 {rival[1]}</span>
          </b>
          <div class="bl-balance" aria-hidden="true">
            <i
              style={{
                width:
                  (100 * rival[0]) / Math.max(1, rival[0] + rival[1]) + "%",
              }}
            />
          </div>
          {scene.covered.map((pieces, c) => (
            <div class={c ? "black" : "red"}>
              {pieces.map((count, i) => (
                <span class={count === 0 ? "spent" : ""}>
                  {(c ? "将士象车马砲卒" : "帅仕相俥傌炮兵")[i]}
                  <small>{count}</small>
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
const jewelName = (n: number) =>
  (n & 1 ? "蓝" : "粉") +
  (n & 2 ? "方" : "圆") +
  (n & 4 ? "空心" : "实心") +
  (n & 8 ? "有星" : "无星");
function jewelNumber(c: Cell) {
  if (!c.t) return -1;
  return (
    (c.k === "b" ? 1 : 0) +
    (/[□■]/.test(c.t) ? 2 : 0) +
    (/[□○]/.test(c.t) ? 4 : 0) +
    (c.t.includes("⭐") ? 8 : 0)
  );
}
// Public board only. Preview the lines completed by the proposed gift;
// a seal removes that reply for this turn.
function winningGifts(cells: Cell[], n: number, locked: number[]) {
  if (n < 0) return [];
  const board = cells.map(jewelNumber);
  return board.flatMap((v, i) => {
    if (v >= 0 || locked.includes(i)) return [];
    const row = i - (i % 4),
      col = i % 4;
    const lines = [
      [row, row + 1, row + 2, row + 3],
      [col, col + 4, col + 8, col + 12],
      [0, 5, 10, 15],
      [3, 6, 9, 12],
    ];
    return lines.some(
      (line) =>
        line.includes(i) &&
        line.every((j) => j === i || board[j] >= 0) &&
        line.reduce(
          (different, j) => different | (j === i ? 0 : board[j] ^ n),
          0,
        ) !== 15,
    )
      ? [i]
      : [];
  });
}
function Hall({ scene, grids, v, act, seat, off }: Props) {
  const [at, set] = useState(-1),
    [seal, lock] = useState(-1);
  const hand = scene.hand!,
    giving = hand < 0,
    active = v.turn === seat;
  const { seals } = scene;
  const locked = seals?.[seal] ?? scene.marks;
  const [cut, carve] = useState(-1);
  const choices = (v as typeof v & { cuts?: number[] }).cuts ?? [];
  const selected = giving ? at : cut >= 0 ? cut : hand;
  const wins = winningGifts(grids[0].cells, selected, locked);
  const choose = (i: number) => {
    if (!active || off) return;
    if (i !== at) {
      set(i);
      return;
    }
    set(-1);
    void act(giving ? "give" : "place", {
      i,
      ...(giving && seal >= 0 ? { seal } : {}),
      ...(!giving && cut >= 0 ? { cut } : {}),
    });
  };
  return (
    <>
      <div class="ex-board ex-bench" style={{ "--cols": 4 }}>
        <LensTable />
        {grids[0].cells.map((c, i) => {
          const n = jewelNumber(c),
            trial = !giving && at === i,
            blocked = locked.includes(i);
          return (
            <button
              class={
                "ex-cell " +
                (trial ? "picked " : "") +
                (scene.last?.includes(i) ? "trail " : "") +
                (wins.includes(i) ? "hot " : "") +
                (blocked ? "sealed" : "")
              }
              disabled={off || !active || (!c.on && !seals?.[i])}
              onClick={() =>
                giving ? lock(locked.includes(i) ? -1 : i) : choose(i)
              }
              aria-label={
                space(i, 4) +
                (n < 0
                  ? blocked
                    ? "已封印"
                    : giving && seals?.[i]
                      ? "封印此处"
                      : "空格"
                  : jewelName(n))
              }
              data-index={i}
            >
              {n >= 0 ? (
                <Jewel n={n} />
              ) : trial ? (
                <Jewel n={selected} />
              ) : blocked ? (
                <svg class="ex-lock" viewBox="0 0 32 32">
                  <path
                    d="M8 15V10A8 8 0 0 1 24 10V15"
                    stroke="#ffdd86"
                    stroke-width="3"
                    fill="none"
                  />
                  <rect
                    x="4"
                    y="13"
                    width="24"
                    height="16"
                    rx="4"
                    fill="#ffdd86"
                  />
                  <path d="M16 18V23" stroke="#8b4e40" stroke-width="3" />
                </svg>
              ) : null}
            </button>
          );
        })}
      </div>
      <div class="ex-hand">
        {selected >= 0 && <Jewel n={selected} />}
        <span>
          {selected < 0
            ? active
              ? "从下方挑一颗送给 TA"
              : "等待 TA 送子"
            : jewelName(selected) +
              (giving
                ? seal >= 0
                  ? " · 封 " + locked.length + " 格"
                  : ""
                : at >= 0
                  ? " · " + space(at, 4)
                  : "")}
        </span>
      </div>
      {active && !giving && choices.length > 0 && (
        <div class="fs-cuts">
          <b>
            改一项
            <br />
            每局一次
          </b>
          {[hand, ...choices].map((n) => (
            <button
              disabled={off}
              data-cut={n}
              aria-pressed={selected === n}
              onClick={() => carve(n === hand ? -1 : n)}
            >
              <Jewel n={n} />
              <small>
                {
                  { 0: "保留", 1: "颜色", 2: "形状", 4: "空实", 8: "星纹" }[
                    n ^ hand
                  ]
                }
              </small>
            </button>
          ))}
        </div>
      )}
      {wins.length > 0 && (
        <div class="ex-note" aria-live="polite">
          金圈是{(giving ? active : !active) ? "对方" : "你"}能一手获胜的位置
        </div>
      )}
      {giving && (
        <div class="ex-board ex-bank" style={{ "--cols": 8 }}>
          {grids[1].cells.map((c, i) => (
            <button
              class={
                "ex-cell " +
                (at === i ? "picked" : "") +
                (active &&
                !c.dim &&
                winningGifts(grids[0].cells, i, locked).length
                  ? " fs-losing"
                  : "")
              }
              aria-label={c.dim ? "已送出" : jewelName(i)}
              data-gift={i}
              disabled={!c.on || off}
              onClick={() => choose(i)}
            >
              {!c.dim && <Jewel n={i} />}
            </button>
          ))}
        </div>
      )}
      {active &&
        giving &&
        grids[1].cells.some(
          (c, i) =>
            !c.dim && winningGifts(grids[0].cells, i, locked).length > 0,
        ) && <div class="fs-warn">红底宝石会让 TA 直接成线</div>}
      {active && (
        <div class="ex-tools">
          <button
            disabled={off || (at < 0 && seal < 0)}
            onClick={() => {
              set(-1);
              lock(-1);
              carve(-1);
            }}
          >
            重新选
          </button>
          <button
            class="ex-confirm"
            disabled={off || at < 0}
            onClick={() => choose(at)}
          >
            {giving ? (seal >= 0 ? "封印并交给 TA" : "给 TA") : "确认放置"}
          </button>
        </div>
      )}
    </>
  );
}
