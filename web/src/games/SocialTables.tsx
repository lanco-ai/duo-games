import {
  Bloom,
  Raceway,
  SugarLab,
  Monitor,
  Hand,
  Die,
  Bonbon,
} from "./MindArt";
import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { SocialStories } from "./SocialStories";
import { type MiniView, type Block } from "../../../shared/mini/kit";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { MindTable } from "../../../shared/mini/games/minds";
import type { TripTable } from "../../../shared/mini/games/coop2";
import "./social.css";
import "./social-arena.css";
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
  const [skill, set] = useState(""),
    hands = choices(v, "hand"),
    locked = hands.find((h) => h.hl),
    flip = locked ? d.spent : skill === "flip",
    smash = locked ? d.smashing : skill === "smash",
    rev = flip !== d.reverse;
  return (
    <>
      <div class="mi-caption">
        <b>
          第 {(v.round ?? 0) + 1} 拳 · {d.reverse ? "逆转局" : "常规局"}
        </b>
        <span>每第三拳自动反克</span>
      </div>
      <div class="mi-punch" data-reverse={rev}>
        <div class="sp-guard">
          {[seat, 1 - seat].map((k, i) => (
            <div>
              <svg viewBox="0 0 42 50" aria-hidden="true">
                <path
                  fill={d.shield[k] ? (i ? "#5acdff" : "#ff697d") : "#706474"}
                  stroke="#fff"
                  stroke-width="2"
                  d="M21 3L39 10Q42 38 21 47Q1 36 3 10Z"
                />
                <path
                  fill="#fff"
                  d={
                    d.shield[k]
                      ? "M21 35Q4 21 14 17Q18 15 21 20Q27 12 31 20Q33 26 21 35"
                      : "M21 4l-9 21h10l-5 20l14-24h-9l3-15"
                  }
                />
              </svg>
              {i ? "TA" : "我"} · {d.shield[k] ? "有盾" : "无盾"}
            </div>
          ))}
        </div>
        <svg viewBox="0 0 320 252" class="sp-cycle" aria-hidden="true">
          {seq(3).map((i) => (
            <g transform={"rotate(" + i * 120 + " 160 143)"}>
              <path
                d="M210 70Q245 84 249 127"
                fill="none"
                stroke="#fff7b7"
                stroke-width="5"
                stroke-linecap="round"
              />
              <path fill="#fff7b7" d="M235 114L251 134L263 111Z" />
            </g>
          ))}
        </svg>
        <strong>
          {rev ? "反克" : "正克"}
          <small>箭头指向败方</small>
        </strong>
        {hands.map((h, i) => (
          <button
            disabled={off || !h.on}
            aria-pressed={!!h.hl}
            onClick={() => act("hand", { v: h.v, flip, smash })}
          >
            <Hand n={forms[i]} />
            {h.t}
          </button>
        ))}
      </div>
      <div class="mi-row">
        {["flip", "smash"].map((k, i) => (
          <button
            class={i ? "mi-smash" : "mi-trick"}
            aria-pressed={i ? smash : flip}
            disabled={off || !!locked || !(i ? d.smash : d.flips[seat])}
            onClick={() => set(k === skill ? "" : k)}
          >
            {i ? "破盾拳" : "反转克制"} ·{" "}
            {(i ? d.smash : d.flips[seat]) ? "×1" : "已用"}
          </button>
        ))}
      </div>
      <small>
        {smash
          ? "本轮双方护盾不挡分，败方破盾。平手也消耗招式"
          : flip
            ? "已预览反转后的克制关系，TA 同时反转则抵消"
            : "点手势直接出拳。盾挡一次败局，破盾拳让败方直接丢分"}
      </small>
    </>
  );
}
function Flowers({ d, v, act, seat, off }: Table<"flowers">) {
  const cards = choices(v, "bid"),
    locked = cards.find((x) => x.hl),
    [boost, set] = useState(false),
    [graft, swap] = useState(false),
    [out, mark] = useState<number | null>(null),
    mode = d.season;
  const spent = seq(9)
    .map((i) => i + 1)
    .filter((n) => !cards.some((c) => c.v === n));
  return (
    <>
      <Meter
        label={["春园 · 比大", "暮园 · 比小", "夜园 · 比接近"][mode]}
        count={9}
        current={v.round ?? 0}
      />
      <div class="sp-nursery" data-season={mode}>
        <div class="sp-prize">
          <span>
            花心 {d.prize} 分<br />
            累积 +{d.pot}
          </span>
          <strong>{d.prize + d.pot}</strong>
          <span>
            {["越大越好", "越小越好", "靠近 " + d.prize][mode]}
            <br />
            平局滚存
          </span>
        </div>
        <div class="mi-deck">
          {cards.map((c) => (
            <button
              aria-pressed={graft ? out === c.v : !!c.hl}
              disabled={off || !c.on}
              onClick={() =>
                graft ? mark(+c.v) : act("bid", { v: c.v, boost })
              }
            >
              <Bloom n={+c.v} />
              <b>{c.t}</b>
            </button>
          ))}
        </div>
      </div>
      {graft && (
        <>
          <b>{out ? "用 " + out + " 换回哪一朵？" : "先点选上方要交出的花"}</b>
          <div class="sp-spent">
            {spent.map((n) => (
              <button
                disabled={!out || off}
                onClick={() => {
                  act("graft", { out, into: n });
                  swap(false);
                  mark(null);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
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
          {d.next ? "下朵 " + d.next + " 分" : "偷看下朵"}
        </button>
        <button
          disabled={off || !d.graft}
          aria-pressed={graft}
          onClick={() => swap(!graft)}
        >
          {graft ? "取消移花" : "移花换牌"}
        </button>
      </div>
      <small>点花直接出牌 · 移花可换回弃牌 · 能力各用一次</small>
      <small>
        TA 还剩　{d.remaining.join("　")} {d.power[1 - seat] ? "· 有蜜" : ""}
      </small>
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

import "./table42.css";
import "./table-showpieces.css";
import {Spotlight,Mallet} from "./TableShowpieces";
function Auction({ d, v, act, seat, off }: Table<"auction">) {
  const cash = d.purse[seat],
    avg = Math.floor(cash / Math.max(1, 6 - (v.round ?? 0))),
    [x, set] = useState(avg),
    [bonus, toggle] = useState(false),
    [star,wish]=useState(false),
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
      <div class="ts-gallery">
        <Spotlight name={d.name} value={d.value} purse={[cash,d.purse[1-seat]]} bid={n} locked={locked}/>
        <div class="ts-caption">{["赢家付出价","按对手出价 +1 结算，上限为我的出价","落后者出价时加 5 竞争力"][d.mode]}</div>
      </div>
      <div class="ts-desk">
        <div class="ts-cash"><span>出价 <b>{n}</b></span><span>竞争力 <b>{rank}</b></span><span>预留 <b>{cash-n}</b></span></div>
        <Slider title="出价" min={0} max={cash} value={n} set={set} disabled={off||locked}/>
        <div class="coin-tray">
          {[1,5,10,25].map(coin=><button disabled={locked||off||cash<n+coin} aria-label={"增加"+coin} onClick={()=>set(n+coin)}><i>+{coin}</i></button>)}
        </div>
      </div>
      <div class="ts-tickets mi-preset">
        {["弃拍","均摊","全押"].map((label,i)=>
          <button disabled={off||locked} onClick={()=>set([0,avg,cash][i])}>{label}</button>)}
        <button aria-pressed={boost&&n>0} disabled={off||locked||!d.voucher[seat]||!n} onClick={()=>{toggle(!bonus);wish(false)}}>
          <b>加价券</b><small>{d.voucher[seat]?"竞争力 +8":"已使用"}</small>
        </button>
        <button class="t42-wish" aria-pressed={locked?d.starred:star&&!!n} disabled={locked||off||!d.available||!n} onClick={()=>{wish(!star);toggle(false)}}>
          <b>心愿签</b><small>{!d.available&&!d.starred?"已使用":(locked?d.starred:star)&&n?"拍中得 "+(d.value+3)+" 分":"拍中 +3 分"}</small>
        </button>
      </div>
      <button type="button" class="mi-go ts-seal" disabled={off||locked} onClick={()=>act("bid",{v:n,bonus:boost&&n>0,star:star&&n>0})}>
        <Mallet sealed={locked}/>
        {locked?"已密封出价 "+n:n?"举牌 "+n+" ♥  ·  竞争力 "+rank:"确认弃拍"}
      </button>
      {d.next&&<small>下件 · {d.next.name} ♥ {d.next.value}</small>}
      {d.lots.length>0&&<small>已拍到 {d.lots.join("、")}</small>}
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
    [pins,pin]=useState(["","","",""]),
    [slot,chooseSlot]=useState(-1),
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
  const change = (v: string) => {
    if(slot>=0){
      const row=pins.map((x,i)=>i===slot?(x===v?"":v):x===v?"":x);
      pin(row);chooseSlot(-1);return
    }
    return draft
      ? mark(marks.includes(v) ? marks.replace(v, "") : marks + v)
      : set(code.includes(v) ? code.replace(v, "") : code + v);
  };
  return (
    <>
      <div class="t42-notebook">
        <span>{slot>=0?"再点数字记入":secret?"私密排位草稿":"我的排位推演"}</span>
        {pins.map((x,i)=><button aria-label={"笔记第 "+(i+1)+" 位"} disabled={mode||off} aria-pressed={slot===i} onClick={()=>{chooseSlot(i===slot?-1:i);note(false)}}>{x||"·"}</button>)}
        <button disabled={!cmd || off || mode||!pins.some(Boolean)} onClick={()=>{set(pins.join(""));chooseSlot(-1);note(false);reveal(false)}}>带入</button>
      </div>
      <div class="safe-wheel" data-planning={slot>=0}>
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
                  (slot<0 && !draft &&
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
            <button aria-pressed={draft} onClick={() => {chooseSlot(-1);note(!draft)}}>
              {draft ? "结束标记" : "划掉数字"}
            </button>
          )}
          <Confirm
            off={off || !cmd || show || code.length !== 4}
            text={secret ? "密封数字" : "提交猜测"}
            onClick={() => {
              if (cmd) {
                act(cmd, { text: code });
                if(secret)pin(["","","",""]);
                chooseSlot(-1);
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
              chooseSlot(-1);toggle(!scan);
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
  const [double, toggle] = useState(false),
    [first, save] = useState<number | null>(null);
  const n = d.fingers,
    rule = d.rule,
    hands = choices(v, "hand"),
    numbers = choices(v, "guess"),
    mine = rule === seat + 2,
    lock = d.total != null;
  const potential = (m: number) =>
    seq(6).filter((x) =>
      rule === 1
        ? Math.abs((n ?? 0) - x) === m
        : (n ?? 0) * (mine ? 2 : 1) + x * (rule >= 2 && !mine ? 2 : 1) === m,
    );
  return (
    <>
      <div class="mi-caption">
        <b>
          第 {(v.round ?? 0) + 1} 轮 ·{" "}
          {rule >= 2
            ? mine
              ? "我方双倍"
              : "TA 双倍"
            : rule
              ? "大减小"
              : "两手求和"}
        </b>
        <span>单猜命中优先于双猜</span>
      </div>
      <div class="sp-chalk">
        <div class="sp-sum">
          <span>
            <b>我 {mine ? "×2" : ""}</b>
            {n ?? "?"}
          </span>
          {rule === 1 ? "−" : "+"}
          <span>
            <b>TA {rule >= 2 && !mine ? "×2" : ""}</b>?
          </span>
          ＝
          <span>
            <b>{rule === 1 ? "绝对差" : "合计"}</b>
            {d.total ?? first ?? "?"}
          </span>
        </div>
        <div class="mi-row mi-fingers">
          {hands.map((h) => (
            <button
              disabled={!h.on || off}
              aria-pressed={!!h.hl}
              onClick={() => act("hand", { v: h.v })}
            >
              <Hand n={+h.v} />
              {h.t}
            </button>
          ))}
        </div>
        <small>
          {n === null
            ? "选你的手势，算式会自动展开"
            : "看小字推演 TA 的手势，点大数字押结果"}
        </small>
      </div>
      <div class="mi-row mi-answer">
        {(numbers.length
          ? numbers
          : seq(6).map((i) => ({ v: i, on: false, hl: false }))
        ).map((h) => (
          <button
            disabled={off || !h.on}
            aria-pressed={!!h.hl || d.extra === h.v || first === h.v}
            onClick={() =>
              double && first === null
                ? save(+h.v)
                : first === h.v
                  ? save(null)
                  : act("guess", { v: h.v, extra: first })
            }
          >
            <small>TA {n === null ? "?" : potential(+h.v).join("/")}</small>
            {n === null ? "—" : h.v}
          </button>
        ))}
      </div>
      <button
        disabled={off || lock || !d.spare}
        aria-pressed={lock ? d.extra !== null : double}
        onClick={() => {
          toggle(!double);
          save(null);
        }}
      >
        {d.extra !== null
          ? "已双猜 " + d.extra + " / " + d.total
          : !d.spare
            ? "双猜已用"
            : double
              ? first === null
                ? "双猜开启 · 选两个数"
                : "已选 " + first + " · 再选一个"
              : "双猜一次 · 覆盖两种结果"}
      </button>
      <small>双方同时命中且猜法相同则平局</small>
    </>
  );
}
function Candy({ v, d, act, off, seat }: Table<"candy">) {
  const [partner, choose] = useState(1),
    [x, set] = useState(1),
    opts = choices(v, "pick"),
    sent = opts.find((i) => i.hl),
    pick = Number(sent?.v ?? x),
    labels = ["留着", "分享", "熬糖"];
  const recipe = d.order.length ? d.order : [1, 1];
  const done =
    recipe[0] === Math.min(pick, partner) &&
    recipe[1] === Math.max(pick, partner);
  const next =
    pick === 1 && partner === 1
      ? 0
      : d.jar + 2 * Number(pick === 2) + 2 * Number(partner === 2);
  const limit = (seat: number, i: number) => i === 2 && !d.stock[seat];
  const plan = () => {
    const [a, b] = recipe;
    const mine = limit(seat, b)
      ? a
      : limit(1 - seat, b)
        ? b
        : pick === b
          ? a
          : b;
    set(mine);
    choose(mine === a ? b : a);
  };
  return (
    <>
      <div class="mi-caption">
        <b>
          第 {(v.round ?? 0) + 1} 锅 · {v.round! >= 5 ? "随时收摊" : "糖果工坊"}
        </b>
        <span>糖罐 +{d.jar} · 每次熬糖 +2</span>
      </div>
      <div class="sp-shop">
        <button class="sp-recipe" disabled={off || !!sent} onClick={plan}>
          <b>
            {d.order.length
              ? "订单 · " + recipe.map((i) => labels[i]).join(" + ")
              : "试营业 · 两人分享"}
          </b>
          <small>
            {d.order.length
              ? done
                ? "已配好 · 各 +2"
                : "点此试配 · 各 +2"
              : "第 3 锅起有订单"}
          </small>
        </button>
        <SugarLab
          gain={d.gains[pick][partner]}
          next={next}
          jar={d.jar}
          matched={done}
        />
        <div class="sp-bench">
          <b>我选</b>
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
        </div>
        <div class="sp-bench">
          <b>
            假设
            <br />
            TA 选
          </b>
          <div class="mi-row sp-sample">
            {labels.map((t, i) => (
              <button
                disabled={limit(1 - seat, i)}
                aria-pressed={partner === i}
                onClick={() => choose(i)}
              >
                {t}
                {i === 2 ? " ×" + d.stock[1 - seat] : ""}
              </button>
            ))}
          </div>
        </div>
      </div>
      <small>点下排试算双方分糖，只有同时分享才各拿一份糖罐奖励</small>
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
    theirs = d.forecast ?? y,
    [mix, cue] = useState<number[] | null>(null),
    editing = d.canCue && mix !== null,
    allowed = (i: number) => !d.cue.length || d.cue.includes(i);
  const row = (prediction: boolean) => (
    <div class={"mi-air " + (prediction ? "mi-other" : "mi-mine")}>
      {opts.map((o) => (
        <button
          disabled={off || !o.on || (!prediction && !allowed(+o.v))}
          data-hint={d.hint.includes(+o.v)}
          aria-pressed={
            !prediction && editing
              ? mix.includes(+o.v)
              : o.v === (prediction ? theirs : mine)
          }
          onClick={() =>
            prediction
              ? forecast(+o.v)
              : editing
                ? cue(
                    mix.includes(+o.v)
                      ? mix.filter((n) => n !== o.v)
                      : [...mix.slice(-1), +o.v],
                  )
                : set(+o.v)
          }
        >
          <i>{"ABCD"[+o.v]}</i>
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
      <div class="sp-studio">
        <div class="sp-spectrum">
          <span>双人直播</span>
          {seq(36).map((i) => (
            <i
              style={{
                height:
                  6 +
                  Math.abs(Math.sin((i + 1) * 1.7) * Math.sin(i * 0.3)) * 38 +
                  "px",
              }}
            />
          ))}
          <strong>{d.signal}/20</strong>
        </div>
        <div class="sp-mix">
          {seq(8).map((i) => (
            <i data-on={i === d.track.length}>
              {d.track[i] == null ? i + 1 : "+" + d.track[i]}
            </i>
          ))}
        </div>
        <strong class="mi-question">
          {question?.b === "text" && question.text}
        </strong>
        <small>
          {editing
            ? "圈选两个候选，提示发出后必须选其中一个"
            : d.hint.length
              ? "请确认，TA 会选 " +
                d.hint.map((n) => "ABCD"[n]).join(" 或 ") +
                " · 我的选择"
              : "我的选择 · 同频 +1"}
        </small>
        {row(false)}
        {!!d.phase && !editing && (
          <>
            <small>
              {d.phase === 1
                ? "我猜 TA 会选 · 每人猜对 +1"
                : "我猜 TA 会选 · 必须互猜都对才 +3"}
            </small>
            {row(true)}
          </>
        )}
      </div>
      {editing ? (
        <div class="mi-row">
          <button onClick={() => cue(null)}>取消</button>
          <button
            disabled={off || mix.length !== 2}
            onClick={() => {
              set(null);
              cue(null);
              act("cue", { a: mix[0], b: mix[1] });
            }}
          >
            给 TA 发二选一
          </button>
        </div>
      ) : (
        <div class="mi-row">
          <button disabled={!d.canCue || off} onClick={() => cue([])}>
            {d.cue.length ? "已发提示" : "二选一提示 ×1"}
          </button>
          <Confirm
            text={sent ? "已发射" : "发射信号"}
            off={
              off || !!sent || mine === null || (!!d.phase && theirs === null)
            }
            onClick={() => act("pick", { v: mine, forecast: theirs })}
          />
        </div>
      )}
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
      <Raceway
        bank={[bank[seat], bank[1 - seat]]}
        stage={d.stage}
        turn={v.turn === seat ? 0 : 1}
        pot={d.pot}
      />
      <div class="mi-caption">
        <b>
          {v.turn === seat ? "我" : "TA"} 待存 {d.pot} 分
        </b>
        <span>上我下 TA · 50 分冲线</span>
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
      {d.bet !== null && (
        <b>
          {v.turn === seat ? "TA" : "我"} 押了{d.bet ? "单" : "双"} ·
          存入就取消竞猜
        </b>
      )}
      {v.turn !== seat && v.turn !== null && d.tickets[seat] && (
        <>
          <div class="mi-row">
            {["双", "单"].map((t, i) => (
              <button disabled={off} onClick={() => act("bet", { v: i })}>
                押下一骰 · {t}
              </button>
            ))}
          </div>
          <small>各一次，猜中我加 2，猜错 TA 加 2。直接存入退回竞猜</small>
        </>
      )}
      {v.turn === seat && (
        <>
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
        </>
      )}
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
