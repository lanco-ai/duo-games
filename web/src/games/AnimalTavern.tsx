import { useState } from "preact/hooks";
import {
  tavernAnimals,
  tavernMeasures,
  tavernRounds,
  possiblePours,
  type TavernView,
} from "../../../shared/games/animal-tavern/rules";
import { type GameProps, nickname } from "./common";
import { Icon } from "../ui/icons";
import { useStoryAction, StoryStrip, NextPage } from "./Story";
import { TavernGlass } from "./TavernGlass";
import "./tavern.css";

function Portrait({ id }: { id: number }) {
  return (
    <span
      class="tavern-face"
      role="img"
      aria-label={tavernAnimals[id].name}
      style={{
        backgroundPosition:
          (id % 2) * 100 + "% " + Math.floor(id / 2) * 100 + "%",
      }}
    />
  );
}

export default function AnimalTavern(p: GameProps) {
  const v = p.view.data as TavernView;
  return <Cup key={[v.round, v.step, v.phase].join("-")} v={v} p={p} />;
}
function Cup({ p, v }: { p: GameProps; v: TavernView }) {
  const { act, disabled } = useStoryAction(p, { round: v.round, step: v.step });
  const [pick, setPick] = useState<number | null>(null);
  const [actual, setActual] = useState<number | null>(null);
  const [claim, setClaim] = useState<number | null>(null);
  const me = p.seat,
    other = 1 - me,
    mine = v.turn === me;
  const role = v.roles[me] ?? pick;
  const skill = role !== null ? tavernAnimals[role] : null;
  const last = v.log.at(-1);
  if (v.phase === "role")
    return (
      <section class="story tavern" data-phase="role">
        <div class="story-kicker">开桌前 · 各选一位</div>
        <h2>今晚你是谁？</h2>
        <p class="story-note">每位客人都有一招，六杯里只能用一次</p>
        <div class="tavern-roles" role="group" aria-label="选择角色">
          {tavernAnimals.map((animal, i) => (
            <button
              class="tavern-role"
              key={i}
              aria-pressed={role === i}
              disabled={disabled || v.locked[me]}
              onClick={() => setPick(i)}
            >
              <Portrait id={i} />
              <b>
                {animal.name} · {animal.skill}
              </b>
              <span>{animal.description}</span>
              {role === i && (
                <i>
                  <Icon name="check" size={18} />
                </i>
              )}
            </button>
          ))}
        </div>
        <button
          class="story-primary"
          disabled={disabled || v.locked[me] || role === null}
          onClick={() => void act("role", { index: role })}
        >
          {v.locked[me]
            ? "等 TA 入座"
            : skill
              ? "我选" + skill.name
              : "选一位客人"}
        </button>
        <p class="story-note" role="status">
          {v.locked[other]
            ? "TA 已经入座了"
            : "双方选好后一起亮相，可以选同一位"}
        </p>
      </section>
    );
  const reveal = v.phase === "reveal",
    pouring = v.phase === "pour";
  const spilled = v.level > v.capacity;
  const remaining = v.capacity - v.level;
  const possible = v.claim !== null ? possiblePours(v.claim) : [];
  const certain =
    possible.every((n) => n <= remaining) ||
    possible.every((n) => n > remaining);
  const prediction = pouring && mine ? (actual ?? 0) : 0;
  const extra = prediction - remaining;
  const outcome = last?.challenge
    ? spilled
      ? "叫板成功"
      : "叫板落空"
    : spilled
      ? "接杯溢出"
      : "刚好满杯";
  const line = reveal
    ? v.winner === me
      ? "这杯你赢了"
      : "这杯 TA 赢了"
    : pouring
      ? mine
        ? "轮到你倒"
        : "等 TA 倒好"
      : mine
        ? "TA 报了 " + v.claim + " 格"
        : "你报了 " + v.claim + " 格";
  return (
    <section
      class="story tavern"
      data-phase={v.phase}
      data-turn={mine ? "me" : "partner"}
    >
      <StoryStrip
        label={"第 " + v.round + " / " + tavernRounds + " 杯"}
        rounds={tavernRounds}
        index={v.round}
        results={v.history.map((i) => i === me)}
      >
        {v.scores[me]} 比 {v.scores[other]}
      </StoryStrip>
      <div class="tavern-table">
        {[me, other].map((i) => (
          <div
            class={
              "tavern-guest" +
              ((reveal ? v.winner : v.turn) === i ? " active" : "")
            }
            key={i}
          >
            <Portrait id={v.roles[i]!} />
            <b>{i === me ? "你" : nickname(p, i)}</b>
            <small>{tavernAnimals[v.roles[i]!].name}</small>
          </div>
        ))}
        <TavernGlass level={v.level} extra={prediction} />
        <span class="tavern-level" role="status">
          {v.level} / {v.capacity} 格 ·{" "}
          {spilled
            ? "溢出 " + -remaining + " 格"
            : remaining
              ? "还能倒 " + remaining + " 格"
              : "刚好满杯"}
        </span>
      </div>
      <div class="tavern-instruction story-fade" aria-live="polite">
        <h2>{line}</h2>
        {reveal && last ? (
          <p>
            {outcome} · {last.seat === me ? "你" : "TA"}报 {last.claim}{" "}
            格，实际倒了 {last.actual} 格
          </p>
        ) : pouring ? (
          <p>
            {last
              ? (last.seat === me ? "你" : "TA") +
                "上手报 " +
                last.claim +
                " 格，实倒 " +
                last.actual +
                " 格，安全接杯"
              : mine
                ? "实际倒多少只有你知道，可多报或少报 1 格"
                : "TA 可以多报或少报 1 格，你来判断会不会溢出"}
          </p>
        ) : mine ? (
          <p>
            实倒可能是 {possible.join("、")} 格，
            {certain
              ? possible[0] > remaining
                ? "一定会溢出"
                : "一定接得住"
              : "你敢接吗？"}
          </p>
        ) : (
          <p>实倒 {v.actual} 格，等 TA 决定接杯还是叫板</p>
        )}
      </div>
      {reveal ? (
        <NextPage
          last={v.round === tavernRounds}
          ready={v.ready[me]}
          partnerReady={v.ready[other]}
          disabled={disabled}
          label="下一杯"
          next={() => void act("next")}
        />
      ) : !mine ? (
        <div class="tavern-wait">
          <Icon name="clock" size={19} />
          <span>
            {pouring
              ? "接下正好 8 格的饮料就得分"
              : "接杯溢出你得分，不溢出时 TA 叫板你也得分"}
          </span>
        </div>
      ) : pouring ? (
        <>
          <div class="tavern-controls">
            <div role="group" aria-label="实际倒入">
              <b>实倒</b>
              {tavernMeasures.map((n) => (
                <button
                  key={n}
                  disabled={disabled}
                  aria-pressed={actual === n}
                  onClick={() => {
                    setActual(n);
                    setClaim(n);
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div role="group" aria-label="告诉对方">
              <b>报数</b>
              {tavernMeasures.map((n) => (
                <button
                  key={n}
                  disabled={
                    disabled || actual === null || Math.abs(n - actual) > 1
                  }
                  aria-pressed={claim === n}
                  onClick={() => setClaim(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <p
            class={
              "tavern-preview" + (actual !== null && extra > 0 ? " risk" : "")
            }
          >
            {actual === null
              ? "先选实倒量，再决定告诉 TA 多少"
              : (extra > 0
                  ? "将溢出 " + extra + " 格"
                  : extra === 0
                    ? "正好 8 格，TA 接杯就赢"
                    : "接杯后还剩 " + -extra + " 格") +
                " · " +
                (claim === actual
                  ? "如实报数"
                  : claim! > actual
                    ? "多报 1 格"
                    : "少报 1 格")}
          </p>
          <button
            class="story-primary"
            disabled={disabled || actual === null || claim === null}
            onClick={() => void act("pour", { actual, claim })}
          >
            {actual === null
              ? "选好再递杯"
              : "倒 " + actual + " 格，报 " + claim + " 格"}
          </button>
        </>
      ) : (
        <>
          <div class="tavern-clue">
            {v.clue ? (
              <b role="status">
                {skill?.skill} · {v.clue}
              </b>
            ) : v.spent[me] ? (
              "这局已经用过" + skill?.skill + "了"
            ) : certain ? (
              "这杯可以直接判断，留着技能"
            ) : (
              <button
                class="story-light"
                disabled={disabled}
                onClick={() => void act("skill")}
              >
                <Icon name="eye" size={18} />{" "}
                {possible.length === 2 ? "看实倒量" : "用" + skill?.skill} ·
                整局一次
              </button>
            )}
          </div>
          <div class="tavern-decide">
            <button
              class="story-primary"
              disabled={disabled}
              onClick={() => void act("judge", { challenge: false })}
            >
              接杯<small>刚好满杯我赢</small>
            </button>
            <button
              class="story-light"
              disabled={disabled}
              onClick={() => void act("judge", { challenge: true })}
            >
              叫板<small>超过 8 格我赢</small>
            </button>
          </div>
          <p class="story-note">接杯未满就接着倒，叫板猜错会输掉这杯</p>
        </>
      )}
      {v.log.length > 0 && (
        <details>
          <summary>这杯的倒法 · {v.log.length} 手</summary>
          {v.log.map((h, i) => (
            <article key={i}>
              <b>
                {h.seat === me ? "你" : "TA"}报 {h.claim} 格，实倒 {h.actual} 格
                · {h.challenge ? "叫板" : "接杯"}
              </b>
              <p>
                {h.total - h.actual} ＋ {h.actual} ＝ {h.total} 格 ·{" "}
                {h.winner === null
                  ? "继续"
                  : h.winner === me
                    ? "你得分"
                    : "TA 得分"}
              </p>
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
