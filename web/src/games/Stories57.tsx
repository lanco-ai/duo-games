import { useState, useEffect } from "preact/hooks";
import { bare } from "../../../shared/mini/kit";
import "./Stories57.css";
type Props = {
  id: string;
  seat: 0 | 1;
  v: any;
  act: (cmd: string, p?: any) => Promise<void>;
  off: boolean;
  me: string;
  ta: string;
  p: any;
  renderBlock: (b: any, n: number) => any;
  now: number;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const clean = (text: string) =>
  text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[０-９]/g, (n) => String.fromCharCode(n.charCodeAt(0) - 0xfee0));
const palette = [
  "#dd6337",
  "#2b989c",
  "#daa735",
  "#765e9e",
  "#da6c86",
  "#69a77a",
  "#4686bb",
];
const hands = ["拳", "一", "二", "三", "四", "五"];
function Palm({ n, mirror = false }: { n: number; mirror?: boolean }) {
  return (
    <svg viewBox="0 0 90 104" aria-hidden="true">
      <g
        transform={mirror ? "translate(90 0) scale(-1 1)" : ""}
        fill="#ffcd84"
        stroke="#603a32"
        strokeWidth="3"
        strokeLinejoin="round"
      >
        <path d="M25 66L69 62L71 99H25Z" fill="#f4a15b" />
        {range(4).map((i) => (
          <rect
            x={20 + i * 14}
            y={i < n ? [12, 4, 9, 19][i] : 38}
            rx="7"
            width="15"
            height={i < n ? [52, 60, 55, 45][i] : 25}
          />
        ))}
        <path d="M20 54Q24 49 38 52L77 51V65Q72 93 46 92Q25 92 16 74Z" />
        <path
          d={
            n === 5
              ? "M34 77Q2 72 5 43Q15 37 25 56L44 61"
              : "M18 75Q2 55 19 51L45 48Q56 66 25 67"
          }
          fill="#ffc078"
        />
        {range(4).map((i) =>
          i >= n ? (
            <rect x={19 + i * 14} y="39" rx="7" width="15" height="23" />
          ) : null,
        )}
        <path d="M35 70Q47 66 55 76M32 81L40 83" stroke="#d78851" fill="none" />
        <path d="M18 90H76L79 103H15Z" fill={mirror ? "#378090" : "#c14344"} />
      </g>
    </svg>
  );
}
function Duel({ v, act, seat, off }: Props) {
  const s = v.scene57,
    [hand, set] = useState(-1),
    [guess, pick] = useState(-1),
    stage = Math.floor(v.round / 3),
    mine = s.locked?.[0] ?? hand;
  const legal =
    mine < 0
      ? []
      : [
          ...new Set<number>(
            s.left[1 - seat].map((b: number) =>
              stage === 0
                ? mine + b
                : stage === 1
                  ? Math.abs(mine - b)
                  : mine * b,
            ),
          ),
        ].sort((a, b) => a - b);
  return (
    <section class="stx duel">
      <header>
        <span>第 {v.round + 1}/9 拳</span>
        <b>{["和数道场", "差值剑阁", "乘积决战"][stage]}</b>
        <span>{stage && v.round % 3 === 0 ? "手势已重置" : "猜中 +3"}</span>
      </header>
      <div class="duel-ring">
        <svg viewBox="0 0 340 224" class="stx-background">
          <circle cx="172" cy="80" r="70" fill="#fce6a3" />
          <path
            fill="#a74740"
            d="M0 92L67 52L106 104L183 65L226 123L288 63L344 123V227H0"
          />
          <path
            fill="#622e39"
            d="M0 162L56 118L98 131L235 128L264 110L345 128V224H0"
          />
          {[20, 320].map((x) => (
            <g transform={"translate(" + x + " 0)"}>
              <path d="M0 0V74" stroke="#633633" stroke-width="3" />
              <ellipse
                cy="40"
                rx="16"
                ry="23"
                fill="#e33320"
                stroke="#672814"
                stroke-width="3"
              />
              <path
                d="M-15 35H15M-13 45H13M-8 61H8"
                stroke="#ffbd49"
                stroke-width="3"
              />
            </g>
          ))}
          <ellipse cx="170" cy="193" rx="155" ry="35" fill="#ce7b53" />
          <ellipse
            cx="170"
            cy="188"
            rx="143"
            ry="28"
            fill="#efce89"
            stroke="#ffe6bb"
            stroke-width="4"
          />
        </svg>
        <div class="stx-badges">TA 剩余 {s.left[1 - seat].join(" · ")}</div>
        <div class="duel-face">
          <Palm n={mine < 0 ? 0 : mine} />
          <b>{["+", "−", "×"][stage]}</b>
          <strong>?</strong>
        </div>
        <p>{s.last || "猜近一格也得 1 分 · 三拳后换规则"}</p>
      </div>
      <div class="duel-pick">
        {range(6).map((n) => (
          <button
            aria-pressed={mine === n}
            disabled={off || s.locked || !s.left[seat].includes(n)}
            onClick={() => {
              set(n);
              pick(-1);
            }}
          >
            <Palm n={n} />
            {n === 0 ? "0" : hands[n]}
          </button>
        ))}
      </div>
      <div class="duel-total">
        {mine < 0 ? (
          <b>先挑一个手势，预判对方的手指</b>
        ) : (
          legal.map((t) => (
            <button
              disabled={s.locked}
              aria-pressed={(s.locked?.[1] ?? guess) === t}
              onClick={() => pick(t)}
            >
              {t}
            </button>
          ))
        )}
      </div>
      <button
        class="go"
        disabled={off || guess < 0 || !!s.locked}
        onClick={() => act("duel", { hand, value: guess })}
      >
        {s.locked
          ? "封拳 · 已押 " + s.locked[1]
          : guess < 0
            ? "选择预测结果"
            : "封拳 · 押 " + guess}
      </button>
    </section>
  );
}
function Water({ stage }: { stage: number }) {
  return (
    <svg
      viewBox="0 0 340 230"
      preserveAspectRatio="none"
      class="stx-background"
    >
      <rect
        width="340"
        height="230"
        fill={["#63c1cd", "#ffa565", "#3d5d94"][stage]}
      />
      <circle cx="250" cy="49" r={stage === 2 ? 24 : 36} fill="#ffe99e" />
      <path
        d="M0 95Q25 44 47 65L75 75Q122 20 174 85Q202 62 230 86Q266 38 296 68L340 31V120H0"
        fill="#497e7f"
      />
      <path d="M0 86L52 55L120 99Q215 45 265 108L340 69V120H0" fill="#2c6966" />
      <path d="M0 102H340V230H0" fill={stage === 2 ? "#233f60" : "#197e98"} />
      {range(13).map((i) => (
        <path
          d={
            "M" +
            ((i * 87) % 326) +
            " " +
            (107 + ((i * 37) % 100)) +
            "q7 4 15 0t15 0"
          }
          fill="none"
          stroke="#b9f5e6"
          stroke-width="2"
          opacity=".55"
        />
      ))}
      <g transform="translate(78 42)">
        <path d="M-4 51H26L22 6H2" fill="#f4e7c3" />
        <path
          d="M0 21H23L24 29H-1M-3 43H25V51H-3M-5 4L12 -7L27 4Z"
          fill="#b84034"
        />
        <rect width="23" height="9" fill="#553935" />
        <rect x="5" width="11" height="7" fill="#ffd675" />
      </g>
    </svg>
  );
}
function Bridge({ v, act, seat, off }: Props) {
  const s = v.scene57,
    [sel, set] = useState(-1),
    can = seat === v.turn && !off,
    t = s.track;
  return (
    <section class="stx bridge">
      <header>
        <b>{["灯塔湾", "落日港", "星河岛"][s.stage]}</b>
        <span>
          桥板 {t.length} / {s.deck.length + 1}
        </span>
        <span>金板双分</span>
      </header>
      <div class="stx-sea">
        <Water stage={s.stage} />
        <div class="stx-planks">
          {t.map((w: string) => (
            <span>{w}</span>
          ))}
        </div>
        <div class="stx-left">{t[0][0]}</div>
        <div class="stx-right">{t.at(-1).at(-1)}</div>
        <div class="stx-path">
          <span>接在前面</span>
          <span>接在后面</span>
        </div>
      </div>
      <p role="status">{s.last || "首尾字要相同，搭错会送 TA 一分"}</p>
      {s.gate ? (
        <button class="go" disabled={!can} onClick={() => act("cross")}>
          搭好了 · 去下一座岛
        </button>
      ) : (
        <>
          <div class="bridge-tile">
            {s.deck.map((w: string, i: number) => (
              <button
                class={i % 4 === s.stage ? "special" : ""}
                disabled={!can || s.used.includes(i)}
                aria-pressed={sel === i}
                onClick={() => set(i)}
              >
                {s.used.includes(i) ? "✓" : w}
              </button>
            ))}
          </div>
          <div class="bridge-side">
            {[0, 1].map((side) => (
              <button
                disabled={!can || sel === -1}
                onClick={() => act("bridge", { i: sel, side })}
              >
                {!side ? "← 接头" : "接尾 →"}　{sel < 0 ? "…" : s.deck[sel]}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
function Vault({ v, act, off, seat }: Props) {
  const [text, put] = useState(""),
    [ch, set] = useState(0),
    [pick, select] = useState<string>("");
  const s = v.scene57,
    t = v.taboo,
    can = v.turn === seat && !off,
    is = !!t.word,
    used = s.used;
  const n = used.includes(ch)
    ? ([0, 1, 2].find((i) => !used.includes(i)) ?? 0)
    : ch;
  const limit = Math.min([6, 12, 18][n], t.limit),
    clue = bare(clean(text)),
    repeated = is && t.exchange.some((x: any) => bare(x.clue) === clue),
    invalid =
      is &&
      (!clue ||
        repeated ||
        [...text].length > limit ||
        t.banned.some((c: string) => text.includes(c)));
  return (
    <section class="stx vault">
      <header>
        <b>
          密档 {v.round + 1}/{t.cards}
        </b>
        <span>{t.category}</span>
        <span>第 {used.length + Number(v.turn === v.round % 2)} / 3 条</span>
      </header>
      <div class="vault-card">
        <i>{is ? "目标档案 · 仅你可见" : "未解档案"}</i>
        <b>
          {is
            ? t.word
            : v.mailbox.tiles.map((c: string) => c || "？").join(" ")}
        </b>
        {is ? (
          <div class="vault-no">
            {t.banned.map((c: string) => (
              <span class={text.includes(c) ? "bad" : ""}>{c}</span>
            ))}
          </div>
        ) : (
          <span>悬赏 {t.award} 分 + 频道分</span>
        )}
      </div>
      <div class="vault-log" role="status">
        {t.last && <strong>上题 · {t.last}</strong>}
        {t.exchange.length ? (
          t.exchange.map((x: any, i: number) => (
            <span>
              {["短波", "中波", "长波"][s.used[i]]}　{x.clue}
              {x.guess ? " → " + x.guess + " ×" : ""}
            </span>
          ))
        ) : (
          <span>{is ? "红圈里的字都不能写" : "等对方发来一条线索"}</span>
        )}
      </div>
      {is ? (
        <>
          <div class="vault-channels">
            {["短波", "中波", "长波"].map((title, i) => (
              <button
                aria-pressed={i === n}
                disabled={!can || used.includes(i)}
                onClick={() => set(i)}
              >
                {title} +{2 - i}
                <small>{Math.min([6, 12, 18][i], t.limit)} 字</small>
              </button>
            ))}
          </div>
          <input
            value={text}
            disabled={!can}
            placeholder={"避开禁词，最多 " + limit + " 字"}
            onInput={(e) => put(e.currentTarget.value)}
          />
          <button
            disabled={!can || invalid}
            class="go"
            onClick={() => act("clue", { text, band: n }).then(() => put(""))}
          >
            {repeated ? "换一条线索，这条发过了" : "发送线索"}
          </button>
          {t.skips > 0 && !used.length && (
            <button
              disabled={!can}
              class="stx-link"
              onClick={() => act("swap")}
            >
              换档案 · 每人一次
            </button>
          )}
        </>
      ) : (
        <>
          <div class="vault-options">
            {s.options.map((w: string) => (
              <button
                disabled={!can || t.exchange.some((x: any) => x.guess === w)}
                aria-pressed={w === pick}
                onClick={() => select(w)}
              >
                {w}
              </button>
            ))}
          </div>
          <div class="vault-buttons">
            {v.mailbox.can && (
              <button disabled={!can} onClick={() => act("reveal", { i: 0 })}>
                揭首字 −{t.level}
              </button>
            )}
            <button
              class="go"
              disabled={
                !can || !pick || t.exchange.some((x: any) => x.guess === pick)
              }
              onClick={() => act("guess", { text: pick })}
            >
              确认选择
            </button>
          </div>
        </>
      )}
    </section>
  );
}
function Petals({ i }: { i: number }) {
  const a = palette[(i + 1) % 7];
  return (
    <g>
      {range(i === 1 ? 12 : 6).map((k) => (
        <g transform={"rotate(" + k * (i === 1 ? 30 : 60) + ")"}>
          <ellipse
            cy={-17}
            rx={i === 1 ? 6 : 12}
            ry="17"
            fill={i === 0 ? "#fff7d4" : a}
            stroke="#763d3c"
            stroke-width="1.6"
          />
          <ellipse cy="-15" rx="3" ry="10" fill="#fff" opacity=".3" />
        </g>
      ))}
      <circle
        r="11"
        fill={i === 1 ? "#77422d" : "#f7c24e"}
        stroke="#713d2d"
        stroke-width="2"
      />
    </g>
  );
}
function Bouquet({ v, act, off, seat }: Props) {
  const s = v.scene57,
    [pick, sel] = useState(-1),
    [text, type] = useState(""),
    [page, read] = useState(-1),
    can = v.turn === seat && !off;
  const active = pick < 0 ? null : s.gifts[pick],
    last = s.album.at(-1),
    repeated = !s.note && s.album.some((x: any) => x.letter === clean(text)),
    invalid =
      !s.note &&
      active &&
      (text.includes(active[1]) || text.includes(active[0]));
  return (
    <section class="stx bloom">
      <div class="stx-vase">
        <svg viewBox="0 0 340 178">
          <path d="M8 153H338" stroke="#deb194" stroke-width="5" />
          <ellipse cx="166" cy="161" rx="83" ry="8" fill="#c06c5f44" />
          {[0, 1].map((i) => (
            <g
              transform={
                "translate(" +
                (i ? 339 : 1) +
                " 0) scale(" +
                (i ? -1 : 1) +
                " 1)"
              }
            >
              <path
                d="M151 133Q34 112 32 39Q101 37 151 133M144 126Q32 149 22 83Q70 65 144 126M141 111Q53 20 79 5Q123 9 141 111"
                fill="#78a377"
                stroke="#427454"
                stroke-width="2"
              />
              <path
                d="M30 91L147 127L45 50M127 83L87 15"
                fill="none"
                stroke="#b1d698"
                stroke-width="3"
              />
            </g>
          ))}
          {range(6).map((i) => (
            <g
              transform={
                "translate(" +
                [112, 186, 233, 152, 201, 88][i] +
                " " +
                [40, 39, 65, 67, 84, 80][i] +
                ")"
              }
            >
              <path
                d={
                  "M0 4L" +
                  (170 - [112, 186, 233, 152, 201, 88][i]) +
                  " " +
                  (150 - [40, 39, 65, 67, 84, 80][i])
                }
                stroke="#52703c"
                stroke-width="4"
              />
              {s.album[i] ? (
                <Petals i={s.album[i].flower} />
              ) : (
                <g>
                  <circle
                    r="28"
                    fill="#ffe7c8"
                    stroke="#c38972"
                    stroke-dasharray="4 4"
                  />
                  <g opacity=".35" transform="scale(.82)">
                    <Petals i={i} />
                  </g>
                  <circle r="12" fill="#fff3cd" />
                  <text
                    y="5"
                    text-anchor="middle"
                    font-size="14"
                    fill="#6f382f"
                  >
                    {i + 1}
                  </text>
                </g>
              )}
            </g>
          ))}
          <path
            d="M93 91L177 106L249 93L191 166H145Z"
            fill="#e8b87e"
            stroke="#875943"
            stroke-width="2"
          />
          <path d="M98 97L199 128L145 166" fill="#ffdeae" />
          <path d="M124 128L170 137L216 122L202 143L145 149Z" fill="#b64053" />
          <path
            d="M171 139C129 94 129 164 171 139C219 99 213 167 171 139"
            fill="#c83850"
            stroke="#883039"
            stroke-width="2"
          />
        </svg>
        {s.album.map((x: any, i: number) => (
          <button
            style={{
              left: [33, 55, 69, 45, 59, 25][i] + "%",
              top: [22, 22, 37, 38, 47, 45][i] + "%",
            }}
            aria-label={"回看第" + (i + 1) + "封"}
            onClick={() => read(page === i ? -1 : i)}
          />
        ))}
      </div>
      {last && !s.note && (
        <p class="stx-record" role="status">
          第 {s.album.length} 封 · {s.gifts[last.flower][0]} ·{" "}
          {last.hit ? "猜对了 +2" : "收到回信 +1"}
        </p>
      )}
      {page >= 0 && s.album[page] && (
        <p>
          {s.album[page].letter} · {s.album[page].reply}
        </p>
      )}
      <p>
        {s.note
          ? "来信　" + s.note
          : active
            ? active[2]
            : "送一封短笺，让 TA 从字里行间猜花语"}
      </p>
      <div class="bloom-list">
        {s.opts.map((i: number) => (
          <button
            aria-pressed={pick === i}
            disabled={!can}
            onClick={() => sel(i)}
          >
            <svg viewBox="-38 -38 76 76">
              <Petals i={i} />
            </svg>
            <b>{s.gifts[i][1]}</b>
            <small>{s.gifts[i][0]}</small>
          </button>
        ))}
      </div>
      <textarea
        value={text}
        disabled={!can}
        maxLength={48}
        placeholder={
          s.note ? "回一封信，至少两个字" : "不能直接写花名或花语，至少四个字"
        }
        onInput={(e) => type(e.currentTarget.value)}
      />
      <button
        disabled={
          !can ||
          pick < 0 ||
          invalid ||
          repeated ||
          [...bare(text)].length < (s.note ? 2 : 4)
        }
        class="go"
        onClick={() => act(s.note ? "reply" : "letter", { i: pick, text })}
      >
        {repeated
          ? "这封信寄过了，写一句新的吧"
          : invalid
            ? "换个说法，别写花语"
            : s.note
              ? "回信 · 猜中多一颗心"
              : "封好信笺"}
      </button>
    </section>
  );
}

function Place({ k }: { k: string }) {
  const ink: Record<string, string> = {
    猫: "M5 8L14 14H24L33 8V22Q31 34 19 33Q5 33 5 22ZM12 21H15M22 21H25M16 26L19 27L22 26",
    店: "M7 16H31V33H7ZM3 17L8 6H30L35 17ZM12 8L10 17M22 6V17M13 33V23H19V33",
    树: "M17 30V15H21V32ZM5 21L18 4L33 21L26 20L32 25H6L11 19Z",
    炉: "M4 6H34V33H4ZM9 16H29V28H9ZM10 11H12M16 11H18M24 11H27",
    车: "M4 25A7 7 0 1 0 18 25A7 7 0 1 0 4 25M23 25A7 7 0 1 0 37 25A7 7 0 1 0 23 25M11 25L16 13H25L19 25ZM25 13L30 25M23 8H27",
    鱼: "M5 18Q16 4 27 17L35 10V28L27 21Q15 36 5 18ZM11 17H14M22 13L18 8",
    锅: "M4 14H34V21Q33 34 19 34Q4 34 4 21ZM1 19H4M34 19H37M10 4L12 11M20 4L21 10M27 5L29 10",
    画: "M4 6H34V32H4ZM7 28L16 16L21 21L25 17L32 28ZM24 11H27",
    杯: "M6 8H26V24Q21 34 8 27ZM26 12Q37 10 34 18Q31 21 26 22ZM3 33H32",
    书: "M4 8L19 13L34 8V28L19 33L4 28ZM19 13V33M8 14L14 16M8 20L13 22",
    照: "M4 11H13L15 6H23L26 11H34V31H4ZM12 21A7 7 0 1 0 26 21A7 7 0 1 0 12 21M28 15H31",
    星: "M19 3L23 14L35 15L26 23L29 34L19 28L9 34L12 23L3 15L15 14Z",
    琴: "M13 25V9L31 5V22Q22 30 22 22Q22 17 31 18V10L13 14V28Q2 36 3 28Q4 23 13 25",
    舟: "M2 23H35L29 32H9ZM17 21V4L5 21ZM21 20V8L33 20Z",
    影: "M5 13H33V33H5ZM4 9L32 3L34 9L6 15ZM15 18L24 22L15 27Z",
    糕: "M5 16L19 7L33 16V33H5ZM5 16H33M5 24H33M19 7V3",
  };
  return (
    <svg viewBox="0 0 40 40">
      <path
        d={ink[k]}
        fill={["鱼", "树", "杯", "车"].includes(k) ? "#84c6ad" : "#fab55b"}
        stroke="#5a3a38"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    </svg>
  );
}
function Outing({ v, act, seat, off }: Props) {
  const s = v.scene57,
    [cut, mark] = useState(-1),
    [keep, pin] = useState(-1),
    can = seat === v.turn && !off;
  return (
    <section class="stx outing">
      <div class="daytrip">
        <svg
          viewBox="0 0 340 230"
          class="stx-background"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect
            width="340"
            height="230"
            fill={["#95d3d7", "#f2a56d", "#313257"][s.stage]}
          />
          <circle cx="303" cy="56" r="22" fill="#ffe8a3" />
          {[16, 121, 226].map((x, i) => (
            <g transform={"translate(" + x + " " + (60 + (i % 2) * 9) + ")"}>
              <rect
                width="93"
                height="91"
                rx="5"
                fill={["#ffddb1", "#e37253", "#e7ad67"][i]}
                stroke="#664238"
                stroke-width="2"
              />
              <path
                d="M8 87V42H54V87M63 87V42H84V87"
                fill={s.stage === 2 ? "#ffc557" : "#2b5964"}
                stroke="#725241"
                stroke-width="2"
              />
              <path
                d="M13 78H49M68 48H79M26 42V76M38 42V76M19 54H44"
                stroke="#fcd098"
                stroke-width="2"
              />
              {range(8).map((k) => (
                <path
                  d={"M" + (k * 12 - 1) + " 16h12v15q-6 10 -12 0Z"}
                  fill={k % 2 ? "#fbe6be" : "#b03e32"}
                />
              ))}
              <path d="M-3 15L11 -5H82L96 15Z" fill="#633c41" />
            </g>
          ))}
          <path d="M-30 228Q142 48 391 158L352 240H0" fill="#438060" />
          <path
            d="M-50 242Q123 89 390 185"
            stroke="#e3b874"
            stroke-width="33"
            fill="none"
          />
          <path
            d="M-50 242Q123 89 390 185"
            stroke="#fff"
            stroke-dasharray="12 8"
            stroke-width="4"
            fill="none"
          />
          <g
            transform={
              "translate(" +
              (s.stage * 88 + 26) +
              " " +
              [130, 102, 104][s.stage] +
              ")"
            }
          >
            <rect
              width="74"
              height="42"
              fill="#f0bb53"
              stroke="#613c35"
              stroke-width="3"
              rx="9"
            />
            {[9, 29, 49].map((x) => (
              <rect
                x={x}
                y="6"
                width="16"
                height="17"
                fill="#eedfba"
                stroke="#62361e"
                stroke-width="2"
              />
            ))}
            <path d="M0 31H73" stroke="#b34024" stroke-width="4" />
            {[15, 59].map((x) => (
              <g>
                <circle cx={x} cy="41" r="9" fill="#443030" />
                <circle cx={x} cy="41" r="4" fill="#f6da95" />
              </g>
            ))}
          </g>
        </svg>
        <div>{["清晨 · 出发", "午后 · 转场", "夜幕 · 收尾"][s.stage]}</div>
      </div>
      <div class="outing-path">
        {["清晨", "午后", "入夜"].map((t, i) => (
          <span class={i === s.stage ? "active" : ""}>{s.trip[i] || t}</span>
        ))}
      </div>
      <div class="outing-picks">
        {s.deck.map((i: number) => (
          <button
            disabled={!can || s.pins === i}
            class={
              s.pins === i
                ? "sealed"
                : cut === i
                  ? "cut"
                  : keep === i
                    ? "kept"
                    : ""
            }
            onClick={() => {
              if (s.pins !== i) {
                mark(cut === i ? -1 : i);
                if (keep === i) pin(-1);
              }
            }}
          >
            <i>
              <Place k={s.places[i][1]} />
            </i>
            <b>{s.places[i][0]}</b>
            <small>
              {s.pins === i
                ? "锁定"
                : cut === i
                  ? "划掉"
                  : keep === i
                    ? "保留"
                    : "● " + s.places[i][2]}
            </small>
          </button>
        ))}
      </div>
      <p role="status">{s.log || "三站共 7 枚，越往后可选地点越少"}</p>
      {s.hearts[seat] && s.deck.length > 2 && (
        <div class="outing-pin">
          锁一站
          {[-1, ...s.deck.filter((i: number) => i !== cut)].map((i) => (
            <button
              aria-pressed={i === keep}
              disabled={!can}
              onClick={() => pin(i)}
            >
              {i < 0 ? "不用" : s.places[i][0]}
            </button>
          ))}
        </div>
      )}
      <button
        class="go"
        disabled={!can || cut < 0}
        onClick={() => act("strike", { i: cut, keep })}
      >
        {cut < 0 ? "选一个不去的地点" : "划掉 " + s.places[cut][0]}
      </button>
    </section>
  );
}
function spin(shape: number[][], r: number) {
  let a = shape;
  for (let i = 0; i < r; i++) a = a.map(([x, y]) => [-y, x]);
  const x = Math.min(...a.map((p) => p[0])),
    y = Math.min(...a.map((p) => p[1]));
  return a.map(([u, v]) => [u - x, v - y]);
}
function Luggage({ v, act, seat, off }: Props) {
  const s = v.scene57,
    [sel, pick] = useState(-1),
    [r, rotate] = useState(0),
    [pos, set] = useState(-1);
  const can = v.turn === seat && !off,
    m = s.items.find((g: any) => g.i === sel),
    shape = m ? spin(m.shape, r) : [];
  const preview = shape.map(([x, y]) =>
    (pos % s.cols) + x < s.cols ? pos + y * s.cols + x : -1,
  );
  const valid = pos >= 0 && sel >= 0 && preview.every((i) => s.board[i] === -1);
  return (
    <section class="stx luggage">
      <header>
        <b>{["周末手提箱", "露营装备", "远行大箱"][s.stage]}</b>
        <span>开心值 {s.joy}/30</span>
        <span>余 {s.board.filter((x: number) => x === -1).length} 格</span>
      </header>
      {s.full && (
        <p class="stx-record" role="status">
          第 {s.stage + 1} 箱已装满 · {can ? "请确认合盖" : "等 TA 合盖或调整"}
        </p>
      )}
      <div class="bag-frame">
        <div
          class="bag-grid"
          style={{ gridTemplateColumns: "repeat(" + s.cols + ",1fr)" }}
        >
          {s.board.map((j: number, i: number) => (
            <button
              class={pos >= 0 && preview.includes(i) ? "target" : ""}
              disabled={!can || !m}
              style={{
                background:
                  j >= 0
                    ? palette[j]
                    : pos >= 0 && preview.includes(i)
                      ? valid
                        ? "#9bbf69"
                        : "#cc5f55"
                      : "#fff3dc",
              }}
              aria-label={"箱格 " + i}
              onClick={() => set(i)}
            >
              {j >= 0 && s.board.indexOf(j) === i
                ? s.items.find((g: any) => g.i === j).name
                : pos === i
                  ? "＋"
                  : ""}
            </button>
          ))}
        </div>
      </div>
      <div class="bag-tools">
        {s.items.map(({ i, shape, name }: any) =>
          s.board.includes(i) ? null : (
            <button
              disabled={!can}
              aria-pressed={sel === i}
              onClick={() => {
                pick(i);
                rotate(0);
                set(-1);
              }}
            >
              <svg viewBox="0 0 60 60">
                {spin(shape, i === sel ? r : 0).map(([x, y]) => (
                  <rect
                    width="18"
                    height="18"
                    rx="4"
                    x={20 * x + 1}
                    y={20 * y + 1}
                    fill={palette[i]}
                  />
                ))}
              </svg>
              {name}
            </button>
          ),
        )}
      </div>
      <div class="bag-controls">
        <button disabled={!can || !s.undo} onClick={() => act("unpack")}>
          退一件{!s.undo || !s.joy ? "" : " −1"}
        </button>
        {!s.full && (
          <button disabled={!can || !m} onClick={() => rotate((r + 1) % 4)}>
            旋转 ↻
          </button>
        )}
        <button
          class="go"
          disabled={!can || (!s.full && !valid)}
          onClick={() =>
            s.full ? act("lid") : act("pack", { item: sel, spin: r, i: pos })
          }
        >
          {s.full
            ? "合上箱盖"
            : valid
              ? "装入 " + m.name
              : pos >= 0
                ? "放不下"
                : "选落点"}
        </button>
      </div>
    </section>
  );
}
function Fuse({ v, act, off, seat, p }: Props) {
  const s = v.scene57,
    [line, pick] = useState(-1),
    [text, write] = useState(""),
    [now, time] = useState(p.transport.now());
  useEffect(() => {
    const i = setInterval(() => time(p.transport.now()), 100);
    return () => clearInterval(i);
  }, [p.transport]);
  const mine = seat === v.turn && !off,
    answer = bare(clean(text)).toLowerCase(),
    chars = [...answer].length,
    repeated = s.said.includes(answer);
  return (
    <section class="stx fuse">
      <div class="fuse-bomb">
        <svg viewBox="0 0 340 230" class="stx-background">
          {range(3).map((i) => (
            <g transform={"translate(" + (31 + i * 62) + " 24)"}>
              <rect
                width="53"
                height="172"
                rx="17"
                fill="#ab392d"
                stroke="#341f25"
                stroke-width="4"
              />
              <path
                d="M13 10V162"
                stroke="#eb7b49"
                stroke-width="9"
                stroke-linecap="round"
              />
            </g>
          ))}
          {range(3).map((i) => (
            <path
              d={
                "M" +
                (55 + 62 * i) +
                " 39 Q" +
                (57 + 62 * i) +
                " " +
                (-12 + i * 11) +
                " " +
                (184 + i * 54) +
                " 26 Q315 42 " +
                (224 + i * 39) +
                " 112V193Q305 211 " +
                (55 + 62 * i) +
                " 172"
              }
              stroke={["#4cbca1", "#facf4c", "#e7524b"][i]}
              stroke-width="7"
              fill="none"
              stroke-dasharray={line === i ? "20 10" : ""}
            />
          ))}
          <rect
            x="20"
            y="54"
            rx="8"
            width="300"
            height="105"
            fill="#272531"
            stroke="#b28a55"
            stroke-width="5"
          />
          {[32, 307].map((x) =>
            [67, 147].map((y) => <circle cx={x} cy={y} r="4" fill="#bba77b" />),
          )}
        </svg>
        <div>
          <b>{s.topic}</b>
          <strong>
            {s.ready ? Math.max(0, (s.left - now) / 1000).toFixed(1) : "—"}
          </strong>
        </div>
        <small>
          {["任意词 · 不能重复", "至少两个字", "仅限两到三个字"][s.bonus]}
        </small>
      </div>
      <p role="status">{s.log || "短线压缩 TA 的时间，也会反噬自己下一手"}</p>
      {!s.ready ? (
        <button class="go" disabled={!mine} onClick={() => act("ignite")}>
          接手点火 · 第 {s.bonus + 1} 局
        </button>
      ) : (
        <>
          <input
            value={text}
            placeholder={mine ? "说一个「" + s.topic + "」" : "等对方传词"}
            maxLength={10}
            disabled={!mine}
            onInput={(e) => write(e.currentTarget.value)}
          />
          <div class="fuse-wires">
            {s.options.map((t: string, i: number) => (
              <button
                disabled={!mine}
                aria-pressed={line === i}
                onClick={() => pick(i)}
              >
                <i /> {t}
                <small>
                  TA −{2 * i}s / 我 −{i}s
                </small>
              </button>
            ))}
          </div>
          <div class="bag-controls">
            {s.can && (
              <button disabled={!mine} onClick={() => act("reject")}>
                驳回上词
              </button>
            )}
            <button
              disabled={
                !mine ||
                repeated ||
                line < 0 ||
                chars < (s.bonus ? 2 : 1) ||
                (s.bonus === 2 && chars > 3)
              }
              class="go"
              onClick={() => act("pass", { text, line })}
            >
              {repeated ? "刚刚说过了，换个词" : "剪线传给 TA"}
            </button>
          </div>
          <small>
            上轮短线　我 −{s.debt[seat]}s　TA −{s.debt[1 - seat]}s
          </small>
        </>
      )}
    </section>
  );
}
export default function Stories57(props: Props) {
  const { id, v } = props;
  if (id === "m-campus") return props.renderBlock(v.blocks[0], 0);
  const C = (
    {
      "m-morra": Duel,
      "m-wordchain": Bridge,
      "m-dateveto": Outing,
      "m-compliment": Bouquet,
      "m-packing": Luggage,
      "m-taboo": Vault,
      "m-hotpotato": Fuse,
    } as Record<string, (p: Props) => any>
  )[id];
  return C ? <C {...props} key={id + v.round + v.turn} /> : null;
}
