import hallstatt from "./album/hallstatt.webp";
import fuji from "./album/mount-fuji.webp";
import venice from "./album/venice-canal.webp";
import wall from "./album/great-wall-of-china.webp";
import alps from "./album/lago-di-braies.webp";
import santorini from "./album/santorini.webp";
import { useEffect, useState } from "preact/hooks";
import type { Props } from "./SocialTables";
import type { ChatTable } from "../../../shared/mini/games/chat";
import type { TripTable } from "../../../shared/mini/games/coop2";
import { bare } from "../../../shared/mini/kit";
import {
  Backdrop,
  Token,
  Postcard,
  Castle,
  Theatre,
  Evidence,
  Bouquet,
  roseColors,
  TrainMap,
  CoralSea,
} from "./StoryArt";
import "./social-stories.css";
import "./social-atlas.css";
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
function Caption({ name, n, max }: { name: string; n: number; max: number }) {
  return (
    <div class="sa-head">
      <b>{name}</b>
      <span>
        {Array.from({ length: max }, (_, i) => (
          <i data-step={n > i ? "done" : n === i ? "here" : ""} />
        ))}
      </span>
      <b>
        {Math.min(n + 1, max)} / {max}
      </b>
    </div>
  );
}
function Options({
  labels,
  selected,
  choose,
  disabled = false,
}: {
  labels: string[];
  selected: number;
  choose: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <div class="sa-options">
      {labels.map((t, i) => (
        <button
          disabled={disabled}
          aria-pressed={i === selected}
          onClick={() => choose(i)}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
function Predict({ v, d, seat, off, act }: Card<"predict">) {
  const [star, bet] = useState(false),
    [me, self] = useState(-1),
    [them, guess] = useState(-1),
    [reading, set] = useState(-1);
  const n = v.round ?? 0,
    locked = d.mine !== null;
  return (
    <>
      <Caption name={d.chapter} n={n} max={8} />
      <div class="se-split">
        {d.options.map((opt, i) => (
          <div class="se-oracle">
            <div class="sa-sky">
              <Postcard sky={(n >= 3 ? 2 : 0) + i} />
              <b>{opt}</b>
            </div>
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
        class="sa-comet"
        disabled={off || locked || !d.available}
        aria-pressed={locked ? d.allIn : star}
        onClick={() => bet(!star)}
      >
        <svg width="35" height="32" viewBox="0 0 36 32" aria-hidden="true">
          <path d="M2 4L24 17L14 30Z" fill="#ffae7b" />
          <path
            d="M26 11L29 17L35 19L30 23L30 30L23 27L17 30L18 23L13 17L21 17Z"
            fill="#ffe084"
            stroke="#6d4150"
          />
        </svg>
        {d.available ? "押一次流星 · 猜中我 +1，错了 TA +1" : "流星已划过"}
      </button>
      <button
        class="se-yes"
        disabled={
          off || locked || me < 0 || them < 0 || (n >= 3 && reading < 0)
        }
        onClick={() =>
          act("pick", { v: me * 2 + them, read: reading === 1, allIn: star })
        }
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
const memories = [hallstatt, fuji, venice, wall, alps, santorini];
function Never({ d, v, act, off }: Card<"never">) {
  const [route, pick] = useState(0),
    [keep, toggle] = useState(false),
    n = v.round ?? 0;
  const { text } = unpack(v);
  return (
    <>
      <Caption name={d.fork + " · 同行 " + d.matches} n={n} max={10} />
      <div class="sa-photo">
        <div>
          <img alt="" src={memories[n % 6]} />
          <b>
            {
              [
                "哈尔施塔特",
                "富士山",
                "威尼斯",
                "长城",
                "布莱埃斯湖",
                "圣托里尼",
              ][n % 6]
            }
          </b>
        </div>
        <strong>{text}</strong>
      </div>
      {n < 9 && (
        <>
          <small>选下张照片的主题 · 两人选中同一站才改道</small>
          <Options
            labels={["随缘", "日常", "彼此", "远行"]}
            selected={d.mine === null ? route : d.route}
            choose={pick}
            disabled={off || d.mine !== null}
          />
        </>
      )}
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
            onClick={() => act("say", { v: i, keep, route })}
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
        {d.album.map((line, i) => (
          <p class="sa-snap">
            <img src={memories[d.photos[i] % 6]} alt="" />
            {line}
          </p>
        ))}
      </details>
    </>
  );
}
function Compliment({ d, v, act, off }: Card<"compliment">) {
  const [flower, bloom] = useState<number | null>(null),
    [line, set] = useState(""),
    [gift, pick] = useState(0);
  const { text, box } = unpack(v);
  const rates = v.blocks.find((b) => b.b === "choices");
  const valid =
    line.includes(d.topic) && line.includes(d.stamp) && [...line].length <= 40;
  return (
    <>
      <Caption
        name={
          ["花苞", "初绽", "盛放"][Math.floor(d.n / 2)] + " · 同色 " + d.links
        }
        n={d.n}
        max={6}
      />
      <div class="sa-planter">
        <Bouquet colors={d.colors} current={flower ?? -1} petals={d.petals} />
      </div>
      {(box || (rates && d.hasFlower)) && (
        <>
          <small>
            {box ? "可藏一朵花进信里" : "猜 TA 藏了哪种花"} · 同色多赠一颗心
          </small>
          <div class="sa-flowers">
            {roseColors.map((c, i) => (
              <button
                aria-pressed={flower === i}
                onClick={() => bloom(flower === i ? null : i)}
              >
                <i style={{ background: c }} />
                {["珊瑚", "金黄", "紫藤"][i]}
              </button>
            ))}
          </div>
        </>
      )}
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
            onClick={() => act("say", { text: line, gift, color: flower })}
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
              <button
                disabled={off}
                onClick={() => act("rate", { v, color: flower })}
              >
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
  const [supply, send] = useState(""),
    [line, set] = useState(""),
    [track, pick] = useState(0),
    [give, sure] = useState(false);
  const { buttons, box } = unpack(v),
    n = d.words.length;
  const tracks = d.letter ? [...d.next, d.letter] : d.next;
  const clean = bare(line),
    valid =
      /^[一-鿿]{2,6}$/.test(clean) &&
      clean.startsWith(tracks[track]) &&
      !d.words.includes(clean) &&
      clean.length >= d.minimum;
  return (
    <>
      <Caption
        name={
          ["青山线", "落日线", "星夜线"][Math.min(2, Math.floor((n - 1) / 10))]
        }
        n={(n - 1) % 10}
        max={10}
      />
      <div class="sa-route">
        <TrainMap stop={n} />
        <div class="se-cars">
          {d.words.slice(-4).map((t) => (
            <b>{t}</b>
          ))}
        </div>
      </div>
      {d.canSend && (
        <>
          <b>给 TA 送个可选的开头字 · 每条线一次</b>
          <div class="se-question">
            <Input
              hint="填一个汉字，比如「春」"
              value={supply}
              set={send}
              limit={1}
            />
            <button
              disabled={off || !/^[一-鿿]$/.test(supply.trim())}
              onClick={() => act("supply", { letter: supply })}
            >
              送字
            </button>
          </div>
        </>
      )}
      {d.letter && (
        <b>
          {box ? "TA 给你送来" : "已送出"}「{d.letter}」
        </b>
      )}
      {box && (
        <>
          <div class="se-tools">
            {tracks.map(
              (t, i) =>
                (i === 0 ||
                  (i === 1 && d.reverse) ||
                  (i >= 2 && i < 5 && d.transfer) ||
                  i === 5) && (
                  <button
                    aria-pressed={track === i}
                    onClick={() => {
                      pick(i);
                      set(t);
                    }}
                  >
                    {i === 0 ? "尾" : i === 1 ? "首" : i === 5 ? "赠" : "换"} ·{" "}
                    {t}
                  </button>
                ),
            )}
          </div>
          <Input
            hint={tracks[track] + " 开头，至少 " + d.minimum + " 个字"}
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
                supply: track === 5,
                ...(track >= 2 && track < 5 ? { transfer: track - 2 } : {}),
              })
            }
          >
            {line && !valid
              ? d.words.includes(clean)
                ? "这个词已经用过"
                : "请用「" +
                  tracks[track] +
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
  const [cue, setCue] = useState(0),
    [line, set] = useState(""),
    [motif, pick] = useState(0);
  const { log, box } = unpack(v);
  const chosen = line.includes(d.keys[motif])
    ? motif
    : d.keys.findIndex((t) => line.includes(t));
  const cues = ["自由", "问句", "感叹", "对白"];
  const valid =
    [/.+/u, /[？?]/u, /[！!]/u, /[“「"].+[”」"]/u][d.cue].test(line) &&
    chosen >= 0 &&
    line.includes(d.echo) &&
    [...line].length <= 40;
  return (
    <>
      <Caption
        name={
          ["起笔", "遇见", "线索", "冲突", "意外", "转折", "回响", "终章"][d.n]
        }
        n={d.n}
        max={8}
      />
      <div class="sa-tale">
        <div>
          <Castle page={d.n} />
        </div>
        <section>
          <small>
            {log.length
              ? "上页 · " + cues[d.cues.at(-1) ?? 0]
              : "故事从这里开始"}
          </small>
          <p>{log.at(-1) ?? "写下第一句，藏好一件结尾时会再次出现的东西。"}</p>
        </section>
      </div>
      {d.cue !== 0 && (
        <b>
          本页写{cues[d.cue]} ·{" "}
          {["", "加问号", "加感叹号", "用引号包住对白"][d.cue]}
        </b>
      )}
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
          {d.n < 7 && (
            <>
              <small>给 TA 的下一页定个语气</small>
              <Options selected={cue} choose={setCue} labels={cues} />
            </>
          )}
          <button
            class="se-yes"
            disabled={off || !valid}
            onClick={() => act("write", { text: line, motif: chosen, cue })}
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
              {i + 1} · {cues[d.cues[i]]} · {t}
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
  "🦌🏹🦅🪶🦜🪞🥛📅🌙🚪🤫👑",
];

function Detective({ d, v, act, off, seat }: Card<"twentyq">) {
  const { grid, text, box, buttons } = unpack(v);
  const [sector, zone] = useState(-1),
    [mode, setMode] = useState(0),
    [marks, note] = useState<number[]>([]),
    [scan, choose] = useState<number[]>([]),
    [pick, set] = useState(-1),
    [q, type] = useState("");
  useEffect(() => {
    setMode(0);
    zone(-1);
    choose([]);
    set(-1);
    type("");
  }, [d.asked, d.wrong, v.turn]);
  const me = d.part === seat,
    secret = grid.cmd === "secret",
    can = grid.cells.some((c) => c.on);
  const redSide = (i: number) =>
    sector === 0
      ? i % 4 < 2
      : sector === 1
        ? i < grid.cells.length / 2
        : (i + Math.floor(i / 4)) % 2 === 0;
  const toggle = (arr: number[], n: number) =>
    arr.includes(n) ? arr.filter((x) => x !== n) : [...arr, n];
  return (
    <>
      <div class="sa-dossier">
        <span>
          <svg viewBox="0 0 42 39" aria-hidden="true">
            <circle
              cx="16"
              cy="15"
              r="12"
              fill="#ffedbd"
              stroke="#e89955"
              stroke-width="3"
            />
            <path
              d="M25 24L36 34"
              stroke="#ffcc79"
              stroke-width="7"
              stroke-linecap="round"
            />
            <path fill="#755457" d="M9 15Q16 5 23 15Q16 25 9 15" />
            <circle cx="16" cy="15" r="2.5" fill="#fff" />
          </svg>
          {d.part ? "月夜" : "黄昏"}档案
        </span>
        <b>问 {d.asked}/10</b>
        <b>失误 {d.wrong}/3</b>
      </div>
      {text && <strong>{text}</strong>}
      {can && me && (
        <div class="se-three">
          {["猜答案", "做笔记", "排查 ×" + d.scans].map((t, i) => (
            <button
              disabled={
                i === 2 &&
                (!d.scans || !box || grid.cells.filter((c) => c.on).length <= 3)
              }
              aria-pressed={mode === i}
              onClick={() => {
                zone(-1);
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
      {box && d.sector < 0 && grid.cells.filter((c) => c.on).length > 1 && (
        <div class="sa-cut">
          <Options
            labels={[
              "不切分",
              "左右区",
              "上下区",
              ...(d.part ? ["交错区"] : []),
            ]}
            selected={sector + 1}
            choose={(i) => {
              zone(i - 1);
              setMode(0);
              set(-1);
              choose([]);
            }}
          />
        </div>
      )}
      <div
        class="se-shelf"
        data-active={!!box || !!text}
        data-split={sector}
        data-rows={grid.cells.length / 4}
      >
        <Evidence
          count={grid.cells.length}
          sector={sector}
          red={redSide}
          chain={scan}
          dim={grid.cells.flatMap((c, i) => (c.dim ? [i] : []))}
        />

        {grid.cells.map((c, i) => (
          <button
            style={{
              "--tilt": [-6, 4, -2, 6, 5, -3, 7, -4][i % 8] + "deg",
              "--drift": [3, -4, 3, -3, -3, 4, -2, 2][i % 8] + "px",
            }}
            disabled={!c.on || off || sector >= 0}
            data-side={
              sector < 0
                ? i % 4 < 2
                  ? "red"
                  : "blue"
                : redSide(i)
                  ? "red"
                  : "blue"
            }
            data-zone={sector < 0 ? "" : redSide(i) ? "red" : "blue"}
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
            <i>{String(i + 1).padStart(2, "0")}</i>
            <Token name={c.t!} />
            {c.t?.split(" ")[1]}
          </button>
        ))}
      </div>
      {can &&
        (sector >= 0 ? (
          <button
            class="se-yes"
            disabled={
              off ||
              !["red", "blue"].every((side) =>
                grid.cells.some(
                  (c, i) => c.on && redSide(i) === (side === "red"),
                ),
              )
            }
            onClick={() => act("sector", { v: sector })}
          >
            锁定分区 · 问一次
          </button>
        ) : mode === 1 ? (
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
  const [scene, stage] = useState(0),
    [ending, seal] = useState(0),
    [one, set] = useState(""),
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
      <Caption name="夜间邮局" n={d.done} max={4} />
      <div class="sa-type">
        <div class="sa-note">
          <b>
            {
              ["私人信件", "末班车上", "月球之夜", "十年之后"][
                d.filled || !box ? d.scene : scene
              ]
            }
          </b>
          {[0, 1, 2].map((i) => (
            <span data-here={d.filled === i}>
              <i>{i + 1}</i>
              {i < d.filled
                ? "已封存"
                : i === d.filled
                  ? (box?.hint ??
                    (d.pending.length ? "请挑一个词" : "等 TA 填词"))
                  : i < d.done
                    ? "双选"
                    : "单词"}
            </span>
          ))}
        </div>
        <div class="sa-roller" />
        <div class="sa-keys">
          {Array.from({ length: 24 }, () => (
            <i />
          ))}
        </div>
      </div>
      {!d.filled && box && (
        <>
          <small>发件人选开场，写完三个词才揭晓全文</small>
          <Options
            selected={scene}
            choose={stage}
            labels={["原文", "末班车", "月球", "十年后"]}
          />
        </>
      )}
      {d.filled === 2 && (d.pending.length > 0 || (box && !both)) && (
        <>
          <small>最后一位落笔人，给结尾盖章</small>
          <Options
            selected={ending}
            choose={seal}
            labels={["原文", "藏票", "流星", "大笑"]}
          />
        </>
      )}
      {d.pending.length > 0 ? (
        <div class="se-split">
          {d.pending.map((t, i) => (
            <button
              class="se-letter"
              disabled={off}
              onClick={() => act("pick", { v: i, ending })}
            >
              {t}
            </button>
          ))}
        </div>
      ) : box ? (
        <>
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
              act("fill", {
                scene,
                ending,
                text: one,
                ...(both ? { alt: two } : {}),
              })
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
  const [placed, place] = useState<number[]>([]),
    [line, set] = useState(""),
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
      <Caption name={d.request ? "补拍中" : "双人片场"} n={d.n} max={6} />
      <div class="sa-cinema">
        <div class="sa-proscenium">
          <Theatre
            playing={!!text || count > 0}
            show={d.n + 1}
            tries={3 - d.tries}
          />
          <div class="sa-screen">
            {draw ? (
              <>
                {Array.from({ length: d.limit }, (_, i) => (
                  <button
                    disabled={!segment(value)[i]}
                    aria-label={"移除第 " + (i + 1) + " 帧"}
                    onClick={() =>
                      set(
                        segment(value)
                          .filter((_, j) => j !== i)
                          .join(""),
                      )
                    }
                  >
                    {segment(value)[i] ?? <small>{i + 1}</small>}
                  </button>
                ))}
              </>
            ) : (
              <strong>{text || "等待开拍"}</strong>
            )}
          </div>
        </div>
        {d.extra && <strong>补拍　{d.extra}</strong>}
        {d.request && draw && <small>原镜头　{text}</small>}
        <small>
          {draw ? "点镜头删除 · 拍好后发送" : d.hint || "猜一猜镜头里的故事"}
        </small>
      </div>
      {d.tiles.length > 0 && box && !draw && (
        <div class="sa-tiles">
          {d.tiles.map((t, i) => (
            <button
              disabled={placed.includes(i)}
              onClick={() => {
                set(line + t);
                place([...placed, i]);
              }}
            >
              {t}
            </button>
          ))}
          <button
            onClick={() => {
              set("");
              place([]);
            }}
          >
            清空
          </button>
        </div>
      )}
      {d.maySpell && (
        <button disabled={off} onClick={() => act("spell")}>
          打开拼字板 · 整局一次
        </button>
      )}
      {box && (
        <>
          {draw && (
            <>
              <div class="se-tools">
                {["动作", "故事", "动物", "数字", "道具"].map((t, i) => (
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
            <Input
              hint={box.hint}
              value={line}
              set={(s) => {
                set(s);
                place([]);
              }}
              limit={box.max}
            />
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
import "./suitcase42.css";
function DateNight({ v, act, off, d }: Card<"dateveto">) {
  const { grid } = unpack(v);
  const [cut, set] = useState(-1),
    [pin, keep] = useState(-1),
    [revive, recall] = useState(-1),
    [second, visit] = useState(-1),
    [reroute,changeTicket]=useState(false),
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
            !reroute && d.available ? "保留一项" : "",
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
      {d.surprise&&<button class="route-ticket" disabled={off} aria-pressed={reroute} onClick={()=>{changeTicket(!reroute);keep(-1);choose(0)}}><b>改签一次</b> {d.surprise.split(" ")[1]} · {reroute?"再点取消":"替换一站"}</button>}
      <div class="se-dates" data-journey={d.live>5?"day":d.live>2?"eve":"night"}>
        <svg
          class="date-park"
          viewBox="0 0 320 328"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs><pattern id="dateSea" patternUnits="userSpaceOnUse" width="32" height="28">
            <rect width="32" height="28" fill="#237e94"/>
            <path d="M3 7Q7 10 11 7T19 7M17 19Q20 22 26 19" fill="none" stroke="#74c8cf" stroke-width="1.6"/>
          </pattern></defs>
          <rect width="320" height="328" fill="url(#dateSea)"/>
          <path d="M50 49H270V278H50Z" stroke="#5c3e32" stroke-width="22" fill="none"/>
          <path d="M50 49H270V278H50Z" stroke="#ecaf6a" stroke-width="18" stroke-dasharray="7 2" fill="none"/>
          <ellipse cx="156" cy="178" rx="51" ry="22" fill="#2c6054" stroke="#f4d281" stroke-width="6"/>
          <path d="M104 178Q155 113 206 178Z" fill="#529553"/>
          <path d="M141 173L148 115H167L174 173Z" fill="#ffe9ca" stroke="#624333" stroke-width="3"/>
          <path d="M146 132H169L171 146H144Z" fill="#eb4c36"/>
          <rect x="146" y="104" width="23" height="17" fill="#ffcf57" stroke="#673a2a" stroke-width="3"/>
          <path d="M136 104L157 90L177 104ZM153 173V158H163V173Z" fill="#bf372b"/>
          <path d="M145 109L93 85V129L145 118ZM170 109L225 85V129L170 118Z" fill="#ffdf804d"/>
          {[0,1].map(j=><g transform={j?"translate(217 213) scale(-1 1)":"translate(93 220)"}>
            <path d="M-18 0L-10 8H10L18 0Z" fill="#d85438" stroke="#fff1dd" stroke-width="2"/>
            <path d="M0 -26L15 -3H0ZM-3 -18V-3H-13Z" fill="#ffffdf"/>
          </g>)}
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
              reroute,
              ...(pin >= 0 ? { pin } : {}),
              ...(revive >= 0 ? { revive } : {}),
              ...(second >= 0 ? { pair: second } : {}),
            })
          }
        >
          {reroute?cut<0?"点地图选被替换的一站":name(cut)+" 改签为 "+d.surprise.split(" ")[1]:cut < 0 ? "选一个想划掉的地方" : "划掉" + name(cut)}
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
  const [giving, give]=useState(false),
    [swap, exchange] = useState(false),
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
          aria-pressed={!swap&&!giving}
          onClick={() => {
            give(false);exchange(false);
            drop(-1);
            pick(-1);
          }}
        >
          装入 / 取出
        </button>
        <button
          aria-pressed={swap}
          disabled={!d.weight}
          onClick={() => {give(false);exchange(true)}}
        >
          一换一
        </button>
        <button disabled={off||!d.pass||!d.owners.includes(seat)} class="pass-pack" aria-pressed={giving} onClick={()=>{exchange(false);give(!giving)}}>{giving?"点我装的行李":d.pass?"交给 TA ×1":"已交接"}</button>
      </div>
      <div class="packed-bag" aria-label="箱内行李" data-open={d.weight>0}>
        <svg class="bag-handle" viewBox="0 0 300 22" aria-hidden="true">
          <path d="M113 22V10Q113 5 120 5H180Q187 5 187 10V22" fill="none" stroke="#603224" stroke-width="9"/>
          <path d="M113 18V10Q113 5 120 5H180Q187 5 187 10V18" fill="none" stroke="#c87c48" stroke-width="4"/>
          {[29,105,179,255].map(x=><rect x={x} y="12" width="16" height="12" rx="3" fill="#f2b549" stroke="#7e492a" stroke-width="2"/>)}
        </svg>
        <div class="case-tag"><b>登机箱</b>{d.pairs.map(([a,b],j)=><span data-ready={d.owners[a]>=0&&d.owners[b]>=0&&d.owners[a]!==d.owners[b]}>{["A","B","C"][j]} · {[a,b].filter(i=>d.owners[i]>=0).length}/2</span>)}</div>
        <div class="bag-meter">
          {Array.from({ length: d.capacity }, (_, i) => (
            <i data-full={i < d.weight} />
          ))}
        </div>
        <div class="twin-cases">
        {[seat,1-seat].map(person=><div class="bag-pockets" data-owner={person===seat?"mine":"theirs"}>
          <strong>{person===seat?"我的":"TA 的"} · {d.owners.filter(o=>o===person).length} 件</strong>
          {!d.owners.includes(person) && <span>{person===seat?"点物品装入":"等待装箱"}</span>}
          {d.items.map(
            ([t], i) =>
              d.owners[i] === person && (
                <button
                  key={i}
                  aria-label={(giving?"转交":swap?"换出":"取出") + t.split(" ")[1]}
                  disabled={off || (giving?d.owners[i]!==seat:!swap && !grid.cells[i].on)}
                  onClick={() =>
                    giving ? (give(false),act("pass",{i,revision})):swap ? drop(i) : act("toggle", { i, revision })
                  }
                  data-who={d.owners[i] === seat ? "me" : "ta"}
                >
                  <Token name={t} />
                </button>
              ),
          )}
        </div>)}
        </div>
      </div>
      <div class="se-luggage case-grid">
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
              disabled={off || (giving?owner!==seat:!swap && !grid.cells[i].on)}
              aria-pressed={swap ? i === entry || i === out : inside}
              onClick={() =>
                giving ? (give(false),act("pass",{i,revision})):swap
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
      <Caption
        name={d.parity < 0 ? "潜入浅海" : d.parity ? "奇数航线" : "偶数航线"}
        n={v.round ?? 0}
        max={10}
      />
      <div class="sa-reef">
        <CoralSea
          first={first}
          last={last}
          reefs={d.reefs}
          value={d.mine ?? n}
          found={d.pearls}
        />
        <div>
          <span>
            {d.pearls >= 3
              ? "满载 " + d.pearls + " 颗"
              : "已采 " + d.pearls + " / 3"}
          </span>
          {d.reefs.map((x) => (
            <button
              aria-pressed={(d.mine ?? n) === x}
              disabled={off || locked}
              onClick={() => set(x)}
            >
              采珠 {x}
            </button>
          ))}
        </div>
      </div>
      <small>两人选同数即会合。同点只采一颗，攒三颗再会合可满载归航。</small>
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
          value={d.mine ?? n}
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
