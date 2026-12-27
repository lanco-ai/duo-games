import { useState, useRef } from "preact/hooks";
import { nums, matrix, Glow, Track, Select, type Props } from "./Bits";
import { animals } from "../../../../shared/mini/album";
import { photoUrl } from "../album";
import "./expedition.css";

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
      <div class="lx dark">
        <div class="lx-scene archipelago">
          <svg viewBox="0 0 360 340">
            <defs>
              <radialGradient id="shallows">
                <stop stop-color="#78dbbf" />
                <stop offset="1" stop-color="#126388" />
              </radialGradient>
            </defs>
            <rect width="360" height="340" fill="url(#shallows)" />
            {nums(120).map((i) => (
              <path
                d="M-6 0q3-4 7 0t7 0"
                stroke="#e2fcf3"
                stroke-width="1.4"
                opacity=".4"
                fill="none"
                transform={`translate(${(i * 71) % 360} ${(i * i * 49) % 340})`}
              />
            ))}
            <path
              d="M40 76 Q172 26 243 89T161 157T31 249T286 263"
              fill="none"
              stroke="#f5eca4"
              stroke-dasharray="5 5"
              stroke-width="3"
            />
            {[
              [74, 88],
              [176, 183],
              [278, 270],
              [299, 39],
              [48, 311],
            ].map(([x, y], j) => (
              <g transform={`translate(${x} ${y}) scale(${j > 2 ? 0.55 : 1})`}>
                <ellipse rx="59" ry="32" fill="#bdf1d6" opacity=".45" />
                <ellipse rx="51" ry="25" fill="#c58448" />
                <ellipse cy="-4" rx="51" ry="25" fill="#ffe3a1" />
                <ellipse cy="-9" rx="38" ry="16" fill="#90b95c" />
                <path d="M-12 -4L-7 -45H8L13 -4Z" fill="#fff4d3" />
                <path
                  d="M-10 -15L-9 -24H11L12 -15ZM-8 -32H10V-40H-8Z"
                  fill="#d45236"
                />
                <path
                  d="M-14 -45H14V-51H-14ZM-13 -62L0 -73L13 -62Z"
                  fill="#2a3c48"
                />
                <rect x="-8" y="-62" width="16" height="12" fill="#ffdd56" />
                <path
                  d="M-33 -3Q-25 -24 -39 -33"
                  fill="none"
                  stroke="#925336"
                  stroke-width="5"
                />
                <path
                  d="M-39 -32Q-51 -54 -63 -25Q-55 -32 -42 -30Q-28 -45 -15 -27Q-26 -27 -38 -30Q-54 -32 -47 -10Z"
                  fill="#1a7655"
                />
                {j < 3 && (
                  <text
                    x="0"
                    y="15"
                    font-size="16"
                    text-anchor="middle"
                    fill="#1e393c"
                  >
                    {j + 1}
                  </text>
                )}
              </g>
            ))}
          </svg>
          {[9, 27, 54].map((port, i) => (
            <button
              class="portname"
              style={{
                top: [17, 46, 72][i] + "%",
                left: [39, 64, 26][i] + "%",
              }}
              disabled={off || !own}
              onClick={() => act("dig", { i: port })}
            >
              {["北湾 · 加声呐", "中港 · 居中", "南岛 · 带气囊"][i]}
            </button>
          ))}
        </div>
        <div class="lx-note">
          选择母港后生成十颗水雷。你们轮流开航道，另一人用声呐探测。安全格四向连通才能救回浮标。
        </div>
      </div>
    );
  return (
    <div class="lx dark ocean">
      <div class="lx-scene abyss">
        <svg viewBox="0 0 360 83">
          <Glow h={80} />
          <g transform="translate(25 0)">
            <path
              d="M40 26V11H62V27"
              stroke="#ffc760"
              stroke-width="7"
              fill="none"
            />
            <path d="M16 43L0 32V64L16 54" fill="#f58c36" />
            <rect
              x="13"
              y="22"
              width="102"
              height="49"
              rx="26"
              fill="#ffd453"
              stroke="#754433"
              stroke-width="3"
            />
            <path d="M17 60H109Q105 72 79 72H42Q22 72 17 60" fill="#e97636" />
            {[40, 65, 90].map((x) => (
              <circle
                cx={x}
                cy="44"
                r="9"
                stroke="#ad6429"
                stroke-width="4"
                fill="#246886"
              />
            ))}
          </g>
          <path d="M141 42L299 2V80L141 54" fill="#fffbb526" />
          {nums(3).map((i) => (
            <g transform={`translate(${204 + i * 53} 44)`}>
              <path d="M0 28V-24" stroke="#d4f0ee" stroke-width="3" />
              <circle
                r="14"
                fill={i < rescued ? "#75e1ae" : "#fb8365"}
                stroke="#fff1db"
                stroke-width="4"
              />
              <path
                d="M-22 20q8-8 22 0t22 0"
                stroke="#80e2f1"
                stroke-width="4"
                fill="none"
              />
            </g>
          ))}
        </svg>
        <div class="lgrid depth" style={matrix(8)}>
          {numbers.map((n: number, i: number) => {
            const buoy = buoys.includes(i),
              seen = n >= 0;
            return (
              <button
                class={
                  "square " +
                  (seen ? (route.includes(i) ? "channel " : "clear ") : "") +
                  (buoy ? "buoy " : "") +
                  (area.includes(i) ? "ping " : "")
                }
                aria-label={
                  i + 1 + "号" + (buoy ? "浮标" : seen ? n + "雷" : "海域")
                }
                disabled={
                  off ||
                  (own
                    ? (seen &&
                        (marked ||
                          !n ||
                          !numbers.some(
                            (value: number, j: number) =>
                              value < 0 && !flags.includes(j) &&
                              Math.abs((j % 8) - (i % 8)) <= 1 &&
                              Math.abs((j >> 3) - (i >> 3)) <= 1,
                          ) ||
                          flags.filter(
                            (f: number) =>
                              Math.abs((f % 8) - (i % 8)) <= 1 &&
                              Math.abs((f >> 3) - (i >> 3)) <= 1,
                          ).length !== n)) ||
                      (!marked && flags.includes(i))
                    : !scans || !buoys.length)
                }
                onClick={() => act(own ? "dig" : "ping", { i })}
              >
                {flags.includes(i)
                  ? "⚑"
                  : seen
                    ? n || (i === d.harbour ? "港" : "")
                    : buoy
                      ? "◉"
                      : "∿"}
                {buoy && seen && <small>◉</small>}
              </button>
            );
          })}
        </div>
      </div>
      <div class="lx-info">
        <span>已插旗 {flags.length} / 10</span>
        <span>
          {area.length ? "探测区 " + count + " 雷" : "声呐 ×" + scans}
        </span>
        <span>已开 {open.length} 格</span>
      </div>
      {own ? (
        <div class="lx-row">
          <button
            class={!marked ? "pick" : ""}
            disabled={off || !marked}
            onClick={() => act("mode")}
          >
            挖开水道
          </button>
          <button
            class={marked ? "pick" : ""}
            disabled={off || marked}
            onClick={() => act("mode")}
          >
            ⚑ 标雷
          </button>
        </div>
      ) : (
        <button
          class="go"
          disabled={off || !scans || !!rescue || open.length < 18}
          onClick={() => act("guard")}
        >
          {rescue === 1 ? "气囊已就绪" : rescue ? "气囊已用" : "消耗一次声呐保护搭档"}
        </button>
      )}
      <div class="lx-foot">
        {rescued === 3
          ? "浮标已救齐！至少插 5 面旗且全部标对，或挖完安全格。"
          : "连通 3 浮标且全对标旗 ≥5，或挖完安全格。数字含斜角，浮标本身安全。"}
      </div>
    </div>
  );
}
