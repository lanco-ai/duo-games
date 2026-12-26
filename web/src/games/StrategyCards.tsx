import { useState } from "preact/hooks";
import type { MiniView } from "../../../shared/mini/kit";
import type { Game, Grid } from "./StrategyTables";

type Table = Game & { grids: Grid[] };
type Lamp = { available?: boolean; index?: number; ghost?: boolean };
type Tally = {
  mine: (number | null)[];
  theirs: (number | null)[];
  available: number[];
  labels: string[];
};
type Chest = { dice: number[]; chosen: number[]; need: number; fits: number[] };
const suit = ["♠", "♥", "♣", "♦"];
const dim = (v: string) => (v.includes("♥") || v.includes("♦") ? " red" : "");
function PlayingCard({ text }: { text: string }) {
  return (
    <span class={"st-playing" + dim(text)}>
      {suit.includes(text[0]) ? (
        <>
          <b>{text.slice(1)}</b>
          <em>{text[0]}</em>
        </>
      ) : (
        text
      )}
    </span>
  );
}
function Deck({ cards }: { cards: Grid }) {
  return (
    <div class="st-deck">
      {cards.cells.map((c, i) => (
        <span key={i} class={"st-card" + (c.t === "🎴" ? " back" : "")}>
          <PlayingCard text={c.t === "🎴" ? "✦" : c.t || ""} />
        </span>
      ))}
    </div>
  );
}
function TwentyOne({ v, grids, act, off }: Table) {
  const choices = v.blocks.find((b) => b.b === "buttons");
  const values = (v as MiniView & { drawValues: number[] }).drawValues;
  if (!choices || grids.length !== 2) return null;
  return (
    <>
      <div class="st-felt">
        <header>
          {grids[0].title}
          <small>第 {(v.round ?? 0) + 1} / 5 局</small>
        </header>
        <Deck cards={grids[0]} />
        <header>{grids[1].title}</header>
        <Deck cards={grids[1]} />
      </div>
      {values.length > 0 && (
        <>
          <p>再抽一张的总点数 · 10 包括 J、Q、K</p>
          <div class="st-values">
            {values.map((n, i) => (
              <b class={n > 21 ? "bust" : n === 21 ? "great" : ""}>
                <small>{!i ? "A" : i + 1}</small>
                {n > 21 ? "爆" : n}
              </b>
            ))}
          </div>
        </>
      )}
      <div class="st-controls">
        {choices.items.map((b) => (
          <button
            class="st-confirm"
            disabled={off || !b.on}
            onClick={() => act(b.cmd)}
          >
            {b.t}
          </button>
        ))}
      </div>
    </>
  );
}

function Ghost({ v, grids, act, off, seat }: Table) {
  const lamp = (v as MiniView & { lamp: Lamp }).lamp;
  const [at, set] = useState(-1);
  const draw = (i: number) => {
    if (!grids[0].cells[i]?.on || off) return;
    if (at !== i) return set(i);
    set(-1);
    void act("draw", { i });
  };
  return (
    <>
      <div class="st-felt">
        <header>
          TA 的手牌 <small>{grids[0].cells.length} 张</small>
        </header>
        <div class="st-deck">
          {grids[0].cells.map((c, i) => (
            <button
              aria-label={"第 " + (i + 1) + " 张暗牌"}
              aria-pressed={i === at}
              disabled={off || !c.on}
              class={"st-card back" + (lamp.index === i ? " lit" : "")}
              onClick={() => draw(i)}
            >
              {lamp.index === i ? (lamp.ghost ? "👻" : "✓") : i + 1}
            </button>
          ))}
        </div>
        <header>你的手牌</header>
        <Deck cards={grids[1]} />
      </div>
      {v.turn === seat && (
        <div class="st-controls">
          {lamp.available && (
            <button
              disabled={at < 0 || off}
              onClick={() => act("lamp", { i: at })}
            >
              探灯 ×1
            </button>
          )}
          <button
            class="st-confirm"
            disabled={at < 0 || off}
            onClick={() => draw(at)}
          >
            {at < 0 ? "点一张暗牌" : "抽第 " + (at + 1) + " 张"}
          </button>
        </div>
      )}
      <p>
        {lamp.available
          ? "探灯每局一次。选一张先照一照，换牌或继续抽。"
          : lamp.index !== undefined
            ? "第 " +
              (lamp.index + 1) +
              " 张" +
              (lamp.ghost ? "是鬼牌，可以换一张！" : "安全，可以放心抽。")
            : "同款动物自动配对。最后拿着鬼牌的人输。"}
      </p>
    </>
  );
}
function Fish({ v, grids, act, off }: Table) {
  const pair = v.blocks.find((b) => b.b === "pair"),
    ask = v.blocks.find((b) => b.b === "choices");
  const cards = grids[0].cells.map((c) => c.t!);
  return (
    <>
      <div class="st-ribbon">
        {pair?.left}　·　{pair?.right}
      </div>
      <div class="st-fish">
        {[...new Set(cards)].map((t) => {
          const n = cards.filter((f) => f === t).length;
          const choice = ask?.items.find((c) => c.t === t);
          return (
            <button
              class="st-card"
              disabled={off || !choice}
              onClick={() => choice && act("ask", { v: choice.v })}
              aria-label={"要" + t + "，还缺 " + (4 - n) + " 张"}
            >
              <b>{t}</b>
              <i>{"●".repeat(n) + "○".repeat(4 - n)}</i>
              <span>缺 {4 - n} 张</span>
            </button>
          );
        })}
      </div>
      <p>点水果开口要牌。拿到它就继续问，集齐四张装满一篮。</p>
    </>
  );
}
const dotLayouts = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
function Die({ n }: { n: number }) {
  return (
    <span
      aria-label={n + " 点"}
      class={"st-die" + (n === 1 || n === 4 ? " red" : "")}
    >
      {dotLayouts[n - 1]?.map((i) => (
        <i style={{ gridArea: Math.floor(i / 3) + 1 + "/" + ((i % 3) + 1) }} />
      ))}
    </span>
  );
}
const categories = [
  "五颗相加",
  "至少三颗相同，五颗相加",
  "至少四颗相同，五颗相加",
  "三颗相同再加一对",
  "连续四个点数",
  "连续五个点数",
  "五颗全部相同",
];
function Yacht({ grids, v, seat, off, act }: Table) {
  const sheet = (v as MiniView & { tally: Tally }).tally;
  const rolls = v.blocks.find((b) => b.b === "buttons")?.items[0];
  const [chosen, set] = useState(-1);
  const dice = grids[0].cells;
  const held = dice.filter((c) => c.hl).length;
  const score = (n: number) => {
    if (n !== chosen) return set(n);
    set(-1);
    void act("score", { v: n });
  };
  return (
    <>
      <div class="st-felt">
        <div class="st-roll">
          {dice.map((c, i) => {
            const n = "⚀⚁⚂⚃⚄⚅".indexOf(c.t!) + 1;
            return (
              <button
                class="st-card"
                aria-label={
                  (c.hl ? "放开" : "保留") +
                  "第 " +
                  (i + 1) +
                  " 颗，" +
                  n +
                  " 点"
                }
                disabled={off || !c.on}
                aria-pressed={!!c.hl}
                onClick={() => act("hold", { i })}
              >
                <Die n={n} />
                <small>{c.hl ? "留" : "摇"}</small>
              </button>
            );
          })}
        </div>
      </div>
      {v.turn === seat && (
        <div class="st-controls">
          <span>留 {held} 颗</span>
          <button
            disabled={off || !rolls?.on || held === 5}
            onClick={() => {
              set(-1);
              void act("roll");
            }}
          >
            {rolls?.t}
          </button>
        </div>
      )}
      <div class="st-scores">
        <div>
          <b>牌型</b>
          <b>你</b>
          <b>TA</b>
          <b>本手</b>
        </div>
        {sheet.labels.map((t, i) => (
          <button
            class="st-score"
            aria-pressed={i === chosen}
            disabled={off || v.turn !== seat || sheet.mine[i] !== null}
            onClick={() => score(i)}
          >
            <span>{t}</span>
            <span>{sheet.mine[i] ?? "—"}</span>
            <span>{sheet.theirs[i] ?? "—"}</span>
            <b>+{sheet.available[i]}</b>
          </button>
        ))}
      </div>
      {v.turn === seat && (
        <div class="st-controls">
          <span>{chosen < 0 ? "点一行看规则" : categories[chosen]}</span>
          <button
            class="st-confirm"
            disabled={chosen < 0 || off}
            onClick={() => score(chosen)}
          >
            {chosen < 0 ? "确认记分" : "记 " + sheet.available[chosen] + " 分"}
          </button>
        </div>
      )}
    </>
  );
}
function Shut({ grids, v, act, off, seat }: Table) {
  const box = (v as MiniView & { chest: Chest }).chest;
  const active = v.turn === seat,
    left = box.need - box.chosen.reduce((a, b) => a + b, 0);
  const pair = v.blocks.find((b) => b.b === "pair");
  return (
    <>
      <div class="st-felt">
        <div class="st-roll">
          {box.dice.map((n) => (
            <Die n={n} />
          ))}
          <b>＝ {box.need}</b>
        </div>
      </div>
      <div class="st-wood">
        {grids[0].cells.map((c, i) => (
          <button
            class={
              "st-card" +
              (box.fits.includes(i+1) ? " fits" : "") +
              (c.dim ? " closed" : "")
            }
            onClick={() => act("tile", { i })}
            aria-pressed={!!c.hl}
            aria-label={"第 " + (i + 1) + " 块" + (c.dim ? "已关" : "")}
            disabled={!c.on || off}
          >
            {c.t || "✓"}
          </button>
        ))}
      </div>
      {active && (
        <div class="st-controls">
          <span>
            {left === 0
              ? "正好！"
              : !box.fits.length
                ? "这组凑不齐，点已选牌退回"
                : "还差 " + left + " · 绿点能凑齐"}
          </span>
          <button
            class="st-confirm"
            disabled={off || left !== 0}
            onClick={() => act("shut")}
          >
            关上木牌
          </button>
        </div>
      )}
      <p>
        TA 还开着　{pair?.left}　·　{pair?.right}
      </p>
    </>
  );
}
function Follow({ grids, v, id, act, off }: Table) {
  const sevens = id === "m-sevens";
  const hand = grids.at(-1)!;
  const pair = v.blocks.find((b) => b.b === "pair");
  const suitChoice = v.blocks.find((b) => b.b === "choices");
  const actions = v.blocks.find((b) => b.b === "buttons");
  const [sort, change] = useState(false);
  const [at, set] = useState(-1);
  const chosen = hand.cells[at]?.on ? hand.cells[at].t : "";
  const play = (i: number) => {
    if (i !== at) return set(i);
    set(-1);
    void act("play", { i });
  };
  const cards = hand.cells
    .map((c, i) => ({ c, i }))
    .sort((a, b) =>
      sort
        ? Number(!!b.c.on) - Number(!!a.c.on)
        : suit.indexOf(a.c.t![0]) - suit.indexOf(b.c.t![0]),
    );
  const valid = cards.filter(({ c }) => c.on);
  return (
    <>
      {sevens ? (
        <div class="st-tracks">
          {grids[0].cells.map((c, i) => {
            const title =
              suit[Math.floor(i / 9)] + (!(i % 9) ? "A" : String((i % 9) + 1));
            const index = hand.cells.findIndex((x) => x.t === title && x.on);
            return (
              <button
                class={
                  "st-track" +
                  dim(title) +
                  (c.t ? " placed" : "") +
                  (index >= 0 ? " open" : "")
                }
                disabled={off || index < 0}
                aria-label={title + (c.t ? " 已出" : "")}
                aria-pressed={title === chosen}
                onClick={() => play(index)}
              >
                {i % 9 === 4 || c.t || index >= 0 ? title : "·"}
              </button>
            );
          })}
        </div>
      ) : (
        <div class="st-felt st-controls">
          <span class="st-card">
            <PlayingCard text={pair?.left || ""} />
          </span>
          <div>
            {pair?.title}
            <p>{pair?.right}</p>
          </div>
        </div>
      )}
      {suitChoice && (
        <div class="st-controls">
          {suitChoice.items.map((c) => (
            <button
              class={"st-suit" + dim(c.t)}
              disabled={off}
              onClick={() => act("suit", { v: c.v })}
            >
              {c.t}{" "}
              <small>
                手上 {cards.filter((x) => x.c.t![0] === c.t).length}
              </small>
            </button>
          ))}
        </div>
      )}
      <div class="st-controls">
        <span>
          你有 {cards.length} 张
          {valid.length ? " · 能出 " + valid.length + " 张" : ""}
        </span>
        <button aria-pressed={sort} onClick={() => change(!sort)}>
          {sort ? "按花色排" : "可出优先"}
        </button>
      </div>
      <div class="st-deck">
        {cards.map(({ c, i }) => (
          <button
            class="st-card"
            key={i}
            aria-label={"出 " + c.t}
            disabled={!c.on || off}
            onClick={() => play(i)}
            aria-pressed={i === at}
          >
            <PlayingCard text={c.t!} />
          </button>
        ))}
      </div>
      {valid.length > 0 ? (
        <div class="st-controls">
          <span>
            {sevens
              ? "从 5 向两边接"
              : chosen?.slice(1) === "8"
                ? "百搭牌 · 可换花色"
                : "同花色或同点数"}
          </span>
          <button
            class="st-confirm"
            disabled={!chosen || off}
            onClick={() => play(at)}
          >
            {chosen ? "打出 " + chosen : "先选牌"}
          </button>
        </div>
      ) : (
        actions?.items
          .filter((x) => x.on)
          .map((x) => (
            <button
              class="st-confirm"
              disabled={off}
              onClick={() => act(x.cmd)}
            >
              {x.t}
            </button>
          ))
      )}
    </>
  );
}
export function StrategyCards(p: Table) {
  const Component =
    (
      {
        "m-blackjack": TwentyOne,
        "m-oldmaid": Ghost,
        "m-yacht": Yacht,
        "m-shutbox": Shut,
        "m-gofish": Fish,
      } as Record<string, typeof TwentyOne>
    )[p.id] || Follow;
  return <Component {...p} />;
}
