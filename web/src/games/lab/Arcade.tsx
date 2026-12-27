import { useState } from "preact/hooks";
import { Glow, Track, nums, matrix, Time, type Props } from "./Bits";
import "./arcade.css";

function Burrow({ mole, cover, decoy, gold, net }: any) {
  return (
    <svg viewBox="0 0 90 95">
      <ellipse cx="45" cy="73" rx="42" ry="18" fill="#466329" />
      <ellipse cx="45" cy="68" rx="42" ry="17" fill="#ad6e38" />
      <ellipse cx="45" cy="67" rx="37" ry="13" fill="#452e25" />
      {mole || decoy ? (
        <g>
          <path
            d="M15 66V46C15 5 75 5 75 46V66Q48 83 15 66"
            fill={decoy ? "#78889b" : gold ? "#f29a24" : "#ac6135"}
            stroke="#552e25"
            stroke-width="3"
          />
          {[28, 62].map((x) => (
            <g>
              <ellipse cx={x} cy="39" rx="6" ry="8" fill="#271c22" />
              <circle cx={x + 1} cy="37" r="2.5" fill="white" />
              <ellipse cx={x} cy="51" rx="7" ry="4" fill="#ff9d7e" />
              <ellipse
                cx={x}
                cy="70"
                rx="11"
                ry="7"
                fill="#f6c284"
                stroke="#623c25"
                stroke-width="2"
              />
            </g>
          ))}
          <path d="M40 52h10v11H40Z" fill="#fff" />
          <ellipse
            cx="45"
            cy="46"
            rx="12"
            ry="8"
            fill="#ffb08a"
            stroke="#693623"
            stroke-width="2"
          />
          {gold && (
            <path
              d="M26 20L20 3L38 12L45 1L51 12L70 3L63 22Z"
              fill="#ffe95b"
              stroke="#c77128"
              stroke-width="2"
            />
          )}
          {decoy && (
            <path
              d="M23 16L70 60M69 16L22 60"
              stroke="#fff5e2"
              stroke-width="7"
            />
          )}
        </g>
      ) : cover ? (
        <g>
          <ellipse
            cx="45"
            cy="65"
            rx="35"
            ry="19"
            fill={net ? "#96db94" : "#ffe58e"}
          />
          {net ? (
            <path
              d="M20 53L43 80L68 52M20 73L46 49L68 72"
              fill="none"
              stroke="#307260"
              stroke-width="5"
            />
          ) : (
            <g fill="#653e2a" transform="translate(45 61) rotate(-20)">
              <ellipse cy="5" rx="10" ry="7" />
              {[-12, 0, 12].map((x) => (
                <circle cx={x} cy={x ? -5 : -10} r="4.6" />
              ))}
            </g>
          )}
        </g>
      ) : null}
    </svg>
  );
}
export function Whack({ d, seat, off, go, now }: Props) {
  const { mole, decoy, den, turn, round, gold, struck, deadline, news } = d;
  const live = (struck ? 1 - turn : turn) === seat;
  return (
    <div class="lx grove">
      <div class="lx-info">
        <span>连捕 {d.streak}</span>
        <Time t={deadline} now={now} />
        <span>逃走 {d.miss}/6</span>
      </div>
      <div class="lx-scene farm">
        <svg viewBox="0 0 360 92">
          <circle cx="280" cy="38" r="26" fill="#ffe681" />
          <path d="M0 64Q70 0 191 58Q285 20 360 68V100H0" fill="#66a768" />
          <rect x="51" y="31" width="65" height="49" fill="#df7155" />
          <path d="M38 39L58 11H106L128 39Z" fill="#6e3741" />
          <rect
            x="68"
            y="45"
            width="29"
            height="35"
            fill="#9b4c32"
            stroke="#ffedcf"
            stroke-width="3"
          />
          <path
            d="M68 45L97 80M68 80L97 45"
            stroke="#ffedcf"
            stroke-width="3"
          />
          {nums(14).map((i) => (
            <path
              d={`M${i * 26} 91v-23l6-6 6 6v23Z`}
              fill="#ffedb7"
              stroke="#aa7841"
            />
          ))}
          <rect y="73" width="360" height="7" fill="#f7d895" />
        </svg>
        <div class="lgrid paddock" style={matrix(4)}>
          {nums(12).map((i) => (
            <button
              disabled={!live || off}
              class={i === den && !struck ? "pulse" : ""}
              onClick={() => go({ i })}
              aria-label={mole === i ? "地鼠" : den === i ? "脚印" : "洞口"}
            >
              <Burrow
                mole={i === mole}
                decoy={i === decoy}
                cover={i === den}
                gold={gold && i === mole}
                net={struck}
              />
            </button>
          ))}
        </div>
      </div>
      <Track
        active={Math.floor(round / 5)}
        n={3}
        labels={["双人围捕", "真假地鼠", "临阵换洞"]}
      />
      <div class="lx-note">
        {news || "先点脚印封路，另一人敲地鼠。金鼠双分，避开打叉的假鼠。"}
      </div>
    </div>
  );
}

export function River({ d, off, go, seat }: Props) {
  const { level, next, board, slips, lock } = d,
    n = Math.sqrt(board.length);
  return (
    <div class="lx river">
      <div class="duo-path">
        {next.map((v: number, i: number) => (
          <div class={i === seat ? "yours" : ""}>
            <span>
              {i === seat ? "你" : "TA"}　{i ? "倒数" : "顺数"}
            </span>
            <strong>{lock[i] < 0 ? v : "✓"}</strong>
          </div>
        ))}
      </div>
      <div class="lx-scene pond">
        <svg class="wall" viewBox="0 0 360 360">
          {nums(17).map((i) => (
            <path
              transform={`translate(${(i * 73) % 360} ${(i * 53) % 360})`}
              d="M-34 1Q-23-5-10 0T15 0T38 0"
              fill="none"
              stroke="#afeae5"
              stroke-width="2"
              opacity=".6"
            />
          ))}
          {nums(7).map((i) => (
            <g
              transform={`translate(${i * 55} ${(i * 139) % 350}) rotate(${i * 56})`}
            >
              <ellipse cx="0" cy="0" rx="25" ry="9" fill="#f99850" />
              <path d="M-20 0L-34-12V12Z" fill="#ffd8a5" />
              <circle cx="15" cy="-3" r="2" />
            </g>
          ))}
        </svg>
        <div class="lgrid lilypads" style={matrix(n)}>
          {board.map((x: number, i: number) => {
            const gone = x < next[0] || x > next[1];
            return (
              <button
                class={"square " + (gone ? "picked" : "")}
                disabled={off || gone || lock[seat] >= 0}
                onClick={() => go({ i })}
              >
                {gone ? "" : x}
              </button>
            );
          })}
        </div>
      </div>
      <div class="lx-info">
        <b>{["清波 · 静水", "涟漪 · 同排轮移", "漩涡 · 十字轮移"][level]}</b>
        <span>失误 {slips[seat]} 次</span>
      </div>
      <div class="lx-foot">
        从两端抢数字，点错扣 1 分。最后一片荷叶要两人都踩到。
      </div>
    </div>
  );
}

const shades = [
    "#d84153",
    "#f4c02e",
    "#2679ce",
    "#46a777",
    "#9359b5",
    "#f09230",
  ],
  ink = ["红", "黄", "蓝", "绿", "紫", "橙"];
export function Dye({ d, seat, off, go }: Props) {
  const {
    mode,
    word,
    ink: t,
    base,
    vote,
    target,
    correct,
    partner,
    last,
    level,
  } = d;
  return (
    <div class="lx dye">
      <Track active={level} n={3} labels={["读字", "分辨墨色", "三重干扰"]} />
      <div class="lx-scene pigment">
        <svg viewBox="0 0 360 298">
          <path
            d="M180 113v76M54 153v66Q54 242 146 242M306 153v66Q306 242 214 242"
            fill="none"
            stroke="#29495e"
            stroke-width="21"
            stroke-linecap="round"
          />
          {[0, 1].map((i) => (
            <g transform={`translate(${i ? 306 : 54} 108)`}>
              <rect
                x="-29"
                y="-58"
                width="58"
                height="118"
                rx="22"
                fill="#ecf7f8"
                stroke="#2d4957"
                stroke-width="4"
              />
              <rect
                x="-21"
                y={vote >= 0 && i === seat ? -29 : -4}
                width="42"
                height={vote >= 0 && i === seat ? 82 : 57}
                rx="14"
                fill={
                  i === seat
                    ? vote < 0
                      ? "#b6d2d2"
                      : shades[vote]
                    : partner
                      ? "#86b2a6"
                      : "#b6d2d2"
                }
              />
              <text y="-16" text-anchor="middle" fill="#233948" font-size="17">
                {i === seat ? "你" : "TA"}
              </text>
              <text y="31" text-anchor="middle" fill="#fff" font-size="22">
                {(i === seat ? vote >= 0 : partner) ? "✓" : "?"}
              </text>
              <rect
                x="-33"
                y="-67"
                rx="5"
                width="66"
                height="18"
                fill="#335262"
              />
            </g>
          ))}
          <rect
            x="106"
            y="11"
            width="148"
            height="148"
            rx="42"
            fill={shades[base]}
            stroke="#fffbea"
            stroke-width="7"
          />
          <text
            x="180"
            y="116"
            font-size="86"
            text-anchor="middle"
            stroke="#fff"
            stroke-width="4"
            paint-order="stroke"
            fill={shades[t]}
          >
            {ink[word]}
          </text>
          <circle
            cx="180"
            cy="238"
            r="49"
            fill={shades[target + 3]}
            stroke="#fffbdf"
            stroke-width="8"
          />
          <text x="180" y="246" text-anchor="middle" fill="#fff" font-size="20">
            混{ink[target + 3]}色
          </text>
        </svg>
      </div>
      <div class="lx-info">
        <b>本轮只看「{["字义", "字的墨色", "底板颜色"][mode]}」</b>
        <span>合调 {correct} 瓶</span>
      </div>
      <div class="lx-row paintpots">
        {nums(3).map((i) => (
          <button
            disabled={off || vote >= 0}
            onClick={() => go({ i })}
            class={vote === i ? "pick" : ""}
          >
            <i style={{ background: shades[i] }} />
            {ink[i]}
          </button>
        ))}
      </div>
      <div class="lx-foot">
        {last || "你们的指令不同。两人都选对，才能调出目标色。"}
      </div>
    </div>
  );
}

const food = ["#cb6034", "#b45369", "#65984a", "#cc7736", "#966347", "#5b977e"],
  signs = ["＋", "−", "×"];
export function Bento({ d, go, seat, off }: Props) {
  const { nums: plates, level, goal, locked, last } = d,
    [seq, add] = useState<number[]>([]);
  const size = level === 2 ? 5 : 3,
    live = !locked[seat] && !off;
  const used = seq.filter((_, i) => i % 2 === 0);
  return (
    <div class="lx bento">
      <div class="lx-scene cafe">
        <svg viewBox="0 0 360 122">
          <rect width="360" height="122" fill="#315351" />
          {nums(11).map((i) => (
            <path
              d={`M${i * 33} 0v16q17 21 33 0V0Z`}
              fill={i % 2 ? "#f9da9a" : "#dc614a"}
            />
          ))}
          <rect
            x="95"
            y="39"
            width="170"
            height="67"
            rx="6"
            fill="#1a3c3b"
            stroke="#b67c46"
            stroke-width="6"
          />
          <text
            x="135"
            y="78"
            font-size="17"
            text-anchor="middle"
            fill="#fff4cd"
          >
            凑到
          </text>
          <text
            x="208"
            y="89"
            font-size="48"
            font-family="Georgia"
            text-anchor="middle"
            fill="#fff4cd"
          >
            {goal}
          </text>
          {[39, 318].map((x) => (
            <g transform={`translate(${x} 72)`}>
              <circle r="23" fill="#e5f6dd" />
              <circle r="18" fill="#a6542c" />
              <ellipse rx="16" ry="9" fill="#f4ca7b" transform="rotate(45)" />
              <path
                d="M-11 -6L-5 -11M-5 1L1 -5M0 6L6 0"
                stroke="#af692e"
                stroke-width="2"
              />
            </g>
          ))}
        </svg>
        <div class="lgrid platters" style={matrix(3)}>
          {plates.map((x: number, i: number) => (
            <button
              disabled={!live || seq.length % 2 === 1 || used.includes(i)}
              class={used.includes(i) ? "taken" : ""}
              onClick={() => add([...seq, i])}
            >
              <svg viewBox="0 0 110 92">
                <ellipse cx="55" cy="49" rx="48" ry="41" fill="#693e31" />
                <ellipse cx="55" cy="45" rx="48" ry="41" fill="#fffadc" />
                <ellipse cx="55" cy="45" rx="40" ry="33" fill={food[i]} />
                {nums(10).map((j) => (
                  <circle
                    cx={55 + 34 * Math.cos(0.628 * j)}
                    cy={45 + 28 * Math.sin(0.628 * j)}
                    r="3"
                    fill="#ffdea0"
                  />
                ))}
                <text
                  x="55"
                  y="56"
                  text-anchor="middle"
                  font-size="31"
                  font-weight="900"
                  fill="#fffde7"
                >
                  {x}
                </text>
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div class="orderline">
        {nums(size).map((i) => (
          <b>
            {seq[i] === undefined
              ? "·"
              : i % 2
                ? signs[seq[i]]
                : plates[seq[i]]}
          </b>
        ))}
      </div>
      <div class="lx-row">
        {signs.slice(0, !level || seq.length > 2 ? 2 : 3).map((x, k) => (
          <button
            disabled={!live || seq.length % 2 === 0 || seq.length === size}
            onClick={() => add([...seq, k])}
          >
            {x}
          </button>
        ))}
        <button
          disabled={!live || !seq.length}
          onClick={() => add(seq.slice(0, -1))}
        >
          退格
        </button>
        <button
          disabled={!live || seq.length !== size}
          class="go"
          onClick={() => go({ seq })}
        >
          出餐
        </button>
      </div>
      <div class="lx-foot">
        {last || "每盘只能用一次。交错就锁单，给对手留下机会。"}
      </div>
    </div>
  );
}

export function Drums({ d, act, v, seat, off, now }: Props) {
  const { phrase, nums: notes, last, deadline, respond } = d;
  const [values, fill] = useState<number[]>(notes.map(() => 0)),
    live = seat === v.turn && !off;
  const tone = respond ? phrase : values,
    hi = notes[0] >= 60 ? 3 : 2;

  const tooMany =
    values.filter((v, i) => {
      const n = notes[i];
      return (
        v !==
        (n >= 60 && n % 7 === 0
          ? 2
          : Number(n % 7 === 0 || String(n).includes("7")))
      );
    }).length > 1;
  return (
    <div class="lx dark festival">
      <div class="lx-info">
        <b>{respond ? "听拍人 · 查错" : "领拍人 · 编排"}</b>
        <Time t={deadline} now={now} />
      </div>
      <div class="lx-scene drums">
        <svg viewBox="0 0 360 190">
          <Glow h={180} />
          <circle cx="180" cy="87" r="77" fill="#ffcf77" />
          <path
            d="M0 150Q54 80 121 114T224 106Q266 64 360 127V200H0"
            fill="#322150"
          />
          <path
            d="M0 8Q160 106 360 8"
            stroke="#4f384c"
            stroke-width="4"
            fill="none"
          />
          {[30, 83, 277, 330].map((x, i) => (
            <g transform={`translate(${x} ${i === 0 || i === 3 ? 51 : 76})`}>
              <ellipse
                rx="20"
                ry="25"
                fill="#f05046"
                stroke="#863536"
                stroke-width="2"
              />
              <rect x="-11" y="-26" width="22" height="7" fill="#f9ae4b" />
              <path d="M0 24v20" stroke="#ffc761" stroke-width="5" />
              <ellipse rx="10" ry="23" fill="#ff9045" />
            </g>
          ))}
          <ellipse cx="180" cy="151" rx="78" ry="32" fill="#662839" />
          <rect x="102" y="105" width="156" height="44" fill="#b83a36" />
          <ellipse
            cx="180"
            cy="109"
            rx="78"
            ry="37"
            fill="#f8dcaa"
            stroke="#792838"
            stroke-width="7"
          />
          {nums(9).map((i) => (
            <circle
              cx={111 + i * 17}
              cy={133 + 23 * Math.sin((i * Math.PI) / 8)}
              r="4"
              fill="#f9bd60"
            />
          ))}
          <text
            x="180"
            y="119"
            font-size="29"
            text-anchor="middle"
            fill="#a43431"
          >
            {respond ? "听拍" : "领拍"}
          </text>
        </svg>
      </div>
      <div class="lx-row beatcards">
        {notes.map((n: number, i: number) => (
          <button
            disabled={!live}
            onClick={() => {
              if (respond) act("rhythm", { i });
              else fill(values.map((x, j) => (j === i ? (x + 1) % hi : x)));
            }}
            class={tone[i] ? "beat" : ""}
          >
            <strong>{n}</strong>
            {["报数", "鼓点", "双拍"][tone[i]]}
          </button>
        ))}
      </div>
      <button
        class="go"
        disabled={!live || (!respond && tooMany)}
        onClick={() =>
          act("rhythm", respond ? { i: notes.length } : { values })
        }
      >
        {!live
          ? "等待 TA"
          : respond
            ? "整段全对"
            : tooMany
              ? "错拍超过一处，先调整"
              : "交给 TA 查错"}
      </button>
      <div class="lx-note">
        {respond
          ? "有错就点出错拍，判断对得分。"
          : "点卡切换鼓点，可故意留一个错拍骗过 TA。"}
        含 7 或 7 的倍数敲鼓，60 起倍数敲两下。
      </div>
      <div class="lx-foot">{last}</div>
    </div>
  );
}
