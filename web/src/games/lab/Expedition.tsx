import { useState, useRef } from "preact/hooks";
import { nums, matrix, Track, Select, type Props } from "./Bits";
import { animals } from "../../../../shared/mini/album";
import { photoUrl } from "../album";
import "./expedition.css";
import "./sea-chart.css";

export function Bomb({ d, seat, v, off, go }: Props) {
  const { n, probes, level, readings, news, count, remaining } = d;
  const [dir, set] = useState(0),
    [i, pick] = useState(-1);
  const can = v.turn === seat && !off;
  const group = remaining.filter(
    (j: number) =>
      i >= 0 &&
      (i === j ||
        (dir === 1 && Math.floor(i / n) === Math.floor(j / n)) ||
        (dir === 2 && i % n === j % n)),
  );
  return (
    <div class="lx bomb dark">
      <div class="fusecase">
        <svg viewBox="0 0 360 82">
          <defs>
            <radialGradient id="iron" cx=".35" cy=".3" r=".65">
              <stop stop-color="#737c90" />
              <stop offset="1" stop-color="#192031" />
            </radialGradient>
          </defs>
          {nums(4).map((i) => (
            <path
              d={`M${310 + 11 * i} 90V${70 - i * 9}Q300 ${37 - i * 10} 220 ${50 - 10 * i}L78 ${52 - i * 10}L20 93`}
              stroke={["#dd6846", "#62afa2", "#d64942", "#f3c853"][i]}
              stroke-width="6"
              fill="none"
            />
          ))}
          <rect
            x="88"
            y="7"
            width="206"
            height="65"
            fill="#394153"
            stroke="#131526"
            stroke-width="3"
            rx="8"
          />
          <rect x="97" y="15" width="186" height="48" rx="5" fill="#151425" />
          <text
            x="190"
            y="47"
            fill="#ff997a"
            font-size="23"
            text-anchor="middle"
          >
            雷 × {count}　余 {remaining.length}
          </text>
          <path
            d="M46 41Q45 4 77 15"
            stroke="#e28f4d"
            fill="none"
            stroke-width="5"
          />
          <circle
            cx="42"
            cy="49"
            r="30"
            fill="url(#iron)"
            stroke="#191928"
            stroke-width="3"
          />
          <path
            d="M66 3L78 11L90 3L84 16L88 25L77 21L69 27L71 16Z"
            fill="#ffb042"
          />
        </svg>
        <div class="lgrid ordnance" style={matrix(n)}>
          {nums(n * n).map((j) => {
            const k = probes.indexOf(j);
            return (
              <button
                class={
                  "square " +
                  (k >= 0 ? "read" : group.includes(j) ? "armed" : "")
                }
                disabled={!can || k >= 0}
                onClick={() => pick(j)}
              >
                {k >= 0 ? (
                  <>
                    <small>距</small>
                    {readings[k]}
                  </>
                ) : (
                  j + 1
                )}
              </button>
            );
          })}
        </div>
      </div>
      <Select
        items={["单格", "横扫行", "纵扫列"]}
        on={set}
        selected={dir}
        off={!can}
      />
      <button
        class="go"
        disabled={!can || i < 0}
        onClick={() => go({ i, dir })}
      >
        {!can
          ? "TA 在选数"
          : i < 0
            ? "先点一个数字"
            : "排查 " + group.length + " 格 · 碰雷输掉本局"}
      </button>
      <div class="lx-foot">
        {news || "读数是上下左右走到最近炸弹的步数，先赢两局。"}
      </div>
    </div>
  );
}
export function Code({ d, go, off }: Props) {
  const { n, peer, own, record, news, level } = d;
  const [line, set] = useState<number[]>([]),
    trace = useRef<number[]>([]);
  const change = (a: number[]) => {
    trace.current = a;
    set(a);
  };
  const visit = (i: number) => {
    const prev = trace.current,
      last = prev.at(-1);
    if (i < 0 || i > 8 || prev.length >= n || prev.includes(i)) return;
    if (
      last !== undefined &&
      Math.abs((i % 3) - (last % 3)) +
        Math.abs(Math.floor(i / 3) - Math.floor(last / 3)) !==
        1
    )
      return;
    change([...prev, i]);
  };
  const duplicate = record.some((x: any) => x.path.join() === line.join());
  const send = () => {
    go({ path: line });
    change([]);
  };
  return (
    <div class="lx dark decoding">
      <Track
        active={level}
        n={3}
        labels={["三点启锁", "四点追踪", "五点密道"]}
      />
      <div class="lx-info">
        <span>你的密钥 {own.map((i: number) => i + 1).join(" → ")}</span>
        <span>TA 已试 {peer} 次</span>
      </div>
      <div
        class="lx-scene dial"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const id = (e.target as HTMLElement).closest("button")?.dataset.node;
          if (id !== undefined) visit(+id);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const at = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest("button")?.dataset.node;
          if (at !== undefined) visit(+at);
        }}
      >
        <svg class="wall" viewBox="0 0 300 300">
          <circle
            cx="150"
            cy="150"
            r="144"
            fill="none"
            stroke="#8eddd66b"
            stroke-dasharray="2 6"
            stroke-width="5"
          />
          {nums(3).map((i) => (
            <path
              d={`M50 ${50 + i * 100}h200M${50 + i * 100} 50v200`}
              stroke="#548696"
              stroke-width="2"
              stroke-dasharray="4 4"
            />
          ))}
          <polyline
            fill="none"
            stroke="#f9cc6a"
            stroke-linecap="round"
            stroke-width="10"
            points={line
              .map((i) =>
                [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50].join(","),
              )
              .join(" ")}
          />
        </svg>
        {nums(9).map((i) => (
          <button
            class={"lay " + (line.includes(i) ? "keyed" : "")}
            data-node={i}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") visit(i);
            }}
            style={{
              left: (((i % 3) + 0.5) * 100) / 3 + "%",
              top: ((Math.floor(i / 3) + 0.5) * 100) / 3 + "%",
            }}
          >
            {i + 1}
            {line.includes(i) && <small>{line.indexOf(i) + 1}</small>}
          </button>
        ))}
      </div>
      <div class="lx-row">
        <button onClick={() => change([])}>清空</button>
        <b>
          {nums(n)
            .map((_, i) => (line[i] === undefined ? "＿" : line[i] + 1))
            .join(" ")}
        </b>
        <button
          class="go"
          disabled={off || line.length !== n || duplicate || record.length >= 8}
          onClick={send}
        >
          {record.length === 8 ? "等对手" : duplicate ? "试过了" : "解锁"}
        </button>
      </div>
      <div class="lx-note logs">
        {record.length
          ? record
              .slice()
              .reverse()
              .map((r: any) => (
                <div class="lx-info">
                  <b>{r.path.map((i: number) => i + 1).join(" → ")}</b>
                  <span>
                    正位 {r.exact}　错位 {r.near}
                  </span>
                </div>
              ))
          : news || "沿横竖虚线连不同数字。每局各试 8 次，先破译得分。"}
      </div>
    </div>
  );
}

export function Safari({ d, go, off, seat, v }: Props) {
  const photos = Object.entries(animals),
    { page, found, left, message, used, pending, errors } = d;
  const active = seat === v.turn && !off,
    focus =
      pending < 0
        ? d.photos.find((i: number) => !found.includes(i) && !used.includes(i))
        : pending;
  const n = d.photos.length;
  return (
    <div class="lx safari dark">
      <div class="lx-scene wild">
        <img src={photoUrl(photos[focus][1])} alt={photos[focus][0]} />
        <span class="wild-label">
          {["林间", "湿地", "远山"][page]}　/　
          {pending < 0 ? "我的相册" : "传送中"}
        </span>
        <div class="wild-ring"></div>
        <div class="wild-meta">
          {pending < 0 ? "和搭档聊聊各自拍到了什么" : "认出这位来客了吗？"}{" "}
          <b>余 {left} 对</b>
        </div>
      </div>
      <div class="roll">
        <div class="lx-info">
          <span>你的底片　{n} 张</span>
          <span>误判 {errors} / 5</span>
        </div>
        <div class="lgrid" style={matrix(n === 6 ? 3 : n === 8 ? 4 : 5)}>
          {d.photos.map((k: number, i: number) => {
            const [name, path] = photos[k],
              ok = found.includes(k) || used.includes(k);
            return (
              <button
                disabled={!active || ok}
                aria-label={name}
                class={ok ? "caught" : ""}
                onClick={() => go({ i })}
              >
                <img src={photoUrl(path)} alt={name} draggable={false} />
                {ok && <b>{found.includes(k) ? "✓" : "×"}</b>}
              </button>
            );
          })}
        </div>
      </div>
      {pending >= 0 && (
        <button class="go" disabled={!active} onClick={() => go({ i: -1 })}>
          我的相册没有这只 · 退片
        </button>
      )}
      <div class="lx-foot">
        {message || "各看一卷照片。一人传片，一人找同，再交换角色。"}
      </div>
    </div>
  );
}
export function Proof({ d, seat, v, go, off }: Props) {
  const { tiles, chars, page, errors, selected, message } = d,
    n = chars.length / 2;
  const active = v.turn === seat && !off;
  return (
    <div class="lx poem">
      <div class="lx-scene scroll">
        <svg viewBox="0 0 360 390" class="wall">
          <circle cx="277" cy="57" r="34" fill="#d6523c" />
          {[0, 1, 2].map((i) => (
            <path
              d={`M0 ${100 + i * 70}Q${46 + i * 13} ${72 + i * 92} 126 ${173 + i * 52} Q195 ${270 + i * 38} 249 ${205 + i * 68}T360 ${150 + i * 69}V390H0`}
              fill={["#c2d1c4", "#809b91", "#456865"][i]}
            />
          ))}
          {nums(25).map((i) => (
            <path
              d="M0 0l5-17H2L7-31L13-17H10L15 0Z"
              fill="#345b59"
              transform={`translate(${(i * i * 83) % 360} ${289 + ((i * i * 21) % 91)}) scale(${(i % 3) * 0.5 + 0.5})`}
            />
          ))}
          <path
            d="M35 97Q42 90 50 101Q52 88 65 88M60 68Q70 60 76 73Q78 63 87 63"
            stroke="#33534f"
            stroke-width="2"
            fill="none"
          />
        </svg>
        <div class="seal">
          校<br />诗
        </div>
        <div
          class="verse"
          style={{ gridTemplateRows: "repeat(" + n + ",1fr)" }}
        >
          {chars.map((x: string, i: number) => (
            <button
              class={selected === i ? "typo" : ""}
              disabled={off || !active || !!tiles.length}
              onClick={() => go({ i })}
            >
              {selected === i ? "？" : x}
            </button>
          ))}
        </div>
        <strong>
          卷 {page + 1}　·　误 {errors} / 8
        </strong>
      </div>
      {tiles.length ? (
        <div class="lx-row typecase">
          {tiles.map((x: string, i: number) => (
            <button disabled={!active} onClick={() => go({ i })}>
              {x}
            </button>
          ))}
        </div>
      ) : null}
      <div class="lx-note">
        {message || "从右向左读诗。一人找错，一人排字，轮流当校书郎。"}
      </div>
    </div>
  );
}

// A compact coastal chart for the three starting harbours. Keep the map
// ornamental: the full, named rows below it are the only hit targets.
function RescueCoast() {
  return (
    <svg class="sea-atlas" viewBox="0 0 360 150" aria-hidden="true">
      <defs>
        <linearGradient id="sea-day" x2="0" y2="1">
          <stop stop-color="#abc3d1" />
          <stop offset="1" stop-color="#f9e8c7" />
        </linearGradient>
        <linearGradient id="sea-lagoon" x2=".2" y2="1">
          <stop stop-color="#95bcbc" />
          <stop offset=".65" stop-color="#527e91" />
          <stop offset="1" stop-color="#38566e" />
        </linearGradient>
        <linearGradient id="sea-wall">
          <stop stop-color="#a0aba8" />
          <stop offset=".42" stop-color="#fff6de" />
          <stop offset="1" stop-color="#fffbec" />
        </linearGradient>
      </defs>
      <path d="M0 0H360V74H0Z" fill="url(#sea-day)" />
      <circle cx="247" cy="50" r="32" fill="#fff5d8" opacity=".28" />
      <circle cx="247" cy="50" r="23" fill="#fff4d5" />
      <path
        d="M0 32Q43 31 70 37T156 35M181 45Q213 43 242 44M256 32H324"
        fill="none"
        stroke="#fff7df"
        opacity=".52"
        stroke-width="2"
      />
      <path
        d="M0 27L31 36L52 44L99 32L130 45L159 43L183 55L219 64H360V74H0Z"
        fill="#95a9ae"
      />
      <path
        d="M360 18L331 26L315 38L282 45L269 55L242 65H360Z"
        fill="#879da6"
      />
      <path
        d="M360 35L328 41L299 59L272 65H360ZM0 42Q48 39 85 47T185 65H0Z"
        fill="#648292"
      />
      <path d="M0 63H360V150H0Z" fill="url(#sea-lagoon)" />
      {nums(45).map((i) => (
        <path
          d={
            "M" +
            ((i * 97) % 360) +
            " " +
            (66 + ((i * 73) % 86)) +
            "h" +
            ((i % 5) * 4 + 5)
          }
          stroke="#daeae1"
          stroke-width={i % 3 ? 1 : 1.7}
          opacity={i % 4 ? ".32" : ".58"}
          stroke-linecap="round"
        />
      ))}
      {nums(14).map((i) => (
        <path
          d={
            "M" +
            (245 - ((i * 7) % 23)) +
            " " +
            (64 + i * 3.6) +
            "h" +
            ((i % 4) * 7 + 3)
          }
          stroke="#fff4c7"
          stroke-width="2"
          opacity={1 - i / 16}
          stroke-linecap="round"
        />
      ))}
      <g stroke="#405c70" fill="none" stroke-width="1.6" stroke-linecap="round">
        <path d="M133 20q7 -1 10 5q4 -7 12 -6M166 33q5 0 8 3q3 -5 9 -5M118 31q5 0 7 3q2 -4 7 -4" />
      </g>
      <path
        d="M0 63L32 52L63 57L83 64L103 85L157 106L140 113H83L74 132L0 144Z"
        fill="#d0dfd2"
        opacity=".64"
      />
      <path
        d="M0 61L32 53L70 56L98 81L147 105L87 107L65 125L0 140Z"
        fill="#d6c1a0"
      />
      <path d="M0 65L41 46L70 54L98 81L109 89L68 112L0 132Z" fill="#42666b" />
      <path d="M0 59L36 46L63 52L89 73L42 76L19 93L0 94Z" fill="#7c9584" />
      {[
        [2, 30, 12],
        [22, 40, 8],
        [95, 85, 7],
        [16, 89, 12],
        [82, 102, 7],
        [114, 92, 9],
      ].map(([x, y, r]) => (
        <path
          transform={"translate(" + x + " " + y + ") scale(" + r / 12 + ")"}
          fill="#374f5a"
          d="M-12 11L-8 -1L1 -4L14 1L18 11Z"
        />
      ))}
      <g transform="translate(55 71)">
        <path
          d="M-15 0L-9 -43H9L15 0Z"
          stroke="#506577"
          fill="url(#sea-wall)"
        />
        <path
          d="M-10 -34H10L11 -25H-11ZM-13 -16H13L14 -8H-14Z"
          fill="#b4523e"
        />
        <path
          d="M-14 -44H14M-11 -46V-55H11V-46M-3 -21H1M-3 -2V-7H3V-2"
          fill="#ffdf87"
          stroke="#334e5e"
          stroke-width="2.7"
        />
        <path d="M-15 -55L0 -64L15 -55Z" fill="#b4523e" />
        <path d="M-5 -55V-45M5 -55V-45" stroke="#7b6344" stroke-width="2" />
        <path d="M-15 0H15L21 8H-21Z" fill="#405566" />
      </g>
      <path
        d="M295 111L308 101L334 96L360 73V150H310L301 133L281 121Z"
        fill="#9bb3a7"
      />
      <path
        d="M298 116L321 104L341 100L360 88V150H322L315 133Z"
        fill="#c2ad8a"
      />
      <path d="M300 127L327 111L347 104L360 92V150H308Z" fill="#455e62" />
      <path
        d="M125 81C187 51 276 80 223 93S132 123 186 128Q233 132 276 118"
        fill="none"
        stroke="#fff4cb"
        stroke-width="1.8"
        stroke-dasharray="4 4"
      />
      {[
        [126, 80],
        [222, 94],
        [277, 118],
      ].map(([x, y]) => (
        <g transform={"translate(" + x + " " + y + ")"}>
          <circle r="10" fill="#eff6ec" opacity=".35" />
          <circle r="5" fill="#d39449" stroke="#fff7dc" stroke-width="2" />
        </g>
      ))}
      <path d="M164 105H203L195 114H171Z" fill="#323f53" />
      <path
        d="M184 70V105M182 78L166 101H182ZM187 78L201 101H187Z"
        fill="#fff5d7"
        stroke="#fff5d7"
        stroke-linejoin="round"
      />
      <path
        d="M184 71L195 74L184 77ZM166 106H201L199 109H168Z"
        fill="#d4704e"
      />
    </svg>
  );
}
function SeaMark({
  kind,
}: {
  kind: "buoy" | "flag" | "port" | "sonar" | "helm" | "wave";
}) {
  return (
    <svg
      class={"sea-mark sea-" + kind}
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {kind === "flag" ? (
        <>
          <path d="M9 28V4M5 28H15" stroke-width="2.6" />
          <path
            d="M10 5L28 10L10 17Z"
            stroke="#ffead5"
            fill="#d35840"
            stroke-width="1.4"
          />
        </>
      ) : kind === "buoy" ? (
        <>
          <circle cx="16" cy="16" r="12" stroke="#903e34" stroke-width="6" />
          <circle cx="16" cy="16" r="12" stroke="#fdf2dd" stroke-width="5" />
          <circle
            cx="16"
            cy="16"
            r="12"
            stroke="#cc573c"
            stroke-dasharray="8 10.85"
            stroke-dashoffset="4"
            stroke-linecap="butt"
            stroke-width="5"
          />
        </>
      ) : kind === "port" ? (
        <>
          <circle cx="16" cy="6" r="3" />
          <path d="M16 26V9M10 13H22M4 17Q6 26 16 27Q26 26 28 17M4 22V17L9 19M23 19L28 17V22" />
        </>
      ) : kind === "sonar" ? (
        <>
          <circle cx="16" cy="16" r="12" />
          <path d="M24 7L16 16M23 16a7 7 0 1 1-7-7" />
          <circle cx="16" cy="16" r="1.4" fill="currentColor" />
        </>
      ) : kind === "helm" ? (
        <>
          <path
            d="M16 2L20 12L30 16L20 20L16 30L12 20L2 16L12 12Z"
            fill="none"
            stroke-width="1.5"
          />
          <circle cx="16" cy="16" r="2.2" fill="currentColor" />
          <path d="M8 9A10 10 0 0 1 11 6M21 6A10 10 0 0 1 25 10M24 23A10 10 0 0 1 21 26M11 26A10 10 0 0 1 7 22" />
        </>
      ) : (
        <path d="M2 16Q5 12 9 16T16 16T23 16T30 16" stroke-width="2.5" />
      )}
    </svg>
  );
}
const harbours = [
  { i: 9, name: "北湾", perk: "多一次声呐", icon: "sonar" },
  { i: 27, name: "中港", perk: "从海图中央出发", icon: "helm" },
  { i: 54, name: "南岛", perk: "自带一次防雷气囊", icon: "buoy" },
] as const;
export function Sea({ d, seat, off, v, act }: Props) {
  const {
    open,
    numbers,
    flags,
    flagMode,
    scans,
    buoys,
    area,
    route,
    count,
    rescued,
    rescue,
  } = d;
  const own = v.turn === seat;
  const marked = flagMode[seat];
  if (!buoys.length)
    return (
      <div class="ocean sea-harbours">
        <RescueCoast />
        <h3>{own ? "从哪里启航" : "等搭档选择母港"}</h3>
        {harbours.map(({ i, name, perk, icon }) => (
          <button
            class="portname"
            disabled={off || !own}
            onClick={() => act("dig", { i })}
          >
            <SeaMark kind={icon} />
            <strong>{name}</strong>
            <span>{perk}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M5 3L10 8L5 13"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </button>
        ))}
        <p class="sea-guide">
          两人轮流开格，另一位可探测雷区。沿上下左右连通 3 座浮标，插对至少 5
          面旗且不误标，或打开全部安全格。
        </p>
      </div>
    );
  const scope =
    open.length < 18 ? "整行" : open.length < 36 ? "周围九格" : "单格";
  const canGuard = scans > 0 && !rescue && open.length >= 18;
  const help = !own
    ? !scans
      ? open.length < 36
        ? "声呐已用完，再开到 " + (open.length < 18 ? 18 : 36) + " 格可补充。"
        : "声呐已用完，等搭档开格后换手。"
      : "点海图探测" + scope + "，每次消耗一次声呐。"
    : marked
      ? "点未开格立旗，再点撤旗。插旗不会换手。"
      : rescued === 3
        ? "浮标已救齐！至少插对 5 面旗且不误标，或打开全部安全格。"
        : "数字含斜角。旗数相符可点数字展开周围，救生圈格安全。";
  return (
    <div class="ocean sea-route">
      <div class="sea-readings">
        <span>
          <SeaMark kind="flag" />
          标雷{" "}
          <b>
            {flags.length}
            <small>/10</small>
          </b>
        </span>
        <span>
          <SeaMark kind="sonar" />
          声呐 <b>{scans}</b>
        </span>
        <span>
          <SeaMark kind="port" />
          已开{" "}
          <b>
            {open.length}
            <small>/54</small>
          </b>
        </span>
      </div>
      <div class="depth" style={matrix(8)}>
        {numbers.map((n: number, i: number) => {
          const buoy = buoys.includes(i),
            seen = n >= 0,
            linked = route.includes(i),
            flag = flags.includes(i),
            inArea = area.includes(i);
          const near = (j: number) =>
            Math.abs((j % 8) - (i % 8)) <= 1 &&
            Math.abs((j >> 3) - (i >> 3)) <= 1;
          const sweep =
            seen &&
            n > 0 &&
            !marked &&
            numbers.some(
              (value: number, j: number) =>
                value < 0 && !flags.includes(j) && near(j),
            ) &&
            flags.filter(near).length === n;
          const disabled =
            off || (own ? (seen ? !sweep : !marked && flag) : !scans);
          return (
            <button
              class={[
                seen ? (linked ? "channel" : "clear") : "covered",
                buoy && "buoy",
                inArea && "ping",
                flag && "flag",
                own && sweep && "sweep",
                i === d.harbour && "home",
              ]
                .filter(Boolean)
                .join(" ")}
              data-count={n}
              aria-label={
                i +
                1 +
                "号" +
                (i === d.harbour
                  ? "母港"
                  : buoy
                    ? linked
                      ? "已救浮标"
                      : "浮标"
                    : flag
                      ? "已插旗"
                      : seen
                        ? n + "雷"
                        : "海域") +
                (inArea ? "，声呐范围" : "")
              }
              disabled={disabled}
              onClick={() => act(own ? "dig" : "ping", { i })}
            >
              {flag ? (
                <SeaMark kind="flag" />
              ) : seen ? (
                n || (i === d.harbour ? <SeaMark kind="port" /> : null)
              ) : buoy ? (
                <SeaMark kind="buoy" />
              ) : (
                <SeaMark kind="wave" />
              )}
              {buoy && seen && (
                <small class={linked ? "saved" : ""}>
                  {linked ? "✓" : <SeaMark kind="buoy" />}
                </small>
              )}
            </button>
          );
        })}
      </div>
      <div class="sea-report" role="status">
        <span>
          {area.length ? "虚线内 " + count + " 雷" : "浮标沿四向连通母港"}
        </span>
        <span>
          {rescue === 1
            ? "气囊保护中"
            : rescue
              ? "气囊已用"
              : open.length < 18
                ? "开 18 格解锁气囊"
                : scans
                  ? "可用声呐换气囊"
                  : "声呐已用完"}
        </span>
      </div>
      {own ? (
        <div class="lx-row sea-tools">
          <button
            aria-pressed={!marked}
            disabled={off || !marked}
            onClick={() => act("mode")}
          >
            <SeaMark kind="port" />
            挖开水道
          </button>
          <button
            aria-pressed={marked}
            disabled={off || marked}
            onClick={() => act("mode")}
          >
            <SeaMark kind="flag" />
            标雷
          </button>
        </div>
      ) : (
        <button
          class="sea-guard"
          disabled={off || !canGuard}
          onClick={() => act("guard")}
        >
          <SeaMark kind="buoy" />
          {rescue === 1
            ? "已保护搭档"
            : rescue
              ? "气囊已用"
              : "用 1 次声呐保护搭档"}
        </button>
      )}
      <p class="sea-guide">{help}</p>
    </div>
  );
}
