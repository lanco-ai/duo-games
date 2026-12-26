import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { bare, type MiniView, type Block } from "../../../shared/mini/kit";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { MindTable } from "../../../shared/mini/games/minds";
import type { TripTable } from "../../../shared/mini/games/coop2";
import "./social.css";

type Data = ChatTable | MindTable | TripTable;
type Props = {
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
      case "predict":
        return d.chapter + " · " + n + "/8";
      case "never":
        return "共同 " + d.both + " 件 · " + n + "/10";
      case "compliment":
        return "第 " + (d.n + 1) + "/6 封";
      case "wordchain":
        return "已接 " + (d.words.length - 1) + "/30";
      case "story":
        return (
          ["起笔", "铺垫", "遇见", "冲突", "意外", "转折", "回响", "结尾"][
            d.n
          ] +
          " · " +
          (d.n + 1) +
          "/8"
        );
      case "twentyq":
        return (
          "第 " +
          (d.part + 1) +
          " 棒 · 问 " +
          d.asked +
          "/10 · 错 " +
          d.wrong +
          "/3"
        );
      case "madlibs":
        return "第 " + (d.done + 1) + "/4 句";
      case "emojiguess":
        return "第 " + (d.n + 1) + "/6 题 · 剩 " + (3 - d.tries) + " 次";
      case "flowers":
        return "第 " + n + "/9 朵";
      case "auction":
        return "第 " + n + "/6 件";
      case "samewave":
        return "同频 " + d.hits + " 次 · " + n + "/8";
      case "pig":
        return "目标 50 分";
      case "dateveto":
        return (
          "还剩 " +
          v.blocks.find((b) => b.b === "grid")?.cells.filter((c) => !c.dim)
            .length +
          " 项"
        );
      case "packing":
        return "已调整 " + d.moves + "/60 次";
      case "meld":
        return "第 " + n + "/10 次";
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
function Predict({ d, off, act }: Table<"predict">) {
  const [mine, own] = useState(-1),
    [guess, predict] = useState(-1);
  return (
    <>
      {["我更喜欢", "我猜 TA 会选"].map((title, k) => (
        <div class="so-block">
          <small>{title}</small>
          <div class="so-grid">
            {d.options.map((t, i) => (
              <button
                aria-pressed={(d.mine?.[k] ?? (k ? guess : mine)) === i}
                disabled={off || !!d.mine}
                onClick={() => (k ? predict(i) : own(i))}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      ))}
      <Confirm
        text={d.mine ? "已密封 · 等 TA 揭晓" : "锁定两个选择"}
        off={off || !!d.mine || mine < 0 || guess < 0}
        onClick={() => act("pick", { v: mine * 2 + guess })}
      />
    </>
  );
}
function Interview({ d, v, off, act }: Table<"never" | "samewave">) {
  const question = v.blocks.find((b) => b.b === "text" && b.size === "big");
  const never = d.kind === "never";
  const opts = never
    ? ["做过", "没做过", "不想说"].map((t, i) => ({
        v: [1, 0, 2][i],
        t,
        hl: d.mine === [1, 0, 2][i],
        on: d.mine === null,
      }))
    : choices(v, "pick");
  return (
    <>
      <div class="so-ticket">
        <small>
          {never ? "回忆一件事" : (v.round ?? 0) < 6 ? "日常频道" : "想象频道"}
        </small>
        <strong>{question?.b === "text" && question.text}</strong>
      </div>
      <div class="so-grid">
        {opts.map((x, i) => (
          <button
            class={never && i === 2 ? "so-wide" : ""}
            aria-pressed={!!x.hl}
            disabled={off || x.on === false}
            onClick={() => act(never ? "say" : "pick", { v: x.v })}
          >
            {x.t}
          </button>
        ))}
      </div>
      {never ? (
        <small>点「不想说」，这题的两个答案都保密。</small>
      ) : (
        <div class="so-wave">
          <span>连续同频 {d.streak}</span>
          {Array.from({ length: 8 }, (_, i) => (
            <i
              style={{ height: 9 + ((i * 7) % 16) }}
              class={i < d.streak ? "hot" : ""}
            />
          ))}
          <span>最长 {d.best}</span>
        </div>
      )}
    </>
  );
}

const ideas: Record<string, string[]> = {
  一个地方: ["月球", "面包店", "海边"],
  一种动物: ["袋鼠", "小企鹅", "羊驼"],
  一种宠物: ["小猫", "鹦鹉", "仓鼠"],
  一个动作: ["翻跟头", "眨眼", "转圈"],
  一件事: ["学跳舞", "放风筝", "数星星"],
  一种食物: ["臭豆腐", "布丁", "鸡腿"],
  一个形容词: ["软乎乎", "甜", "热烈"],
  一种东西: ["吸铁石", "毛线球", "烤面包机"],
  另一种东西: ["小海豹", "橡皮擦", "雨伞"],
  一种乐器: ["唢呐", "三角铁", "吉他"],
  一句口头禅: ["真巧啊", "饿了吗", "就这"],
  一个很大的东西: ["银河", "西瓜山", "宇宙"],
  一段时间: ["一万年", "下一秒", "一个世纪"],
  一种零食: ["棉花糖", "爆米花", "薯片"],
};
const emoji = [
  "👀❤️💥🔔🐍✍️🦵🌳🐇🐮🎸🎵",
  "🚢🌊🧊🧢👧👑🍎🐵🗻🧙❄️🦁",
  "🐟🐸🍑🐎🐓🕊️🐶🏃⬆️⬇️💧🪨",
  "1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 0️⃣ 🐲 🐯",
];
function Compose({
  d,
  v,
  seat,
  act,
  off,
}: Table<
  "compliment" | "story" | "wordchain" | "madlibs" | "emojiguess" | "twentyq"
>) {
  const [draft, set] = useState(""),
    [back, toggle] = useState(false),
    [check, confirm] = useState(false),
    [tab, page] = useState(0);
  const box = v.blocks.find((b) => b.b === "input"),
    controls = v.blocks.find((b) => b.b === "buttons")?.items;
  const clue = v.blocks.find((b) => b.b === "text" && b.size === "big");
  const chain = d.kind === "wordchain" ? d.words.at(-1)! : "",
    head = back ? chain[0] : chain.at(-1);
  const text = draft.trim(),
    clean = bare(text),
    count = [...text].length;
  const required =
    d.kind === "story" ? d.keys : d.kind === "compliment" ? [d.topic] : [];
  const invalid = () => {
    if (!box || !text) return "";
    if (count > box.max) return "还需删掉 " + (count - box.max) + " 字";
    if (required.length && !required.some((k) => text.includes(k)))
      return "还没有用到关键词";
    if (d.kind === "wordchain") {
      if (!/^[一-鿿]{2,6}$/.test(clean) || clean[0] !== head)
        return "以「" + head + "」开头，写 2 至 6 个汉字";
      if (d.words.includes(clean)) return "这个词已经用过";
    }
    if (
      box.cmd === "clue" &&
      /[\p{Letter}\p{Number}]/u.test(text.replace(/[0-9#*]\ufe0f?\u20e3/g, ""))
    )
      return "只能发图案或表情";
    if (box.cmd === "guess" && !clean) return "写下猜到的名字";
    return "";
  };
  const reason = invalid();
  const quick = (arr: string[], replace = false) => (
    <div class="so-chips">
      {arr.map((t) => (
        <button
          type="button"
          disabled={off}
          onClick={() => set(replace ? t : draft + t)}
        >
          {t}
        </button>
      ))}
    </div>
  );
  const notes = v.blocks.find((b) => b.b === "log")?.lines ?? [];
  return (
    <>
      {d.kind === "story" && (
        <>
          <div class="so-page">
            <small>
              {
                [
                  "故事从哪里开始？",
                  "描写一个细节",
                  "谁登场了？",
                  "遇到什么麻烦？",
                  "出现了新线索",
                  "原来事情另有隐情",
                  "还记得第一句吗？",
                  "给故事一个结尾",
                ][d.n]
              }
            </small>
            {notes.length > 1 && (
              <details>
                <summary>从第一句读起</summary>
                {notes.slice(0, -1).map((t) => (
                  <p>{t}</p>
                ))}
              </details>
            )}
            {notes.length > 0 && <p>{notes.at(-1)}</p>}
            {box ? quick(d.keys) : <strong>{d.keys.join(" / ")}</strong>}
          </div>
        </>
      )}
      {d.kind === "madlibs" && (
        <div class="so-ticket">
          <small>三格填完再拆信</small>
          <div class="so-grid three">
            {[0, 1, 2].map((i) => (
              <strong>
                {i < d.filled
                  ? "💌"
                  : i === d.filled
                    ? (box?.hint ?? "TA 正在写")
                    : "？"}
              </strong>
            ))}
          </div>
        </div>
      )}
      {d.kind === "compliment" && box && (
        <>
          <div class="so-ticket">
            <small>
              {
                [
                  "说一个具体细节",
                  "说说为什么喜欢",
                  "记得哪一次",
                  "像什么一样",
                  "给未来的 TA",
                  "写一句悄悄话",
                ][d.n]
              }
            </small>
            <strong>{d.topic}</strong>
            {quick([d.topic, "我喜欢你", "还记得"])}
          </div>
          {d.redraw && (
            <button disabled={off || !!draft} onClick={() => act("redraw")}>
              换个词 · 每人一次
            </button>
          )}
        </>
      )}
      {d.kind === "compliment" && !box && !clue && (
        <div class="so-ticket">
          <strong>💌</strong>TA 正在写给你
        </div>
      )}
      {d.kind === "wordchain" && (
        <>
          <div class="so-train">
            {d.words.slice(-4).map((w) => (
              <span>{w}</span>
            ))}
          </div>
          {d.reverse && chain[0] !== chain.at(-1) && (
            <button
              aria-pressed={back}
              onClick={() => {
                set("");
                toggle(!back);
              }}
            >
              {back ? "改回尾字" : "接首字「" + chain[0] + "」· 限一次"}
            </button>
          )}
          {box && quick([head!])}
        </>
      )}
      {d.kind === "emojiguess" && d.hint && <strong>💡 {d.hint}</strong>}
      {d.kind === "emojiguess" && !box && !clue && (
        <div class="so-ticket">
          <strong>？　？　？</strong>等 TA 发来表情
        </div>
      )}
      {d.kind !== "wordchain" && clue?.b === "text" && (
        <div class="so-ticket">
          <strong>{clue.text}</strong>
        </div>
      )}
      {d.kind === "compliment" && (
        <div class="so-grid three">
          {choices(v, "rate").map((o) => (
            <button disabled={off} onClick={() => act("rate", { v: o.v })}>
              {o.t}
            </button>
          ))}
        </div>
      )}
      {box && (
        <>
          {box.cmd === "clue" && (
            <>
              <div class="so-grid four">
                {["情景", "故事", "动物", "数字"].map((t, i) => (
                  <button aria-pressed={tab === i} onClick={() => page(i)}>
                    {t}
                  </button>
                ))}
              </div>
              <div class="so-grid six">
                {(tab === 3
                  ? emoji[tab].split(" ")
                  : [...emoji[tab].replaceAll("\ufe0f", "")]
                ).map((e) => (
                  <button disabled={off} onClick={() => set(draft + e)}>
                    {e}
                  </button>
                ))}
              </div>
            </>
          )}
          {box.cmd === "fill" && quick(ideas[box.hint] ?? [], true)}
          {box.cmd === "ask" &&
            quick(["有生命吗？", "能吃吗？", "比手大吗？"], true)}
          <form
            class="so-entry"
            onSubmit={(e) => {
              e.preventDefault();
              if (!off && text && !reason)
                void act(box.cmd, { text, ...(back ? { reverse: true } : {}) });
            }}
          >
            <input
              aria-label={box.hint}
              placeholder={box.hint}
              value={draft}
              disabled={off}
              onInput={(e) => set(e.currentTarget.value)}
              maxLength={2 * box.max}
            />
            <button class="so-go" disabled={off || !text || !!reason}>
              {box.cmd === "ask"
                ? "提问"
                : box.cmd === "guess"
                  ? "猜！"
                  : "发送"}
            </button>
          </form>
          <small class={reason ? "so-error" : ""}>
            {reason || count + " / " + box.max + " 字"}
          </small>
        </>
      )}
      {!!controls && (
        <div class={"so-grid " + (controls.length === 3 ? "three" : "")}>
          {controls.map((c) => (
            <button
              disabled={off || c.on === false}
              onClick={() =>
                c.cmd === "give" && !check ? confirm(true) : act(c.cmd, c.p)
              }
            >
              {c.cmd === "give" && check ? "确认认输" : c.t}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
function Detective(p: Table<"twentyq">) {
  const { v, act, off, seat, d } = p,
    grid = v.blocks.find((b) => b.b === "grid")!;
  const [notes, setNotes] = useState<number[]>([]),
    [mark, mode] = useState(false),
    [pick, set] = useState(-1);
  const secret = grid.cmd === "secret",
    me = seat === d.part;
  const active = grid.cells.some((c) => c.on);
  return (
    <>
      <div class="so-grid four so-shelf">
        {grid.cells.map((c, i) => (
          <button
            disabled={off || !c.on}
            aria-pressed={!!c.hl || pick === i}
            class={c.dim || notes.includes(i) ? "so-dim" : ""}
            onClick={() => {
              if (!mark) {
                set(i);
                return;
              }
              setNotes(
                notes.includes(i)
                  ? notes.filter((n) => n !== i)
                  : [...notes, i],
              );
            }}
          >
            <b>{c.t?.split(" ")[0]}</b>
            {c.t?.split(" ")[1]}
          </button>
        ))}
      </div>
      {active && (
        <div class={me ? "so-grid" : ""}>
          {me && (
            <button
              aria-pressed={mark}
              onClick={() => {
                set(-1);
                mode(!mark);
              }}
            >
              {mark ? "停止划除" : "划除候选"}
            </button>
          )}
          <Confirm
            text={
              pick < 0
                ? secret
                  ? "藏起一件"
                  : "点图再猜"
                : (secret ? "藏好" : "猜") + grid.cells[pick].t
            }
            off={off || pick < 0 || !grid.cells[pick]?.on}
            onClick={() => act(grid.cmd, { i: pick })}
          />
        </div>
      )}
      {mark && <small>只有你能看见笔记，再点一次恢复。</small>}
      <Compose {...p} key={v.turn + "-" + d.asked} />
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

function DatePlan({ v, off, act, d }: Table<"dateveto">) {
  const [out, discard] = useState(-1),
    [pin, protect] = useState(-1),
    [mode, toggle] = useState(false);
  const grid = v.blocks.find((b) => b.b === "grid")!,
    cells = grid.cells;
  return (
    <>
      {d.available && (
        <button
          aria-pressed={mode}
          onClick={() => {
            if (pin >= 0) {
              protect(-1);
              toggle(false);
            } else toggle(!mode);
          }}
        >
          {pin >= 0
            ? "取消保留 " + cells[pin].t
            : mode
              ? "点一项保留 · 再点这里取消"
              : "💗 保留一项到下轮 · 限一次"}
        </button>
      )}
      {d.pin >= 0 && (
        <small>💗 TA 保留了 {cells[d.pin].t}，这轮不能划掉。</small>
      )}
      <div class="so-grid">
        {cells.map((c, i) => (
          <button
            class={c.dim ? "so-dim" : ""}
            aria-pressed={out === i || pin === i}
            disabled={off || !c.on || pin === i}
            onClick={() => {
              if (mode) {
                protect(i);
                if (out === i) discard(-1);
                toggle(false);
              } else discard(i);
            }}
          >
            {pin === i || d.pin === i ? "♥ " : out === i ? "✕ " : ""}
            {c.t}
          </button>
        ))}
      </div>
      {grid.cells.some((c) => c.on) && (
        <Confirm
          text={out >= 0 ? "划掉 " + cells[out].t : "选一项划掉"}
          off={off || out < 0 || mode}
          onClick={() => act("veto", { i: out, ...(pin >= 0 ? { pin } : {}) })}
        />
      )}
    </>
  );
}
function Packing({ d, v, off, act, seat }: Table<"packing">) {
  const [mode, toggle] = useState(false),
    [out, select] = useState(-1);
  const cells = v.blocks.find((b) => b.b === "grid")!.cells;
  const send = (cmd: string, p: object = {}) =>
    act(cmd, { ...p, revision: d.moves });
  return (
    <>
      <div class="so-ticket">
        <div class="so-grid">
          <b>
            {d.weight}/{d.capacity} 斤
          </b>
          <b>
            开心 {d.joy} · 金章 {d.target}
          </b>
        </div>
        <progress value={d.weight} max={d.capacity} />
        <small>
          还能装 {d.capacity - d.weight} 斤 · TA{" "}
          {d.ok[1 - seat] ? "已确认" : "还在选"}
        </small>
      </div>
      <div class="so-grid">
        <button
          disabled={off || !cells.some((c) => c.hl)}
          aria-pressed={mode}
          onClick={() => {
            toggle(!mode);
            select(-1);
          }}
        >
          {mode ? "取消交换" : "一换一"}
        </button>
        <Confirm
          text={d.ok[seat] ? "已确认" : "确认装好"}
          off={off || mode || d.ok[seat]}
          onClick={() => send("ok")}
        />
      </div>
      {mode && (
        <small>
          {out < 0
            ? "先选要拿出的行李"
            : "再点一件换入 · 显示交换后的开心值变化"}
        </small>
      )}
      <div class="so-grid so-bag">
        {d.items.map(([name, w, j], i) => {
          const c = cells[i];
          const swap = mode && out >= 0 && !c.hl;
          const ok = swap
            ? d.weight - d.items[out][1] + w <= d.capacity
            : mode
              ? !!c.hl
              : !!c.on;
          const delta = swap ? j - d.items[out][2] : j;
          return (
            <button
              aria-pressed={!!c.hl}
              disabled={off || !ok}
              class={i === out ? "so-out" : ""}
              onClick={() => {
                if (!mode) void send("toggle", { i });
                else if (c.hl) select(i);
                else void send("swap", { out, i });
              }}
            >
              <b>
                {c.hl ? (out === i ? "− " : "✓ ") : ""}
                {name}
              </b>
              <small>
                {w}斤 · ♥ {swap && delta > 0 ? "+" : ""}
                {delta}
              </small>
            </button>
          );
        })}
      </div>
      <small>改动后需要双方重新确认。</small>
    </>
  );
}
function Numbers({ d, v, seat, off, act }: Table<"meld">) {
  const [x, set] = useState(1),
    [touched, mark] = useState(false);
  const last = d.history.at(-1),
    locked = d.mine !== null;
  const value = d.mine ?? x,
    choose = (n: number) => {
      mark(true);
      set(n);
    };
  return (
    <>
      <div class="so-ticket">
        <small>
          {last
            ? "上轮相距 " + Math.abs(last[1] - last[0])
            : "各选一个数，同时亮出"}
        </small>
        {!!last && (
          <div class="so-grid">
            <b>你 {last[seat]}</b>
            <b>TA {last[1 - seat]}</b>
          </div>
        )}
        <Slider
          title="选择数字"
          min={1}
          max={100}
          disabled={off || locked}
          set={choose}
          value={value}
        />
        <div class="so-grid five">
          {[1, 25, 50, 75, 100].map((n) => (
            <button disabled={off || locked} onClick={() => choose(n)}>
              {n}
            </button>
          ))}
        </div>
      </div>
      <Confirm
        text={
          locked
            ? "你选了 " + value
            : touched
              ? "锁定 " + value
              : "滑动或点数字选择"
        }
        off={off || locked || !touched}
        onClick={() => act("say", { text: String(value) })}
      />
      {d.history.length > 1 && (
        <div class="so-distance">
          {d.history.map((pair, i) => (
            <p>
              <small>第 {i + 1} 次</small>
              <span>
                <u
                  style={{
                    left: Math.min(...pair) - 1 + "%",
                    width: Math.abs(pair[0] - pair[1]) + "%",
                  }}
                />
              </span>
              <b>{Math.abs(pair[0] - pair[1])}</b>
            </p>
          ))}
        </div>
      )}
    </>
  );
}
export function SocialTables(p: Props) {
  const { v, seat, id } = p;
  const d = (v as MiniView & { social?: Data }).social;
  if (!d || id !== "m-" + d.kind) return <>{p.children}</>;
  function body(s: Data) {
    switch (s.kind) {
      case "predict":
        return <Predict {...p} d={s} key={v.round} />;
      case "never":
      case "samewave":
        return <Interview {...p} d={s} key={v.round} />;
      case "story":
      case "compliment":
      case "madlibs":
      case "wordchain":
      case "emojiguess":
        return (
          <Compose
            {...p}
            d={s}
            key={[
              v.turn,
              s.kind === "emojiguess" ? s.n + "-" + s.tries : "",
            ].join("/")}
          />
        );
      case "twentyq":
        return <Detective {...p} d={s} key={s.part} />;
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
      case "dateveto":
        return <DatePlan {...p} d={s} key={v.turn ?? "done"} />;
      case "packing":
        return <Packing {...p} d={s} key={s.moves} />;
      case "meld":
        return <Numbers {...p} d={s} key={v.round} />;
    }
  }
  return (
    <section class="so-table" data-social={d.kind}>
      <Ribbon d={d} v={v} />
      {body(d)}
      {d.kind !== "story" &&
        d.kind !== "bulls" &&
        v.blocks.filter((b) => b.b === "log").map((b) => <History {...b} />)}
    </section>
  );
}
