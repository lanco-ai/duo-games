import { useState } from "preact/hooks";
import { range, spot, type TableUI } from "./Tables57";
import { Catch, Trunk, GhostToken } from "./CardArt";
import { Panorama, Reef } from "./Theatres57";
import { photoUrl } from "./album";
import "./felt57.css";
const suit = ["♠", "♥", "♣", "♦"];
const dye = ["#2d4763", "#e24b60", "#087b7b", "#ae521b"];
const face = ["🐱", "🐶", "🐰", "🐻", "🐼", "🦊", "🐸", "🐷", "👻"];
const fauna = [
  "大眼鲷",
  "月光鱼",
  "尖嘴鱼",
  "翡翠鱼",
  "泡泡鱼",
  "锦鲤",
  "胭脂鱼",
  "蓝鲭鱼",
];
const trips = [
  "长城徒步",
  "富士日落",
  "威尼斯航行",
  "湖边小屋",
  "圣岛漫步",
  "雪山探险",
  "深海潜游",
  "熊猫乐园",
  "海边看鸟",
  "狐狸森林",
  "看企鹅",
  "小象营地",
];
const photos = [
  "great-wall-of-china",
  "mount-fuji",
  "venice-canal",
  "hallstatt",
  "santorini",
  "lago-di-braies",
  "clownfish",
  "giant-panda",
  "flamingo",
  "red-fox",
  "penguin",
  "elephant",
];
const signs = ["远行", "自然", "水岸", "漫游"];
const animal = ["猫", "狗", "兔", "熊", "熊猫", "狐狸", "蛙", "小猪", "鬼"];
function Pip({ n }: { n: number }) {
  const marks = [
    [],
    [4],
    [0, 8],
    [0, 4, 8],
    [0, 2, 6, 8],
    [0, 2, 4, 6, 8],
    [0, 2, 3, 5, 6, 8],
  ][n];
  return (
    <svg aria-label={n + " 点"} viewBox="0 0 60 60" class="ft-die">
      <rect x="1" y="2" width="58" height="58" rx="12" fill="#baa084" />
      <rect x="1" width="58" height="55" rx="12" fill="#fff8de" />
      {marks.map((i) => (
        <circle
          cx={14 + 16 * (i % 3)}
          cy={12 + 16 * Math.floor(i / 3)}
          r={n === 1 ? 10 : 6}
          fill={n === 1 || n === 4 ? "#db3830" : "#26324e"}
        />
      ))}
    </svg>
  );
}
function Brig({ blue = false }: { blue?: boolean }) {
  const c = blue ? "#427adc" : "#e34e37";
  return (
    <svg
      viewBox="0 0 150 93"
      class="ft-ship"
      style={{ transform: blue ? "scaleX(-1)" : "" }}
    >
      <path
        d="M32 71V27M73 70V8M110 74V33M9 57L33 71L143 51"
        stroke="#43273a"
        stroke-width="4"
        fill="none"
      />
      <path fill={c} d="M75 5V22L104 16L95 12L99 8ZM34 25V37L58 30Z" />
      <path
        fill="#fff3d2"
        d="M68 12Q45 35 32 51L68 56M77 24V54L109 55Q88 43 77 24M27 32V56H6ZM115 34L114 54L133 50Z"
      />
      <path d="M63 25L41 47L64 51Z" fill={c} />
      <path
        d="M16 59L54 64H102L139 52L117 79Q70 91 37 79Z"
        fill="#874238"
        stroke="#49213a"
        stroke-width="3"
      />
      <path
        d="M30 69Q79 79 134 61"
        fill="none"
        stroke="#ffbf47"
        stroke-width="3"
      />
      {range(5).map((i) => (
        <circle
          cx={46 + i * 14}
          cy="73"
          r="4"
          fill="#281c31"
          stroke="#eca556"
          stroke-width="1.5"
        />
      ))}
      <path
        d="M1 83Q14 75 24 83T51 83T76 83T100 83T126 83T149 83"
        stroke="#fff6dd"
        fill="none"
        stroke-width="3"
      />
    </svg>
  );
}
function Fleet({ d, seat, go, off, options }: TableUI) {
  const available = options.filter((a) => a[0] === 0);
  const [count, setCount] = useState(available[0]?.[1] || 1),
    [face, setFace] = useState(available[0]?.[2] || 1);
  const my = available.find((a) => a[1] === count && a[2] === face);
  const claim = options.some((a) => a[0] === 1);
  return (
    <>
      <section class="tb-panel">
        <div class="tb-title">
          <b>海峡攻防 · 第 {d.hand + 1} 盅</b>
          <span>{d.wild ? d.wild + " 点百搭" : "没有百搭"}</span>
        </div>
        <div class="ft-duel">
          <Brig />
          <strong>
            {d.bid.length ? d.bid[0] + " 个" : "开盅"}
            {d.bid.length > 0 && <Pip n={d.bid[1]} />}
          </strong>
          <Brig blue />
        </div>
        <div class="ft-log">
          {d.history.length
            ? d.history.slice(-4).map(([q, n, f]: number[]) => (
                <span>
                  {q === seat ? "我" : "TA"} {n}×<Pip n={f} />
                </span>
              ))
            : "抓谎胜负扣 1 甲，押正好胜负扣 2 甲"}
        </div>
        <div class="ft-dice">
          <b>我的</b>
          {d.dice.map((n: number) => (
            <Pip n={n} />
          ))}
        </div>
        {d.other && (
          <div class="ft-dice">
            <b>对方</b>
            {d.other.map((n: number) => (
              <Pip n={n} />
            ))}
          </div>
        )}
      </section>
      {d.reveal ? (
        <div class="tb-bottom">
          <span>{d.last}</span>
          <button
            class="tb-primary"
            disabled={off || !options.length}
            data-next
            onClick={() => go([2])}
          >
            下一盅
          </button>
        </div>
      ) : (
        <>
          <div class="ft-count">
            {range(10).map((i) => (
              <button
                data-count={i + 1}
                disabled={!available.some((a) => a[1] === i + 1)}
                class={count === i + 1 ? "hot" : ""}
                onClick={() => {
                  setCount(i + 1);
                  setFace(
                    available.find(
                      (a) => a[1] === i + 1 && a[2] === face,
                    )?.[2] || available.find((a) => a[1] === i + 1)![2],
                  );
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div class="ft-faces">
            {range(6).map((i) => (
              <button
                data-face={i + 1}
                disabled={
                  !available.some((a) => a[1] === count && a[2] === i + 1)
                }
                class={face === i + 1 ? "hot" : ""}
                onClick={() => setFace(i + 1)}
              >
                <Pip n={i + 1} />
              </button>
            ))}
          </div>
          {claim && (
            <div class="tb-routes">
              <button data-call disabled={off} onClick={() => go([1, 0])}>
                抓谎 · 不足 {d.bid[0]} 个
              </button>
              <button disabled={off} onClick={() => go([1, 1])}>
                押正好 · 双倍
              </button>
            </div>
          )}
          <button
            class="tb-primary"
            data-bid
            disabled={!my || off}
            onClick={() => my && go(my)}
          >
            {my
              ? "喊 " + count + " 个 " + face + " 点"
              : claim
                ? "已到最大点数，请开骰"
                : "等对方叫点"}
          </button>
        </>
      )}
    </>
  );
}
function Town({ d, seat, options, off, go }: TableUI) {
  const [die, mark] = useState(options[0]?.[0] ?? -1),
    [arr, choose] = useState<number[]>([]);
  const available = options.filter((a) => a[0] === die && a.length > 1);
  const knock = d.stage === 2 ? 10 - d.dice[die] : d.dice[die],
    total = arr.reduce((x, y) => x + y, 0);
  const matches = available.find(
    (a) =>
      a.length === arr.length + 2 && arr.every((v) => a.slice(2).includes(v)),
  );
  const combos = available.filter((a) =>
    arr.every((v) => a.slice(2).includes(v)),
  );
  return (
    <>
      <div class="ft-town">
        <div class="tb-title">
          <b>风铃街 · 第 {d.n + 1}/14 手</b>
          <span>剩点少者胜</span>
        </div>
        <div class="ft-roofs">
          {[seat, 1 - seat].map((q, i) => (
            <div class="ft-house">
              <b>{i ? "对街" : "我家"}</b>
              {range(9).map((n) => (
                <button
                  class={[
                    d.open[q].includes(n + 1) ? "lit" : "closed",
                    !i && arr.includes(n + 1) ? "picked" : "",
                    i && knock === n + 1 ? "knock" : "",
                  ].join(" ")}
                  disabled={
                    !!i ||
                    off ||
                    !combos.some((a) => a.slice(2).includes(n + 1))
                  }
                  data-window={i * 10 + n + 1}
                  onClick={() =>
                    choose(
                      arr.includes(n + 1)
                        ? arr.filter((x) => x !== n + 1)
                        : arr.concat(n + 1),
                    )
                  }
                >
                  {n + 1}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div class="ft-leftover">
          {d.dice.map((v: number, i: number) => (
            <button
              disabled={!options.some((a) => a[0] === i)}
              data-keep={i}
              class={die === i ? "keep" : ""}
              onClick={() => {
                choose([]);
                mark(i);
              }}
            >
              <Pip n={v} />
              <small>{die === i ? "敲窗" : "凑点"}</small>
            </button>
          ))}
          <div>
            {!options.length ? (
              "等对方关窗"
            ) : die < 0 ? (
              "暂停"
            ) : (
              <>
                敲对方 {knock} 号<br />
                可关{" "}
                {Array.from(new Set(available.map((a) => a[1]))).join(
                  " 或 ",
                )}{" "}
                点
              </>
            )}
          </div>
        </div>
      </div>
      <div class="tb-routes">
        {combos.map((a) => (
          <button
            data-combo={a.slice(2).join("-")}
            class={a === matches ? "hot" : ""}
            onClick={() => choose(a.slice(2))}
          >
            {a.slice(2).join("+")}
          </button>
        ))}
      </div>
      <div class="tb-bottom">
        <span>{d.last || "选留骰和凑点组合，也可自己点亮窗户"}</span>
        <button
          class="tb-primary"
          data-shut
          disabled={off || !options.length || (die >= 0 && !matches)}
          onClick={() => go(matches || [-1])}
        >
          {!options.length
            ? "等对方"
            : die < 0
              ? "无解，停手"
              : !total
                ? "选窗户"
                : "关闭 " + total + " 点"}
        </button>
      </div>
    </>
  );
}
function Gallery({ d, seat, go, options, off }: TableUI) {
  const [picks, set] = useState<number[]>(d.pick.length ? d.pick : [0, 0]),
    balance = d.balance[seat],
    locked = !options.length || off;
  const remain = balance - picks[0] - picks[1];
  function adjust(i: number, a: number) {
    const next = picks.slice();
    next[i] = Math.min(picks[i] + remain, Math.max(a, 0));
    set(next);
  }
  return (
    <>
      <div class="tb-panel">
        <div class="tb-title">
          <b>旅途拍场　{d.n + 1} / 6</b>
          <span>
            我 {balance}　对手 {d.balance[1 - seat]}
          </span>
        </div>
        <div class="ft-gallery">
          {d.lots.map((v: number, i: number) => (
            <div class="ft-polaroid">
              <div class="ft-print">
                <img src={photoUrl(photos[v])} />
                <span>{signs[v % 4]}</span>
              </div>
              <b>{trips[v]}</b>
              <small>
                {6 + 2 * (v % 4)} 分
                {d.won[seat].some((x: number) => x % 4 === v % 4)
                  ? " +5 套系"
                  : ""}
              </small>
              <div>
                <button
                  aria-label="减少五颗心"
                  disabled={locked || !picks[i]}
                  onClick={() => adjust(i, picks[i] - 5)}
                >
                  −
                </button>
                <strong>{picks[i]}</strong>
                <button
                  aria-label="增加五颗心"
                  data-plus={i}
                  disabled={locked || !remain}
                  onClick={() => adjust(i, picks[i] + 5)}
                >
                  +
                </button>
              </div>
              <input
                type="range"
                step="5"
                min="0"
                max={balance}
                value={picks[i]}
                disabled={locked}
                aria-label={trips[v]}
                onInput={(e) => {
                  adjust(i, +e.currentTarget.value);
                  e.currentTarget.value = String(
                    Math.min(+e.currentTarget.value, picks[i] + remain),
                  );
                }}
              />
            </div>
          ))}
        </div>
        <div class="ft-collection">
          {[seat, 1 - seat].map((q) => (
            <div>
              <b>{q === seat ? "我" : "TA"}</b>
              {d.won[q].map((v: number) => (
                <img src={photoUrl(photos[v])} alt={trips[v]} />
              ))}
              {!d.won[q].length && <small>未收藏</small>}
            </div>
          ))}
        </div>
        <div class="tb-guide">
          {d.sales.length
            ? "上场　我 " +
              d.sales[seat].join(" / ") +
              "　TA " +
              d.sales[1 - seat].join(" / ")
            : "同系列第二件起每件多得 5 分，平价流拍"}
        </div>
      </div>
      <div class="tb-bottom">
        <span>
          {["赢家付原价", "赢家付对方价 +5", "双方都要付款"][d.stage]}
          <br />
          {d.last || "可拖动两张照片下方的滑块分配"}
        </span>
        <button
          class="tb-primary"
          data-submit
          disabled={locked}
          onClick={() => go(picks)}
        >
          {!options.length
            ? "等对方"
            : remain === balance
              ? "放弃本场"
              : "密封 · 留 " + remain}
        </button>
      </div>
    </>
  );
}
function Treasure({ d, seat, off, go, options }: TableUI) {
  const hide = !d.ready.every(Boolean);
  const [i, set] = useState(-1),
    targets = options.map((a) => a[0]);
  return (
    <>
      <div class="tb-panel">
        <div class="tb-title">
          <b>{hide ? "秘密礁湖" : "潜航日志"}</b>
          <span>
            {hide
              ? "已放 " + d.own.length + " / 4"
              : "出航 " + d.shots.length + " 次"}
          </span>
        </div>
        <div class="ft-chart">
          <Reef />
          {range(25).map((j) => {
            const on = targets.includes(j),
              hit = d.found.includes(j),
              num = d.shots.indexOf(j);
            return (
              <button
                class={[
                  on ? "reach" : "",
                  num >= 0 ? "explored" : "",
                  i === j ? "aim" : "",
                ].join(" ")}
                data-probe={j}
                disabled={off || !on}
                onClick={() => (hide ? go([j]) : set(j))}
              >
                {(hide && d.own.includes(j)) || hit ? (
                  <Trunk what="chest" />
                ) : num >= 0 ? (
                  <b>{d.scans[num]}</b>
                ) : (
                  <span>{spot(j, 5)}</span>
                )}
              </button>
            );
          })}
        </div>
        <div class="ft-boat">
          <svg viewBox="0 0 145 62">
            <path
              d="M10 28Q18 13 47 18V5H72V18H104L134 6L129 28L141 48L104 43H36Q11 43 10 28"
              fill="#ffb024"
              stroke="#362f3a"
              stroke-width="4"
            />
            <path
              d="M57 5V0M55 50H27M108 56H76"
              stroke="#ffe4aa"
              stroke-width="3"
            />
            {range(3).map((k) => (
              <circle
                cx={37 + 25 * k}
                cy="31"
                r="8"
                fill="#6be0e9"
                stroke="#432e40"
                stroke-width="4"
              />
            ))}
          </svg>
          <b>
            {hide ? "上下左右不能紧挨着放箱子" : "数字为相邻箱数，挖中可再挖"}
          </b>
        </div>
      </div>
      <div class="tb-bottom">
        {hide ? (
          <span>再次点宝箱可收回</span>
        ) : (
          <div class="ft-sonar">
            {range(25).map((j) => (
              <i
                style={{
                  background: d.attacks.includes(j)
                    ? d.own.includes(j)
                      ? "#db4845"
                      : "#489ed9"
                    : d.own.includes(j)
                      ? "#ffbd46"
                      : "#c7e0de",
                }}
              />
            ))}
          </div>
        )}
        {!hide && (
          <small>
            己方海图
            <br />
            {d.last}
          </small>
        )}
        <button
          data-lock
          class="tb-primary"
          disabled={off || !targets.includes(hide ? 25 : i)}
          onClick={() => go([hide ? 25 : i])}
        >
          {hide
            ? d.ready[seat]
              ? "等对方布藏"
              : "锁定藏点"
            : i >= 0
              ? "下潜 " + spot(i, 5)
              : "选潜点"}
        </button>
      </div>
    </>
  );
}
function Masks({ d, off, options, go }: TableUI) {
  const [k, choose] = useState(-1);
  return (
    <>
      <div class="tb-panel">
        <div class="tb-title">
          <b>假面剧院</b>
          <span>
            {d.offer
              ? options.length
                ? "我来布置"
                : "等对方布置"
              : "对方的面具"}
          </span>
        </div>
        <Panorama id="oldmaid" />
        <div class={"ft-stage " + (d.other > 8 ? "crowd" : "")}>
          {range(d.other).map((i) => (
            <button
              data-mask={i}
              aria-label={"第 " + (i + 1) + " 张"}
              disabled={off || d.offer || !options.some((a) => a[0] === i)}
              class={[
                k === i && !d.offer ? "hot" : "",
                d.altar === i ? "gilt" : "",
                d.ban === i ? "ban" : "",
              ].join(" ")}
              onClick={() => choose(i)}
            >
              <svg viewBox="0 0 72 78">
                <path
                  d="M32 33Q-4 22 9 1Q32 6 32 33M40 33Q76 22 63 1Q40 6 40 33"
                  fill={["#ed717e", "#69d3cd", "#a88be8", "#f29864"][i % 4]}
                  stroke="#ffe89b"
                  stroke-width="2"
                />
                <path
                  d="M32 32L13 8M40 32L59 8"
                  stroke="white"
                  stroke-width="2"
                />
                <path
                  d="M4 23L24 33L36 12L48 33L68 23Q68 50 55 54L43 55L36 68L29 55L17 54Q4 50 4 23Z"
                  fill="#fff2be"
                  stroke="#e99b42"
                  stroke-width="3"
                />
                <path d="M36 19L43 31L36 45L29 31Z" fill="#ca3d48" />
                <path
                  fill="#3d1539"
                  d="M11 36Q23 35 30 47Q17 51 11 36M61 36Q49 35 42 47Q55 51 61 36"
                />
                <path d="M14 54L17 67L20 54M52 54L55 67L58 54" fill="#ffac3e" />
              </svg>
              {d.altar === i && <b>金</b>}
              {d.ban === i && <b>封</b>}
            </button>
          ))}
        </div>
        <div class="ft-masks">
          {d.hand.map((v: number, i: number) => (
            <button
              data-pet={i}
              disabled={!d.offer || !options.length || off}
              onClick={() => choose(i)}
              class={d.offer && k === i ? "hot" : ""}
            >
              <GhostToken face={face[v]} />
              <small>{animal[v]}</small>
            </button>
          ))}
        </div>
      </div>
      <div class="tb-bottom">
        <span>
          {d.last || "抽中金面并配对就能继续抽"}
          <br />
          {d.offer ? "可把鬼牌藏在金面下迷惑对手" : "下方是自己的手牌"}
        </span>
        <button
          data-take
          class="tb-primary"
          disabled={k < 0 || off || !options.length}
          onClick={() => go([k])}
        >
          {d.offer ? "洗牌交棒" : "揭开面具"}
        </button>
      </div>
    </>
  );
}
function Bay({ d, go, off, options, seat }: TableUI) {
  const [kind, cast] = useState(-1),
    [index, aim] = useState(-1);
  const unique = [...new Set<number>(d.hand)];
  return (
    <>
      <div class="tb-panel">
        <div class="tb-title">
          <b>珊瑚渔湾</b>
          <span>
            对手 {d.other} 条　余 {d.remaining}
          </span>
        </div>
        <div class="ft-lagoon">
          <svg class="ft-reef" viewBox="0 0 320 205" preserveAspectRatio="none">
            <path
              d="M0 14Q15 5 32 14T64 14T96 14T128 14T160 14T192 14T224 14T256 14T288 14T320 14V0H0"
              fill="#ffd788"
            />
            {range(19).map((j) => (
              <circle
                cx={(j * 33) % 322}
                cy={40 + ((j * j) % 167)}
                r={(j % 5) + 1}
                stroke="white"
                fill="none"
                opacity=".64"
              />
            ))}
            <g stroke="#5f2930" stroke-width="3">
              <path d="M126 8H198L188 22H140Z" fill="#e55039" />
              <path d="M144 8V1H177V8" fill="#fff2dc" />
              <path
                d="M176 4Q233 -8 269 17L272 49"
                stroke="#48373c"
                stroke-width="1.5"
                fill="none"
              />
            </g>
            <path
              d="M0 172Q58 145 123 182T263 177L320 156V205H0"
              fill="#eba671"
            />
            {range(9).map((j) => (
              <path
                d={
                  "M" +
                  (j * 44 + 5) +
                  " 205q-23 -32 -10 -54q22 21 10 54q13 -38 32 -41q-5 25 -32 41"
                }
                fill={j % 2 ? "#4d957c" : "#34617a"}
              />
            ))}
          </svg>
          {d.pond.map((n: number, i: number) => (
            <button
              disabled={off || !options.length}
              data-cast={i}
              class={index === i ? "aim" : ""}
              onClick={() => aim(i)}
            >
              {n >= 0 ? <Catch n={n} /> : <span>？</span>}
              <b>{fauna[n] || "暗水"}</b>
            </button>
          ))}
          {!d.pond.length && <b>池塘已空，直接向对方要鱼</b>}
        </div>
        <div class="ft-school">
          {unique.map((n) => (
            <button
              data-fish={n}
              disabled={off || !options.length}
              class={kind === n ? "hot" : ""}
              onClick={() => cast(n)}
            >
              <Catch n={n} />
              <b>
                {fauna[n]} ×{d.hand.filter((x: number) => x === n).length}
              </b>
              <i>
                {range(4).map((i) => (
                  <em
                    class={
                      i < d.hand.filter((x: number) => x === n).length
                        ? "caught"
                        : ""
                    }
                  />
                ))}
              </i>
            </button>
          ))}
        </div>
        <div class="ft-books">
          {[seat, 1 - seat].map((q) => (
            <span>
              {q === seat ? "我" : "TA"}{" "}
              {d.wins[q].map((n: number) => (
                <Catch n={n} />
              ))}
              {!d.wins[q].length && <small>暂无鱼群</small>}
            </span>
          ))}
        </div>
      </div>
      <div class="tb-bottom">
        <span>
          {d.last || "上方选钓点，下方选索要的鱼"}
          <br />
          同种可全收，饵鱼会归对方
        </span>
        <button
          class="tb-primary"
          data-fishgo
          disabled={
            off || !options.length || kind < 0 || (!!d.pond.length && index < 0)
          }
          onClick={() => go([kind, Math.max(0, index)])}
        >
          {fauna[kind] ? "要" + fauna[kind] : "选一种鱼"}
        </button>
      </div>
    </>
  );
}
function Ticket({ n }: { n: number }) {
  const s = Math.floor(n / 9),
    value = (n % 9) + 1;
  return (
    <span class="ft-ticket" style={{ color: dye[s] }}>
      <svg viewBox="0 0 80 106" preserveAspectRatio="none" aria-hidden="true">
        <rect width="80" height="106" rx="7" fill="#fff3d9" />
        <rect x="4" y="4" width="72" height="98" rx="5" fill="currentColor" />
        <path
          d="M4 30L52 4H76V24L4 67ZM4 86L76 42V65L4 102Z"
          fill="#ffffff22"
        />
        <rect
          x="9"
          y="10"
          width="62"
          height="86"
          rx="4"
          stroke="#ffdf9b"
          stroke-width="1.5"
          fill="none"
        />
        <ellipse
          cx="40"
          cy="53"
          rx="26"
          ry="33"
          fill="#fff7df"
          transform="rotate(32 40 53)"
        />
        <path
          d="M15 14L20 20L15 26L10 20ZM65 80L70 86L65 92L60 86Z"
          fill="#ffda84"
        />
      </svg>
      <em>{suit[s]}</em>
      <b>{value}</b>
    </span>
  );
}
function Station({ d, options, off, go }: TableUI) {
  const [c, pick] = useState(-1),
    [route, choose] = useState<number[] | null>(null);
  const matches = options.filter((a) => a[0] === c);
  const placing = options[0]?.[1] === -1;
  return (
    <>
      <div class="tb-panel">
        <div class="tb-title">
          <b>彩虹快线 · {d.n + 1}/35</b>
          <span>对手余 {d.other} 张</span>
        </div>
        <Panorama id="sevens" step={d.n} />
        <div class="ft-lines">
          {d.lanes.map((a: number[], i: number) => (
            <div
              class={"ft-line " + (d.lastLane === i ? "express" : "")}
              style={{ "--line": dye[i] }}
            >
              <b>{suit[i]}</b>
              {[0, 1].map((side) => {
                const dest = matches.find((x) => x[1] === i && x[2] === side);
                return (
                  <>
                    {!!side && (
                      <div class="ft-rail">
                        {a.length ? (
                          a.length > 5 ? (
                            <>
                              <Ticket n={a[0]} />
                              <Ticket n={a[1]} />
                              <em>+{a.length - 4}</em>
                              <Ticket n={a.at(-2)!} />
                              <Ticket n={a.at(-1)!} />
                            </>
                          ) : (
                            a.map((n) => <Ticket n={n} />)
                          )
                        ) : (
                          <span>从 {suit[i]}5 发车</span>
                        )}
                      </div>
                    )}
                    <button
                      data-track={i * 2 + side}
                      disabled={!dest || off}
                      class={route && dest === route ? "hot" : ""}
                      onClick={() => choose(dest!)}
                    >
                      {side ? "→" : "←"}
                    </button>
                  </>
                );
              })}
            </div>
          ))}
        </div>
        <div class="ft-hand">
          {d.hand.map((v: number) => (
            <button
              disabled={off || !options.some((a) => a[0] === v)}
              class={c === v ? "hot" : ""}
              data-rail={v}
              onClick={() => {
                pick(v);
                const m = options.filter((a) => a[0] === v);
                choose(m.length === 1 ? m[0] : null);
              }}
            >
              <Ticket n={v} />
            </button>
          ))}
        </div>
      </div>
      <div class="tb-bottom">
        <span>
          {d.last || "换线 2 票，跟车 1 票，原色再加 1"}
          <br />
          先清牌加 1 票，总票数多者胜
        </span>
        <button
          data-railgo
          disabled={off || !route}
          class="tb-primary"
          onClick={() => route && go(route)}
        >
          {placing
            ? "寄存选中牌"
            : matches.length > 1 && !route
              ? "选接入端"
              : "发车"}
        </button>
      </div>
    </>
  );
}
function Speedway({ d, options, off, go }: TableUI) {
  const [c, choose] = useState(-1),
    [line, lane] = useState(-1),
    [paint, brush] = useState(-1);
  const playable = options.filter((a) => a[0] === c),
    dest = playable.find(
      (a) => a[1] === line && (c % 9 !== 7 || paint === a[2]),
    );
  return (
    <>
      <div class="tb-panel">
        <div class="tb-title">
          <b>双道追逐赛</b>
          <span>
            车库 {d.pool}　对手 {d.other} 张
          </span>
        </div>
        <Panorama id="crazy8" metric={[d.hand.length, d.other]} />
        <div class="ft-road">
          {d.tops.map((n: number, i: number) => (
            <button
              data-lane={i}
              class={
                (line === i ? "targeted " : "") +
                (d.debt && d.lane === i ? "debt" : "")
              }
              onClick={() => lane(i)}
              disabled={off || !playable.some((a) => a[1] === i)}
            >
              <b>
                {d.debt && d.lane === i
                  ? "罚 " + d.debt + " 张"
                  : i
                    ? "右道"
                    : "左道"}
              </b>
              <Ticket n={n} />
              <strong style={{ color: dye[d.suits[i]] }}>
                {d.debt
                  ? d.lane === i
                    ? "打 2 或 8"
                    : "暂停"
                  : "跟 " + suit[d.suits[i]] + " 或 " + ((n % 9) + 1)}
              </strong>
            </button>
          ))}
        </div>
        {c % 9 === 7 && (
          <div class="tb-routes">
            {suit.map((s, i) => (
              <button
                data-paint={i}
                class={paint === i ? "hot" : ""}
                style={{ color: dye[i] }}
                onClick={() => brush(i)}
              >
                换 {s}
              </button>
            ))}
          </div>
        )}
        <div class={"ft-hand " + (d.hand.length > 10 ? "compact" : "")}>
          {d.hand.map((n: number) => (
            <button
              class={c === n ? "hot" : ""}
              data-racer={n}
              disabled={off || !options.some((a) => a[0] === n)}
              onClick={() => {
                choose(n);
                brush(-1);
                const m = options.filter((a) => a[0] === n);
                lane(m.every((a) => a[1] === m[0][1]) ? m[0][1] : -1);
              }}
            >
              <Ticket n={n} />
            </button>
          ))}
        </div>
      </div>
      <div class="tb-bottom">
        <span>
          {d.last || "2 发动电击，8 换花拆弹"}
          <br />
          双轨同点，额外出牌
        </span>
        {options.some((a) => a[0] === -1) && (
          <button
            data-draw
            class="tb-chip"
            disabled={off}
            onClick={() => go([-1])}
          >
            {d.pool ? "摸 " + (d.debt || 1) : "跳过"}
          </button>
        )}
        <button
          data-racego
          class="tb-primary"
          disabled={off || !dest}
          onClick={() => dest && go(dest)}
        >
          {c < 0 ? "选牌" : line < 0 ? "选车道" : "发车"}
        </button>
      </div>
    </>
  );
}
export function Felt(p: TableUI) {
  const Scene = {
    liar: Fleet,
    shutbox: Town,
    treasure: Treasure,
    auction: Gallery,
    oldmaid: Masks,
    gofish: Bay,
    crazy8: Speedway,
    sevens: Station,
  }[p.id];
  return Scene ? <Scene {...p} /> : null;
}
