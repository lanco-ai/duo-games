import { useState } from "preact/hooks";
import { nums, matrix, Track, Glow, type Props } from "./Bits";
import "./atelier.css";

const line = (x: number, i: number) => !!(x & (1 << i));
export function Loom({ d, v, off, seat, go }: Props) {
  const { clues, level, filled, board, erased } = d;
  const [sel, set] = useState(-1),
    axis = v.turn ?? 0;
  const valid = nums(5).filter(
    (i) =>
      !filled[i + axis * 5] &&
      nums(5).some((j) => board[axis ? 5 * j + i : 5 * i + j] < 0),
  );
  const i = valid.includes(sel) ? sel : (valid[0] ?? 0),
    t = i + 5 * axis,
    patterns = d.options[t];
  return (
    <div class="lx loom" data-page={level}>
      <div class="lx-info">
        <b>
          {axis ? "纵向经线" : "横向纬线"} · 第 {i + 1} 条
        </b>
        <span>拆过 {erased} 针</span>
      </div>
      <div class="spindle">
        <svg viewBox="0 0 320 32" class="thread-art" aria-hidden="true">
          <path
            d="M0 15Q33 -5 60 17T124 12T192 11T246 14T320 11"
            fill="none"
            stroke="#eeaa7a"
            stroke-width="2"
          />
          {nums(3).map((j) => (
            <g transform={"translate(" + (25 + j * 41) + " 16) rotate(-14)"}>
              <rect
                x="-13"
                y="-11"
                width="26"
                height="22"
                fill={["#ef6358", "#f7c163", "#64b4ae"][j]}
              />
              {nums(5).map((k) => (
                <path
                  d={"M" + (-11 + k * 5) + " -11l4 22"}
                  stroke="#fff7"
                  stroke-width="2"
                />
              ))}
              <path
                d="M-14 -13V13M14 -13V13"
                stroke="#edc28c"
                stroke-width="5"
                stroke-linecap="round"
              />
            </g>
          ))}
          <path
            d="M149 16L169 3H280L310 16L280 29H169Z"
            fill="#d28d56"
            stroke="#ffc990"
            stroke-width="2"
          />
          <rect x="176" y="5" width="103" height="22" rx="10" fill="#3f2824" />
          <text
            x="227"
            y="21"
            text-anchor="middle"
            font-size="13"
            fill="#ffebc7"
          >
            {["一 · 朱砂线", "二 · 金缕线", "三 · 孔雀线"][level]}
          </text>
        </svg>
        <div class="lgrid tapestry" style={matrix(6)}>
          <b class="knot">✣</b>
          {nums(5).map((j) => (
            <button
              class={t === j + 5 ? "sel" : ""}
              disabled={axis !== 1 || !valid.includes(j)}
              onClick={() => set(j)}
            >
              {clues[j + 5].split(" ").map((n: string) => (
                <span>{n}</span>
              ))}
            </button>
          ))}
          {nums(5).map((r) => (
            <>
              <button
                class={t === r ? "sel" : ""}
                disabled={axis !== 0 || !valid.includes(r)}
                onClick={() => set(r)}
              >
                {clues[r]}
              </button>
              {nums(5).map((c) => (
                <div
                  class={
                    (board[r * 5 + c] === 1
                      ? "woven "
                      : board[r * 5 + c] === 0
                        ? "bare "
                        : "") + (t === r || t === c + 5 ? "chosen" : "")
                  }
                >
                  {board[r * 5 + c] === 0 ? "·" : ""}
                </div>
              ))}
            </>
          ))}
        </div>
      </div>
      <div class="lx-info">
        <span>连续绣块长度　{clues[t]}</span>
        <b>选一整条线</b>
      </div>
      <div
        class="lgrid swatches"
        style={matrix(patterns.length === 4 ? 2 : Math.min(3, patterns.length))}
      >
        {patterns.map((v1: number) => (
          <button
            disabled={off || v.turn !== seat}
            aria-label={nums(5)
              .map((j) => (line(v1, j) ? "绣" : "空"))
              .join("、")}
            onClick={() => go({ i, v: v1 })}
          >
            {nums(5).map((j) => (
              <i class={line(v1, j) ? "woven" : ""} />
            ))}
          </button>
        ))}
      </div>
      <div class="lx-foot">
        数字之间至少空一格。可先挑只有一种排法的行列，拆满 9 针失败。
      </div>
    </div>
  );
}

const stamps = [[0], [0, 1], [0, 5], [0, 1, 5], [0, 1, 2]];
export function Print({ d, go, seat, off }: Props) {
  const { guide, board, level, pic, receipt, credit, cursor, errors } = d;
  const [b, set] = useState(0),
    artist = seat !== guide;
  return (
    <div class="lx print">
      <div class="lx-info">
        <strong>{artist ? "拓印师" : "原稿师"}</strong>
        <span>
          提示 ×{credit}　误差 {errors}/6
        </span>
      </div>
      <svg viewBox="0 0 360 64" class="wood-art">
        <rect width="360" height="64" rx="12" fill="#e7c88c" />
        <path
          d="M0 53L55 23L79 36L110 15L163 44L235 9L289 46L360 18V64H0"
          fill="#a2ad8a"
        />
        <circle cx="287" cy="22" r="17" fill="#cb4c30" />
        <path d="M0 57Q71 17 133 48T306 44L360 27V64H0" fill="#476a58" />
        <path
          d="M35 53V13L49 22Q69 15 85 22L98 13V53Q60 69 35 53"
          fill="#fff3d1"
          stroke="#624239"
          stroke-width="2"
        />
        <path
          d="M44 37q5-7 11 0M77 37q5-7 11 0M60 42Q63 48 66 43Q72 48 74 42"
          stroke="#694535"
          fill="none"
          stroke-width="2"
        />
        <ellipse cx="45" cy="44" rx="6" ry="3" fill="#e4a07b" />
        <ellipse cx="86" cy="44" rx="6" ry="3" fill="#e4a07b" />
        <rect
          x="120"
          y="13"
          width="130"
          height="36"
          rx="4"
          fill="#fff7d8"
          stroke="#7f382e"
          stroke-width="3"
        />
        <text x="185" y="37" font-size="18" text-anchor="middle" fill="#a53428">
          {["原样拓印", "上下翻印", "顺时针转 90°"][level]}
        </text>
      </svg>
      <div class="wood-sheet">
        <div class="wood-title">
          <span>版画 {level + 1}</span>
          <b>{artist ? "听搭档描述再下印" : d.name}</b>
          <span>五寸方</span>
        </div>
        <div class="lgrid wood" style={matrix(5)}>
          {board.map((v: number, i: number) => (
            <button
              class={(artist ? v : pic[i]) ? "ink" : ""}
              disabled={
                off ||
                (artist
                  ? stamps[b].some((j) => i + j >= 25 || (i % 5) + (j % 5) >= 5)
                  : !credit || !pic[i] || cursor === i)
              }
              onClick={() => go({ i, b })}
            >
              {!artist && !!v && <i class="proof" />}
              {cursor === i ? <b>◎</b> : null}
            </button>
          ))}
        </div>
        <div class="lx-info">
          <span>甲　乙　丙　丁　戊</span>
          <span>
            {receipt.length
              ? "各行错格 " + receipt.join(" · ")
              : artist
                ? "再盖一次擦除"
                : "黄点是 TA 已盖的位置"}
          </span>
        </div>
      </div>
      {artist ? (
        <>
          <div class="lx-row dies">
            {stamps.map((shape, j) => (
              <button onClick={() => set(j)} class={b === j ? "pick" : ""}>
                <svg viewBox="0 0 50 38">
                  {shape.map((i) => (
                    <rect
                      x={6 + 12 * (i % 5)}
                      y={7 + 12 * Math.floor(i / 5)}
                      width="11"
                      height="11"
                      rx="2"
                      fill="#aa392f"
                    />
                  ))}
                </svg>
              </button>
            ))}
          </div>
          <button class="go" disabled={off} onClick={() => go({ check: true })}>
            交给搭档核对
          </button>
        </>
      ) : (
        <div class="lx-note">
          按原稿红格给搭档定位，每版可发三处。其余位置靠你描述。下一版换手。
        </div>
      )}
    </div>
  );
}

export function Forge({ d, go, off, seat }: Props) {
  const { pieces, values, turn, hand, rev, skip, feedback, op, solved } = d;
  const [a, choose] = useState(-1),
    [k, sign] = useState(0);
  const active = !off && seat === turn;
  return (
    <div class="lx dark forge">
      <div class="lx-info">
        <span>原料　{hand.join("　")}</span>
        <span class="gold">成品 {solved} / 5</span>
      </div>
      <div class="lx-scene lab-factory">
        <svg class="wall" viewBox="0 0 360 320">
          <Glow />
          {[-1, 1].map((side) => (
            <g transform={`translate(180 0) scale(${side} 1)`} fill="none">
              <path
                d="M160 0V135Q160 160 128 160H74Q60 160 55 135L44 93"
                stroke="#6d3d31"
                stroke-width="14"
              />
              <path
                d="M160 0V135Q160 160 128 160H74Q60 160 55 135L44 93"
                stroke="#f4ba6a"
                stroke-width="6"
              />
              {nums(3).map((i) => (
                <rect
                  x="148"
                  y={20 + 38 * i}
                  width="24"
                  height="9"
                  rx="2"
                  fill="#d37747"
                  stroke="#613524"
                  stroke-width="2"
                />
              ))}
            </g>
          ))}
          <circle
            cx="180"
            cy="76"
            r="59"
            fill="#22314d"
            stroke="#ffce76"
            stroke-width="3"
          />
          <circle
            cx="180"
            cy="76"
            r="51"
            fill="#135263"
            stroke="#ffdb88"
            stroke-dasharray="2 6"
            stroke-width="5"
          />
          <text
            x="180"
            y="91"
            font-size="49"
            font-family="Georgia"
            fill="#ffe59f"
            font-weight="bold"
            text-anchor="middle"
          >
            24
          </text>
        </svg>
        <div class="cauldron">
          {a >= 0 ? values[a] + " " + op[k] + " ？" : "选一瓶作左数"}
        </div>
        <div class="lx-row vials">
          {pieces.map((e: string, j: number) => (
            <button
              class={a === j ? "raised" : ""}
              disabled={
                !active || (a !== j && k === 3 && values[j] === "0" && a >= 0)
              }
              aria-label={"数字瓶 " + values[j]}
              onClick={() =>
                a < 0 || a === j
                  ? choose(j === a ? -1 : j)
                  : go({ a, b: j, k, rev })
              }
            >
              <svg viewBox="0 0 80 100">
                <path
                  d="M26 13H54V36L75 80Q80 95 65 95H15Q0 95 5 80L26 36Z"
                  fill="#d7f4ee"
                  stroke="#ffdf99"
                  stroke-width="3"
                />
                <path
                  d="M23 50Q39 44 56 50L72 83Q75 91 65 91H15Q5 91 9 83Z"
                  fill={["#b53952", "#18678d", "#198568", "#86459e"][j]}
                />
                <rect
                  x="22"
                  y="5"
                  width="36"
                  height="16"
                  fill="#a9603b"
                  stroke="#ffc06d"
                  stroke-width="3"
                  rx="4"
                />
                <path
                  d="M34 26V40L25 57"
                  stroke="white"
                  stroke-width="5"
                  fill="none"
                  stroke-linecap="round"
                />
                <text
                  x="40"
                  y="79"
                  text-anchor="middle"
                  font-size={values[j].length >= 4 ? 14 : 21}
                  font-weight="bold"
                  fill="white"
                >
                  {values[j]}
                </text>
              </svg>
              <small>{e}</small>
            </button>
          ))}
        </div>
      </div>
      <div class="lx-row ops">
        {op.map((o: string, i: number) => (
          <button
            disabled={!active}
            class={k === i ? "pick" : ""}
            onClick={() => sign(i)}
          >
            {o}
          </button>
        ))}
      </div>
      <div class="lx-note">
        {feedback || "先选第一瓶，再点运算符，最后点第二瓶"}
      </div>
      <div class="lx-row">
        <button
          disabled={!active || pieces.length === 4}
          onClick={() => go({ undo: true, rev })}
        >
          撤回上步
        </button>
        <button
          disabled={off || skip[seat]}
          onClick={() => go({ skip: true, rev })}
        >
          {skip[seat] ? "等 TA 换题" : skip[1 - seat] ? "同意换题" : "提议换题"}
        </button>
      </div>
    </div>
  );
}

export function Mint({ d, go, off, seat }: Props) {
  const { level, n, history, trays, tries, heavy, suspects, votes, news } = d;
  const [vote, mode] = useState(false),
    last = history.at(-1),
    loaded = trays[0].length + trays[1].length;
  const value = (ns: number[]) => ns.map((x) => x + 1).join("、");
  const [inspect, focus] = useState(-1);
  const canVote = vote || tries === 3;
  const old = history[inspect] || last;
  return (
    <div class="lx mint">
      <div class="lx-scene vault">
        <svg viewBox="0 0 360 109">
          <defs>
            <linearGradient id="vault-steel">
              <stop stop-color="#9dbac1" />
              <stop offset=".3" stop-color="#d6ece6" />
              <stop offset="1" stop-color="#5f8f9a" />
            </linearGradient>
          </defs>
          <rect
            x="13"
            y="17"
            width="334"
            height="83"
            rx="10"
            fill="url(#vault-steel)"
          />
          {[20, 340].map((x) =>
            [25, 92].map((y) => <circle cx={x} cy={y} r="3" fill="#436b77" />),
          )}
          <rect x="30" y="30" width="300" height="57" rx="7" fill="#122d3e" />
          <circle
            cx="180"
            cy="55"
            r="51"
            fill="#162943"
            stroke="#ab7240"
            stroke-width="6"
          />
          <circle
            cx="180"
            cy="55"
            r="41"
            fill="#f4cd7e"
            stroke="#ffeda8"
            stroke-dasharray="4 5"
            stroke-width="6"
          />
          <path
            d="M145 66Q180 2 215 66"
            fill="none"
            stroke="#70462a"
            stroke-width="2"
          />
          <path
            d="M177 66L180 32L183 66Z"
            fill="#ba392a"
            transform={`rotate(${(old?.dir || 0) * -56} 180 66)`}
          />
          <circle cx="180" cy="66" r="7" fill="#64372b" />
          <text
            x="180"
            y="88"
            fill="#3c2b28"
            text-anchor="middle"
            font-size="13"
          >
            {old ? ["右重", "平衡", "左重"][old.dir + 1] : "待检测"}
          </text>
          {[0, 1].map((i) => (
            <g>
              <text
                x={i ? 277 : 82}
                y="50"
                fill="#bfe0e4"
                font-size="12"
                text-anchor="middle"
              >
                {i === seat ? "你" : "搭档"} · {i ? "右" : "左"}仓
              </text>
              <text
                x={i ? 277 : 82}
                y="75"
                fill={d.seals[i] ? "#ffdb88" : "#78fdd2"}
                font-size="18"
                text-anchor="middle"
              >
                {d.seals[i] ? "已锁定" : trays[i].length + " 枚"}
              </text>
            </g>
          ))}
        </svg>
        <div class="lx-row bins">
          {trays.map((side: number[], j: number) => (
            <b>{value(side) || "空仓"}</b>
          ))}
        </div>
      </div>
      <div class="lx-info">
        <b>
          嫌疑币 {suspects.length}/{n}
        </b>
        <span>
          假币偏{heavy ? "重" : "轻"} · 余 {3 - tries} 次
        </span>
      </div>
      <div class="lgrid mintcase" style={matrix(n === 6 || n === 9 ? 3 : 4)}>
        {nums(n).map((i) => {
          const j = trays.findIndex((t: number[]) => t.includes(i));
          return (
            <button
              disabled={
                off ||
                (canVote
                  ? !suspects.includes(i)
                  : j === 1 - seat ||
                    (j < 0 && trays[seat].length >= Math.floor(n / 2)))
              }
              class={
                (j >= 0 ? "loaded " : "") +
                (suspects.includes(i) ? "" : "innocent ") +
                (votes.includes(i) ? "voted" : "")
              }
              onClick={() => go(canVote ? { vote: i } : { i })}
            >
              {i + 1}
              {j >= 0 && <small>{j ? "右" : "左"}</small>}
            </button>
          );
        })}
      </div>
      <div class="evidence">
        {[0, 1, 2].map((i) => (
          <button
            onClick={() => focus(i)}
            disabled={!history[i]}
            class={old && old === history[i] ? "current" : ""}
          >
            {history[i]
              ? value(history[i].left) +
                " " +
                ["＜", "＝", "＞"][history[i].dir + 1] +
                " " +
                value(history[i].right)
              : "记录 " + (i + 1)}
          </button>
        ))}
      </div>
      <div class="lx-row">
        <button
          disabled={tries >= 3}
          onClick={() => mode(!vote)}
          class={canVote ? "pick" : ""}
        >
          {vote ? "返回摆币" : "指认假币"}
        </button>
        <button
          class="go"
          disabled={
            canVote ||
            off ||
            tries >= 3 ||
            !loaded ||
            trays[0].length !== trays[1].length ||
            d.seals[seat]
          }
          onClick={() => go({ weigh: true })}
        >
          {d.seals[seat]
            ? "等搭档确认"
            : d.seals[1 - seat]
              ? "确认称重"
              : "锁定秤仓"}
        </button>
      </div>
      <div class="lx-foot">
        {canVote || votes.some((i: number) => i >= 0)
          ? "双方同指一枚即揭晓 · 你 " +
            (votes[seat] + 1 || "未选") +
            " / TA " +
            (votes[1 - seat] + 1 || "未选")
          : news || "两仓装同样多的币，各自锁定才称重。灰币可作标准。"}
      </div>
    </div>
  );
}
