import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { Game, Grid } from "./StrategyTables";
import type { MiniView, Cell } from "../../../shared/mini/kit";
import { Cat, Crop, Koi, Photo, Postmark, Spirit } from "./RouteArt";
import "./route.css";
import {
  AlbumCover,
  Brook,
  Constellation,
  Fields,
  Midnight,
} from "./TableVistas";
import "./vistas.css";
import { CityWalls, Lotus } from "./BoardLandscapes";
import { replies } from "./board-sight";
import "./board-scenes.css";

type Table = Game & { grid: Grid };
type Trial = {
  path: number[];
  counts: number[];
  gain: number;
  again: boolean;
  final: boolean;
};
type Details = {
  regions: number[];
  orbit: {
    last: number;
    reflected: boolean;
    forced: number;
    mirrors: boolean[];
    pivots?: boolean[];
    rotated?: boolean;
  };
  lagoon: {
    shield: number;
    charge: boolean[];
    last: number;
    change: number[];
    pass: string;
  };
  flips: number[][];
  orchard: {
    bonus: number[];
    chain: number;
    bends?: boolean[];
    elbow?: number;
  };
  memory: {
    combo: number;
    swaps?: boolean[];
    swapped?: number[];
    turns: number;
    lens: boolean[];
    glimpse: null | { i: number; value: string };
  };
  grove: {
    forward: (Trial | null)[];
    back: (Trial | null)[];
    winds: boolean[];
    roots?: boolean[];
    retain?: (Trial | null)[];
    path: number[];
    home: number;
    note: string;
  };
  keep: {
    hand: number[];
    bridge: boolean[];
    quiet: number;
    last: number;
    crossed: boolean;
    taking: boolean;
    diagonals: number[][];
    paths: number[][];
    fly: boolean;
    jump: number[];
  };
  yard: {
    fish: number[];
    distracted: boolean;
    cat: number;
    last: number[];
    trail: number[];
    pos: number;
    moves: number[];
    leaps: number;
    pairs: number;
    route: number[];
  };
  sands: {
    queue: number[][];
    sand: boolean[];
    moves: number;
    last: number;
    gone: number;
    saved: boolean;
  };
};
const details = (v: MiniView) => v as MiniView & Details;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const side = (seat: number) => (seat ? "b" : "a");
const key = (i: number, w: number) =>
  String.fromCharCode(65 + (i % w)) + (Math.floor(i / w) + 1);
const sum = (v: MiniView) => (v.score ? v.score[0] + v.score[1] : 0);
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const desc = (c: Cell) =>
  c.k === "a" ? "红方" : c.k === "b" ? "蓝方" : "空位";
function Track({
  title,
  value,
  total,
  children,
}: {
  title: string;
  value: number;
  total: number;
  children: ComponentChildren;
}) {
  return (
    <div class="rt-track">
      <b>{title}</b>
      <span>{children}</span>
      <div>
        <i style={{ width: (100 * value) / total + "%" }} />
      </div>
    </div>
  );
}
function Dock({
  tip,
  p,
  submit,
  children,
  label,
}: {
  tip: string;
  p: Table;
  submit?: () => void;
  children?: ComponentChildren;
  label?: string;
}) {
  return (
    <div class="rt-dock">
      <div role="status">{tip}</div>
      {p.v.turn === p.seat && (label || children) && (
        <section>
          {children}
          {label && (
            <button
              class="rt-commit"
              disabled={p.off || !submit}
              onClick={submit}
            >
              {label}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
function usePick({ grid, off, act }: Table) {
  const [at, set] = useState(-1);
  const [special, toggle] = useState(false);
  const commit = (extra = {}) => {
    if (at < 0 || off || !grid.cells[at]?.on) return;
    set(-1);
    toggle(false);
    void act(grid.cmd, { i: at, ...extra });
  };
  const aim = (i: number, extra = {}) => (at === i ? commit(extra) : set(i));
  return { at, set, special, toggle, commit, aim };
}
function Skill({
  children,
  ready,
  active,
  toggle,
}: {
  children: ComponentChildren;
  ready: boolean;
  active: boolean;
  toggle: (v: boolean) => void;
}) {
  return (
    <button
      class="rt-skill"
      disabled={!ready}
      aria-pressed={active}
      onClick={() => toggle(!active)}
    >
      {children}
    </button>
  );
}

const globalCell = (b: number, j: number) =>
  Math.floor(b / 3) * 27 + (b % 3) * 3 + Math.floor(j / 3) * 9 + (j % 3);
const localCell = (i: number) => (Math.floor(i / 9) % 3) * 3 + (i % 3);
function Orbit(p: Table) {
  const {
      v,
      seat,
      off,
      grid: { cells },
    } = p,
    mine = v.turn === seat;
  const { orbit: o, regions } = details(v),
    closed = regions.filter((x) => x !== -1).length;
  const { at, special, toggle, aim, commit } = usePick(p);
  const pos = localCell(at),
    charged = o.mirrors[seat];
  const canReflect =
    charged && (at === -1 || (pos !== 4 && regions[8 - pos] < 0));
  const [rotate, spin] = useState(false);
  const clockwise = (pos % 3) * 3 + 2 - Math.floor(pos / 3);
  const pivot =
    o.pivots?.[seat] && (at < 0 || (pos !== 4 && regions[clockwise] === -1));
  const twist = !!pivot && rotate;
  const reflect = special && canReflect;
  const dest = twist ? clockwise : reflect ? 8 - pos : pos;
  const danger = (b: number, j: number) =>
    at >= 0 &&
    (free || dest === b) &&
    at !== globalCell(b, j) &&
    !cells[globalCell(b, j)].k &&
    lines.some(
      (l) =>
        l.includes(j) &&
        l.every((e) => e === j || cells[globalCell(b, e)].k === side(1 - seat)),
    );

  const home = at < 0 ? -1 : Math.floor(at / 27) * 3 + Math.floor((at % 9) / 3);
  const won =
    home >= 0 &&
    lines.some((l) =>
      l.every((c) => pos === c || cells[globalCell(home, c)].k === side(seat)),
    );
  const free =
    at >= 0 &&
    (regions[dest] >= 0 ||
      (dest === home &&
        (won ||
          range(9).every((j) => pos === j || cells[globalCell(home, j)].k))));
  return (
    <>
      <Track
        title={closed < 3 ? "星际启程" : closed < 6 ? "星轨交汇" : "终局争夺"}
        value={closed}
        total={9}
      >
        占领 {closed} / 9 ·{" "}
        {o.forced < 0 ? "自由落点" : "第 " + (o.forced + 1) + " 宫"}
        <i class={"rt-planet " + side(seat)} />
      </Track>
      <div class="tv-panel">
        <Midnight space />
        <div class="rt-orbits">
          {regions.map((owner, b) => (
            <div
              class={[
                "rt-zone",
                o.forced === b ? "now" : "",
                at >= 0 && !free && dest === b ? "future" : "",
                owner >= 0 ? "won " + side(owner) : "",
              ].join(" ")}
            >
              {range(9).map((j) => {
                const i = globalCell(b, j),
                  c = cells[i];
                const k = at === i ? side(seat) : c.k;
                return (
                  <button
                    class={[
                      "rt-slot",
                      k,
                      at === i ? "trial" : "",
                      o.last === i ? "latest" : "",
                      danger(b, j) ? "tv-threat" : "",
                    ].join(" ")}
                    disabled={off || !c.on}
                    data-i={i}
                    aria-label={`第${b + 1}宫第${j + 1}位，${desc(c)}`}
                    onClick={() => aim(i, { reflect, rotate: twist })}
                  >
                    {k ? (
                      <i class={"rt-planet " + k} />
                    ) : j === 4 ? (
                      <em>{b + 1}</em>
                    ) : (
                      <i />
                    )}
                  </button>
                );
              })}
              {owner >= 0 && (
                <strong>
                  {owner === 2 ? (
                    "和"
                  ) : (
                    <i class={"rt-planet " + side(owner)} />
                  )}
                </strong>
              )}
            </div>
          ))}
          {at >= 0 && !free && <Constellation from={home} to={dest} />}
        </div>
      </div>
      <Dock
        p={p}
        tip={
          at >= 0
            ? (won ? "收下此宫 · " : "") +
              (free
                ? "TA 可自由落子"
                : (twist ? "折跃" : reflect ? "镜像转向" : "下一步") +
                  " → TA 去第 " +
                  (dest + 1) +
                  " 宫")
            : !mine
              ? "等待 TA 选定你的下一宫"
              : o.rotated
                ? "TA 折跃转向，亮框内落子"
                : o.reflected
                  ? "TA 使用了镜像，亮框内落子"
                  : "点位置预演下一宫，再点同格落子"
        }
        label="落子"
        submit={at >= 0 ? () => commit({ reflect, rotate: twist }) : undefined}
      >
        <Skill
          active={reflect}
          ready={canReflect}
          toggle={(x) => {
            spin(false);
            toggle(x);
          }}
        >
          {!charged ? "镜像已用" : reflect ? "取消镜像" : "镜像转向"}
        </Skill>
        {o.pivots?.[seat] && (
          <Skill
            active={twist}
            ready={!!pivot}
            toggle={(x) => {
              toggle(false);
              spin(x);
            }}
          >
            折跃 90°
          </Skill>
        )}
      </Dock>
      <p>
        小宫三连占领，三宫连线胜。金线指向 TA 下宫，红圈可被 TA
        拿下。镜像送往对面宫，封满 3、6 宫补充。落满 9 子各得一次顺时针折跃。
      </p>
    </>
  );
}
import {NightView} from "./TableSkies";
import "./table42.css";
function Lagoon(p: Table) {
  const {
    seat,
    v,
    grid: { cells },
    off,
  } = p;
  const { flips, lagoon: l } = details(v),
    n = sum(v);
  const { special, toggle, at, commit, aim, set:clear } = usePick(p),
    turn = v.turn === seat;
  const preview = flips[at] || [],
    mode = { shield: special };
  const counter = replies(cells, at, preview, seat, special);
  const [answer,predict]=useState(-1);
  const response=counter.moves.includes(answer)?answer:-1;
  const risk:number[]=[];
  if(response>=0){
    const placed = cells.map((c,i)=>i===at||preview.includes(i)?side(seat):c.k);
    for(const step of [-9,-8,-7,-1,1,7,8,9]){
      let i=response;
      const row:number[]=[];
      while(true){
        const j=i+step;
        if(!placed[j]||Math.abs(i%8-j%8)>1||(special&&!counter.refunded&&j===at))break;
        if(placed[j]!==side(seat)){risk.push(...row);break}
        row.push(j);i=j;
      }
    }
  }
  const projected = [0, 1].map(
    (who) =>
      (v.score?.[who] ?? 0) +
      (at < 0 ? 0 : who === seat ? 1 + preview.length : -preview.length),
  );
  return (
    <>
      <div class="bl-tide">
        <b>黑 {projected[0]}</b>
        <span>
          {at < 0
            ? "你执" +
              (seat ? "白" : "黑") +
              " · " +
              (n < 24 ? "浅池" : n < 46 ? "两岸" : "深池")
            : counter.refunded
              ? "护盾返还"
              : counter.moves.length
                ? "TA 可回 " + counter.moves.length + " 处"
                : "TA 无法回击"}
        </span>
        <b>白 {projected[1]}</b>
        <i>
          <u
            style={{
              width: (100 * projected[0]) / (projected[0] + projected[1]) + "%",
            }}
          />
        </i>
      </div>
      <NightView theme="pond" stage={n<24?0:n<46?1:2}/>
      <div class="rt-pond">
        <div class="rt-ripples">
          <Koi red />
          <Koi />
        </div>
        {cells.map((c, i) => {
          const k = i===response||risk.includes(i)?side(1-seat):at === i || preview.includes(i) ? side(seat) : c.k;
          return (
            <button
              data-i={i}
              disabled={off || (!c.on && !counter.moves.includes(i))}
              aria-label={
                key(i, 8) +
                (counter.moves.includes(i) ? "对手可能回手 " : "") +
                (c.on
                  ? `可翻 ${c.t} 子`
                  : c.k === "a"
                    ? "黑"
                    : c.k
                      ? "白"
                      : "空位")
              }
              onClick={() => {
                if(counter.moves.includes(i)){predict(response===i?-1:i);return}
                predict(-1);aim(i, mode);
              }}
              class={[
                "rt-water",
                risk.includes(i)||i===response?"t42-counter":"",
                at === i ? "trial" : "",
                l.last === i ? "latest" : "",
                preview.includes(i) ? "turning" : "",
                counter.moves.includes(i) ? "bl-reply" : "",
              ].join(" ")}
            >
              {!k && [0, 7, 56, 63].includes(i) && <Lotus />}
              {k ? (
                <i
                  key={k}
                  class={[
                    "rt-stone",
                    k,
                    l.change.includes(i) ? "change" : "",
                  ].join(" ")}
                />
              ) : c.on ? (
                <b class={at >= 0 ? "bl-second" : ""}>{c.t}</b>
              ) : null}
              {i!==response && counter.moves.includes(i) && <em aria-label="对手可能落点" />}
              {((at < 0 && l.shield === i) ||
                (at === i &&
                  special &&
                  !counter.refunded &&
                  counter.moves.length > 0)) && <strong>盾</strong>}
            </button>
          );
        })}
      </div>
      <Dock
        p={p}
        tip={
          at >= 0
            ? response>=0?"模拟 TA 在 "+key(response,8)+" 翻 "+risk.length+" 子 · 再点收起": (counter.moves.length ? "点粉圈试走 TA · " : "") +
              key(at, 8) +
              " 翻转 " +
              preview.length +
              " 子" +
              (special && !counter.refunded && counter.moves.length
                ? " · 护住新子"
                : "")
            : l.pass ||
              (turn
                ? l.shield >= 0
                  ? "避开金盾，数字为可翻子数"
                  : "点数字预览翻子，莲花角位最稳"
                : "等待 TA 落子")
        }
        label="落子"
        submit={at >= 0 ? () => {predict(-1);commit(mode)} : undefined}
      >
        <Skill active={special} toggle={(x)=>{predict(-1);toggle(x)}} ready={l.charge[seat]}>
          {!l.charge[seat] ? "护盾已用" : special ? "取消保护" : "贝壳护盾"}
        </Skill>
      </Dock>
      <p>
        {at>=0 && <button class="t42-reset" disabled={off} onClick={()=>{predict(-1);clear(-1)}}>重新选点</button>}
        护盾挡住下一手穿过新子的夹击。全盘 24、46
        子时补盾，双方都无处可下时比子数。
      </p>
    </>
  );
}
const field = (i: number) => Math.floor(i / 9) % 2 === 1 && i % 2 === 0;
function Orchard(p: Table) {
  const {
      v,
      grid: { cells },
      off,
      seat,
    } = p,
    { orchard: o } = details(v);
  const { at, aim, commit, set, special, toggle } = usePick(p),
    n = cells.filter((c, i) => field(i) && c.k).length;
  const edge = (i: number) => [i - 9, i + 9, i - 1, i + 1];
  const [bend, corner] = useState(-1);
  const next = (i: number) =>
    at >= 0 &&
    Math.abs((i % 9) - (at % 9)) === 1 &&
    Math.abs(Math.floor(i / 9) - Math.floor(at / 9)) === 1;
  const near = range(81).filter(
    (i) => field(i) && edge(i).some((j) => j === at || j === bend),
  );
  const walls = (i: number) =>
    edge(i).filter((j) => j === at || j === bend).length;
  const draw = (i: number) => {
    if (!special) return aim(i);
    if (i === at) {
      set(-1);
      corner(-1);
    } else if (next(i)) corner(i);
    else {
      set(i);
      corner(-1);
    }
  };
  const sides = (i: number) => edge(i).filter((j) => cells[j].k).length;
  const points = (i: number) => o.bonus[i] + 1;
  const count = (n: number) =>
    near.reduce(
      (t, i) => t + (sides(i) + walls(i) - 1 === n ? points(i) : 0),
      0,
    );
  const gain = count(3),
    risk = count(2);
  return (
    <>
      <Track
        title={n < 5 ? "春日菜园" : n < 11 ? "夏日果园" : "秋收玉米"}
        value={n}
        total={16}
      >
        收田 {n} / 16 · {o.chain ? "连收 " + o.chain + " 块" : "围完再画"}
      </Track>
      <div class={"tv-panel tv-field season" + (n < 5 ? 0 : n < 11 ? 1 : 2)}>
        <Fields stage={n < 5 ? 0 : n < 11 ? 1 : 2} />
        <div class="rt-garden">
          {cells.map((c, i) => {
            if (c.s === "dot") return <i class="rt-post" />;
            if (field(i))
              return (
                <div
                  class={[
                    "rt-bed",
                    c.k,
                    near.includes(i)
                      ? sides(i) + walls(i) === 4
                        ? "yield"
                        : sides(i) + walls(i) === 3
                          ? "warn"
                          : ""
                      : "",
                    o.bonus[i] ? "crop" : "",
                  ].join(" ")}
                >
                  {c.k || o.bonus[i] ? (
                    <>
                      <Crop level={c.k ? 0 : Math.min(3, o.bonus[i])} />
                      <b>{points(i)}</b>
                    </>
                  ) : (
                    <svg viewBox="0 0 48 48" aria-hidden="true">
                      {[12, 31].map((x, z) => (
                        <g
                          transform={
                            "translate(" + x + " " + (z ? 25 : 14) + ")"
                          }
                        >
                          <ellipse
                            cx="1"
                            cy="8"
                            rx="9"
                            ry="3.5"
                            fill="#7d452c"
                            opacity=".55"
                          />
                          <path
                            d="M0 8Q0 -9 12 -6Q10 4 0 2Q-1 -9 -10 -9Q-7 1 0 2V8"
                            fill="#b3e060"
                            stroke="#45723c"
                            stroke-width="1.7"
                          />
                        </g>
                      ))}
                    </svg>
                  )}
                </div>
              );
            return (
              <button
                data-i={i}
                class={[
                  "rt-fence",
                  c.s,
                  c.k,
                  c.hl ? "last" : "",
                  i === at || i === bend ? "chosen" : "",
                  special && next(i) && c.on ? "tv-branch" : "",
                  o.elbow === i ? "last" : "",
                ].join(" ")}
                aria-label={key(i, 9) + (c.s === "h" ? " 横边" : " 竖边")}
                disabled={off || !c.on}
                onClick={() => draw(i)}
              >
                <i />
              </button>
            );
          })}
        </div>
      </div>
      <Dock
        p={p}
        tip={
          special && bend < 0
            ? at < 0
              ? "点第一段空篱笆"
              : "选亮边接成直角，或重选第一段"
            : at < 0
              ? v.turn === seat
                ? "点虚线围田，红是风险，绿是收成"
                : "等待 TA 修篱笆"
              : gain
                ? "收 " + gain + " 分，继续画"
                : risk
                  ? "当心，可能送出 " + risk + " 分"
                  : "没有送出第三条边"
        }
        label={gain ? "收田" : "画篱笆"}
        submit={
          at >= 0 && (!special || bend >= 0)
            ? () => {
                commit(special ? { elbow: bend } : {});
                corner(-1);
              }
            : undefined
        }
      >
        <Skill
          active={special}
          ready={!!o.bends?.[seat]}
          toggle={(x) => {
            corner(-1);
            toggle(x);
          }}
        >
          {special ? "取消双边" : "直角双边"}
        </Skill>
      </Dock>
      <p>
        苗圃 1 分，作物角标是总分。每季各可连两条直角边。收完第 5、11
        块田换季，长出更值钱的作物。
      </p>
    </>
  );
}
function Album(p: Table) {
  const {
    v,
    seat,
    off,
    act,
    grid: { cells },
  } = p;
  const { turns, combo, glimpse, lens } = details(v).memory,
    n = sum(v);
  const [marks, pin] = useState<number[]>([]);
  const [tool, set] = useState("");
  const [start, pick] = useState(-1);
  const { swaps, swapped } = details(v).memory;
  const exchange = tool === "swap" && swaps?.[seat];
  const tags = marks.filter((i) => cells[i].k !== "a" && cells[i].k !== "b");
  const look = tool === "lens" && lens[seat],
    tag = tool === "tag";
  const select = (i: number) => {
    if (exchange) {
      if (start < 0 || start === i) return pick(start === i ? -1 : i);
      set("");
      pick(-1);
      void act("swap", { i: start, j: i });
      return;
    }
    if (tag)
      return pin(
        tags.includes(i) ? tags.filter((j) => j !== i) : [...tags.slice(-1), i],
      );
    set("");
    void act(look ? "peek" : "flip", { i });
  };
  const sea = v.scoreLabel === "海底漫游",
    picnic = v.scoreLabel === "野餐日";
  const open = cells.filter((c) => c.hl).length;
  return (
    <>
      <Track title={v.scoreLabel || "相册"} value={n} total={10}>
        {n} / 10 对 · 第 {turns + (open < 2 ? 1 : 0)} 轮
        {combo ? " · 连中 " + combo : ""}
      </Track>
      <div class={"tv-book " + (sea ? "ocean" : picnic ? "park" : "trail")}>
        <div class="tv-films">
          {[seat, 1 - seat].map((w) => (
            <section>
              <b>{w === seat ? "我" : "TA"}</b>
              {[
                ...new Set(
                  cells.filter((c) => c.k === side(w)).map((c) => c.t!),
                ),
              ].map((face) => (
                <span>
                  <Photo face={face} />
                </span>
              ))}
              {!v.score?.[w] && (
                <>
                  <em>待收藏</em>
                  <span>
                    <Postmark sea={sea} picnic={picnic} />
                  </span>
                </>
              )}
            </section>
          ))}
        </div>
        <div class={"rt-album " + (sea ? "sea" : picnic ? "picnic" : "forest")}>
          <AlbumCover sea={sea} picnic={picnic} />
          {cells.map((c, i) => {
            const privateFace = glimpse?.i === i && c.k === "w";
            const face = privateFace ? glimpse.value : c.k === "w" ? "" : c.t;
            const num = String(i + 1).padStart(2, "0");
            return (
              <button
                data-i={i}
                disabled={off || !c.on || ((look || !!exchange) && c.k !== "w")}
                aria-label={
                  num +
                  " " +
                  (face || "牌背") +
                  (privateFace ? " 仅自己可见" : "")
                }
                class={[
                  "rt-shot",
                  c.k,
                  face ? "open" : "",
                  privateFace ? "private" : "",
                  tags.includes(i) ? "tagged" : "",
                  exchange && i === start ? "tv-swapping" : "",
                  swapped?.includes(i) ? "tv-swapped" : "",
                  open === 2 && c.hl ? "miss" : "",
                ].join(" ")}
                onClick={() => select(i)}
              >
                {face && <Photo face={face} />}
                <b>{privateFace ? "私览" : num}</b>
              </button>
            );
          })}
        </div>
      </div>
      <Dock
        p={p}
        tip={
          exchange
            ? start < 0
              ? "点第一张牌背，换位不占翻牌次数"
              : "再点一张牌背，两张照片互换位置"
            : look
              ? "点一张牌背私览，不占翻牌次数"
              : tag
                ? "点一张牌增删记号 · 本机 " + tags.length + " / 2"
                : glimpse
                  ? "金边仅你可见，本轮配对后消失"
                  : open === 1
                    ? "找另一张相同的图"
                    : open === 2
                      ? "记住位置，翻新牌时盖回"
                      : swapped?.length
                        ? "最近换位 · " +
                          (swapped[0] + 1) +
                          " ↔ " +
                          (swapped[1] + 1)
                        : "翻出相同的两张，再翻一次"
        }
      >
        <Skill
          active={look}
          toggle={(x) => set(x ? "lens" : "")}
          ready={lens[seat]}
        >
          {look ? "退出私览" : lens[seat] ? "放大镜 · 私览" : "私览已用"}
        </Skill>
        <Skill active={tag} toggle={(x) => set(x ? "tag" : "")} ready>
          {tag ? "退出记号" : "本机记号 " + tags.length + "/2"}
        </Skill>
        <Skill
          active={!!exchange}
          ready={
            !!swaps?.[seat] && cells.filter((c) => c.k === "w").length >= 2
          }
          toggle={(x) => {
            pick(-1);
            set(x ? "swap" : "");
          }}
        >
          {exchange ? "退出换位" : "照片换位"}
        </Skill>
      </Dock>
      <p>
        配齐 4 对和 8
        对时，双方放大镜与换位各补到一次。换位公开位置，不公开牌面。找出更多对的人获胜。
      </p>
    </>
  );
}
function Grove(p: Table) {
  const {
    v,
    seat,
    grid: { cells },
    off,
  } = p;
  const { grove: g } = details(v),
    n = sum(v);
  const { at, aim, commit, special, toggle } = usePick(p);
  const [hold, save] = useState(false);
  const trial = (hold ? (g.retain ?? []) : special ? g.back : g.forward)[at];
  const path = trial?.path || g.path,
    mode = { reverse: special, retain: hold };
  const pit = (j: number) => {
    const i = seat ? 15 - j : j,
      c = cells[i],
      count = trial ? trial.counts[i] : Number(c.t);
    const mine = j >= 9,
      inStore = j === 0 || j === 15;
    const steps = path.map((e, k) => (e === i ? k + 1 : 0)).filter(Boolean);
    const selected = (at >= 0 ? at : g.home) === i;
    return (
      <button
        class={[
          "rt-pit",
          inStore ? "store" : "",
          mine ? "home" : "",
          selected ? "from" : "",
          steps.length ? "thru" : "",
          path.at(-1) === i ? "landing" : "",
          trial && count !== Number(c.t) ? "changed" : "",
        ].join(" ")}
        data-i={i}
        disabled={off || !c.on || (hold && !g.retain?.[i])}
        style={
          inStore
            ? {}
            : {
                transform:
                  "translateX(" +
                  8.8 * Math.sin((j > 8 ? j - 8 : 7 - j) * 0.86 - 0.27) +
                  "cqw)",
              }
        }
        onClick={() => aim(i, mode)}
        aria-label={
          (mine ? "我" : "TA") +
          (inStore ? "的仓" : "的第 " + (j % 8) + " 坑") +
          "，" +
          count +
          " 颗"
        }
      >
        {inStore && <strong>{mine ? "我的仓" : "TA 的仓"}</strong>}
        <span>
          {range(Math.min(15, count)).map((k) => (
            <i
              style={{
                transform:
                  "rotate(" +
                  k * 137 +
                  "deg) translateX(" +
                  Math.sqrt(k) * 2.15 +
                  "cqw) rotate(" +
                  31 * k +
                  "deg)",
              }}
            />
          ))}
        </span>
        <b>{count}</b>
        {steps.length > 0 && <em>{steps.join("·")}</em>}
      </button>
    );
  };
  return (
    <>
      <Track
        title={n < 16 ? "开垦" : n < 32 ? "丰收" : "归仓"}
        total={48}
        value={n}
      >
        入仓 {n} / 48 · {special ? "顺时针" : "逆时针"}
      </Track>
      <div class="rt-grove">
        <Brook />
        {pit(0)}
        {range(6).map((r) => (
          <>
            {pit(6 - r)}
            {pit(9 + r)}
          </>
        ))}
        {pit(15)}
        <div class="rt-flow">
          <b>{special ? "↓" : "↑"}</b>
          <span>我→</span>
          <b>{special ? "↑" : "↓"}</b>
        </div>
      </div>
      <Dock
        p={p}
        tip={
          trial
            ? "入仓 +" +
              trial.gain +
              (trial.final
                ? " · 收官"
                : trial.again
                  ? " · 再走一次"
                  : " · 换手")
            : g.note ||
              (seat === v.turn
                ? "点右侧坑，按编号看落点"
                : "左侧是 TA 的田，等 TA 播种")
        }
        label="播种"
        submit={
          trial
            ? () => {
                save(false);
                commit(mode);
              }
            : undefined
        }
      >
        <Skill
          ready={g.winds[seat]}
          active={special}
          toggle={(x) => {
            toggle(x);
            save(false);
          }}
        >
          {!g.winds[seat] ? "逆风已用" : special ? "恢复方向" : "逆风播种"}
        </Skill>
        <Skill
          active={hold}
          ready={
            !!g.roots?.[seat] &&
            (at < 0 ? !!g.retain?.some(Boolean) : !!g.retain?.[at])
          }
          toggle={(x) => {
            toggle(false);
            save(x);
          }}
        >
          {hold ? "全部播出" : "留种一颗"}
        </Skill>
      </Dock>
      <p>
        右岸归你，末颗入仓连播，入己方空坑收对岸。留种可缩短一步，需两颗起。入仓到
        16、32 颗补留种和逆风。
      </p>
    </>
  );
}
function Keep(p: Table) {
  const {
    v,
    seat,
    off,
    grid: { cells },
    act,
  } = p;
  const { keep: k } = details(v),
    sel = cells.findIndex((c) => c.hl),
    mine = seat === v.turn;
  const dropping = k.hand[v.turn ?? seat] > 0,
    held = k.hand[0] + k.hand[1];
  const wins = (i: number, who: number) =>
    k.paths.some(
      (line) =>
        line.includes(i) &&
        line.every((j) => j === i || (cells[j].k === side(who) && sel !== j)),
    );
  const [plan,simulate]=useState(false);
  const [target,setTarget]=useState(-1);
  const trial=plan && dropping && cells[target]?.on ? target:-1;
  const follow = trial<0?[]:k.paths.flatMap(line=>{
    if(!line.includes(trial))return [];
    const rest=line.filter(x=>x!==trial);
    return rest.some(x=>cells[x].k===side(seat))?rest.filter(x=>!cells[x].k):[];
  });
  const stage = k.taking ? "破阵" : dropping ? "列阵" : k.fly ? "飞子" : "移防";
  const canCross = !dropping && !k.fly && k.bridge[v.turn ?? seat];
  const danger = (l: number[]) => {
    const free = l.find((i) => !cells[i].k);
    if (free === undefined || !cells[free].on || k.taking) return "";
    const ally = l.filter((i) => cells[i].k === side(seat) && i !== sel);
    const foe = l.filter((i) => cells[i].k === side(1 - seat));
    return ally.length === 2 ? "attack" : foe.length === 2 ? "guard" : "";
  };
  const draw = (l: number[], extra = false) => (
    <line
      x1={(l[0] % 7) + 0.5}
      y1={Math.floor(l[0] / 7) + 0.5}
      x2={(l[2] % 7) + 0.5}
      y2={Math.floor(l[2] / 7) + 0.5}
      class={
        extra
          ? "arch"
          : l.every((i) => !!cells[i].k && cells[i].k === cells[l[0]].k)
            ? "held " + cells[l[0]].k
            : danger(l)
      }
    />
  );
  return (
    <>
      <Track
        title={stage}
        value={held ? 18 - held : k.quiet}
        total={held ? 18 : 50}
      >
        {held
          ? "手里　你 " + k.hand[seat] + " · TA " + k.hand[1 - seat]
          : `未吃子 ${k.quiet}/50 步`}
      </Track>
      <NightView theme="bastion" stage={dropping?0:k.fly?2:1}/>
      <div class="rt-keep">
        <svg viewBox="0 0 7 7" class="rt-tracks" aria-hidden="true">
          <CityWalls />
          {k.paths.map((l) => draw(l))}
          {canCross && k.diagonals.map((l) => draw(l, true))}
        </svg>
        {cells.map((c, i) => {
          if (c.s === "dot") return <span />;
          const clue =
            c.on && !c.k && (dropping || sel >= 0)
              ? wins(i, seat)
                ? "连"
                : wins(i, 1 - seat)
                  ? "防"
                  : ""
              : "";
          return (
            <button
              data-i={i}
              aria-label={
                key(i, 7) + desc(c) + (k.jump.includes(i) ? " 斜桥" : "") + clue
              }
              disabled={!c.on || off}
              onClick={() => plan && dropping && !k.taking?setTarget(i===target?-1:i):void act("tap",{i})}
              class={[
                "rt-tower",trial===i?"t42-trial":follow.includes(i)?"t42-follow":"",
                clue === "连" ? "bl-push" : clue === "防" ? "bl-guard" : "",
                c.k,
                c.on ? "live" : "",
                c.hl ? "picked" : "",
                k.taking && c.on ? "target" : "",
                k.jump.includes(i) ? "jump" : "",
                k.last === i ? "last" : "",
              ].join(" ")}
            >
              <i>
                {c.k ? (
                  <svg viewBox="0 0 40 40" aria-hidden="true">
                    <path
                      d="M5 6H12V11H17V6H23V11H28V6H35V16L30 20V30L34 34H6L10 30V20L5 16Z"
                      fill="var(--color)"
                      stroke="#322f39"
                      stroke-width="2"
                    />
                    <path
                      d="M9 16H31M10 31H30"
                      stroke="#fff2d5"
                      stroke-width="2"
                    />
                    <path d="M16 29V24Q20 16 24 24V29Z" fill="#fff2d5" />
                  </svg>
                ) : (
                  trial===i?"试":follow.includes(i)?"连":clue
                )}
              </i>
            </button>
          );
        })}
      </div>
      <div class="rt-army">
        {[seat, 1 - seat].map((who) => (
          <div class={side(who)}>
            <strong>{seat === who ? "你" : "TA"}</strong>
            <span>
              {range(9).map((i) => (
                <i
                  class={
                    i < k.hand[who]
                      ? "held"
                      : i < (v.score?.[who] || 0)
                        ? ""
                        : "lost"
                  }
                />
              ))}
            </span>
            <b>
              {k.hand[who]
                ? "未放 " + k.hand[who]
                : v.score?.[who] === 3
                  ? "飞子"
                  : k.bridge[who]
                    ? "有桥"
                    : "无桥"}
            </b>
          </div>
        ))}
      </div>
      <Dock
        p={p}
        tip={
          !mine
            ? "等待 TA " + stage
            : k.taking
              ? "点金框内的敌塔，将它移除"
              : plan ? trial<0?"点塔座试放，查看可接的后路":wins(trial,seat)?"确认后可拆对方一座塔":"下一手可连 "+new Set(follow).size+" 处"
              : dropping
                ? "点塔座布防，三座城塔连线即可破阵"
                : sel < 0
                  ? "选一颗棋子" + (canCross ? "，虚线斜桥可用一次" : "")
                  : k.fly
                    ? "飞往任何空位"
                    : k.jump.length
                      ? "金色落点消耗斜桥"
                      : "点相邻空位移防"
        }
        label={plan?"确认布防":undefined}
        submit={trial<0?undefined:()=>{simulate(false);setTarget(-1);void act("tap",{i:trial})}}
      >
        {dropping&&!k.taking&&<Skill ready active={plan} toggle={x=>{simulate(x);setTarget(-1)}}>{plan?"取消试放":"试排阵形"}</Skill>}
      </Dock>
      <p>
        三子横竖一线可吃一子。放完九子获得斜桥，剩四子时补一次，三子能飞，两子出局。
      </p>
    </>
  );
}
/** Local exit planner. Track remaining diagonal leaps as part of the path
 * state, and never allow squeezing past two touching pots. */
function escapeRoute(
  y: Details["yard"],
  cells: Cell[],
  blocked: number[],
  gate: number,
) {
  const safe = (i: number) =>
    i >= 0 && i < 81 && !blocked.includes(i) && (!cells[i].t || i === y.pos);
  const q = [{ i: y.pos, left: y.leaps, route: [] as number[] }],
    seen = new Set<number>();
  for (const { i, left, route } of q) {
    const state = 81 * left + i;
    if (seen.has(state)) continue;
    seen.add(state);
    if (i < 9 || i >= 72 || i % 9 === 0 || i % 9 === 8) {
      if (gate < 0 || i === gate) return route;
      continue;
    }
    for (const dy of [-9, 0, 9])
      for (const dx of [-1, 0, 1]) {
        const next = i + dx + dy;
        if (!safe(next) || (!dx && !dy)) continue;
        const jump = !!dx && !!dy;
        if (jump && (!left || (!safe(i + dx) && !safe(i + dy)))) continue;
        q.push({ i: next, left: left - Number(jump), route: [...route, next] });
      }
  }
  return [];
}
function Yard(p: Table) {
  const {
    v,
    seat,
    grid: { cells },
    off,
    act,
  } = p;
  const { yard: y } = details(v),
    amCat = y.cat === seat,
    turn = seat === v.turn;
  const { at, set, special, toggle } = usePick(p);
  const [second, pair] = useState(-1);
  const extra = (i: number) =>
    at >= 0 &&
    Math.abs((i % 9) - (at % 9)) +
      Math.abs(Math.floor(i / 9) - Math.floor(at / 9)) ===
      1;
  const leap = (i: number) =>
    y.moves.includes(i) && [8, 10].includes(Math.abs(i - y.pos));
  const choose = (i: number) => {
    if (amCat) return void act("tap", { i });
    if (!special) return void act("tap", { i });
    if (extra(i)) return pair(i);
    set(i === at ? -1 : i);
    pair(-1);
  };
  const submit = () => {
    void act("tap", { i: at, pair: second });
    toggle(false);
    set(-1);
    pair(-1);
  };
  const log = v.blocks.find((b) => b.b === "log");
  const [study, planRoute] = useState(false);
  const [gate, setGate] = useState(-1);
  const probe = study || special;
  const route = probe ? escapeRoute(y, cells, [at, second], gate) : y.route;
  const distance = route.length;
  return (
    <>
      <Track
        title={v.round === 1 ? "晨光小院" : "黄昏花园"}
        value={v.round || 1}
        total={2}
      >
        {amCat ? "你是小猫" : "你种花"} ·{" "}
        {distance === 0 ? "出口已封" : "最近 " + distance + " 步到边"}
      </Track>
      <div class="tv-panel">
        <Fields yard stage={v.round === 2 ? 2 : 0} />
        <div class={"rt-yard " + (v.round === 2 ? "dusk" : "")}>
          {cells.map((c, i) => {
            const cat = i === y.pos,
              wall = !!c.t && !cat,
              plan = i === at || i === second;
            const edge = i % 9 === 0 || i % 9 === 8 || i < 9 || i >= 72;
            const target =
              amCat && special && edge && !wall && !y.moves.includes(i);
            return (
              <button
                data-i={i}
                disabled={off || (!c.on && !target)}
                aria-label={
                  key(i, 9) +
                  (cat
                    ? "小猫"
                    : wall
                      ? "花盆"
                      : y.fish.includes(i) ? "小鱼" : leap(i)
                        ? "斜跳"
                        : edge
                          ? "出口"
                          : "地砖")
                }
                class={[
                  "rt-turf",
                  edge ? "grass" : "",
                  !wall && y.moves.includes(i) && (!special || at < 0)
                    ? "paw"
                    : "",
                  leap(i) ? "hop" : "",
                  y.last.includes(i) ? "new" : "",
                  plan ? "plan" : "",
                  special && extra(i) && c.on ? "near" : "",
                  probe && route.includes(i) ? "hint" : "",
                  cat ? "tv-cat" : "",
                  gate === i ? "tv-gate" : "",
                ].join(" ")}
                onClick={() =>
                  target
                    ? setGate(gate === i ? -1 : i)
                    : study && !amCat && !special
                      ? set(at === i ? -1 : i)
                      : choose(i)
                }
              >
                {cat ? (
                  <Cat kind="cat" />
                ) : wall || plan ? (
                  <Cat kind={i % 3 ? "plant" : "flower"} />
                ) : y.fish.includes(i) ? (
                  <svg viewBox="0 0 36 36" aria-hidden="true">
                    <path d="M3 11L11 16Q21 3 33 18Q21 33 11 20L3 25L5 18Z" fill="#ff9940" stroke="#763722" stroke-width="2" />
                    <path d="M18 11Q13 15 18 24" stroke="#fff4bf" fill="none" stroke-width="3" />
                    <circle cx="26" cy="16" r="2" fill="#43212b" />
                  </svg>
                ) : y.trail.includes(i) ? (
                  <Cat kind="paw" />
                ) : edge ? (
                  <i />
                ) : null}
                {probe && route.includes(i) && <b>{route.indexOf(i) + 1}</b>}
              </button>
            );
          })}
        </div>
      </div>
      <div class="rt-counts">
        <b>小猫 · 斜跳 {y.leaps}</b>
        <b>{y.distracted ? "吃到鱼 · 限单盆" : "园丁 · 双盆 " + y.pairs}</b>
      </div>
      <Dock
        p={p}
        tip={
          !turn
            ? "等 TA " + (amCat ? "放花盆" : "走一步")
            : amCat
              ? special
                ? gate >= 0 && !distance
                  ? "这处出口不通，换个草地试试"
                  : "点远处草地规划路线，点相邻亮格走一步"
                : y.leaps
                  ? "点绿格走一步，金格是斜跳"
                  : "点绿格走一步，斜跳已用完"
              : study
                ? "选位置试摆，编号是猫剩余的最短逃生路"
                : !special
                  ? "点空地放花盆，截住小猫"
                  : at < 0
                    ? "选第一处空地"
                    : second < 0
                      ? "再选相邻亮格，或点原格重选"
                      : "确认后同时放下两盆"
        }
        label={special && !amCat ? "摆双盆" : study ? "在此种花" : undefined}
        submit={
          second >= 0 ? submit : study && at >= 0 ? () => choose(at) : undefined
        }
      >
        <Skill
          active={special}
          ready={amCat ? special || !!distance : !y.distracted && !!y.pairs}
          toggle={(x) => {
            toggle(x);
            setGate(-1);
            planRoute(false);
            set(-1);
            pair(-1);
          }}
        >
          {amCat
            ? special
              ? "收起路线提示"
              : "看逃跑路线"
            : y.distracted ? "本手限单盆" : !y.pairs
              ? "双盆已用"
              : special
                ? "改放单盆"
                : "连放两盆"}
        </Skill>
        {!amCat && (
          <Skill
            active={study}
            ready
            toggle={(x) => {
              toggle(false);
              set(-1);
              pair(-1);
              planRoute(x);
            }}
          >
            {study ? "退出试摆" : "试摆看出口"}
          </Skill>
        )}
      </Dock>
      <p>
        {y.fish.length ? "跑到草地就逃走。吃鱼让园丁下手只能放一盆，园丁可先盖住鱼。" :
          log?.lines.at(-1) || "跑到草地就能逃走，四面都被堵住就被抓。第二局互换身份，多一次斜跳和双盆。"}
      </p>
    </>
  );
}
function Sands(p: Table) {
  const {
      v,
      seat,
      grid: { cells },
      off,
    } = p,
    { sands: s } = details(v);
  const { at, aim, commit } = usePick(p);
  const [skip, set] = useState(-1);
  const list = s.queue[v.turn ?? seat],
    gone = list.length === 3 ? (skip < 0 ? list[0] : skip) : -1;
  const canSwitch =
    s.sand[seat] && s.queue[seat].length === 3 && v.turn === seat;
  const mode = skip < 0 ? {} : { retire: skip };
  const foe = 1 - seat,
    enemy = s.queue[foe];
  const mine = v.turn === seat;
  const willCharge = [14, 22].includes(s.moves + 1);
  const threat = (i: number) =>
    mine &&
    at !== i &&
    (!cells[i].k || i === gone) &&
    !(skip >= 0 && i === gone) &&
    lines.some(
      (line) =>
        line.includes(i) &&
        line.every(
          (j) =>
            j === i ||
            (enemy.includes(j) &&
              (enemy.length < 3 ||
                enemy[0] !== j ||
                s.sand[foe] ||
                willCharge)),
        ),
    );
  const after = (who: number) =>
    who === seat && at >= 0
      ? [...list.filter((i) => i !== gone), at]
      : s.queue[who];
  const pos = (i: number) => [
    18.7 + 31.3 * (i % 3),
    18.7 + 31.3 * Math.floor(i / 3),
  ];
  const wins =
    at >= 0 &&
    lines.find((line) =>
      line.every((j) => j === at || (j !== gone && list.includes(j))),
    );
  return (
    <>
      <Track
        title={
          s.moves < 6
            ? "幽灵初现"
            : s.moves < 14
              ? "时光轮换"
              : s.moves < 22
                ? "重置沙漏"
                : "最后倒数"
        }
        value={s.moves}
        total={30}
      >
        第 {s.moves + 1} / 30 步　你执{seat ? "蓝" : "红"}
      </Track>
      <div class="tv-panel">
        <Midnight
          phase={s.moves < 6 ? 0 : s.moves < 14 ? 1 : s.moves < 22 ? 2 : 3}
        />
        <div class="rt-night">
          <svg class="tv-trace" viewBox="0 0 100 100" aria-hidden="true">
            {lines.map((l) => (
              <polyline
                points={l.map((i) => pos(i).join(",")).join(" ")}
                stroke="#d7ccff"
                stroke-width=".65"
                fill="none"
                stroke-dasharray="1 2"
              />
            ))}
            {[0, 1].map((w) =>
              lines.map((l) => {
                const used = l.filter((i) => after(w).includes(i));
                return (
                  used.length >= 2 && (
                    <polyline
                      points={used.map((i) => pos(i).join(",")).join(" ")}
                      stroke={w ? "#60deff" : "#ff8795"}
                      stroke-width="1.3"
                      fill="none"
                    />
                  )
                );
              }),
            )}
          </svg>
          {cells.map((c, i) => {
            const k = i === at ? side(seat) : c.k;
            const rank = k ? s.queue[k === "a" ? 0 : 1].indexOf(i) : -1;
            return (
              <button
                data-i={i}
                aria-label={key(i, 3) + desc(c) + (i === gone ? " 将消失" : s.saved && i === s.gone ? " 封印" : "")}
                class={[
                  "rt-moon",
                  k,
                  i === at ? "trial" : "",
                  i === gone ? "faint" : "",
                  s.last === i ? "last" : "",
                  wins && wins.includes(i) ? "line" : "",
                  !wins && threat(i) ? "tv-threat" : "",
                ].join(" ")}
                disabled={off || (!c.on && !(canSwitch && list.includes(i)))}
                onClick={() =>
                  list.includes(i) ? set(list[0] === i ? -1 : i) : aim(i, mode)
                }
              >
                {k ? <Spirit blue={k === "b"} /> : s.saved && i === s.gone ? (
                  <svg viewBox="0 0 60 60" aria-hidden="true">
                    <path d="M18 28V20a12 12 0 0 1 24 0v8" fill="none" stroke="#ffe497" stroke-width="6"/>
                    <rect x="10" y="24" width="40" height="29" rx="8" fill="#ffc866" stroke="#ffecad" stroke-width="3"/>
                    <path d="M27 39a5 5 0 1 1 6 0l2 7H25Z" fill="#772e47"/>
                  </svg>
                ) : <i />}
                {rank >= 0 && <em>{i === gone ? "消失" : rank + 1}</em>}
              </button>
            );
          })}
        </div>
      </div>
      <div class="rt-queue">
        {[seat, 1 - seat].map((who) => (
          <div class={side(who)}>
            <Spirit blue={!!who} />
            <b>{who === seat ? "你" : "TA"}</b>
            {range(3).map((n) => {
              const i = s.queue[who][n];
              return (
                <button
                  data-retire={i}
                  disabled={off || who !== seat || !canSwitch}
                  aria-label={
                    i === undefined ? "待落子" : "指定 " + key(i, 3) + " 消失"
                  }
                  aria-pressed={i !== undefined && i === gone}
                  onClick={() => set(n ? i : -1)}
                >
                  {i === undefined ? "·" : key(i, 3)}
                </button>
              );
            })}
            <b>{s.sand[who] ? "有沙漏" : "已用"}</b>
          </div>
        ))}
      </div>
      <Dock
        p={p}
        tip={
          wins
            ? "这一步能连成一线"
            : canSwitch
              ? skip < 0
                ? "点场上自己的幽灵，指定谁消失"
                : "将用沙漏换掉 " + key(skip, 3)
              : s.saved
                ? "沙漏封住了 " + key(s.gone, 3)
                : gone >= 0
                  ? key(gone, 3) + " 将消失"
                  : "点空格预演落子，横竖斜三连获胜"
        }
        label="落子"
        submit={at >= 0 ? () => commit(mode) : undefined}
      />
      <p>
        红圈是 TA 的胜点。第四子顶掉最老的幽灵，用沙漏改顺序可封原格一手。第 14、22 步补满。
      </p>
    </>
  );
}
const views: Record<string, typeof Orbit> = {
  ultimate: Orbit,
  reversi: Lagoon,
  boxes: Orchard,
  memory: Album,
  kalah: Grove,
  morris: Keep,
  cattrap: Yard,
  fadettt: Sands,
};
export function RouteTables(p: Table) {
  const name = p.id.slice(2),
    View = views[name];
  if (!View) return null;
  return (
    <div class={"rt-game rt-" + name}>
      <View
        key={name === "memory" ? name : [name, p.v.turn, p.v.round].join("-")}
        {...p}
      />
    </div>
  );
}
