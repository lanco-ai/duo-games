import {
  Ring,
  Garden,
  Gavel,
  Monitor,
  Hand,
  Radio,
  Piggy,
  Die,
  Bonbon,
  Sweets,
} from "./MindArt";
import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { SocialStories } from "./SocialStories";
import { type MiniView, type Block } from "../../../shared/mini/kit";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { MindTable } from "../../../shared/mini/games/minds";
import type { TripTable } from "../../../shared/mini/games/coop2";
import "./social.css";
import "./outing.css";

type Data = ChatTable | MindTable | TripTable;
export type Props = {
  id: string;
  seat: 0 | 1;
  v: MiniView;
  off: boolean;
  act: (cmd: string, p?: any) => Promise<void>;
  children?: ComponentChildren;
  me: string;
  ta: string;
};
type Table<K extends Data["kind"]> = Props & { d: Extract<Data, { kind: K }> };
type Log = Extract<Block, { b: "log" }>;

const tables = new Set(
  "predict never compliment wordchain story twentyq madlibs emojiguess dateveto packing meld rps flowers auction bulls morra candy samewave pig".split(
    " ",
  ),
);
export const isSocialTable = (id: string) =>
  id.startsWith("m-") && tables.has(id.slice(2));
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function playerNames(line: string, seat: number) {
  return line
    .replaceAll("玩家 1", seat === 0 ? "我" : "TA")
    .replaceAll("玩家 2", seat === 1 ? "我" : "TA");
}
function History({ lines, title, seat }: Log & { seat: number }) {
  if (!lines.length) return null;
  return (
    <div class="mi-history">
      <small>
        {title || "上一次揭晓"} · {seat === 0 ? "我 / TA" : "TA / 我"}
      </small>
      <p>{playerNames(lines[0], seat)}</p>
      {lines.length > 1 && (
        <details>
          <summary>查看前 {lines.length - 1} 条</summary>
          {lines.slice(1).map((line) => (
            <p>{playerNames(line, seat)}</p>
          ))}
        </details>
      )}
    </div>
  );
}
function choices(v: MiniView, cmd: string) {
  return (
    v.blocks.filter((b) => b.b === "choices").find((b) => b.cmd === cmd)
      ?.items ?? []
  );
}
function Confirm({
  text,
  off,
  onClick,
}: {
  text: string;
  off: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" class="mi-go" disabled={off} onClick={onClick}>
      {text}
    </button>
  );
}

function Meter({
  label,
  count,
  current,
}: {
  label: string;
  count: number;
  current: number;
}) {
  return (
    <div class="mi-meter">
      <b>{label}</b>
      <span>
        {seq(count).map((i) => (
          <i
            data-progress={i < current ? "past" : i === current ? "here" : ""}
          />
        ))}
      </span>
      <strong>
        {Math.min(current + 1, count)} / {count}
      </strong>
    </div>
  );
}

const forms = [0, 2, 5];
function Fight({ d, v, act, seat, off }: Table<"rps">) {
  const [flip, set] = useState(false),
    hands = choices(v, "hand"),
    locked = hands.find((x) => x.hl),
    reverse = d.reverse,
    used = locked ? d.spent : flip,
    prev = d.hands.at(-1);
  return (
    <>
      <div class="mi-caption">
        <b>
          第 {(v.round ?? 0) + 1} 拳 · {reverse ? "逆转场" : "常规场"}
        </b>
        <span>每第三拳 · 反克</span>
      </div>
      <Ring
        left={prev ? forms[prev[seat]] : 0}
        right={prev ? forms[prev[1 - seat]] : 0}
        mid={prev ? "上一拳" : "对 决"}
        sub={
          prev
            ? hands[prev[seat]].t + " / " + hands[prev[1 - seat]].t
            : "你 vs TA"
        }
      />
      <div class="mi-caption">
        {[seat, 1 - seat].map((k, i) => (
          <span>
            {i ? "TA" : "你"} · {d.shield[k] ? "♥ 有盾" : "已破盾"}{" "}
            {d.flips[k] ? "↻" : "—"}
          </span>
        ))}
      </div>
      <b>
        {reverse
          ? "石头 胜 布 · 布 胜 剪刀 · 剪刀 胜 石头"
          : "石头 胜 剪刀 · 剪刀 胜 布 · 布 胜 石头"}
      </b>
      <div class="mi-row mi-punch">
        {hands.map((x, i) => (
          <button
            aria-pressed={!!x.hl}
            disabled={off || !x.on}
            onClick={() => act("hand", { v: x.v, flip })}
          >
            <Hand n={forms[i]} />
            {x.t}
          </button>
        ))}
      </div>
      <button
        class="mi-trick"
        aria-pressed={used}
        disabled={!d.flips[seat] || off || !!locked}
        onClick={() => set(!flip)}
      >
        ↻{" "}
        {d.flips[seat]
          ? used
            ? "已选反转 · 点手势出拳"
            : "反转克制 · 可用一次"
          : "已用反转"}
      </button>
      <small>两人都反转则抵消，爱心盾挡第一次输拳</small>
    </>
  );
}
function Flowers({ d, v, act, seat, off }: Table<"flowers">) {
  const cards = choices(v, "bid"),
    locked = cards.find((x) => x.hl),
    [boost, set] = useState(false),
    mode = d.season;
  return (
    <>
      <Meter
        label={["春园 · 比大", "暮园 · 比小", "夜园 · 比接近"][mode]}
        count={9}
        current={v.round ?? 0}
      />
      <Garden season={mode} prize={d.prize} pot={d.pot} />
      <b>
        {["出大牌抢花", "出小牌抢花", "出最接近 " + d.prize + " 的牌"][mode]} ·
        平手留到下一朵
      </b>
      <div
        class="mi-deck"
        style={{
          gridTemplateColumns:
            "repeat(" +
            (cards.length > 5
              ? Math.ceil(cards.length / 2)
              : Math.max(1, cards.length)) +
            ",1fr)",
        }}
      >
        {cards.map((x) => (
          <button
            disabled={off || !x.on}
            aria-pressed={!!x.hl}
            onClick={() => act("bid", { v: x.v, boost })}
          >
            <i>✿</i>
            {x.t}
          </button>
        ))}
      </div>
      <div class="mi-row">
        <button
          class="mi-nectar"
          aria-pressed={locked ? d.boost : boost}
          disabled={off || !!locked || !d.power[seat]}
          onClick={() => set(!boost)}
        >
          {d.power[seat] ? ["花蜜 +2", "花蜜 −2", "距离 −2"][mode] : "花蜜已用"}
        </button>
        <button
          class="mi-look"
          disabled={!d.canPeek || off}
          onClick={() => act("peek")}
        >
          {d.next
            ? "下一朵 " + d.next + " 分"
            : d.canPeek
              ? "偷看下一朵"
              : "无法偷看"}
        </button>
      </div>
      <small>两种能力各一次 · TA {d.power[1 - seat] ? "有" : "无"}花蜜</small>
      <small>TA 剩牌　{d.remaining.join("　")}</small>
    </>
  );
}
function Slider({
  value,
  min,
  max,
  disabled,
  set,
  title,
}: {
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  set: (n: number) => void;
  title: string;
}) {
  const update = (n: number) => set(Math.min(max, Math.max(min, n)));
  return (
    <div class="mi-slider">
      <button
        aria-label="减少一"
        disabled={disabled || value <= min}
        onClick={() => update(value - 1)}
      >
        −
      </button>
      <div>
        <output>{value}</output>
        <input
          type="range"
          aria-label={title}
          min={min}
          max={max}
          disabled={disabled || max === min}
          value={value}
          onInput={(e) => update(+e.currentTarget.value)}
        />
      </div>
      <button
        aria-label="增加一"
        disabled={disabled || value >= max}
        onClick={() => update(value + 1)}
      >
        ＋
      </button>
    </div>
  );
}

function Auction({ d, v, act, seat, off }: Table<"auction">) {
  const cash = d.purse[seat],
    avg = Math.floor(cash / Math.max(1, 6 - (v.round ?? 0))),
    [x, set] = useState(avg),
    [bonus, toggle] = useState(false),
    n = d.bid ?? x,
    locked = d.bid !== null,
    boost = locked ? d.bonus : bonus,
    rank = n ? n + d.edge[seat] + (boost ? 8 : 0) : 0;
  return (
    <>
      <Meter
        label={["原价拍场", "次价拍场", "追赶拍场"][d.mode]}
        count={6}
        current={v.round ?? 0}
      />
      <div class="lot">
        <Gavel name={d.name} value={d.value} />
        <div class="coin-tray">
          {[1, 5, 10, 25].map((coin, i) => (
            <button
              disabled={locked || off || cash < n + coin}
              aria-label={"增加" + coin}
              onClick={() => set(n + coin)}
            >
              <i>{coin}</i>
            </button>
          ))}
        </div>
        <div class="bid-wallet">
          <strong>本次出价 {n}</strong>
          <span>
            {seq(20).map((i) => (
              <i data-bid={i * cash < n * 20} />
            ))}
          </span>
          <strong>预留 {cash - n}</strong>
        </div>
      </div>
      <div class="mi-caption">
        <b>
          我 {cash} ♥ {d.edge[seat] ? "+5" : ""}
        </b>
        <span>
          {
            [
              "赢家付出价",
              "赢家付对手原价 +1，上限为出价",
              "落后者出价时加 5 竞争力",
            ][d.mode]
          }
        </span>
        <b>
          TA {d.purse[1 - seat]} ♥ {d.edge[1 - seat] ? "+5" : ""}
        </b>
      </div>
      <Slider
        title="出价"
        min={0}
        max={cash}
        set={set}
        value={n}
        disabled={off || locked}
      />
      <div class="mi-row mi-preset">
        {["弃拍", "均摊", "全押"].map((label, i) => (
          <button
            disabled={off || locked}
            onClick={() => set([0, avg, cash][i])}
          >
            {label}
          </button>
        ))}
        <button
          aria-pressed={boost && n > 0}
          disabled={off || locked || !d.voucher[seat] || !n}
          onClick={() => toggle(!bonus)}
        >
          {d.voucher[seat] ? "券 +8" : "券已用"}
        </button>
      </div>
      <small>券只加竞争力，使用即消耗。竞争力相同则流拍</small>
      <Confirm
        text={
          locked
            ? "已密封出价 " + n
            : n
              ? "出价 " + n + " ♥  ·  竞争力 " + rank
              : "确认弃拍"
        }
        off={off || locked}
        onClick={() => act("bid", { v: n, bonus: boost && n > 0 })}
      />
      {d.next && (
        <small>
          下件 · {d.next.name} ♥ {d.next.value}
        </small>
      )}
      {d.lots.length > 0 && <small>已拍到 {d.lots.join("、")}</small>}
    </>
  );
}
function Bulls({ d, v, act, off }: Table<"bulls">) {
  const cmd = v.blocks.find((b) => b.b === "input")?.cmd,
    secret = cmd === "secret",
    [code, set] = useState(""),
    [scan, toggle] = useState(false),
    logs = v.blocks.filter((b) => b.b === "log"),
    [marks, mark] = useState(""),
    [draft, note] = useState(false),
    [show, reveal] = useState(false);
  const mode = !!d.pulse && scan,
    txt = mode
      ? d.pulse === 1
        ? "探测一个数字是否存在"
        : "查看其中一位的数字"
      : secret
        ? "自选四个不同的数字"
        : d.own && show
          ? "自己的数字"
          : "第 " + (d.attempts + 1) + " 次推理";
  const change = (v: string) =>
    draft
      ? mark(marks.includes(v) ? marks.replace(v, "") : marks + v)
      : set(code.includes(v) ? code.replace(v, "") : code + v);
  return (
    <>
      <div class="safe-wheel">
        <Monitor
          label={txt}
          code={mode ? "????" : d.own && show ? d.own : code}
        />
        {mode ? (
          <div
            class="mi-keys"
            style={{
              gridTemplateColumns: d.pulse === 2 ? "repeat(4,1fr)" : "",
            }}
          >
            {seq(d.pulse === 2 ? 4 : 10).map((i) => (
              <button
                disabled={off}
                onClick={() => {
                  toggle(false);
                  act("scan", { v: i });
                }}
              >
                {d.pulse === 2 ? "第 " + (i + 1) + " 位" : i}
              </button>
            ))}
          </div>
        ) : (
          <div class="mi-keys wheel-keys">
            {seq(10).map((i) => (
              <button
                style={{
                  left: 50 + 39 * Math.sin((i * Math.PI) / 5) + "%",
                  top: 50 - 39 * Math.cos((i * Math.PI) / 5) + "%",
                }}
                data-cross={marks.includes("" + i)}
                data-in={code.includes("" + i) && !draft}
                disabled={
                  off ||
                  (!draft &&
                    (!cmd || (code.length >= 4 && !code.includes(String(i)))))
                }
                onClick={() => {
                  reveal(false);
                  change(String(i));
                }}
              >
                {i}
              </button>
            ))}
          </div>
        )}
      </div>
      {!mode && (
        <div class="mi-row">
          <button
            disabled={off || !code}
            onClick={() => {
              reveal(false);
              set(code.slice(0, -1));
            }}
          >
            退格
          </button>
          {d.own && (
            <button aria-pressed={draft} onClick={() => note(!draft)}>
              {draft ? "结束标记" : "划掉数字"}
            </button>
          )}
          <Confirm
            off={off || !cmd || show || code.length !== 4}
            text={secret ? "密封数字" : "提交猜测"}
            onClick={() => {
              if (cmd) {
                act(cmd, { text: code });
                set("");
                note(false);
                reveal(false);
              }
            }}
          />
        </div>
      )}
      {d.own && (
        <div class="mi-row">
          <button
            aria-pressed={show}
            onClick={() => {
              toggle(false);
              reveal(!show);
            }}
          >
            {show ? "隐藏" : "查看"}我的数字
          </button>
          <button
            class="mi-scan"
            disabled={off || !d.pulse}
            aria-pressed={mode}
            onClick={() => {
              reveal(false);
              toggle(!scan);
            }}
          >
            {mode
              ? "取消探测"
              : d.pulse === 2
                ? "探测一位"
                : d.pulse === 1
                  ? "探测一个数字"
                  : d.notes.length === 2
                    ? "探测已用完"
                    : d.attempts < 2
                      ? "两猜后探测"
                      : "五猜后探测"}
          </button>
        </div>
      )}
      {d.notes.length > 0 && <b>私人笔记 · {d.notes.join(" / ")}</b>}
      <small>A 数字、位置都对　B 数字对、位置错</small>
      {logs.length > 0 && (
        <div class="mi-journal">
          {logs.map((l) => (
            <div>
              <b>{l.title}</b>
              {l.lines.map((line) => (
                <p>{line}</p>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Fingers({ v, d, act, off, seat }: Table<"morra">) {
  const fingers = d.fingers,
    rule = d.rule,
    mine = rule === seat + 2,
    label =
      rule === 0
        ? "两手求和"
        : rule === 1
          ? "大减小"
          : mine
            ? "我方双倍"
            : "对方双倍",
    placeholder = fingers ?? d.prev[seat] ?? 3,
    hands = choices(v, "hand"),
    numbers = choices(v, "guess");
  return (
    <>
      <div class="mi-caption">
        <b>
          第 {(v.round ?? 0) + 1} 轮 · {label}
        </b>
        <span>和 → 差 → 双倍</span>
      </div>
      <Ring
        left={placeholder}
        right={fingers === null ? (d.prev[1 - seat] ?? 2) : -1}
        mid={label}
        sub={
          fingers === null
            ? d.prev.length
              ? "上轮手势"
              : "手势示例"
            : "TA 已隐藏"
        }
        mint
      />
      <b>① 伸手 · {fingers === null ? "选 0 至 5 根" : fingers + " 根"}</b>
      <div class="mi-row mi-fingers">
        {hands.map((x) => (
          <button
            disabled={off || !x.on}
            aria-pressed={!!x.hl}
            onClick={() => act("hand", { v: x.v })}
          >
            <Hand n={Number(x.v)} />
            {x.t}
          </button>
        ))}
      </div>
      <b>
        ②{" "}
        {rule === 0
          ? "猜手指总数"
          : rule === 1
            ? "猜相差几根"
            : mine
              ? "我的根数 ×2，再加 TA 的"
              : "我的根数，加 TA 的根数 ×2"}
      </b>
      <div class="mi-row mi-answer">
        {numbers.length ? (
          numbers.map((x) => (
            <button
              aria-pressed={!!x.hl}
              disabled={off || !x.on}
              onClick={() => act("guess", { v: x.v })}
            >
              {x.t}
            </button>
          ))
        ) : (
          <small>伸手后显示所有可能的结果</small>
        )}
      </div>
      <small>只有一人猜中时得 1 分，双倍手轮流换边</small>
    </>
  );
}
function Candy({ v, d, act, off, seat }: Table<"candy">) {
  const [x, set] = useState(1),
    opts = choices(v, "pick"),
    sent = opts.find((i) => i.hl),
    pick = Number(sent?.v ?? x),
    labels = ["留着", "分享", "熬糖"];
  return (
    <>
      <div class="mi-caption">
        <b>
          第 {(v.round ?? 0) + 1} 锅 · {v.round! >= 5 ? "随时收摊" : "糖果工坊"}
        </b>
        <span>糖罐 +{d.jar} · 每次熬糖 +2</span>
      </div>
      <Sweets jar={d.jar} both={d.both} />
      <div class="mi-row mi-candies">
        {labels.map((text, i) => (
          <button
            disabled={off || !opts.find((o) => o.v === i)?.on}
            aria-pressed={i === pick}
            onClick={() => set(i)}
          >
            <Bonbon n={i} />
            {text}
            {i === 2 ? " ×" + d.stock[seat] : ""}
          </button>
        ))}
      </div>
      <small>只有同时分享才能分罐，结算后清零</small>
      <div class="mi-row mi-pay">
        {labels.map((t, i) => (
          <div>
            <small>TA {t}</small>
            <strong>
              {!d.stock[1 - seat] && i === 2
                ? "已用完"
                : "我 " + d.gains[pick][i][0] + " · TA " + d.gains[pick][i][1]}
            </strong>
          </div>
        ))}
      </div>
      <Confirm
        text={(sent ? "已选" : "确认") + labels[pick]}
        off={off || !!sent}
        onClick={() => act("pick", { v: pick })}
      />
      <small>共 6 至 9 锅，结束时罐里的奖励不再分配</small>
    </>
  );
}
function RadioShow({ d, v, act, off }: Table<"samewave">) {
  const question = v.blocks.find((b) => b.b === "text" && b.size === "big"),
    opts = choices(v, "pick"),
    sent = opts.find((o) => o.hl),
    [x, set] = useState<number | null>(null),
    [y, forecast] = useState<number | null>(null),
    mine = sent ? Number(sent.v) : x,
    theirs = d.forecast ?? y;
  const row = (prediction: boolean) => (
    <div class={"mi-air " + (prediction ? "mi-other" : "mi-mine")}>
      {opts.map((o) => (
        <button
          disabled={off || !o.on}
          aria-pressed={o.v === (prediction ? theirs : mine)}
          onClick={() => (prediction ? forecast(+o.v) : set(+o.v))}
        >
          {o.t}
        </button>
      ))}
    </div>
  );
  return (
    <>
      <div class="mi-caption">
        <b>
          {["生活频道", "互猜频道", "幻想合播"][d.phase]} ·{" "}
          {Math.min((v.round ?? 0) + 1, 8)}/8
        </b>
        <span>
          同频 {d.hits} · 连续 {d.streak}
        </span>
      </div>
      <Radio signal={d.signal} track={d.track} />
      <strong class="mi-question">
        {question?.b === "text" && question.text}
      </strong>
      <small>我的选择 · 同频 +1</small>
      {row(false)}
      {!!d.phase && (
        <>
          <small>
            {d.phase === 1
              ? "我猜 TA 会选 · 每人猜对 +1"
              : "我猜 TA 会选 · 必须互猜都对才 +3"}
          </small>
          {row(true)}
        </>
      )}
      <Confirm
        text={sent ? "已发射" : "发射信号"}
        off={off || !!sent || mine === null || (!!d.phase && theirs === null)}
        onClick={() => act("pick", { v: mine, forecast: theirs })}
      />
    </>
  );
}
function Bank({ v, d, act, seat, off }: Table<"pig">) {
  const bank = v.score ?? [0, 0],
    cmds = v.blocks.find((b) => b.b === "buttons")?.items ?? [],
    can = (cmd: string) => !off && cmds.some((b) => b.cmd === cmd && b.on),
    goal = Math.min(d.pot, 12 + 4 * d.stage);
  return (
    <>
      <div class="mi-caption">
        <b>{["椰林小站", "夕阳小镇", "星光港口"][d.stage]}</b>
        <span>挑战上限 {12 + 4 * d.stage} 分</span>
      </div>
      <Piggy pot={d.pot} stage={d.stage} />
      <div class="mi-bars">
        {[seat, 1 - seat].map((k, i) => (
          <div>
            <b>{i ? "TA" : "我"}</b>
            <span>
              <i style={{ width: Math.min(100, bank[k] * 2) + "%" }} />
            </span>
            <strong>差 {Math.max(0, 50 - bank[k])}</strong>
          </div>
        ))}
      </div>
      <div class="mi-roll">
        {d.face ? <Die value={d.face} /> : <Die value={6} />}
        <b>
          {d.contest
            ? "挑战 · 存满 " + d.contest + " 分奖 4 分，否则归 TA"
            : d.rolls.length
              ? "本轮 · " + d.rolls.slice(-9).join(" + ")
              : "掷出 1 本轮清零，其他点数累加"}
        </b>
      </div>
      <div class="mi-row">
        <button
          class="mi-go mi-toss"
          disabled={!can("roll")}
          onClick={() => act("roll")}
        >
          {d.pot ? "再掷一次" : "掷骰子"}
        </button>
        <button
          class="mi-save"
          disabled={!can("hold")}
          onClick={() => act("hold")}
        >
          存入 {d.pot} 分
        </button>
      </div>
      <div class="mi-row">
        <button
          class="mi-ward"
          disabled={!can("safe")}
          onClick={() => act("safe")}
        >
          {d.safe ? "护符掷 · −2" : "护符已用"}
        </button>
        <button
          class="mi-duel"
          disabled={!can("duel")}
          onClick={() => act("duel")}
        >
          {!d.passes[seat]
            ? "已挑战"
            : d.contest
              ? "挑战中"
              : d.pot < 6
                ? "满 6 分可挑战"
                : "存入并挑战 " + goal}
        </button>
      </div>
      <small>
        护符掷到 1 自动存入。挑战让 TA 下一轮追平目标，胜方多得 4 分。各一次
      </small>
      {d.last && <b>{playerNames(d.last, seat)}</b>}
    </>
  );
}
export function SocialTables(p: Props) {
  const { v, id } = p;
  const d = (v as MiniView & { social?: Data }).social;
  if (!d || id !== "m-" + d.kind) return <>{p.children}</>;
  switch (d.kind) {
    case "predict":
    case "never":
    case "compliment":
    case "wordchain":
    case "story":
    case "twentyq":
    case "madlibs":
    case "emojiguess":
    case "dateveto":
    case "packing":
    case "meld":
      return <SocialStories {...p} d={d} />;
  }

  function body(s: MindTable) {
    switch (s.kind) {
      case "samewave":
        return <RadioShow {...p} d={s} key={v.round} />;
      case "flowers":
        return <Flowers {...p} d={s} key={v.round} />;
      case "auction":
        return <Auction {...p} d={s} key={v.round} />;
      case "rps":
        return <Fight {...p} d={s} key={v.round} />;
      case "morra":
        return <Fingers {...p} d={s} key={v.round} />;
      case "bulls":
        return <Bulls {...p} d={s} />;
      case "pig":
        return <Bank {...p} d={s} />;
      case "candy":
        return <Candy {...p} d={s} key={v.round} />;
    }
  }
  return (
    <section class="mi" data-social={d.kind}>
      {body(d)}
      {d.kind !== "bulls" &&
        v.blocks
          .filter((b) => b.b === "log")
          .map((b) => <History {...b} seat={p.seat} />)}
    </section>
  );
}
