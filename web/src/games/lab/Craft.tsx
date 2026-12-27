import { useState, useRef } from "preact/hooks";
import {
  matrix,
  nums,
  Glow,
  Track,
  Mountains,
  Stamp,
  type Props,
} from "./Bits";
import { landscapes } from "../../../../shared/mini/album";
import { photoUrl } from "../album";
import "./craft.css";

export function Tower({ d, off, go, seat, v }: Props) {
  const { slabs, wind, load, targets, hearts, stock } = d;
  const [b, bset] = useState(0),
    [where, aim] = useState(2),
    w = stock[b],
    x = Math.min(where, 9 - w),
    ok = d.slots[b][x],
    live = !off && seat === v.turn;
  const top = Math.max(0, slabs.length - 6),
    y = 288 - (slabs.length - top) * 28;
  const pivot = 18 + (x + w / 2 + wind * 0.32 + load * 0.38) * 36;
  return (
    <div class="lx pad-tower">
      <Track
        n={3}
        active={Math.floor((slabs.length - 1) / 4)}
        labels={["山脚 · 宽梁", "云廊 · 窄梁", "天阙 · 高风"]}
      />
      <div class="lx-scene towerbox">
        <svg viewBox="0 0 360 349">
          <defs>
            <linearGradient id="tsky" x2="0" y2="1">
              <stop
                stop-color={
                  ["#51a8c0", "#cf7770", "#445382"][
                    Math.floor((slabs.length - 1) / 4)
                  ]
                }
              />
              <stop offset="1" stop-color="#ffe3a3" />
            </linearGradient>
            <linearGradient id="tbeam">
              <stop stop-color="#7c392d" />
              <stop offset=".5" stop-color="#c65934" />
              <stop offset="1" stop-color="#913627" />
            </linearGradient>
          </defs>
          <path fill="url(#tsky)" d="M0 0H360V360H0Z" />
          <Mountains />
          <path d="M0 296 Q78 286 149 296T360 293V349H0Z" fill="#194957" />
          <path
            d="M62 290H298L332 319H30Z"
            fill="#658a86"
            stroke="#153e49"
            stroke-width="4"
          />
          {nums(10).map((i) => (
            <path
              d={`M${18 + i * 36} 50v247`}
              stroke="#fff8de"
              stroke-dasharray="3 7"
              opacity=".6"
            />
          ))}
          {slabs.slice(top).map(({ x: l, w: n }: any, j: number) => (
            <g transform={`translate(${l * 36 + 18} ${278 - j * 28})`}>
              <rect
                width={n * 36}
                height="25"
                rx="2"
                fill="url(#tbeam)"
                stroke="#512e26"
                stroke-width="2"
              />
              {nums(n).map((i) => (
                <g transform={`translate(${i * 36 + 7} 4)`}>
                  <rect
                    width="22"
                    height="17"
                    fill="#ffd371"
                    stroke="#6c3226"
                    stroke-width="2"
                  />
                  <path
                    d="M7 0V17M15 0V17M0 8H22"
                    stroke="#c76c32"
                    stroke-width="2"
                  />
                </g>
              ))}
              <path
                d={`M-10 -6Q4 1 20 -3H${n * 36 - 20}Q${n * 36} 1 ${n * 36 + 10} -6L${n * 36 + 4} 4H-4Z`}
                fill="#15565a"
                stroke="#133444"
                stroke-width="2"
              />
              <path
                d={`M-5 4H${n * 36 + 5}`}
                stroke="#ffca65"
                stroke-width="3"
              />
            </g>
          ))}
          <g transform={`translate(${x * 36 + 18} ${y - 25})`}>
            <rect
              width={w * 36}
              height="27"
              rx="4"
              fill="#ffe3a0"
              stroke="#944929"
              stroke-width="2"
            />
            {nums(w).map((i) => (
              <path
                d={`M${i * 36 + 5} 6h24v14H${i * 36 + 5}Z`}
                fill="#d39248"
              />
            ))}
          </g>
          <path
            d={`M${18 + x * 36} ${y - 25}L${pivot} 46L${18 + (x + w) * 36} ${y - 25}M${pivot} 46V0`}
            fill="none"
            stroke="#593837"
            stroke-width="2"
          />
          <path
            d={`M${pivot} 51V${y + 8}`}
            stroke="#fffbd1"
            stroke-width="3"
            stroke-dasharray="5 4"
          />
          <circle
            cx={pivot}
            cy={y - 30}
            r="12"
            fill={ok.safe ? "#195853" : "#cb3831"}
            stroke="#ffe69a"
            stroke-width="4"
          />
          {targets.map((t: number) => (
            <Stamp x={36 + t * 36} y={y - 11} r={15} />
          ))}
        </svg>
        <div class="lx-info">
          <span>
            {"♥".repeat(hearts)}
            {"♡".repeat(3 - hearts)}
          </span>
          <b>{["强风 ⇇", "向左 ←", "无风", "向右 →", "强风 ⇉"][wind + 2]}</b>
          <span>偏重{load < 0 ? " ◀" : " ▶"}</span>
        </div>
        <div class="tower-slots" style={matrix(10 - w)}>
          {d.slots[b].map((_: any, i: number) => (
            <button
              disabled={!live}
              aria-label={"落位" + (i + 1)}
              class={x === i ? "pick" : ""}
              onClick={() => aim(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
      <div class="lx-row">
        {stock.map((n: number, i: number) => (
          <button
            class={b === i ? "pick" : ""}
            disabled={!live}
            onClick={() => {
              bset(i);
              aim(Math.floor((9 - n) / 2));
            }}
          >
            {n} 格
            {stock.length === 1
              ? "余梁"
              : n === Math.max(...stock)
                ? "宽梁"
                : "短梁"}
          </button>
        ))}
        <button class="go" disabled={!live} onClick={() => go({ x, b })}>
          {live ? "落梁 " + (ok.stars ? "★" + ok.stars : "") : "等 TA"}
        </button>
      </div>
      <div class="lx-foot">红锤悬空会失去一颗心。抢星，也给搭档留足支撑。</div>
    </div>
  );
}
export function Lights({ d, go, off, seat }: Props) {
  const { nodes, edges, on, level, mark, moves } = d;
  return (
    <div class="lx dark">
      <Track n={3} active={level} labels={["北冕", "天琴", "双鱼"]} />
      <div class="lx-scene constellation">
        <svg viewBox="0 0 360 370">
          <defs>
            <radialGradient id="nebula" cx=".55" cy=".3" r=".72">
              <stop stop-color="#6659ae" />
              <stop offset=".6" stop-color="#263970" />
              <stop offset="1" stop-color="#07182c" />
            </radialGradient>
          </defs>
          <rect width="360" height="370" fill="url(#nebula)" />
          <Glow h={350} />
          <path d="M44 13a24 24 0 1 0 24 32Q40 53 44 13" fill="#fff0b4" />
          {[104, 150, 164].map((r) => (
            <circle
              cx="180"
              cy="176"
              r={r}
              fill="none"
              stroke="#ffe6c9"
              opacity=".4"
              stroke-dasharray={r === 164 ? "1 4" : "4 9"}
            />
          ))}
          {edges.map(([a, b]: number[]) => (
            <line
              x1={nodes[a][0] * 3.6}
              x2={nodes[b][0] * 3.6}
              y1={nodes[a][1] * 3.6}
              y2={nodes[b][1] * 3.6}
              stroke={a === mark || b === mark ? "#fff3ba" : "#a6a0e0"}
              stroke-width="2"
            />
          ))}
          <path
            d="M0 312L48 342L112 327L216 354L313 324L360 337V380H0"
            fill="#101b38"
          />
          <path
            d="M0 355L49 348L115 365L211 358L300 344L360 312V380H0"
            fill="#090f26"
          />
        </svg>
        {nodes.map(([x, y]: number[], i: number) => (
          <button
            class={
              "lay lstar " +
              (on[i] ? "lit " : "") +
              (i % 2 ? "blue " : "") +
              (mark === i ? "marked" : "")
            }
            style={{ left: x + "%", top: (y * 360) / 370 + "%" }}
            disabled={off || i % 2 !== seat}
            onClick={() => go({ i })}
            aria-label={i + 1 + "号" + (on[i] ? "亮星" : "暗星")}
          >
            <svg viewBox="0 0 52 52">
              <circle
                cx="26"
                cy="26"
                r="22"
                fill="currentColor"
                opacity=".25"
              />
              <Stamp
                x={26}
                y={26}
                r={on[i] ? 18 : 11}
                fill={on[i] ? "#fffbd5" : "#263050"}
              />
            </svg>
          </button>
        ))}
      </div>
      <div class="lx-info">
        <b class="gold">
          亮星 {on.filter(Boolean).length} / {nodes.length}
        </b>
        <span>剩 {45 - moves} 步</span>
      </div>
      <div class="lx-note">
        点自己颜色的星。沿线相邻的星会一起亮灭，全部熄灭就过关。
      </div>
    </div>
  );
}

export function Slide({ d, seat, off, go }: Props) {
  const [peek, show] = useState(false),
    start = useRef([0, 0]),
    { n, board, route, level, moves } = d;
  const [name, slug] = Object.entries(landscapes)[route[level]],
    url = photoUrl(slug);
  const arrows = (by: number) => (
    <div class={"shift-controls " + (seat ? "rows" : "cols")}>
      {nums(n).map((line) => (
        <button disabled={off} onClick={() => go({ line, by })}>
          {seat ? (by < 0 ? "↑" : "↓") : by < 0 ? "←" : "→"}
        </button>
      ))}
    </div>
  );
  return (
    <div class="lx slides">
      <div class="trip">
        {route.map((j: number, i: number) => {
          const [nm, path] = Object.entries(landscapes)[j];
          return (
            <span class={level === i ? "at" : ""}>
              <img src={photoUrl(path)} />
              {level > i ? "✓ " : null}
              {nm.split("·")[1]}
            </span>
          );
        })}
      </div>
      <div class={"frame " + (seat ? "vertical" : "")}>
        {arrows(-1)}
        <div class="panorama" style={matrix(n)}>
          {board.map((k: number, i: number) => (
            <div
              style={{
                backgroundImage: 'url("' + url + '")',
                backgroundSize: n * 100 + "%",
                backgroundPosition:
                  ((k % n) / (n - 1)) * 100 +
                  "% " +
                  (Math.floor(k / n) / (n - 1)) * 100 +
                  "%",
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = [e.clientX, e.clientY];
              }}
              onPointerUp={(e) => {
                const delta =
                  (seat ? e.clientY : e.clientX) - start.current[seat];
                if (!off && Math.abs(delta) > 18)
                  go({
                    line: seat ? i % n : Math.floor(i / n),
                    by: Math.sign(delta),
                  });
              }}
            >
              <small class={k === i ? "right" : ""}>{k + 1}</small>
            </div>
          ))}
          {peek && <img src={url} class="full" alt={name} />}
        </div>
        {arrows(1)}
      </div>
      <div class="lx-row">
        <button disabled={!d.undo || off} onClick={() => go({ undo: true })}>
          撤回一步
        </button>
        <b>剩 {60 - moves} 步</b>
        <button class="go" onClick={() => show(!peek)}>
          {peek ? "回到拼图" : "对照原片"}
        </button>
      </div>
      <div class="lx-foot">
        整行整列循环平移。数字按从左到右、从上到下排列。
      </div>
    </div>
  );
}

export function Sudoku({ d, seat, off, go }: Props) {
  const { board, n, cages, level, turn, miss, mistakes } = d,
    [selected, set] = useState(-1);
  const k = Math.min(
    cages.length - 1,
    selected >= 0
      ? selected
      : Math.max(
          0,
          cages.findIndex(([a]: number[]) => a === miss),
        ),
  );
  if (!cages.length) return <div class="lx ivory">三窑瓷片已拼好</div>;
  const [, , sum] = cages[k],
    pairs = nums(n)
      .map((i) => i + 1)
      .filter((x) => sum - x > 0 && sum - x <= n && x !== sum - x),
    colors = ["#b9d9d2", "#f7d4ab", "#eab7bc", "#c6d2ee", "#ded1a3"];
  return (
    <div class="lx ivory">
      <svg class="kiln" viewBox="0 0 340 46" aria-hidden="true">
        <rect width="340" height="46" rx="9" fill="#154662" />
        <path d="M0 33Q32 0 88 26T164 24T265 12T340 6V46H0" fill="#477b92" />
        <path
          d="M0 40L46 25L72 31L115 13L152 30L234 15L266 26L292 9L330 30L340 28V46H0"
          fill="#8ab1b6"
        />
        <path d="M0 41Q38 26 78 37T182 35T275 32L340 41V46H0" fill="#d8e5d5" />
        {nums(3).map((i) => (
          <g transform={"translate(" + (26 + 36 * i) + " 5)"}>
            <path
              d="M-7 0H7Q2 8 10 13Q17 24 8 35H-8Q-17 24 -10 13Q-2 8 -7 0"
              fill={level < i ? "#365571" : "#fff6dc"}
              stroke="#133351"
              stroke-width="1.5"
            />
            <path
              d="M-11 15H11 M-11 30H11 M-5 3H5"
              stroke={level < i ? "#619ba7" : "#c49a60"}
              stroke-width="2"
            />
            <path
              d="M0 28V19M0 24Q-8 25 -8 19Q0 19 0 24Q8 25 8 19Q0 19 0 24"
              stroke={level < i ? "#87bcc3" : "#205885"}
              fill="none"
              stroke-width="1.5"
            />
          </g>
        ))}
        <rect
          x="125"
          y="6"
          width="119"
          height="33"
          rx="5"
          fill="#fff7dd"
          stroke="#cf9e50"
          stroke-width="2"
        />
        <text x="185" y="29" text-anchor="middle" font-size="17" fill="#234869">
          {["初窑 · 横拼", "青釉 · 纵拼", "满窑 · 六阶"][level]}
        </text>
        <circle cx="309" cy="14" r="10" fill="#ffdf95" />
        <path
          d="M258 43Q288 26 314 46M273 31H300L294 34H278ZM276 25L287 19L297 25ZM282 33V42H292V33M281 24V31H292V24"
          fill="#173951"
        />
      </svg>
      <div class="lx-info">
        <b>
          第 {level + 1} 窑 · {n} 阶
        </b>
        <span>剩 {cages.length} 对</span>
        <span>失误 {mistakes}/6</span>
      </div>
      <div class="glaze" style={matrix(n)}>
        {board.map((x: number, i: number) => {
          const j = cages.findIndex(([l, r]: number[]) => l === i || r === i);
          const c = cages[j];
          return (
            <button
              style={{
                background: x ? "#faf5e6" : colors[(j + level) % colors.length],
                borderRightWidth: i % (n / 2) === n / 2 - 1 ? "3px" : "1px",
                borderBottomWidth: Math.floor(i / n) % 2 ? "3px" : "1px",
              }}
              class={
                (j === k ? "active" : "") +
                (c?.[0] === miss ? " indicated" : "")
              }
              disabled={off || !!x || (seat !== turn && c?.[0] === miss)}
              onClick={() =>
                turn === seat ? set(j) : go({ k: j, point: true })
              }
            >
              {x ? (
                <strong>
                  <svg viewBox="0 0 60 60" aria-hidden="true">
                    {nums(8).map((t) => (
                      <path
                        transform={"rotate(" + t * 45 + " 30 30)"}
                        d="M30 1Q36 4 30 10Q24 4 30 1M34 6Q40 1 42 5Q38 10 34 6"
                        fill="#23628a"
                      />
                    ))}
                    <circle
                      cx="30"
                      cy="30"
                      r="19"
                      fill="#edf2ee"
                      stroke="#81a6ad"
                    />
                  </svg>
                  <span>{x}</span>
                </strong>
              ) : (
                <>
                  {c[0] === i ? <small>和 {c[2]}</small> : null}
                  <span>{c[0] === i ? (level === 1 ? "↓" : "→") : "?"}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div class="lx-info">
        <b>{seat === turn ? "配一对瓷片" : "点一组，给 TA 指路"}</b>
        <span>
          {level === 1 ? "上 + 下" : "左 + 右"} = {sum}
        </span>
      </div>
      <div class="lgrid porcelain" style={matrix(pairs.length === 4 ? 4 : 3)}>
        {pairs.map((x) => (
          <button
            disabled={off || seat !== turn}
            onClick={() => go({ k, x, y: sum - x })}
          >
            <b>{x}</b>
            <b>{sum - x}</b>
          </button>
        ))}
      </div>
      <div class="lx-foot">行、列和粗线宫内不重复。按箭头顺序放入两片。</div>
    </div>
  );
}
