import { useEffect, useState } from "preact/hooks";
import type { Props } from "./SocialTables";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { TripTable } from "../../../shared/mini/games/coop2";
import { bare } from "../../../shared/mini/kit";
import { Backdrop, Token } from "./StoryArt";
import "./social-stories.css";
type Data = ChatTable | TripTable;
type Card<K extends Data["kind"]> = Props & { d: Extract<Data, { kind: K }> };
const unpack = (v: Props["v"]) => ({
  text: v.blocks.find((b) => b.b === "text")?.text,
  box: v.blocks.find((b) => b.b === "input"),
  log: v.blocks.find((b) => b.b === "log")?.lines ?? [],
  buttons: v.blocks.find((b) => b.b === "buttons")?.items ?? [],
  grid: v.blocks.find((b) => b.b === "grid")!,
});
function Input({
  value,
  set,
  hint,
  limit = 40,
}: {
  value: string;
  set: (v: string) => void;
  hint: string;
  limit?: number;
}) {
  return (
    <input
      type="text"
      placeholder={hint}
      aria-label={hint}
      value={value}
      maxLength={limit * 2}
      autoComplete="off"
      onInput={(e) => set(e.currentTarget.value)}
    />
  );
}
function Frame({
  kind,
  title,
  tag,
  meter = 0,
}: {
  kind: Data["kind"];
  title: string;
  tag: string;
  meter?: number;
}) {
  return (
    <div class="se-top">
      <div>
        <b>{title}</b>
        <span>{tag}</span>
      </div>
      <Backdrop scene={kind} meter={meter} />
    </div>
  );
}
function Predict({ v, d, seat, off, act }: Card<"predict">) {
  const [me, self] = useState(-1),
    [them, guess] = useState(-1),
    [reading, set] = useState(-1);
  const n = v.round ?? 0,
    locked = d.mine !== null;
  return (
    <>
      <Frame
        kind={d.kind}
        title={d.chapter}
        tag={"第 " + (n + 1) + " / 8 张"}
        meter={n}
      />
      <div class="se-split">
        {d.options.map((opt, i) => (
          <div class="se-oracle">
            <b>{opt}</b>
            <button
              disabled={off || locked}
              aria-pressed={(d.mine?.[0] ?? me) === i}
              onClick={() => self(i)}
            >
              我选 {i ? "月" : "日"}
            </button>
            <button
              disabled={off || locked}
              aria-pressed={(d.mine?.[1] ?? them) === i}
              onClick={() => guess(i)}
            >
              猜 TA 选{i ? "月" : "日"}
            </button>
          </div>
        ))}
      </div>
      {n >= 3 && !locked && (
        <>
          <b>TA 能猜中你吗？ · 答对得 {n >= 6 ? 2 : 1} 星</b>
          <div class="se-split">
            {["猜不中", "猜得中"].map((t, i) => (
              <button
                aria-pressed={reading === i}
                disabled={off}
                onClick={() => set(i)}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      <button
        class="se-yes"
        disabled={
          off || locked || me < 0 || them < 0 || (n >= 3 && reading < 0)
        }
        onClick={() => act("pick", { v: me * 2 + them, read: reading === 1 })}
      >
        {locked ? "已密封 · 等 TA" : "封存预测"}
      </button>
      <small>
        {n < 3
          ? "第四张起还要预测 TA 能否猜中你。平分时比读心星。"
          : "平分时比读心星 · 我 " +
            d.stars[seat] +
            " / TA " +
            d.stars[1 - seat]}
      </small>
    </>
  );
}
function Never({ d, v, act, off }: Card<"never">) {
  const [keep, toggle] = useState(false),
    n = v.round ?? 0;
  const { text } = unpack(v);
  return (
    <>
      <Frame
        kind={d.kind}
        title={
          ["开场", "转场", "终场"][n < 3 ? 0 : n < 7 ? 1 : 2] + " · " + d.fork
        }
        tag={"第 " + (n + 1) + " / 10 帧"}
        meter={d.album.length}
      />
      <div class="se-film">
        <strong>{text}</strong>
      </div>
      <button
        aria-pressed={keep}
        disabled={off || d.mine !== null}
        onClick={() => toggle(!keep)}
      >
        {keep ? "愿意收录这段回忆" : "想存进双人相册"}
      </button>
      <div class="se-split">
        {["没做过", "做过"].map((t, i) => (
          <button
            disabled={off || d.mine !== null}
            aria-pressed={d.mine === i}
            onClick={() => act("say", { v: i, keep })}
          >
            {t}
          </button>
        ))}
      </div>
      <button
        class="se-quiet"
        disabled={off || d.mine !== null}
        onClick={() => act("say", { v: 2 })}
      >
        不想说 · 双方答案都保密
      </button>
      <small>双方都愿意才会收录。经历不同会走向不同的下一题。</small>
      <details>
        <summary>
          本局相册 {d.album.length} 帧 · 共同经历 {d.both} 件
        </summary>
        {d.album.map((line) => (
          <p>{line}</p>
        ))}
      </details>
    </>
  );
}
function Compliment({ d, v, act, off }: Card<"compliment">) {
  const [line, set] = useState(""),
    [gift, pick] = useState(0);
  const { text, box } = unpack(v);
  const rates = v.blocks.find((b) => b.b === "choices");
  const valid =
    line.includes(d.topic) && line.includes(d.stamp) && [...line].length <= 40;
  return (
    <>
      <Frame
        kind={d.kind}
        title={["花苞", "初绽", "盛放"][Math.floor(d.n / 2)] + " · 花笺接力"}
        tag={"第 " + (d.n + 1) + " / 6 封"}
        meter={d.petals.reduce((a, b) => a + b, 0)}
      />
      {text ? (
        <strong class="se-letter">{text}</strong>
      ) : (
        <div class="se-letter">
          关于「{d.topic}」{d.stamp && <b> · 上封寄来「{d.stamp}」</b>}
        </div>
      )}
      {box ? (
        <>
          <div class="se-tools">
            {[d.topic, d.stamp].filter(Boolean).map((x) => (
              <button onClick={() => set(line + x)}>＋ {x}</button>
            ))}
            {d.redraw && (
              <button disabled={off} onClick={() => act("redraw")}>
                换一次主题
              </button>
            )}
          </div>
          <Input hint="把花笺里的词写进夸奖" value={line} set={set} />
          {d.gifts.length > 0 && (
            <>
              <b>给 TA 下一封信留一个词</b>
              <div class="se-three">
                {d.gifts.map((t, i) => (
                  <button aria-pressed={i === gift} onClick={() => pick(i)}>
                    {t}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            class="se-yes"
            disabled={off || !valid}
            onClick={() => act("say", { text: line, gift })}
          >
            送出花笺 · {[...line].length}/40
          </button>
        </>
      ) : rates ? (
        <>
          <b>
            {d.stamp
              ? "回赠花朵后，下一封带上「" + d.stamp + "」"
              : "最后一次送花"}
          </b>
          <div class="se-three">
            {rates.items.map(({ v }) => (
              <button disabled={off} onClick={() => act("rate", { v })}>
                <span class="se-flower">{"✿".repeat(Number(v))}</span>
                {v} 颗心
              </button>
            ))}
          </div>
        </>
      ) : (
        <small>花开越多，收到的心越多。下一次轮到你写。</small>
      )}
    </>
  );
}
function Chain({ d, act, off, v }: Card<"wordchain">) {
  const [line, set] = useState(""),
    [track, pick] = useState(0),
    [give, sure] = useState(false);
  const { buttons, box } = unpack(v),
    n = d.words.length;
  const clean = bare(line),
    valid =
      /^[一-鿿]{2,6}$/.test(clean) &&
      clean.startsWith(d.next[track]) &&
      !d.words.includes(clean) &&
      clean.length >= d.minimum;
  return (
    <>
      <Frame
        kind={d.kind}
        title="接龙列车"
        tag={"第 " + n + " / 30 站"}
        meter={n}
      />
      <div class="se-cars">
        {d.words.slice(-4).map((t) => (
          <b>{t}</b>
        ))}
      </div>
      {box && (
        <>
          <div class="se-tools">
            {d.next.map(
              (t, i) =>
                (i === 0 ||
                  (i === 1 && d.reverse) ||
                  (i >= 2 && d.transfer)) && (
                  <button
                    aria-pressed={track === i}
                    onClick={() => {
                      pick(i);
                      set(t);
                    }}
                  >
                    {i === 0 ? "尾" : i === 1 ? "首" : "换"} · {t}
                  </button>
                ),
            )}
          </div>
          <Input
            hint={d.next[track] + " 开头，至少 " + d.minimum + " 个字"}
            value={line}
            set={set}
            limit={8}
          />
          <button
            class="se-yes"
            disabled={off || !valid}
            onClick={() =>
              act("say", {
                text: line,
                reverse: track === 1,
                ...(track >= 2 ? { transfer: track - 2 } : {}),
              })
            }
          >
            {line && !valid
              ? d.words.includes(clean)
                ? "这个词已经用过"
                : "请用「" +
                  d.next[track] +
                  "」开头的 " +
                  d.minimum +
                  " 至 6 字词"
              : "发车"}
          </button>
          <div class="se-split">
            <button
              disabled={off || !buttons[0].on}
              onClick={() => act("veto")}
            >
              {buttons[0].t}
            </button>
            <button
              disabled={off}
              onClick={() => (give ? act("give") : sure(true))}
            >
              {give ? "确认认输" : "接不上了"}
            </button>
          </div>
        </>
      )}
      <small>
        每人可接首字一次、换轨一次。第 5 站起每五站至少三字，每十站至少四字。
      </small>
      <details>
        <summary>全部车厢 · {n}</summary>
        <p>{d.words.join(" → ")}</p>
      </details>
    </>
  );
}
function Story({ d, v, act, off }: Card<"story">) {
  const [line, set] = useState(""),
    [motif, pick] = useState(0);
  const { log, box } = unpack(v);
  const chosen = line.includes(d.keys[motif])
    ? motif
    : d.keys.findIndex((t) => line.includes(t));
  const valid = chosen >= 0 && line.includes(d.echo) && [...line].length <= 40;
  return (
    <>
      <Frame
        kind={d.kind}
        title={
          ["起笔", "遇见", "线索", "冲突", "意外", "转折", "回响", "终章"][d.n]
        }
        tag={"第 " + (d.n + 1) + " / 8 页"}
        meter={d.n}
      />
      <div class="se-book">
        {log.at(-1) ?? "在你的第一句话里，藏一件结局才会再出现的东西。"}
      </div>
      {d.echo && (
        <b>
          {d.n >= 6 ? "回收伏笔" : "承接上句"} · {d.echo}
        </b>
      )}
      {box && (
        <>
          <div class="se-tools">
            {d.echo && (
              <button onClick={() => set(line + d.echo)}>＋ {d.echo}</button>
            )}
            {d.keys.map((t, i) => (
              <button
                aria-pressed={chosen === i}
                onClick={() => {
                  pick(i);
                  if (!line.includes(t)) set(line + t);
                }}
              >
                ＋ {t}
              </button>
            ))}
          </div>
          <Input
            value={line}
            set={set}
            hint={d.echo ? "用上承接词和任一新词" : "把一个新词写进故事"}
          />
          <button
            class="se-yes"
            disabled={off || !valid}
            onClick={() => act("write", { text: line, motif: chosen })}
          >
            写进绘本 · {[...line].length}/40
          </button>
        </>
      )}
      <small>
        前两页埋伏笔，第三至六页接上一个人的关键词，结尾两页再遇见开头的两个词。
      </small>
      {!!log.length && (
        <details>
          <summary>从头翻阅</summary>
          {log.map((t, i) => (
            <p>
              {i + 1} · {t}
            </p>
          ))}
        </details>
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

function Detective({ d, v, act, off, seat }: Card<"twentyq">) {
  const { grid, text, box, buttons } = unpack(v);
  const [mode, setMode] = useState(0),
    [marks, note] = useState<number[]>([]),
    [scan, choose] = useState<number[]>([]),
    [pick, set] = useState(-1),
    [q, type] = useState("");
  useEffect(() => {
    setMode(0);
    choose([]);
    set(-1);
    type("");
  }, [d.asked, d.wrong, v.turn]);
  const me = d.part === seat,
    secret = grid.cmd === "secret",
    can = grid.cells.some((c) => c.on);
  const toggle = (arr: number[], n: number) =>
    arr.includes(n) ? arr.filter((x) => x !== n) : [...arr, n];
  return (
    <>
      <Frame
        kind={d.kind}
        title={d.part ? "月夜案卷" : "黄昏案卷"}
        tag={"问 " + d.asked + "/10 · 错 " + d.wrong + "/3"}
        meter={d.asked}
      />
      {text && <strong>{text}</strong>}
      {can && me && (
        <div class="se-three">
          {["猜答案", "做笔记", "排查 ×" + d.scans].map((t, i) => (
            <button
              disabled={i === 2 && (!d.scans || !box)}
              aria-pressed={mode === i}
              onClick={() => {
                setMode(i);
                set(-1);
                choose([]);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div class="se-shelf">
        {grid.cells.map((c, i) => (
          <button
            disabled={!c.on || off}
            class={c.dim ? "se-banned" : marks.includes(i) ? "se-pencil" : ""}
            aria-pressed={c.hl === 1 || pick === i || scan.includes(i)}
            onClick={() => {
              if (mode === 1) return note(toggle(marks, i));
              if (mode === 2) {
                const nxt = toggle(scan, i);
                if (nxt.length <= 3) choose(nxt);
                return;
              }
              set(i);
            }}
          >
            <Token name={c.t!} />
            {c.t?.split(" ")[1]}
          </button>
        ))}
      </div>
      {can &&
        (mode === 1 ? (
          <small>只有你看得到划除的物品，点一次恢复。</small>
        ) : mode === 2 ? (
          <button
            class="se-yes"
            disabled={off || scan.length !== 3}
            onClick={() => act("scan", { cards: scan })}
          >
            用一次提问排查三张 · {scan.length}/3
          </button>
        ) : (
          <>
            <button
              class="se-yes"
              disabled={off || pick < 0 || !grid.cells[pick]?.on}
              onClick={() => act(grid.cmd, { i: pick })}
            >
              {pick < 0
                ? secret
                  ? "点选后藏好"
                  : "点一件物品来猜"
                : (secret ? "藏好" : "猜是") +
                  grid.cells[pick].t?.split(" ")[1]}
            </button>
            {box && (
              <div class="se-question">
                <Input
                  value={q}
                  set={type}
                  hint="或问 TA 一个是非题"
                  limit={30}
                />
                <button
                  disabled={off || !q.trim() || [...q].length > 30}
                  onClick={() => act("ask", { text: q })}
                >
                  提问
                </button>
              </div>
            )}
          </>
        ))}
      {buttons.length > 0 && (
        <div class="se-three">
          {buttons.map((b) => (
            <button disabled={off} onClick={() => act("answer", b.p)}>
              {b.t}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
function Letters({ v, off, d, act }: Card<"madlibs">) {
  const { box } = unpack(v);
  const [one, set] = useState(""),
    [two, other] = useState(""),
    [focus, tab] = useState(0);
  const both = d.duet && d.pending.length === 0;
  const valid =
    one.trim() &&
    [...one].length <= 10 &&
    (!both ||
      (bare(one) &&
        bare(two) &&
        bare(one) !== bare(two) &&
        [...two].length <= 10));
  return (
    <>
      <Frame
        kind={d.kind}
        title="秘密邮袋"
        tag={"第 " + (d.done + 1) + " / 4 封"}
        meter={d.filled}
      />
      <div class="se-stamps">
        {[0, 1, 2].map((i) => (
          <b class={i === d.filled ? "open" : ""}>
            {i < d.filled ? "已封" : i < d.done ? "双选" : "单词"}
          </b>
        ))}
      </div>
      {d.pending.length > 0 ? (
        <div class="se-split">
          {d.pending.map((t, i) => (
            <button
              class="se-letter"
              disabled={off}
              onClick={() => act("pick", { v: i })}
            >
              {t}
            </button>
          ))}
        </div>
      ) : box ? (
        <>
          <strong>{box.hint}</strong>
          <div class="se-question" data-two={both}>
            <Input
              hint={both ? "词语 A" : box.hint}
              limit={10}
              value={one}
              set={(x) => {
                set(x);
                tab(0);
              }}
            />
            {both && (
              <Input
                hint="词语 B"
                limit={10}
                value={two}
                set={(x) => {
                  other(x);
                  tab(1);
                }}
              />
            )}
          </div>
          <div class="se-tools">
            {ideas[box.hint]?.map((t) => (
              <button
                onClick={() => {
                  if (!both || !one || (focus !== 0 && two)) {
                    set(t);
                    tab(0);
                  } else {
                    other(t);
                    tab(1);
                  }
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            class="se-yes"
            disabled={off || !valid}
            onClick={() =>
              act("fill", { text: one, ...(both ? { alt: two } : {}) })
            }
          >
            {both ? "寄两个词让 TA 选" : "密封这个词"}
          </button>
        </>
      ) : null}
      <small>
        每封收齐三个词才揭晓情话。第二封起，每封多一格要写两个不同的词，由对方挑一个。
      </small>
    </>
  );
}
const segment = (s: string) =>
  [...new Intl.Segmenter().segment(s)].map((x) => x.segment);
const panes = emoji.map((line) => segment(line.replace(/\s/g, "")));
function Reel({ v, d, off, act }: Card<"emojiguess">) {
  const { text, box } = unpack(v);
  const [line, set] = useState(""),
    [page, flip] = useState(0);
  const draw = box?.cmd === "clue",
    value = line.replace(/\s/g, ""),
    count = segment(value).length;
  const valid = draw
    ? count > 0 &&
      count <= d.limit &&
      value !== text &&
      !/[\p{Letter}\p{Number}]/u.test(
        value.replace(/[0-9#*]\ufe0f?\u20e3/g, ""),
      ) &&
      /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(value)
    : bare(value) && [...value].length <= 12;
  return (
    <>
      <Frame
        kind={d.kind}
        title={d.request ? "补拍镜头" : "表情放映室"}
        tag={"第 " + (d.n + 1) + " / 6 场 · 剩 " + (3 - d.tries) + " 次"}
        meter={d.n}
      />
      <div class="se-film">
        <strong>{text || (draw ? line || "等待第一帧" : "等 TA 发图")}</strong>
        {d.extra && <strong>＋ {d.extra}</strong>}
        {d.hint && <b>{d.hint}</b>}
      </div>
      {box && (
        <>
          {draw && (
            <>
              <div class="se-tools">
                {["动作", "故事", "动物", "数字"].map((t, i) => (
                  <button aria-pressed={i === page} onClick={() => flip(i)}>
                    {t}
                  </button>
                ))}
              </div>
              <div class="se-palette">
                {panes[page].map((x) => (
                  <button
                    disabled={count >= d.limit}
                    onClick={() => set(value + x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </>
          )}
          <div class="se-question">
            <Input hint={box.hint} value={line} set={set} limit={box.max} />
            <button
              class="se-yes"
              disabled={off || !valid || [...value].length > box.max}
              onClick={() => act(box.cmd, { text: value })}
            >
              {draw ? "发图" : "猜"}
            </button>
          </div>
          {draw && (
            <small>
              只发表情 · {count} / {d.limit} 枚。每两题少一枚。
            </small>
          )}
        </>
      )}
      {d.canAsk && (
        <button disabled={off} onClick={() => act("request")}>
          请 TA 再拍两枚表情 · 本题一次
        </button>
      )}
    </>
  );
}
function DateNight({ v, act, off, d }: Card<"dateveto">) {
  const { grid } = unpack(v);
  const [cut, set] = useState(-1),
    [pin, keep] = useState(-1),
    [revive, recall] = useState(-1),
    [second, visit] = useState(-1),
    [mode, choose] = useState(0);
  const live = grid.cells.some((c) => c.on);
  const name = (i: number) => grid.cells[i].t!.split(" ")[1];
  return (
    <>
      <Frame
        kind={d.kind}
        title={d.live > 5 ? "初选目的地" : d.live > 2 ? "回程换票" : "最后两站"}
        tag={"还剩 " + d.live + " 项"}
        meter={8 - d.live}
      />
      {live && (
        <div class="se-tools">
          {[
            "划掉",
            d.available ? "保留一项" : "",
            d.revive ? "救回一项" : "",
            d.reward ? "加第二站" : "",
          ].map(
            (t, i) =>
              t && (
                <button aria-pressed={mode === i} onClick={() => choose(i)}>
                  {t}
                </button>
              ),
          )}
        </div>
      )}
      <div class="se-dates">
        <svg
          class="date-park"
          viewBox="0 0 320 328"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect width="320" height="328" fill="#abd293" />
          <path
            d="M-24 23Q130 2 116 130T120 235Q135 292 358 249"
            fill="none"
            stroke="#ebefad"
            stroke-width="52"
          />
          <path
            d="M-24 23Q130 2 116 130T120 235Q135 292 358 249"
            fill="none"
            stroke="#64c4de"
            stroke-width="36"
          />
          <path
            d="M49 26L170 67L267 34L234 164L282 280L155 262L53 294L52 159Z"
            stroke-linejoin="round"
            stroke="#fff1c6"
            fill="none"
            stroke-width="18"
          />
          <path
            d="M49 26L170 67L267 34L234 164L282 280L155 262L53 294L52 159Z"
            stroke="#c08957"
            fill="none"
            stroke-width="3"
            stroke-dasharray="6 5"
          />
          {Array.from({ length: 34 }, (_, i) => (
            <g
              transform={
                "translate(" +
                ((i * 67 + 16) % 325) +
                " " +
                ((i * i * 17) % 323) +
                ")"
              }
            >
              <path stroke="#795539" stroke-width="3" d="M0 0v10" />
              <circle r="7" fill="#499167" />
              <circle cx="-2" cy="-3" r="5" fill="#7fb34c" />
            </g>
          ))}
          <circle
            cx="162"
            cy="163"
            r="33"
            fill="#fff6d9"
            stroke="#85ac72"
            stroke-width="6"
          />
          <path
            fill="#ed6476"
            d="M162 184C109 145 157 136 162 156C171 133 207 151 162 184"
          />
        </svg>
        {grid.cells.map((c, i) => {
          const disabled = mode >= 2 ? !c.dim : !c.on;
          const mark =
            i === cut
              ? "划"
              : i === pin || i === d.pin
                ? "留"
                : i === revive
                  ? "回"
                  : i === second
                    ? "二"
                    : "";
          return (
            <button
              style={{
                gridColumn: [1, 2, 3, 3, 3, 2, 1, 1][i],
                gridRow: [1, 1, 1, 2, 3, 3, 3, 2][i],
              }}
              class={c.dim ? "se-gone" : ""}
              aria-pressed={!!mark}
              disabled={off || disabled}
              onClick={() => {
                if (mode === 0) {
                  set(i === cut ? -1 : i);
                  if (i === pin) keep(-1);
                } else if (mode === 1) {
                  keep(i === pin ? -1 : i);
                  recall(-1);
                  if (i === cut) set(-1);
                } else if (mode === 2) {
                  recall(i === revive ? -1 : i);
                  keep(-1);
                } else visit(i === second ? -1 : i);
                choose(0);
              }}
            >
              <Token name={c.t!} />
              <span>{name(i)}</span>
              {mark && <i>{mark}</i>}
            </button>
          );
        })}
      </div>
      {live && (
        <button
          class="se-yes"
          disabled={off || cut < 0}
          onClick={() =>
            act("veto", {
              i: cut,
              ...(pin >= 0 ? { pin } : {}),
              ...(revive >= 0 ? { revive } : {}),
              ...(second >= 0 ? { pair: second } : {}),
            })
          }
        >
          {cut < 0 ? "选一个想划掉的地方" : "划掉" + name(cut)}
          {pin >= 0
            ? " · 留" + name(pin)
            : revive >= 0
              ? " · 救回" + name(revive)
              : second >= 0
                ? " · 再去" + name(second)
                : ""}
        </button>
      )}
      <small>
        {mode >= 2
          ? "点选划掉过的地点，再确认本轮划掉哪一项。"
          : d.live > 5
            ? "各有一次保护，保留项下轮不能被划掉。"
            : "剩 3 至 5 项时可换回一张旧票。决选可从旧票里再加一站。"}
      </small>
    </>
  );
}
function Luggage({ d, v, act, seat, off }: Card<"packing">) {
  const { grid } = unpack(v);
  const [swap, exchange] = useState(false),
    [out, drop] = useState(-1),
    [entry, pick] = useState(-1);
  const fit =
    entry >= 0 &&
    out >= 0 &&
    d.weight - d.items[out][1] + d.items[entry][1] <= d.capacity;
  const revision = d.moves;
  return (
    <>
      <Frame
        kind={d.kind}
        title={"行李 " + d.weight + "/" + d.capacity + " 斤"}
        tag={"开心 " + d.joy + " · 目标 " + d.target}
        meter={d.bonus}
      />
      <div class="se-tools">
        <button
          aria-pressed={!swap}
          onClick={() => {
            exchange(false);
            drop(-1);
            pick(-1);
          }}
        >
          装入 / 取出
        </button>
        <button
          aria-pressed={swap}
          disabled={!d.weight}
          onClick={() => exchange(true)}
        >
          一换一
        </button>
      </div>
      <div class="packed-bag" aria-label="箱内行李">
        <div class="bag-meter">
          {Array.from({ length: d.capacity }, (_, i) => (
            <i data-full={i < d.weight} />
          ))}
        </div>
        <div class="bag-pockets">
          {d.owners.every((o) => o < 0) && <span>空箱 · 点下面的物品装入</span>}
          {d.items.map(
            ([t], i) =>
              grid.cells[i].hl === 1 && (
                <button
                  aria-label={"取出" + t.split(" ")[1]}
                  disabled={off || (!swap && !grid.cells[i].on)}
                  onClick={() =>
                    swap ? drop(i) : act("toggle", { i, revision })
                  }
                  data-who={d.owners[i] === seat ? "me" : "ta"}
                >
                  <Token name={t} />
                </button>
              ),
          )}
        </div>
      </div>
      <div class="se-luggage">
        {d.items.map(([t, w, j], i) => {
          const inside = grid.cells[i].hl === 1,
            owner = d.owners[i];
          return (
            <button
              key={i}
              style={{
                gridRow: i < 6 ? Math.floor(i / 2) + 1 : i - 5,
                gridColumn: i < 6 ? (i % 2) + 1 : i === 9 ? "1 / 4" : 3,
              }}
              disabled={off || (!swap && !grid.cells[i].on)}
              aria-pressed={swap ? i === entry || i === out : inside}
              onClick={() =>
                swap
                  ? inside
                    ? drop(i)
                    : pick(i)
                  : act("toggle", { i, revision })
              }
            >
              <Token name={t} />
              <span>
                {t.split(" ")[1]}
                <small>
                  {w} 斤 · {j} 分
                </small>
              </span>
              <i>
                {swap && out === i
                  ? "出"
                  : swap && entry === i
                    ? "入"
                    : owner >= 0
                      ? owner === seat
                        ? "我"
                        : "TA"
                      : i < 6
                        ? ["A", "B", "C"][Math.floor(i / 2)]
                        : ""}
              </i>
            </button>
          );
        })}
      </div>
      <small>
        {d.bonus ? "合作 +" + d.bonus + " · " : ""}
        两人各装一件同排字母物品。凑成 1、2、3 对分别共加 4、9、15 分。
      </small>
      {swap ? (
        <button
          class="se-yes"
          disabled={!fit || off}
          onClick={() => act("swap", { out, i: entry, revision })}
        >
          {out < 0 || entry < 0
            ? "各选一件出箱和入箱的物品"
            : !fit
              ? "换完会超重"
              : "确认换物 · " +
                (d.weight - d.items[out][1] + d.items[entry][1]) +
                " 斤"}
        </button>
      ) : (
        <button
          class="se-yes"
          disabled={off || d.ok[seat]}
          onClick={() => act("ok", { revision })}
        >
          {d.ok[seat]
            ? "等 TA 确认"
            : d.ok[1 - seat]
              ? "TA 已确认 · 合上箱子"
              : "确认这一箱"}
        </button>
      )}
    </>
  );
}
function Beacons({ d, seat, v, off, act }: Card<"meld">) {
  const first = d.low + (d.parity >= 0 && d.low % 2 !== d.parity ? 1 : 0),
    step = d.parity >= 0 ? 2 : 1,
    last = d.high - (d.parity >= 0 && d.high % 2 !== d.parity ? 1 : 0);
  const [guide, light] = useState(0),
    [n, set] = useState(seat ? last : first),
    locked = d.mine !== null;
  const recent = d.history.at(-1);
  return (
    <>
      <Frame
        kind={d.kind}
        title={d.parity < 0 ? "灯塔会合" : d.parity ? "奇数航线" : "偶数航线"}
        tag={"第 " + ((v.round ?? 0) + 1) + " / 10 夜"}
        meter={100 - (last - first)}
      />
      {recent && (
        <div class="se-split">
          <b>上次我选 {recent[seat]}</b>
          <b>TA 选 {recent[1 - seat]}</b>
        </div>
      )}
      <div class="se-radio">
        <div>
          <button
            disabled={off || locked || n <= first}
            onClick={() => set(n - step)}
          >
            −{step}
          </button>
          <output>{d.mine ?? n}</output>
          <button
            disabled={off || locked || n >= last}
            onClick={() => set(n + step)}
          >
            ＋{step}
          </button>
        </div>
        <input
          type="range"
          min={first}
          max={last}
          step={step}
          aria-label="选择会合数字"
          value={n}
          disabled={off || locked || first === last}
          onInput={(e) => set(Number(e.currentTarget.value))}
        />
        <div>
          <b>{first}</b>
          <span>
            {last === first
              ? "最后一个落点"
              : "可选 " + ((last - first) / step + 1) + " 个数"}
          </span>
          <b>{last}</b>
        </div>
      </div>
      {d.mayGuide && !locked && (
        <>
          <small>仅一次 · 若未相遇，下回要引导 TA 去哪里？</small>
          <div class="se-three">
            {["先保留", "低数区", "高数区"].map((t, i) => (
              <button
                disabled={off}
                aria-pressed={guide === i}
                onClick={() => light(i)}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      {d.guide > 0 && <b>领航灯 · {d.guide === 1 ? "低数区" : "高数区"}</b>}
      <button
        class="se-yes"
        disabled={off || locked}
        onClick={() => act("say", { text: String(n), guide })}
      >
        {locked ? "已密封" : "锁定 " + n}
      </button>
      <small>
        亮牌后只可选两数之间的数，相邻时保留端点。第三夜起轮换偶数和奇数，只有一处可选时不限。
      </small>
    </>
  );
}
export function SocialStories(p: Props & { d: Data }) {
  const { v, d } = p;
  function panel(item: Data) {
    switch (item.kind) {
      case "predict":
        return <Predict {...p} d={item} key={v.round} />;
      case "never":
        return <Never {...p} d={item} key={v.round} />;
      case "compliment":
        return <Compliment {...p} d={item} key={item.n + "-" + item.topic} />;
      case "wordchain":
        return <Chain {...p} d={item} key={item.words.length} />;
      case "story":
        return <Story {...p} d={item} key={item.n} />;
      case "twentyq":
        return <Detective {...p} d={item} key={item.part} />;
      case "madlibs":
        return <Letters {...p} d={item} key={v.round} />;
      case "emojiguess":
        return <Reel {...p} d={item} key={v.round} />;
      case "dateveto":
        return <DateNight {...p} d={item} key={v.round} />;
      case "packing":
        return <Luggage {...p} d={item} key={item.moves} />;
      case "meld":
        return <Beacons {...p} d={item} key={v.round} />;
    }
  }
  const log = unpack(v).log;
  return (
    <section class="se" data-social={d.kind}>
      {panel(d)}
      {!!log.length && d.kind !== "story" && (
        <div class="se-log">
          <p>{log[0]}</p>
          {log.length > 1 && (
            <details>
              <summary>查看前 {log.length - 1} 条</summary>
              {log.slice(1).map((t) => (
                <p>{t}</p>
              ))}
            </details>
          )}
        </div>
      )}
    </section>
  );
}
