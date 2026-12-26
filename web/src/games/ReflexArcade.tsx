import { useEffect, useState } from "preact/hooks";
import { memo } from "preact/compat";
import type { Props } from "./Reflex";
import type { ReflexData } from "../../../shared/mini/games/action";
import { typing, useLatest } from "./common";
import "./reflex-arcade.css";

type Scene = Props & { d: ReflexData };
const list = (count: number) => Array.from({ length: count }, (_, i) => i);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ink = ["#ff8a8a", "#7fb8ff", "#86d39a", "#ffd66b", "#c4a0f0"];
const seals = ["心", "星", "月", "花"];
const padColor = ["#f35a73", "#63afff", "#fabb37", "#5ce0a9"];

function SymbolPath({ i }: { i: number }) {
  return i === 0 ? (
    <path d="M0 19C-5 15-26 3-19-11Q-11-24 0-11Q11-24 19-11C26 3 5 15 0 19" />
  ) : i === 1 ? (
    <path d="M0-21 6-7 21-6 10 5 13 20 0 13-13 20-10 5-21-6-6-7Z" />
  ) : i === 2 ? (
    <path d="M-4-20A20 20 0 1 0 20 5Q-8 9-4-20Z" />
  ) : (
    <g>
      {list(6).map((n) => (
        <ellipse transform={"rotate(" + n * 60 + ")"} cy="-11" rx="8" ry="11" />
      ))}
      <circle r="6" fill="#ffd162" />
    </g>
  );
}
const Skyline = memo(function Skyline() {
  return (
    <svg
      class="rx-sky"
      viewBox="0 0 320 210"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <circle cx="263" cy="51" r="46" fill="#ffe59a" opacity=".14" />
      <circle cx="263" cy="51" r="34" fill="#ffdda6" />
      <path d="M0 95Q56 29 136 129Q200 77 320 112V210H0Z" fill="#775580" />
      <path d="M0 136Q120 88 211 167Q272 104 320 123V210H0Z" fill="#493c65" />
      <g fill="#322e4c">
        {[16, 255, 298].map((x, i) => (
          <g transform={"translate(" + x + " " + (132 - i * 15) + ")"}>
            <rect x="-15" width="30" height="120" />
            {[0, 23, 46].map((y, j) => (
              <g
                transform={
                  "translate(0 " + y + ") scale(" + (1 + j * 0.25) + ")"
                }
              >
                <path d="M-25-3Q-16 2 0-15Q16 2 25-3L18 4H-18Z" />
                <path
                  d="M-10 10h3m5 0h3m5 0h3"
                  stroke="#ffd188"
                  stroke-width="6"
                />
              </g>
            ))}
          </g>
        ))}
      </g>
      <path d="M0 192Q112 168 320 190V210H0Z" fill="#222d4c" />
      {list(17).map((i) => (
        <circle
          cx={(i * 73 + 27) % 315}
          cy={(i * 17 + 7) % 109}
          r={i % 3 === 0 ? 1.7 : 0.9}
          fill="#ffe4aa"
        />
      ))}
      <path
        d="M0 8Q160 30 320 8"
        fill="none"
        stroke="#160f30"
        stroke-width="3"
      />
    </svg>
  );
});
const Lamp = memo(function Lamp({ icon }: { icon: number }) {
  return (
    <svg
      viewBox="0 0 150 210"
      aria-hidden="true"
      class={"rx-lamp " + (icon >= 0 ? "lit" : "")}
    >
      <path d="M75 0V210" stroke="#fed781" stroke-width="3" />
      <path d="M69 190Q75 178 81 190L85 209H65Z" fill="#f86e57" />
      <circle cx="75" cy="175" r="8" fill="#ffcd7a" />
      <rect
        x="51"
        y="27"
        width="48"
        height="134"
        rx="8"
        stroke="#542533"
        stroke-width="3"
        fill="#ffc263"
      />
      <rect
        x="12"
        y="38"
        width="126"
        height="111"
        rx="52"
        fill={icon < 0 ? "#8d3f56" : "#ee6147"}
        stroke="#50253a"
        stroke-width="3"
      />
      <ellipse
        cx="75"
        cy="94"
        rx="46"
        ry="56"
        fill={icon < 0 ? "#bd5661" : "#ff9b56"}
      />
      <ellipse
        cx="75"
        cy="94"
        rx="26"
        ry="56"
        fill={icon < 0 ? "#e88070" : "#ffdb86"}
      />
      {[60, 127].map((y) => (
        <path
          d={"M22 " + y + "q53 7 106 0"}
          stroke="#ffcf71"
          stroke-width="3"
          fill="none"
        />
      ))}
      <circle
        cx="75"
        cy="94"
        r="32"
        stroke="#952d41"
        stroke-width="3"
        fill={icon < 0 ? "#732e48" : "#fff2c0"}
      />
      {icon < 0 ? (
        <path
          d="M65 94h.1m10 0h.1m10 0h.1"
          stroke="#ffca74"
          stroke-width="5"
          stroke-linecap="round"
        />
      ) : (
        <g
          transform="translate(75 94) scale(1.16)"
          fill={icon === 3 ? "#00a785" : icon === 1 ? "#eb9c16" : "#e1284c"}
        >
          <SymbolPath i={icon} />
        </g>
      )}
    </svg>
  );
});
function Festival({ d, v, act, off }: Scene) {
  const n = v.round ?? 0,
    flower = n >= 2 && n % 2 === 0;
  const buttons = v.blocks.find((b) => b.b === "buttons")!.items;
  return (
    <>
      <div class="rx-head">
        <b>上元灯会 · 第 {n + 1} 回</b>
        <span>{n < 2 ? "单灯" : "双灯"} / 先赢三回</span>
      </div>
      <div class="rx-festival">
        <Skyline />
        {buttons.map((item, i) => {
          const icon = d.shown
            ? d.lane === i
              ? flower
                ? 3
                : 0
              : flower
                ? 0
                : 1
            : d.star || d.fooled
              ? flower
                ? 0
                : 1
              : -1;
          const tap = () => {
            if (!off && item.on) void act("tap", { i });
          };
          return (
            <button
              disabled={off || !item.on}
              aria-label={
                item.t +
                " " +
                (icon === 0
                  ? "爱心"
                  : icon === 3
                    ? "花朵"
                    : icon === 1
                      ? "星星"
                      : "等候")
              }
              onPointerDown={(e) => {
                if (e.isPrimary && e.button === 0) tap();
              }}
              onClick={(e) => {
                if (e.detail === 0) tap();
              }}
            >
              <Lamp icon={icon} />
            </button>
          );
        })}
      </div>
      <button
        class="rx-trick"
        disabled={off || !d.canFeint}
        onClick={() => act("feint")}
      >
        <svg viewBox="0 0 42 36" aria-hidden="true">
          <path
            d="M5 26Q11 19 10 14A11 11 0 0 1 32 14Q31 19 37 26Z"
            fill="#ffdb85"
            stroke="#752e47"
            stroke-width="2.4"
          />
          <circle cx="21" cy="31" r="4" fill="#ffd46a" />
          <path d="M4 7 1 13M38 7l3 6" stroke="#fff8d2" stroke-width="3" />
        </svg>
        {d.canFeint
          ? "摇铃 · 让 TA 的灯假亮一次"
          : d.shown
            ? "快拍目标灯！"
            : "本局的铃已用过"}
      </button>
      <small>直接拍灯笼。拍早或拍错，TA 得 1 分。</small>
    </>
  );
}
function Chronos({ v, d, off, act, now, seat }: Scene) {
  const n = v.round ?? 0,
    elapsed = now - (d.start ?? Infinity),
    ready = elapsed >= 0,
    done = d.stop != null;
  const cue = n < 2 ? 2000 : n === 2 ? 1000 : 0,
    show = ready && !done && elapsed < cue;
  const disabled =
    off ||
    !ready ||
    done ||
    !v.blocks.find((b) => b.b === "buttons")?.items[0].on;
  return (
    <>
      <div class="rx-head">
        <b>
          第 {n + 1} / 5 回 ·{" "}
          {n < 2 ? "双拍校时" : n === 2 ? "单拍校时" : "无针夜航"}
        </b>
        <span>目标 {d.target} 秒</span>
      </div>
      <div class="rx-planet">
        <svg viewBox="0 0 320 210" aria-hidden="true">
          <g fill="#c0edf5">
            {list(38).map((i) => (
              <circle
                cx={(13 + i * 73) % 320}
                cy={(i * 23) % 207}
                r={i % 4 === 0 ? 1.5 : 0.6}
              />
            ))}
          </g>
          <circle cx="57" cy="55" r="24" fill="#f8bd88" />
          <path d="M35 60q14-18 44-11a23 23 0 0 1-44 11" fill="#ef8178" />
          <ellipse
            cx="57"
            cy="55"
            rx="36"
            ry="6"
            fill="none"
            stroke="#ffe2ac"
            stroke-width="3"
            transform="rotate(-20 57 55)"
          />
          <circle cx="259" cy="147" r="36" fill="#505fbb" />
          <path
            d="M232 128Q270 108 278 134Q292 155 277 161Q249 166 236 144Z"
            fill="#86cbe4"
          />
          <circle
            cx="160"
            cy="105"
            r="95"
            fill="#142c49"
            stroke="#65c6cb"
            stroke-width="2"
          />
          <g transform="translate(160 105)">
            {list(60).map((i) => (
              <path
                d={i % 5 ? "M0-89v5" : "M0-89v11"}
                stroke={i % 5 ? "#6991b2" : "#f7df98"}
                stroke-width={i % 5 ? 1.2 : 3}
                transform={"rotate(" + i * 6 + ")"}
              />
            ))}
            <circle
              r="69"
              fill="#203f59"
              stroke={ready && !done ? "#74fac1" : "#ffc078"}
              stroke-width="3"
            />
            {show && (
              <circle
                r="6"
                cy="-80"
                fill="#80ffcc"
                transform={"rotate(" + elapsed * 0.36 + ")"}
              />
            )}
          </g>
        </svg>
        <div>
          <small>
            {done
              ? d.staked
                ? "已押共振"
                : "已停表"
              : !ready
                ? "准备"
                : show
                  ? "校时"
                  : "默数中"}
          </small>
          <strong>
            {done
              ? ((d.stop ?? 0) / 1000).toFixed(2)
              : ready
                ? show
                  ? (elapsed / 1000).toFixed(1)
                  : "· · ·"
                : d.target}
          </strong>
          <small>
            {done
              ? "等 TA 停表"
              : !ready
                ? "绿灯时起算"
                : show
                  ? "秒"
                  : "凭感觉停表"}
          </small>
        </div>
      </div>
      <div class="rx-split">
        <button disabled={disabled} onClick={() => act("stop")}>
          普通停表<small>更准得 1 分</small>
        </button>
        <button
          disabled={disabled || !d.resonance}
          onClick={() => act("stop", { sync: true })}
        >
          共振停表<small>{d.resonance ? "共振成功得 2 分" : "机会用完"}</small>
        </button>
      </div>
      <small>
        共振每人限一次，取代普通计分。两人误差都在 0.4 秒内，停表相差不超过 0.25
        秒才得分。
      </small>
      {d.errors && (
        <div class="rx-review">
          {[seat, 1 - seat].map((i, j) => (
            <b>
              {j ? "TA" : "我"} ·{" "}
              {d.errors![i] === 0 ? "正好" : d.errors![i] > 0 ? "慢" : "快"}{" "}
              {(Math.abs(d.errors![i]) / 1000).toFixed(3)} 秒
            </b>
          ))}
        </div>
      )}
    </>
  );
}

const OrchardSky = memo(function OrchardSky({ dusk }: { dusk: boolean }) {
  return (
    <svg
      class="rx-barn"
      viewBox="0 0 320 73"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect width="320" height="73" fill={dusk ? "#ec9b6e" : "#96dff0"} />
      <circle cx={dusk ? 240 : 52} cy={dusk ? 32 : 22} r="16" fill="#fff5ac" />
      <path
        d="M0 49Q80-10 147 38Q196 54 257 27Q296 8 320 13V73H0"
        fill="#75b168"
      />
      <path d="M0 27Q120 94 233 39Q286 17 320 43V73H0" fill="#a2ca66" />
      <g stroke="#79402e" stroke-width="2.5" stroke-linejoin="round">
        <path d="M60 52V30L74 13H117L129 31V52Z" fill="#d4563b" />
        <path d="M90 52V30L74 12H116L131 29V52Z" fill="#e37143" />
        <path d="M55 30L73 9H119L135 30H91L74 13Z" fill="#54445c" />
        <path d="M67 52V36H82V52" fill="#753e36" stroke="#ffd797" />
        <path
          d="M68 37L82 52M68 52L82 37"
          stroke="#ffd797"
          stroke-width="1.3"
        />
        <rect x="70" y="23" width="9" height="7" fill="#ffe796" />
      </g>
      <path d="M0 55Q140 39 320 58V73H0Z" fill="#b9db78" />
      <g fill="#ffffff" opacity=".83">
        <path d="M133 20Q135 12 145 15Q154-2 170 15Q185 13 185 20Z" />
        <path d="M13 36Q18 21 29 27Q38 25 40 36Z" />
      </g>
      <g fill="none" stroke="#f8db98" stroke-width="5">
        <path d="M0 52Q124 60 320 51" />
        {list(17).map((i) => (
          <path d={"M" + i * 20 + " 44v19"} />
        ))}
      </g>
      <g fill="#528450">
        {[15, 181, 274, 303].map((x) => (
          <path d={"M" + x + " 68q-15-7-16-13l12 5 3-14 3 13 8-4-4 12"} />
        ))}
      </g>
    </svg>
  );
});
const Mole = memo(function Mole({
  type,
  gold,
}: {
  type?: string;
  gold: boolean;
}) {
  return (
    <svg viewBox="0 0 100 86" aria-hidden="true">
      <ellipse cx="50" cy="63" rx="47" ry="18" fill="#85ac50" />
      <ellipse cx="50" cy="59" rx="46" ry="18" fill="#e7b979" />
      <ellipse cx="50" cy="59" rx="41" ry="15" fill="#62372d" />
      <ellipse cx="50" cy="55" rx="37" ry="11" fill="#382622" />
      <path
        d="M14 75 5 62 19 68 16 54 25 66 33 62 26 76M79 76 72 68 80 70 83 60 86 68 99 62 88 76"
        fill="#619943"
      />
      {type === "🐹" ? (
        <g class="rx-pop">
          <path
            d="M18 64C7-2 94-3 82 64Q53 76 18 64"
            stroke="#663832"
            stroke-width="3"
            fill={gold ? "#ffbf28" : "#986346"}
          />
          <ellipse cx="50" cy="49" rx="25" ry="16" fill="#ffdfb7" />
          <path
            d="M31 35v5M69 35v5"
            stroke="#2e2225"
            stroke-width="6"
            stroke-linecap="round"
          />
          <path
            d="M44 53h12v10H44Z"
            fill="white"
            stroke="#6f3833"
            stroke-width="1.6"
          />
          <path
            d="M50 54V63M41 52q6 4 9 0q5 4 9 0"
            fill="none"
            stroke="#5b3536"
            stroke-width="2"
          />
          <ellipse cx="50" cy="44" rx="9" ry="6" fill="#ee827a" />
          <ellipse cx="48" cy="42" rx="4" ry="2" fill="#fff6de" />
          <path
            d="M23 47h7M70 47h7"
            stroke="#f38d7e"
            stroke-width="4"
            stroke-linecap="round"
          />
          {gold && (
            <path
              d="M34 22 29 4 43 11 50 1 57 11 71 4 66 22Q50 19 34 22"
              fill="#ffe567"
              stroke="#8e4e25"
              stroke-width="2.5"
            />
          )}
          {[27, 73].map((x) => (
            <g transform={"translate(" + x + " 65)"}>
              <ellipse
                rx="12"
                ry="8"
                fill="#ffbc91"
                stroke="#713d2d"
                stroke-width="2.4"
              />
              <path d="M-4 1v5M3 1v5" stroke="#b96249" stroke-width="2" />
            </g>
          ))}
        </g>
      ) : type === "刺" ? (
        <g class="rx-pop" transform="translate(50 38)">
          <g
            fill="#ff5c4d"
            stroke="#712934"
            stroke-width="2"
            stroke-linejoin="round"
          >
            {list(9).map((i) => (
              <path
                d="M-10-21 0-36 10-21"
                transform={"rotate(" + 40 * i + ")"}
              />
            ))}
            <circle r="25" />
          </g>
          <path
            d="M-14-5 -5-2M5-2 14-5M-6 11Q0 4 6 11"
            stroke="#491926"
            stroke-width="4"
            stroke-linecap="round"
            fill="none"
          />
        </g>
      ) : type === "果" ? (
        <g class="rx-pop">
          <g transform="rotate(20 50 40)" stroke="#713d2d" stroke-width="3">
            <path d="M28 36Q33 63 50 66Q70 60 72 36Z" fill="#ffbb56" />
            <path d="M23 35Q25 7 50 13Q72 7 77 35Q50 41 23 35" fill="#b16039" />
            <path
              d="M50 12V4M40 21l-4 6m15-6-4 6m15-6-4 6"
              stroke-linecap="round"
            />
            <path
              d="M40 45l3 8"
              stroke="#ffe3a4"
              stroke-width="5"
              stroke-linecap="round"
            />
          </g>
        </g>
      ) : null}
    </svg>
  );
});
function OrchardRace({ v, off, now, act, d, seat }: Scene) {
  const n = v.round ?? 0,
    gold = n % 5 === 0,
    until = (d.until ?? 0) - now,
    grid = v.blocks.find((b) => b.b === "grid")!;
  return (
    <>
      <div class="rx-head">
        <b>第 {Math.max(n, 1)} / 20 只</b>
        <span>
          {n < 6
            ? "晨光牧场"
            : n < 11
              ? "松果林"
              : n < 16
                ? "落日截击"
                : "双刺山谷"}
        </span>
      </div>
      <div class="rx-meadow">
        <OrchardSky dusk={n >= 11} />
        <div class="rx-track">
          <i
            style={{ width: 100 * clamp(until / (1300 - 35 * (n - 1))) + "%" }}
          />
        </div>
        <div class="rx-holes">
          {grid.cells.map((cell, i) => {
            const t =
              cell.t === "刺"
                ? "刺球"
                : cell.t === "果"
                  ? "松果"
                  : cell.t === "🐹"
                    ? gold
                      ? "黄金鼠"
                      : "地鼠"
                    : "空";
            return (
              <button
                aria-label={"第 " + (i + 1) + " 洞 " + t}
                disabled={off || !cell.on || until <= 0}
                onClick={() => act("whack", { i })}
              >
                <Mole key={n} type={cell.t} gold={gold} />
              </button>
            );
          })}
        </div>
        <b>
          {d.holder != null
            ? d.holder === seat
              ? "松果在手！快追地鼠"
              : "TA 抢了松果！快拦截"
            : d.haul
              ? (d.mole! >= 0 ? "上轮 · " : "") + d.haul
              : "普通鼠 +1 · 戴王冠的黄金鼠 +3"}
        </b>
      </div>
      <small>
        {n < 6
          ? "第 6 只起会出现松果和红色刺球。"
          : n < 11
            ? "先摘松果再敲同一只鼠，多得 2 分。别碰刺球。"
            : "松果连击 +2。抢在拿果的 TA 前打中，可截胡 +1。"}
      </small>
    </>
  );
}
function StarMemory({ d, v, act, off, seat }: Scene) {
  const len = d.length ?? 1,
    pos = d.pos ?? 0,
    preview = !!d.sequence;
  const can = v.turn === seat,
    grid = v.blocks.find((b) => b.b === "grid")!;
  const shift = len >= 6 ? len % 4 : 0;
  return (
    <>
      <div class="rx-head">
        <b>
          第 {len} 关 · {len < 3 ? "独奏" : len < 6 ? "二重奏" : "转盘合奏"}
        </b>
        <span>{d.shield ? "护盾 ×1" : "每过三关得护盾"}</span>
      </div>
      <div class="rx-stars">
        <b>
          {d.reverse ? "倒序 · 从右往左" : "顺序 · 从左往右"}
          {len >= 3 ? " · 交替点灯" : ""}
        </b>
        <div class="rx-score">
          {list(len).map((i) => {
            const target = d.reverse ? len - 1 - i : i;
            const mine = len < 3 ? can : ((target - pos) % 2 === 0) === can;
            const p = d.sequence?.[i];
            return (
              <span
                class={target === pos && !preview ? "active" : ""}
                style={{ background: p == null ? "" : padColor[p] }}
                aria-label={
                  p == null
                    ? "第" + (i + 1) + "盏"
                    : seals[p] + (mine ? "我" : "TA")
                }
              >
                {p != null ? (
                  <svg viewBox="-25 -25 50 50" aria-hidden="true">
                    <SymbolPath i={p} />
                  </svg>
                ) : target < pos ? (
                  "✓"
                ) : (
                  target + 1
                )}
                {len >= 3 && <small>{mine ? "我" : "TA"}</small>}
              </span>
            );
          })}
        </div>
        <div class="rx-pads">
          {grid.cells.map((cell, i) => (
            <button
              class={i === d.faded ? "miss" : ""}
              disabled={off || !cell.on}
              aria-label={seals[i] + "灯"}
              style={{ "--rx-c": padColor[i], order: (i + shift) % 4 }}
              onClick={() => act("pad", { i })}
            >
              <svg viewBox="-38 -38 76 76" aria-hidden="true">
                <circle r="34" stroke="#fcfcff" stroke-width="2" fill="none" />
                <circle r="29" fill={padColor[i]} />
                <SymbolPath i={i} />
              </svg>
            </button>
          ))}
        </div>
        {preview ? (
          <button
            class="rx-go"
            disabled={off || !can}
            onClick={() => act("go")}
          >
            {can ? "记住了，开始" : "等 TA 开始"}
          </button>
        ) : (
          <div class="rx-now">
            {(d.faded ?? -1) >= 0
              ? "护盾抵消一次失误 · 再试一次"
              : (can ? "你" : "TA") + "点第 " + (pos + 1) + " 盏"}
          </div>
        )}
      </div>
      <small>
        {len < 3
          ? "第 3 关起，每人轮流点一盏。"
          : "每三关倒序，通过倒序关获得一次容错。第 6 关起灯盘换位。"}
      </small>
    </>
  );
}

function Compass({ d, v, act, off, now, seat }: Scene) {
  const n = 1 + (v.score?.[seat] ?? 0),
    grid = v.blocks.find((b) => b.b === "grid")!;
  const wait = now < (d.padWait ?? 0);
  return (
    <>
      <div class="rx-head">
        <b>
          第 {Math.ceil(n / 5)} 海域 · 找 {n}
        </b>
        <span>
          {wait ? "触礁！停半拍" : d.clean ? "可夺旗" : "失误 · 下段可夺旗"}
        </span>
      </div>
      <div class="rx-chart">
        <svg viewBox="0 0 320 68" aria-hidden="true">
          <path d="M0 33Q70 34 110 19T228 22T320 31V68H0Z" fill="#3b9cbb" />
          <path d="M0 40Q80 18 170 39T320 26V68H0Z" fill="#266c90" />
          <path
            d="M0 49Q130 40 194 55T320 43M0 57Q80 74 205 62T320 56"
            fill="none"
            stroke="#8bded9"
            stroke-dasharray="15 9"
            stroke-width="2"
          />
          {d.flags?.map((f, i) => (
            <g transform={"translate(" + (32 + i * 63) + " 23)"}>
              <path d="M-23 16Q-20 4 0 8Q20 6 21 16Z" fill="#fee4a8" />
              <path d="M-3-15V11" stroke="#423c47" stroke-width="2.4" />
              <path
                d="M-3-16 17-10-3-4Z"
                stroke="#453f52"
                stroke-width="1.6"
                fill={
                  f == null ? "#fff5c5" : f === seat ? "#ff794b" : "#6884ff"
                }
              />
            </g>
          ))}
          {[seat, 1 - seat].map((k, j) => (
            <g
              class="rx-boat"
              style={{
                transform:
                  "translate(" +
                  (13 + (v.score?.[k] ?? 0) * 11.7) +
                  "px," +
                  (43 + 15 * j) +
                  "px)",
              }}
            >
              <path
                d="M-10 0H12L7 6H-7Z"
                fill={j ? "#acbfff" : "#ff855a"}
                stroke="#243e57"
                stroke-width="1.5"
              />
              <path d="M-2-13V-2H9Z" fill="#fff7d8" />
            </g>
          ))}
        </svg>
        <div class="rx-grid">
          {grid.cells.map((c, i) => (
            <button
              key={i}
              class={
                (c.dim ? "visited " : "") +
                (Number(c.t) % 5 === 0 ? "rx-checkpoint" : "")
              }
              style={{ order: d.order?.[i] }}
              disabled={off || wait || !c.on}
              onClick={() => act("find", { i, tide: d.tide })}
            >
              {c.t}
            </button>
          ))}
        </div>
        <div class="rx-head">
          <b>橙船 · 我 {n - 1}</b>
          <span>潮汐 {d.tide}</span>
          <b>蓝船 · TA {v.score?.[1 - seat]}</b>
        </div>
      </div>
      <small>
        每段 5 个数，先无失误抵达可夺旗，让对方的行或列错位。第 10、20
        个数后海图转向。
      </small>
    </>
  );
}
const Flask = memo(function Flask({
  glass,
  word,
  cap,
}: {
  glass: string;
  word: string;
  cap: number;
}) {
  return (
    <svg class="rx-bottle" viewBox="0 0 290 174" aria-hidden="true">
      <g fill="#ffe185">
        {list(13).map((i) => (
          <path
            transform={
              "translate(" +
              (i % 2 ? 25 + i * 6 : 205 + i * 5) +
              " " +
              (((i * 47) % 119) + 15) +
              ")"
            }
            d="M0-5 1-1 5 0 1 1 0 5-1 1-5 0-1-1Z"
          />
        ))}
      </g>
      {[21, 57, 228, 267].map((x, i) => (
        <g transform={"translate(" + x + " " + (i % 2 ? 107 : 122) + ")"}>
          <rect width="13" x="-6" y="-5" height="9" fill="#e2a46e" />
          <path
            d="M-7 3H7V19Q26 46 8 49H-8Q-26 46-7 19Z"
            fill={ink[i]}
            stroke="#fff8cb"
            stroke-width="2"
          />
          <path
            d="M-14 29Q-1 34 14 29M-6 21 5 9"
            stroke="white"
            stroke-width="2"
            fill="none"
          />
        </g>
      ))}
      <ellipse cx="145" cy="163" rx="91" ry="9" fill="#2a244d" />
      <path
        d="M125 24H165V44C265 89 216 163 179 163H111C74 163 25 89 125 44Z"
        stroke="#e1eafb"
        stroke-width="4"
        fill="#9cd5ef"
        fill-opacity=".35"
      />
      <path
        d="M82 85Q122 67 160 83T209 83Q228 134 179 156H111Q61 129 82 85"
        fill={glass}
      />
      <path
        d="M80 85Q110 66 160 83T209 83"
        stroke="#fff9dc"
        stroke-width="3"
        fill="none"
      />
      <rect
        x="117"
        width="56"
        y="5"
        height="24"
        rx="6"
        fill={ink[cap]}
        stroke="#fff8dd"
        stroke-width="3"
      />
      <rect
        x="113"
        width="64"
        y="27"
        height="9"
        rx="4"
        fill="#bce4ed"
        stroke="#e4f6fb"
        stroke-width="3"
      />
      <path
        d="M114 58Q95 68 92 79M85 94Q80 111 92 123"
        stroke="#fff9eb"
        stroke-width="6"
        stroke-linecap="round"
        fill="none"
      />
      <circle
        cx="145"
        cy="112"
        r="31"
        fill={glass}
        stroke="#fffbdd"
        stroke-width="3"
      />
      <text
        x="145"
        y="126"
        text-anchor="middle"
        font-weight="900"
        font-size="39"
        fill="#302431"
      >
        {word}
      </text>
    </svg>
  );
});
function Alchemy({ v, d, act, off }: Scene) {
  const cell = v.blocks.find((b) => b.b === "grid")!.cells[0],
    choices = v.blocks.find((b) => b.b === "choices")!.items;
  const layers = d.layers ?? [],
    step = d.step ?? 0;
  return (
    <>
      <div class="rx-head">
        <b>
          第 {(v.round ?? 0) + 1} / 10 瓶 ·{" "}
          {["单色", "双色", "三色"][layers.length - 1]}调配
        </b>
        <span>
          TA {d.blocked ? "已失误" : d.rivalStep + " / " + layers.length}
        </span>
      </div>
      <div class="rx-apothecary">
        <div class="rx-recipe">
          {layers.map((l, i) => (
            <b class={i === step ? "here" : ""}>
              {i < step ? "✓ " : i + 1 + " "}
              {["底色", "文字", "瓶塞"][l]}
            </b>
          ))}
        </div>
        <Flask cap={d.cap ?? 0} glass={cell.bg!} word={cell.t!} />
      </div>
      <div class="rx-mixer">
        {choices.map((opt, i) => (
          <button
            disabled={off || opt.on === false}
            onClick={() => act("ink", { v: opt.v, step })}
          >
            <i style={{ background: ink[i] }} />
            {opt.t}
          </button>
        ))}
      </div>
      <small>
        {layers.length > 1
          ? "按上方顺序调配，TA 的顺序和你相反。先调完得 1 分。"
          : "看准配方再挑色。第 5 瓶加入瓶塞，后面还有多色连调。"}
      </small>
    </>
  );
}
function Drum({ v, seat, act, off, now, d }: Scene) {
  const btn = v.blocks.find((b) => b.b === "buttons")!.items,
    n = Number(btn[0].t),
    ms = d.roundMs ?? 6000;
  const remain = clamp(((d.deadline ?? now + ms) - now) / ms);
  return (
    <>
      <div class="rx-head">
        <b>
          {n < 30 ? "初鼓" : n < 60 ? "回弹" : "疾风双拍"} · {n} / 99
        </b>
        <span>每拍 {ms / 1000} 秒</span>
      </div>
      <div class="rx-night">
        <svg viewBox="0 0 320 140" aria-hidden="true">
          <g fill="#f7c566">
            {list(17).map((i) => (
              <circle
                cx={(i * 43) % 316}
                cy={(i * 37) % 99}
                r={i % 3 === 0 ? 2 : 1}
              />
            ))}
          </g>
          {[42, 278].map((x, i) => (
            <g transform={"translate(" + x + " 48)"}>
              {list(10).map((j) => (
                <path
                  d="M0-11V-25"
                  transform={"rotate(" + 36 * j + ")"}
                  stroke={i ? "#ff9c81" : "#7fe0b6"}
                  stroke-width="3"
                  stroke-linecap="round"
                />
              ))}
            </g>
          ))}
          <path d="M0 106Q75 74 142 105T320 93V140H0Z" fill="#ab435c" />
          <g transform="translate(160 70)">
            <circle r="65" fill="#7e273f" />
            <circle r="58" stroke="#e76b55" stroke-width="8" fill="#ffe4af" />
            <circle
              r="62"
              stroke-width="6"
              fill="none"
              stroke={remain > 0.27 ? "#87f5c7" : "#ff744c"}
              pathLength="100"
              stroke-dasharray={remain * 100 + " 100"}
              transform="rotate(-90)"
            />
            {list(20).map((i) => (
              <circle
                cy="-48"
                r="2.5"
                fill="#963c37"
                transform={"rotate(" + i * 18 + ")"}
              />
            ))}
          </g>
          {[61, 259].map((x, i) => (
            <g
              transform={
                "translate(" + x + " 103) rotate(" + (i ? 26 : -26) + ")"
              }
            >
              <path
                d="M0-29V30"
                stroke="#4b283e"
                stroke-width="14"
                stroke-linecap="round"
              />
              <path
                d="M0-29V30"
                stroke={v.turn === seat ? "#ffd592" : "#bf98af"}
                stroke-width="9"
                stroke-linecap="round"
              />
              <circle
                cy="-28"
                r="13"
                stroke="#5b2b46"
                stroke-width="3"
                fill={v.turn === seat ? "#f3594a" : "#96678c"}
              />
            </g>
          ))}
        </svg>
        <strong>{n}</strong>
      </div>
      <div class="rx-drums">
        {btn.map((b, i) => (
          <button
            disabled={off || !b.on || remain <= 0}
            onClick={() => act(b.cmd, b.p)}
          >
            <b>{i === 0 ? n : d.follow ? "● ●" : "●"}</b>
            {i === 0 ? "报数" : b.t}
          </button>
        ))}
      </div>
      <small>
        {n < 30
          ? "含 7 或 7 的倍数拍手，否则报数。30 起，拍中倍数要再来一拍。"
          : n < 60
            ? "含 7 或 7 的倍数拍手。倍数会弹回自己，60 起倍数改为双拍。"
            : "7 的倍数连点两次拍手并弹回，其他含 7 拍一次，其余报数。"}
      </small>
    </>
  );
}
function Arithmetic({ v, off, act, d, seat }: Scene) {
  const [answer, setAnswer] = useState("");
  const [course, setCourse] = useState("×");
  const [pad, setPad] = useState("");
  const blocked = off || !v.blocks.some((b) => b.b === "input");
  const tap = (k: string) => {
    if (blocked) return;
    if (k === "确认") {
      if (answer) void act("answer", { text: answer, course });
    } else
      setAnswer((prev) =>
        k === "退格" ? prev.slice(0, -1) : (prev + k).slice(0, 5),
      );
  };
  const latest = useLatest(tap);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        typing(e.target) ||
        document.querySelector('dialog[open],[role="dialog"]')
      )
        return;
      const k = /^\d$/.test(e.key)
        ? e.key
        : e.key === "Backspace"
          ? "退格"
          : e.key === "Enter"
            ? "确认"
            : null;
      if (k) {
        e.preventDefault();
        latest.current(k);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const n = (v.round ?? 0) + 1;

  return (
    <>
      <div class="rx-head">
        <b>
          第 {n} / 10 站 · {n <= 3 ? "起飞" : n <= 6 ? "逆风" : "穿云"}
        </b>
        <span>
          {d.inverse
            ? "逆算"
            : n <= 3
              ? "加减"
              : d.course === "×"
                ? "乘法航线"
                : "除法航线"}
        </span>
      </div>
      <div class="rx-flight">
        <svg viewBox="0 0 320 145" aria-hidden="true" class="race-sky">
          <rect
            width="320"
            height="145"
            fill={n <= 3 ? "#65c8e6" : n <= 6 ? "#b287bf" : "#303861"}
          />
          <circle cx="246" cy="33" r="25" fill="#fff3af" />
          {[0, 1, 2, 3].map((i) => (
            <path
              transform={
                "translate(" +
                (((i * 77 + 20 * n) % 380) - 60) +
                " " +
                [72, 8, 21, 88][i] +
                ")"
              }
              fill="#fff9df"
              opacity=".8"
              d="M0 25q0-13 20-11q15-27 30 0q20-4 22 11Z"
            />
          ))}
          <path
            d="M0 119L76 82 128 119 210 83 254 107 320 74V145H0Z"
            fill="#487895"
          />
          <path
            d="M0 99L90 138 127 108 168 133 234 106 320 125V145H0"
            fill="#264a65"
          />
          <path
            d="M295 7V145"
            stroke="#fff9df"
            stroke-width="3"
            stroke-dasharray="5 4"
          />
          <path d="M295 8l23 10-23 10Z" fill="#ff7855" />
          {[seat, 1 - seat].map((k, j) => (
            <g
              class="rx-boat"
              style={{
                transform:
                  "translate(" +
                  (6 + Math.min(10, v.score?.[k] ?? 0) * 24) +
                  "px," +
                  (40 + j * 56) +
                  "px)",
              }}
            >
              <path
                d="M-280 3H0"
                stroke="#fff"
                stroke-width="4"
                stroke-dasharray="11 5"
              />
              <path
                d="M3 -4L0-19H8L18-5H39Q53-4 55 2Q52 10 23 10L3 6Z"
                fill={j ? "#508aff" : "#ff7a3e"}
                stroke="#342944"
                stroke-width="2.5"
                stroke-linejoin="round"
              />
              <path
                d="M23-5Q29-26 42-5M27 3L12 18H23L42 4"
                fill="#fff6cc"
                stroke="#513942"
                stroke-width="2"
              />
              <path
                d="M55 -9V14"
                stroke="#343553"
                stroke-width="3"
                stroke-linecap="round"
              />
              <circle cx="55" cy="2" r="4" fill="#ffe777" />
            </g>
          ))}
        </svg>
        <div>
          <strong>{v.blocks.find((b) => b.b === "text")?.text}</strong>
          <output aria-label="答案">{answer || "＿"}</output>
        </div>
      </div>
      {d.blocked ? (
        <button
          disabled={off || !d.retry}
          class="rx-retry"
          onClick={() => act("retry")}
        >
          {d.retry ? "用一次改答机会" : "等 TA 完成这题"}
        </button>
      ) : n >= 3 && n < 10 ? (
        <div class="rx-route">
          <b>抢到可定下题</b>
          {["×", "÷"].map((c) => (
            <button
              aria-pressed={c === course}
              disabled={off}
              onClick={() => setCourse(c)}
            >
              {c === "×" ? "乘法" : "除法"}
            </button>
          ))}
        </div>
      ) : null}
      <div
        class="rx-keys"
        onPointerDown={(e) => {
          if (e.isPrimary) setPad((e.target as Element).textContent || "");
        }}
        onPointerUp={() => setPad("")}
        onPointerCancel={() => setPad("")}
        onPointerLeave={() => setPad("")}
      >
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "退格", "0", "确认"].map(
          (k) => (
            <button
              type="button"
              data-depressed={pad === k}
              disabled={blocked || (k.length > 1 && !answer)}
              onClick={() => tap(k)}
            >
              {k}
            </button>
          ),
        )}
      </div>
      <small>
        {n < 10
          ? "橙机是你。第 3 题起，抢答成功可选下题运算，自己要逆算。"
          : "最终站 · 双方都要逆推，先解出方框中的数即可得分。"}
      </small>
    </>
  );
}

const games: Record<string, (p: Scene) => preact.JSX.Element> = {
  "m-quickdraw": Festival,
  "m-stopwatch": Chronos,
  "m-simon": StarMemory,
  "m-whack": OrchardRace,
  "m-schulte": Compass,
  "m-mathrace": Arithmetic,
  "m-stroop": Alchemy,
  "m-pat7": Drum,
};
export default function ReflexArcade(props: Scene) {
  const Game = games[props.id];
  const log = props.v.blocks.find((b) => b.b === "log")?.lines;
  return (
    <div class={"rx " + props.id}>
      <Game
        {...props}
        key={
          props.id === "m-mathrace"
            ? props.v.round + "-" + props.d.retry
            : "board"
        }
      />
      {!!log?.length && <small class="rx-result">{log[0]}</small>}
    </div>
  );
}
