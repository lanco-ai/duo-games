import "./table42.css";
import { useEffect, useState,useRef } from "preact/hooks";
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
function LanternFox({ icon }: { icon: number }) {
  const lit = icon >= 0;
  return (
    <svg
      viewBox="0 0 144 188"
      aria-hidden="true"
      class={"rx-lamp " + (lit ? "lit" : "")}
    >
      <path d="M72 0V154" stroke="#ffe4a9" stroke-width="4" />
      <g stroke="#482239" stroke-width="3.2" stroke-linejoin="round">
        <path d="M49 135h46v14H49zM72 150l-10 26h20Z" fill="#e97244" />
        <path
          d="M22 71L13 15Q41 18 54 42Q72 37 90 42Q103 18 131 15L122 71C171 176 -27 176 22 71Z"
          fill={lit ? "#fff7c5" : "#ffe0bc"}
        />
        <path
          fill="#cc4241"
          stroke="none"
          d="M28 61L22 25Q36 29 45 46ZM116 61l6-36q-14 4-23 21ZM61 44l11 20 11-20M12 83l20 16-19-5M132 83l-20 16 19-5"
        />
        <path
          d="M22 79q12-14 24 0m52 0q12-14 24 0M68 86h8l-4 3z"
          fill="none"
          stroke-linecap="round"
        />
        <circle
          cx="72"
          cy="116"
          r="24"
          fill={lit ? "#bd3249" : "#633950"}
          stroke="#e69740"
        />
      </g>
      {lit ? (
        <g transform="translate(72 116) scale(.8)" fill="#fff5bd">
          <SymbolPath i={icon} />
        </g>
      ) : (
        <path d="M61 116h22" stroke="#d09877" stroke-width="4" />
      )}
    </svg>
  );
}
function Shrine() {
  return (
    <svg
      class="rx-sky"
      viewBox="0 0 320 240"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <circle cx="244" cy="65" r="49" fill="#fff0b8" />
      {[0, 1, 2].map((j) => (
        <path
          transform={"translate(" + -j * 22 + " " + j * 22 + ")"}
          d="M0 113Q40 68 90 105L178 51 290 133 390 89V250H0Z"
          fill={["#dc8182", "#a65771", "#403058"][j]}
        />
      ))}
      <path d="M0 211H320V240H0Z" fill="#263251" />
      {list(20).map((i) => (
        <path
          d={
            "M" +
            ((i * 73) % 320) +
            " " +
            (212 + ((i * 19) % 28)) +
            "h" +
            (9 + (i % 4) * 5)
          }
          stroke="#ffb77a"
          stroke-width="2"
        />
      ))}
      {[20, 297].map((x) => (
        <g transform={"translate(" + x + " 0)"}>
          <path d="M0 8V215" stroke="#872b39" stroke-width="13" />
          <path d="M-3 8V215" stroke="#ee553b" stroke-width="6" />
          <path d="M0 185V215" stroke="#322136" stroke-width="16" />
        </g>
      ))}
      <path d="M0 7Q160 28 320 7M4 29H316" stroke="#d34239" stroke-width="9" />
      <path d="M0 3Q160 19 320 3" stroke="#45213a" stroke-width="9" />
    </svg>
  );
}
function Festival({ d, v, act, off }: Scene) {
  const n = v.round ?? 0,
    flower = n >= 2 && n % 2 === 0;
  const buttons = v.blocks.find((b) => b.b === "buttons")!.items;
  return (
    <>
      <div class="rx-head">
        <b>狐面神社 · 第 {n + 1} 回</b>
        <span>{["单面", "单面", "双面", "三面", "三面"][n]} / 先赢三回</span>
      </div>
      <div class="rx-festival">
        <Shrine />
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
              <LanternFox icon={icon} />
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
      <small>
        只拍面具下的{flower ? "花朵" : "爱心"}。拍早或拍错，TA 得 1 分。
      </small>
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
  const [held, setHeld] = useState(-1);
  return (
    <>
      <div class="rx-head">
        <b>
          第 {n + 1} / 5 回 ·{" "}
          {n < 2 ? "双拍发车" : n === 2 ? "单拍进站" : "盲停末班车"}
        </b>
        <span>目标 {d.target} 秒</span>
      </div>
      <div class="rx-rail">
        <svg viewBox="0 0 320 183" aria-hidden="true">
          <circle cx="248" cy="46" r="34" fill="#ffe7ac" />
          {list(25).map((i) => (
            <g
              transform={
                "translate(" + i * 14 + " " + (35 + ((i * 41) % 67)) + ")"
              }
            >
              <rect
                width="17"
                height="91"
                fill={i % 2 ? "#625482" : "#484877"}
              />
              {list(i % 4).map((k) => (
                <rect x="3" y={k * 9 + 4} width="6" height="4" fill="#ffc98a" />
              ))}
            </g>
          ))}
          <path d="M0 121H320V183H0" fill="#1b2748" />
          {[42, 245].map((x) => (
            <path
              d={"M" + x + " 10v121m-13-100h26"}
              stroke="#293053"
              stroke-width="4"
            />
          ))}
          <path
            d="M0 16Q122 53 320 15"
            fill="none"
            stroke="#293053"
            stroke-width="2"
          />
          <path d="M0 144H320M0 153H320" stroke="#7d849c" stroke-width="3" />
          <g
            style={{
              transform:
                "translateX(" +
                (show
                  ? Math.min(1, elapsed / cue) * 116 - 70
                  : done
                    ? 135
                    : ready
                      ? 46
                      : -70) +
                "px)",
            }}
          >
            <rect
              x="3"
              y="69"
              width="186"
              height="70"
              rx="17"
              fill="#f8d49c"
              stroke="#1c2742"
              stroke-width="4"
            />
            <path d="M4 115H188V125H4" fill="#cb4948" />
            {list(6).map((i) => (
              <rect
                x={i * 30 + 10}
                y="80"
                width="22"
                height="27"
                rx="4"
                fill={i === 5 ? "#8ac9cf" : "#354160"}
              />
            ))}
            {[25, 51, 145, 171].map((x) => (
              <circle
                cx={x}
                cy="138"
                r="8"
                fill="#768095"
                stroke="#161d30"
                stroke-width="5"
              />
            ))}
            <circle cx="181" cy="121" r="5" fill="#fff" />
          </g>
          <rect x="262" y="55" width="29" height="60" rx="12" fill="#181f3c" />
          <path d="M276 108v41" stroke="#181f3c" stroke-width="7" />
          <circle
            cx="276"
            cy="71"
            r="9"
            fill={ready && !done ? "#412838" : "#ff5a55"}
          />
          <circle
            cx="276"
            cy="97"
            r="9"
            fill={ready && !done ? "#79fcc3" : "#304458"}
          />
          <path
            d="M0 171H320"
            stroke="#ffc278"
            stroke-width="4"
            stroke-dasharray="21 8"
          />
        </svg>
        <div>
          <span>
            {done ? "到站" : ready ? (show ? "发车" : "默数中") : "等绿灯"}
          </span>
          <strong>
            {done
              ? ((d.stop ?? 0) / 1000).toFixed(2)
              : show
                ? (elapsed / 1000).toFixed(1)
                : ready
                  ? "· · ·"
                  : d.target}{" "}
            秒
          </strong>
          <span>{done ? "等 TA" : "目标 " + d.target + " 秒"}</span>
        </div>
      </div>
      {n > 0 && (
        <button
          class="rx-brake"
          disabled={disabled}
          onPointerDown={(e) => {
            if (!disabled && e.isPrimary) {
              e.currentTarget.setPointerCapture(e.pointerId);
              setHeld(n);
            }
          }}
          onPointerCancel={() => setHeld(-1)}
          onPointerUp={(e) => {
            if (held === n && e.isPrimary && !disabled)
              void act("stop", { exact: true });
            setHeld(-1);
          }}
          onClick={(e) => {
            if (e.detail === 0 && !disabled) void act("stop", { exact: true });
          }}
        >
          {held === n ? "松手刹车" : "按住，准点松手"} · ±0.15 秒内得 2 分
        </button>
      )}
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
        共振限一次，双方误差 ≤0.4 秒且相差 ≤0.25 秒得分。
        {n === 0 ? "第二站解锁手刹。" : "手刹和共振失手均为 0 分。"}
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

const Mole = memo(function Mole({
  type,
  gold,
}: {
  type?: string;
  gold: boolean;
}) {
  return (
    <svg viewBox="0 0 100 86" aria-hidden="true">
      <g stroke="#191735" stroke-width="3">
        <path d="M5 56h90v11c0 21-90 21-90 0Z" fill="#664990" />
        <ellipse
          cx="50"
          cy="55"
          rx="45"
          ry="20"
          fill={gold ? "#ffdc78" : "#70d4de"}
        />
        <ellipse cx="50" cy="55" rx="37" ry="14" fill="#241c44" />
        <path
          d="M18 67q30 11 64 0"
          stroke="#ebffff"
          stroke-width="3"
          fill="none"
        />
      </g>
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
            ? "月球基地"
            : n < 11
              ? "松果卫星"
              : n < 16
                ? "星环截击"
                : "双刺陨石带"}
        </span>
      </div>
      <div class="rx-meadow">
        <div class="rx-streak">
          {[seat, 1 - seat].map((x, j) => (
            <div>
              {j ? "TA" : "我"}
              {list(3).map((k) => (
                <i class={(d.chain?.[x] ?? 0) > k ? "got" : ""} />
              ))}
              <b>×{d.chain?.[x]}</b>
            </div>
          ))}
        </div>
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
        连中三只或打断 TA 的两连都多 1 分。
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
          <svg class="rx-compass" viewBox="0 0 260 260" aria-hidden="true">
            {[125, 116, 78, 62, 38].map((r) => (
              <circle
                cx="130"
                cy="130"
                r={r}
                fill="none"
                stroke="#fdcb85"
                stroke-opacity=".65"
                stroke-width={r === 116 ? 3 : 1}
              />
            ))}
            {list(16).map((i) => (
              <path
                transform={"rotate(" + i * 22.5 + " 130 130)"}
                d="M130 14L124 30 130 42 136 30Z"
                fill={i % 2 ? "#fed891" : "#e29393"}
              />
            ))}
            <path
              d="M130 80L142 118 180 130 142 142 130 180 118 142 80 130 118 118Z"
              fill="#ffe1a5"
            />
          </svg>
          <strong>
            {pos + 1}
            <small> / {len}</small>
          </strong>
          {grid.cells.map((cell, i) => (
            <button
              class={
                (i === d.faded ? "miss " : i === d.beacon ? "guide " : "") +
                "slot" +
                ((i + shift) % 4)
              }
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
            {d.shield && !can ? (
              <button disabled={off} onClick={() => act("guide")}>
                用护盾替 TA 照亮这一盏
              </button>
            ) : d.beacon != null ? (
              "引路灯 · " + seals[d.beacon]
            ) : (d.faded ?? -1) >= 0 ? (
              "护盾抵消一次失误 · 再试一次"
            ) : (
              (can ? "你" : "TA") + "点第 " + (pos + 1) + " 盏"
            )}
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
          <svg viewBox="0 0 300 300" class="rx-chart-line" aria-hidden="true">
            {[seat, 1 - seat].map((k, j) => {
              const steps = list(v.score?.[k] ?? 0).map(
                (i) =>
                  d.order?.[
                    grid.cells.findIndex((c) => Number(c.t) === i + 1)
                  ] ?? 0,
              );
              return (
                <polyline
                  points={steps
                    .map((i) =>
                      [
                        30 + (i % 5) * 60,
                        30 + Math.floor(i / 5) * 60 + j * 6,
                      ].join(","),
                    )
                    .join(" ")}
                  stroke={j ? "#7879ff" : "#ff8e59"}
                  stroke-width="5"
                  stroke-dasharray={j ? "8 4" : undefined}
                  fill="none"
                />
              );
            })}
          </svg>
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
              <svg viewBox="0 0 60 60" aria-hidden="true">
                <path
                  d="M5 25Q13 11 22 12L27 7Q52 4 53 27T40 50Q24 55 12 48T5 25"
                  fill={
                    c.dim ? "#217e87" : Number(c.t) % 5 ? "#ffe5ae" : "#ffb549"
                  }
                  stroke={c.dim ? "#88e5dd" : "#fffae8"}
                  stroke-width="3"
                />
                <path
                  d="M7 45Q18 57 41 52M1 30Q0 20 8 15"
                  stroke="#a0ebe4"
                  fill="none"
                  stroke-width="2.2"
                />
              </svg>
              <b>{c.t}</b>
              {(v.score?.[1 - seat] ?? 0) >= Number(c.t) && <i />}
            </button>
          ))}
        </div>
        <div class="rx-head">
          <b>橙船 · 我 {n - 1}</b>
          {d.resource && d.tide ? (
            <button
              class="rx-anchor"
              disabled={off}
              onClick={() => act("anchor")}
            >
              抛锚复位 ×1
            </button>
          ) : (
            <span>潮汐 {d.tide}</span>
          )}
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
function Sundae({
  cap,
  glass,
  word,
}: {
  cap: number;
  glass: string;
  word: string;
}) {
  return (
    <svg viewBox="0 0 320 200" aria-label={"底色见冰淇淋，标签" + word}>
      <ellipse cx="160" cy="187" rx="80" ry="8" fill="#78384855" />
      <g stroke="#592f43" stroke-width="3" stroke-linejoin="round">
        <path
          d="M152 136V165L124 181Q121 188 160 188T196 181L168 165V136"
          fill="#b7eef1"
        />
        <path d="M92 95Q96 157 160 158Q224 157 228 95Z" fill="#fbf2cd" />
        <path
          d="M119 110L135 146M201 110L185 146"
          stroke="#f19772"
          stroke-width="6"
        />
        <path d="M192 79L221 18 232 23 208 95" fill="#fff5cf" />
        <path d="M220 28l7 10m-14 5 8 10m-15 4 8 10" stroke="#e65c60" />
        <path
          d="M89 98Q72 82 99 75Q96 39 136 47Q154 21 182 43Q221 34 218 70Q247 77 231 98Q226 108 218 102V118A7 7 0 0 1 204 118V98Q192 93 181 102T150 97Q138 89 130 101Q123 114 112 101Z"
          fill={glass}
        />
        <path
          d="M112 68q7-14 19-10m27-9 10 1m18 5 7 6"
          fill="none"
          stroke="white"
          stroke-width="6"
          stroke-linecap="round"
        />
        <circle cx="155" cy="26" r="18" fill={ink[cap]} />
        <path d="M154 13q9-12 20-10" fill="none" />
        <rect x="131" y="108" width="58" height="42" rx="17" fill="#fffee9" />
      </g>
      <text
        x="160"
        y="139"
        font-size="29"
        fill="#452747"
        text-anchor="middle"
        font-weight="bold"
      >
        {word}
      </text>
    </svg>
  );
}
function Alchemy({ v, d, act, off }: Scene) {
  const cell = v.blocks.find((b) => b.b === "grid")!.cells[0],
    choices = v.blocks.find((b) => b.b === "choices")!.items;
  const layers = d.layers ?? [],
    step = d.step ?? 0;
  return (
    <>
      <div class="rx-head">
        <b>
          第 {(v.round ?? 0) + 1} / 10 杯 ·{" "}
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
              {["冰淇淋", "标签", "糖球"][l]}
            </b>
          ))}
        </div>
        <Sundae cap={d.cap ?? 0} glass={cell.bg!} word={cell.t!} />
      </div>
      {d.resource && (
        <button disabled={off} onClick={() => act("rinse")}>
          倒掉重做 · 每人一次
        </button>
      )}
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
          : "看准配方再挑色。第 5 杯加入糖球，后面还有多色连调。"}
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
        <svg viewBox="0 0 320 136" aria-hidden="true">
          <path d="M0 100Q50 45 110 100T235 87T330 83V136H0" fill="#ad3640" />
          {[0, 1].map((j) => (
            <g transform={j ? "translate(320 0)scale(-1 1)" : ""}>
              <path d="M12 12L100 108" stroke="#db7645" stroke-width="3" />
              <path d="M27 30L61 67 16 69Z" fill="#ffd164" />
              <g
                transform="rotate(-15 88 71)"
                stroke="#481e32"
                stroke-width="3"
              >
                <path
                  d="M43 70Q27 19 76 27L84 15 94 26Q132 25 121 74Q134 104 98 111T46 98Z"
                  fill={j ? "#51bcb0" : "#ed5141"}
                />
                <path
                  d="M44 69Q28 91 61 99L105 97Q132 88 117 65"
                  fill="#fecc60"
                />
                <path d="M52 78Q77 90 112 77Q90 106 52 78" fill="#fff9cb" />
                {[57, 101].map((x) => (
                  <g>
                    <circle cx={x} cy="55" r="22" fill="#fff4cc" />
                    <circle cx={x + 3} cy="56" r="12" fill="#44243a" />
                    <circle
                      cx={x + 5}
                      cy="52"
                      r="5"
                      fill="white"
                      stroke="none"
                    />
                  </g>
                ))}
                <ellipse cx="80" cy="69" rx="14" ry="8" fill="#dc4e47" />
              </g>
            </g>
          ))}
          <circle
            cx="160"
            cy="68"
            r="54"
            fill="#ffeba8"
            stroke="#732440"
            stroke-width="10"
          />
          <circle
            cx="160"
            cy="68"
            r="54"
            fill="none"
            stroke={remain > 0.25 ? "#5cfcc3" : "#f95931"}
            stroke-width="7"
            pathLength="100"
            stroke-dasharray={remain * 100 + " 100"}
            transform="rotate(-90 160 68)"
          />
        </svg>
        <strong>{n}</strong>
      </div>
      <div class="rx-notes">
        {list(7).map((k) => (
          <b class={k === 2 ? "active" : ""}>
            {n + k < 3 || n + k > 101 ? "·" : n + k - 2}
          </b>
        ))}
      </div>
      <div class="rx-drums">
        {btn.map((b, i) => (
          <button
            disabled={off || !b.on || remain <= 0}
            onClick={() => act(b.cmd, b.p)}
          >
            <b>{i === 0 ? "数" : d.follow ? "补" : "拍"}</b>
            {i === 0 ? "报数" : b.t}
          </button>
        ))}
      </div>
      <small>
        {d.resource && v.turn === seat && (
          <button
            class="rx-pass"
            disabled={off || remain <= 0}
            onClick={() => act("pass")}
          >
            交棒给 TA · 限一次
          </button>
        )}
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
  const swipe=useRef<{pointer:number;digits:string}|null>(null);
  const [path,trace]=useState("");
  const suppress=useRef(false);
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
          {list(9).map(i=><g transform={"translate("+(53+i*26)+" 72)"}>
            <circle r={i+1===n?10:7} fill={i+1===n?"#ffde72":i<n?"#336469":"#33506c"} stroke="#fff3ac"/>
            <text y="3" fill={i+1===n?"#302d3e":"#fff"} text-anchor="middle" font-size="10">{i+1}</text>
          </g>)}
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
          <output aria-label="答案">{path? (answer+path).slice(0,5):answer || "＿"}</output>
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
        onPointerDown={e=>{
          suppress.current=false;
          const el=(e.target as HTMLElement).closest("button");
          const value=el?.textContent??"";
          if(blocked||!e.isPrimary||e.button!==0||!/^\d$/.test(value))return;
          setPad(value);swipe.current={pointer:e.pointerId,digits:value};
        }}
        onPointerMove={e=>{
          const s=swipe.current;
          if(!s||s.pointer!==e.pointerId)return;
          const value=document.elementFromPoint(e.clientX,e.clientY)?.closest("button")?.textContent??"";
          if(!/^\d$/.test(value)||value===s.digits.at(-1)||s.digits.length>=5)return;
          e.currentTarget.setPointerCapture(e.pointerId);
          s.digits+=value;trace(s.digits);setPad(value)
        }}
        onPointerUp={e=>{
          const s=swipe.current;
          if(!s||e.pointerId!==s.pointer)return;
          if(s.digits.length>1 && !blocked) {
            suppress.current=true;
            setAnswer((answer+s.digits).slice(0,5));
          }
          trace("");setPad("");swipe.current=null;
        }}
        onPointerCancel={()=>{trace("");setPad("");swipe.current=null}}
        onPointerLeave={()=>{if((swipe.current?.digits.length??0)<2){setPad("");swipe.current=null}}}
      >
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "退格", "0", "确认"].map(
          (k) => (
            <button
              type="button"
              data-depressed={pad === k}
              disabled={blocked || (k.length > 1 && !answer)}
              onClick={e => {if(!suppress.current||!e.detail)tap(k);suppress.current=false}}
            >
              {k}
            </button>
          ),
        )}
      </div>
      <small>
        {n < 10
          ? "按住滑过数字可连输。第 3 题起，抢答成功可定下题航线。"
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
