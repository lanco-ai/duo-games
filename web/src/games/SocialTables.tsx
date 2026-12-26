import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import {SocialStories} from "./SocialStories";
import { type MiniView, type Block } from "../../../shared/mini/kit";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { MindTable } from "../../../shared/mini/games/minds";
import type { TripTable } from "../../../shared/mini/games/coop2";
import "./social.css";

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
const themes: Record<Data["kind"], string> = {
  predict: "🔮 心思预测",
  never: "🎫 经历票根",
  compliment: "💐 夸夸邮局",
  wordchain: "🔗 接龙挑战",
  story: "📖 双人绘本",
  twentyq: "🔍 线索墙",
  madlibs: "💌 秘密填词",
  emojiguess: "😜 表情翻译",
  rps: "🥊 拳法记录",
  flowers: "🌸 花房对决",
  auction: "🔨 心动拍场",
  bulls: "🔐 数字笔记",
  morra: "🖐 猜拳擂台",
  candy: "🍬 分享实验",
  samewave: "📻 同频电台",
  pig: "🐷 存钱罐",
  dateveto: "📅 约会备选",
  packing: "🧳 旅行清单",
  meld: "🫶 距离刻度",
};
export const isSocialTable = (id: string) =>
  id.startsWith("m-") && Object.hasOwn(themes, id.slice(2));
function Ribbon({ d, v }: { d: Data; v: MiniView }) {
  const n = (v.round ?? 0) + 1;
  const right = () => {
    switch (d.kind) {
      case "flowers":
        return "第 " + n + "/9 朵";
      case "auction":
        return "第 " + n + "/6 件";
      case "samewave":
        return "同频 " + d.hits + " 次 · " + n + "/8";
      case "pig":
        return "目标 50 分";
      case "bulls":
        return "四位不重复";
      default:
        return "第 " + n + " 轮";
    }
  };
  return (
    <div class="so-ribbon">
      <b>{themes[d.kind]}</b>
      <span>{right()}</span>
    </div>
  );
}
function History({ lines, title }: Log) {
  if (!lines.length) return null;
  return (
    <div class="so-history">
      <small>{title || "上一次揭晓"}</small>
      <p>{lines[0]}</p>
      {lines.length > 1 && (
        <details>
          <summary>查看前 {lines.length - 1} 条</summary>
          {lines.slice(1).map((line) => (
            <p>{line}</p>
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
    <button type="button" class="so-go" disabled={off} onClick={onClick}>
      {text}
    </button>
  );
}
function Interview({ d, v, off, act }: Table<"samewave">) {
  const question=v.blocks.find(b=>b.b==="text"&&b.size==="big");
  return <>
    <div class="so-ticket"><small>{(v.round??0)<6?"日常频道":"想象频道"}</small>
    <strong>{question?.b==="text"&&question.text}</strong></div>
    <div class="so-grid">{choices(v,"pick").map(x=><button aria-pressed={!!x.hl} disabled={off||x.on===false} onClick={()=>act("pick",{v:x.v})}>{x.t}</button>)}</div>
    <div class="so-wave"><span>连续同频 {d.streak}</span>{Array.from({length:8},(_,i)=><i style={{height:9+(i*7)%16}} class={i<d.streak?"hot":""}/>)}<span>最长 {d.best}</span></div>
  </>;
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
    <div class="so-slider">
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
function Auction({ d, v, act, off, seat }: Table<"auction">) {
  const cash = d.purse[seat],
    lots = 6 - (v.round ?? 0),
    avg = Math.floor(cash / lots);
  const [x, set] = useState(avg),
    bid = d.bid ?? x,
    locked = d.bid !== null;
  return (
    <>
      <div class="so-ticket">
        <small>心动值 ♥ {d.value}</small>
        <strong>{d.name}</strong>
        <small>
          你有 {cash} 颗心 · TA 有 {d.purse[1 - seat]} 颗
        </small>
      </div>
      <Slider
        min={0}
        max={cash}
        value={bid}
        title="出价"
        disabled={locked || off}
        set={set}
      />
      <div class="so-grid three">
        {["放弃", "均分预算", "全部"].map((t, i) => (
          <button
            disabled={locked || off}
            onClick={() => set([0, avg, cash][i])}
          >
            {t}
          </button>
        ))}
      </div>
      <small>
        拍到还剩 {cash - bid} 颗
        {lots > 1 ? " · 后面还有 " + (lots - 1) + " 件" : " · 最后一件"}
      </small>
      <Confirm
        text={locked ? "已出价 " + bid : "出价 " + bid + " 颗心"}
        off={locked || off}
        onClick={() => act("bid", { v: bid })}
      />
      {d.lots.length > 0 && <small>已拍到 {d.lots.join("、")}</small>}
    </>
  );
}
function Flowers({ d, v, act, off }: Table<"flowers">) {
  const list = choices(v, "bid"),
    sent = list.find((o) => o.hl);
  const [choice, set] = useState(0),
    value = Number(sent?.v ?? choice);
  return (
    <>
      <div class="so-ticket">
        <small>本轮奖池 {d.pot > 0 ? "· 含上轮 " + d.pot + " 分" : ""}</small>
        <strong>🌸 {d.prize + d.pot} 分</strong>
        {d.canPeek ? (
          <button disabled={off} onClick={() => act("peek")}>
            偷看下一朵 · 限一次
          </button>
        ) : d.next ? (
          <b>只有你知道 · 下朵 {d.next} 分</b>
        ) : null}
      </div>
      <div class="so-grid nine">
        {Array.from({ length: 9 }, (_, i) => i + 1).map((v) => (
          <button
            aria-pressed={v === value}
            disabled={off || !list.some((o) => o.v === v && o.on)}
            onClick={() => set(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <small>TA 尚未打出的牌　{d.remaining.join(" · ")}</small>
      {!!value && (
        <small>
          比这张小的牌 {d.remaining.filter((n) => n < value).length} 张 · 大的{" "}
          {d.remaining.filter((n) => n > value).length} 张
        </small>
      )}
      <Confirm
        text={sent ? "已出 " + value : value ? "打出 " + value : "选一张牌"}
        off={off || !!sent || !value}
        onClick={() => act("bid", { v: value })}
      />
    </>
  );
}
function Bulls({ d, v, off, act }: Table<"bulls">) {
  const [draft, set] = useState(""),
    [peek, show] = useState(false),
    [memo, note] = useState(""),
    [edit, toggle] = useState(false);
  const input = v.blocks.find((b) => b.b === "input"),
    secret = input?.cmd === "secret",
    log = v.blocks.filter((b) => b.b === "log");
  const text = secret || d.own === null ? "秘密数字" : "猜 TA 的数";
  return (
    <>
      {d.own && (
        <button
          class="so-private"
          aria-pressed={peek}
          onClick={() => show(!peek)}
        >
          {peek ? "我的数 " + d.own + " · 隐藏" : "查看我的秘密数字"}
        </button>
      )}
      {input && (
        <div class="so-grid four so-code" aria-label={text}>
          {Array.from({ length: 4 }, (_, i) => (
            <b>{draft[i] || "＿"}</b>
          ))}
        </div>
      )}
      {(input || d.own) && (
        <>
          <div class="so-grid five">
            {[..."1234567890"].map((ch) => (
              <button
                class={memo.includes(ch) ? "so-dim" : ""}
                disabled={
                  off ||
                  (!edit &&
                    (!input || draft.length === 4 || draft.includes(ch)))
                }
                onClick={() =>
                  edit
                    ? note(memo.includes(ch) ? memo.replace(ch, "") : memo + ch)
                    : set(draft + ch)
                }
              >
                {ch}
              </button>
            ))}
          </div>
          <div class="so-grid">
            {!secret && (
              <button aria-pressed={edit} onClick={() => toggle(!edit)}>
                {edit ? "退出排除" : "标记排除"}
              </button>
            )}
            {input && (
              <button
                onClick={() => set(draft.slice(0, -1))}
                disabled={off || !draft}
              >
                退一格
              </button>
            )}
          </div>
          {input && (
            <Confirm
              off={off || draft.length !== 4 || edit}
              text={secret ? "藏好这个数" : "提交猜测"}
              onClick={() =>
                act(input.cmd, { text: draft }).then(() => set(""))
              }
            />
          )}
        </>
      )}
      <small>A 是数字和位置都对，B 是数字对但位置错。划除只做笔记。</small>
      {log.map((b) => (
        <History {...b} />
      ))}
    </>
  );
}
function Mind({
  d,
  seat,
  v,
  act,
  off,
}: Table<"morra" | "pig" | "rps" | "candy">) {
  const [plan, set] = useState(1);
  switch (d.kind) {
    case "morra":
      return (
        <>
          <div class="so-ticket">
            <small>你的手势</small>
            <div class="so-grid three">
              {choices(v, "hand").map((x) => (
                <button
                  disabled={off || !x.on}
                  aria-pressed={!!x.hl}
                  onClick={() => act("hand", { v: x.v })}
                >
                  {["✊", "☝️", "✌️", "🤟", "🖖", "🖐️"][Number(x.v)]} {x.v}
                </button>
              ))}
            </div>
          </div>
          {d.fingers !== null ? (
            <>
              <small>点总数就锁定，下面是你猜 TA 出几根</small>
              <div class="so-grid three">
                {Array.from({ length: 6 }, (_, i) => (
                  <button
                    aria-pressed={d.total === d.fingers! + i}
                    disabled={off || d.total !== null}
                    onClick={() => act("guess", { v: d.fingers! + i })}
                  >
                    <b>共 {d.fingers! + i}</b>
                    <small>TA 出 {i}</small>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <small>选手势后显示六种可能的总数。</small>
          )}
        </>
      );
    case "pig": {
      const mine = v.turn === seat,
        total = d.pot + v.score![v.turn ?? 0];
      return (
        <>
          <div class="so-ticket">
            <small>本回合未存分</small>
            <strong>🐷 +{d.pot}</strong>
            <p class="so-dice">
              {d.rolls.slice(-7).map((n) => (
                <span>{String.fromCharCode(0x267f + n)}</span>
              ))}
            </p>
            <progress value={Math.min(total, 50)} max={50} />
            <b>现在存分可到 {total} 分</b>
          </div>
          <div class="so-grid">
            <button disabled={off || !mine} onClick={() => act("roll")}>
              🎲 掷骰子
            </button>
            <Confirm
              text={"存下 " + d.pot + " 分"}
              off={off || !mine || !d.pot}
              onClick={() => act("hold")}
            />
          </div>
          {d.safe && mine && (
            <>
              <button disabled={off || d.pot < 3} onClick={() => act("safe")}>
                护符掷骰 · 花 2 分 · 限一次
              </button>
              <small>攒到 3 分可用。这一掷遇到 1 会把余分存下再换手。</small>
            </>
          )}
          {d.last && <small>{d.last}</small>}
        </>
      );
    }
    case "rps":
      return (
        <>
          <div class="so-ticket">
            <div class="so-grid">
              {[seat, 1 - seat].map((q) => (
                <b>
                  {q === seat ? "我" : "TA"} ·{" "}
                  {d.shield[q] ? "🛡️ 有盾" : "盾已用"}
                </b>
              ))}
            </div>
            {d.hands.length ? (
              <div class="so-punches">
                {[seat, 1 - seat].map((q) => (
                  <p>
                    {q === seat ? "我" : "TA"}　
                    {d.hands.map((h) => (
                      <i>{["✊", "✌️", "🖐️"][h[q]]}</i>
                    ))}
                  </p>
                ))}
              </div>
            ) : (
              <strong>猜猜 TA 会出什么？</strong>
            )}
          </div>
          <div class="so-grid three">
            {choices(v, "hand").map((x) => (
              <button
                aria-pressed={!!x.hl}
                disabled={off || !x.on}
                onClick={() => act("hand", { v: x.v })}
              >
                <strong>{x.t.split(" ")[0]}</strong>
                {x.t.split(" ")[1]}
              </button>
            ))}
          </div>
          <small>爱心盾会抵消第一次输拳，最近六拳从左向右显示。</small>
        </>
      );
    case "candy": {
      const opts = choices(v, "pick"),
        locked = opts.find((o) => o.hl),
        pick = Number(locked?.v ?? plan);
      return (
        <>
          <div class="so-ticket">
            <strong>🍬 × {d.both}</strong>
            <small>共同分享轮数 · 连续 {d.streak} 轮</small>
          </div>
          <div class="so-grid">
            {opts.map((o) => (
              <button
                aria-pressed={pick === o.v}
                disabled={off || !o.on}
                onClick={() => set(Number(o.v))}
              >
                {o.t}
              </button>
            ))}
          </div>
          <div class="so-grid">
            {["TA 分享", "TA 留着"].map((t, i) => (
              <div class="so-outcome">
                <small>{t}</small>
                <b>
                  {
                    (pick
                      ? ["各得 3", "你 0 · TA 5"]
                      : ["你 5 · TA 0", "各得 1"])[i]
                  }
                </b>
              </div>
            ))}
          </div>
          <Confirm
            text={locked ? "已密封" : pick ? "确认分享" : "确认留着"}
            off={off || !!locked}
            onClick={() => act("pick", { v: pick })}
          />
        </>
      );
    }
  }
}

export function SocialTables(p: Props) {
  const { v, id } = p;
  const d = (v as MiniView & { social?: Data }).social;
  if (!d || id !== "m-" + d.kind) return <>{p.children}</>;
  switch(d.kind){
    case "predict":case "never":case "compliment":case "wordchain":case "story":case "twentyq":case "madlibs":case "emojiguess":case "dateveto":case "packing":case "meld":
     return <SocialStories {...p} d={d}/>;
  }
  function body(s:MindTable){
    switch(s.kind){
      case "samewave":return <Interview {...p} d={s} key={v.round}/>;
      case "auction":
        return <Auction {...p} d={s} key={v.round} />;
      case "flowers":
        return <Flowers {...p} d={s} key={v.round} />;
      case "bulls":
        return <Bulls {...p} d={s} />;
      case "rps":
      case "morra":
      case "pig":
      case "candy":
        return <Mind {...p} d={s} key={v.round} />;
    }
  }
  return (
    <section class="so-table" data-social={d.kind}>
      <Ribbon d={d} v={v} />
      {body(d)}
      {
        d.kind !== "bulls" &&
        v.blocks.filter((b) => b.b === "log").map((b) => <History {...b} />)}
    </section>
  );
}
