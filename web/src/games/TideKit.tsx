// 实时与慢棋共用同一张海图。房间专属的港口、金标和调潮只在传入对应数据时标出。
import type { Profile, Seat } from "../../../shared/protocol";
import {
  CARD_NAMES,
  COLS,
  ROWS,
  TURNS,
  flooded,
  type Card,
  type Piece,
  type Play,
  type TurnRecord,
  type Outcome,
} from "../../../shared/games/tide/rules";
import { Coastline } from "./TideCoast";
import "./TideCoast.css";

export const EFFECT: Record<Card, string> = {
  lamp: "岸上每轮 +1",
  coral: "水下每轮 +1",
  stone: "挡住后方水",
  boat: "移子 ≤ 2 步",
  net: "捕捉相邻敌子",
  wave: "对岸潮位 +1",
};
const OUTCOME: Record<Outcome, string> = {
  ok: "",
  clash: "撞格",
  blocked: "被挡",
  missed: "落空",
  timeout: "超时",
  discard: "弃牌",
};

// 牌面和落子使用同一套轮廓，大块色面保证缩小到棋子时仍然可辨。
export function TideGlyph({ card }: { card: Card }) {
  return (
    <svg
      class="tide-glyph"
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      stroke="#3f5361"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {card === "lamp" ? (
        <>
          <path d="M17 17C6 1 41 1 31 17" />
          <path d="M12 17L21 10H27L36 17L34 20H14Z" fill="#b5614d" />
          <path d="M14 20H34L32 36H16Z" fill="#edc277" />
          <path
            d="M23 34Q17 31 24 22Q24 25 27 28Q30 34 23 34"
            stroke="none"
            fill="#fff9d8"
          />
          <path d="M15 36H33L36 42H12Z" fill="#537188" />
          <path
            d="M4 26L9 27M4 34L9 32M39 26L44 25M39 32L44 34"
            stroke="#c39d53"
          />
        </>
      ) : card === "coral" ? (
        <>
          <path
            d="M21 42L21 33L10 25Q7 23 7 19V12A3 3 0 0 1 13 12V19L21 25V9A3 3 0 0 1 27 9V19L34 14V8A3 3 0 0 1 40 8V15L27 26V32L36 27V24A3 3 0 0 1 42 24V29L27 39V42Z"
            fill="#e77e69"
          />
          <path d="M12 43Q23 36 37 43Z" fill="#89ab9f" />
          <path d="M23 11V20M9 13V17M37 9V12" stroke="#ffd2b0" />
        </>
      ) : card === "stone" ? (
        <>
          <path d="M3 35L9 18L21 13L34 16L44 32L41 38H8Z" fill="#919c9e" />
          <path d="M4 34L17 23L28 25L40 35H8Z" fill="#73848b" stroke="none" />
          <path
            d="M11 19L22 16L32 18L28 24L16 22Z"
            stroke="none"
            fill="#cad4cb"
          />
          <path
            d="M17 17Q19 9 25 11Q23 4 15 9L10 13Z"
            fill="#8cb397"
            stroke="#547762"
          />
          <path d="M9 42H18M22 42H37" stroke="#80a8b8" />
        </>
      ) : card === "net" ? (
        <>
          <path d="M22 29L9 45H3L19 25Z" fill="#c88d55" />
          <path d="M8 16Q11 26 22 35Q44 44 43 13" fill="#96c9c7" />
          <ellipse
            cx="25.5"
            cy="15"
            rx="17.5"
            ry="10"
            transform="rotate(-10 25.5 15)"
            fill="#536f83"
          />
          <path
            d="M19 25L31 36M28 25L39 32M37 21L42 26M20 32L27 25M26 36L38 22M34 36L42 27"
            stroke="#fffbee"
            strokeWidth="1.5"
          />
          <path d="M13 14Q19 7 30 9" stroke="#e9c488" />
        </>
      ) : card === "boat" ? (
        <>
          <path d="M23 33V4L33 7L23 11" fill="#c56950" />
          <path
            d="M19 30H4Q17 21 19 10ZM27 30V13Q39 19 43 30Z"
            fill="#fff6d5"
          />
          <path d="M4 33H44L37 41H11Z" fill="#be7152" />
          <path
            d="M4 42Q9 45 14 42T24 42T34 42T44 42"
            stroke="#6999ab"
            strokeWidth="3"
          />
        </>
      ) : (
        <>
          <path
            d="M3 36C13 36 11 9 28 8Q42 6 45 21Q32 14 31 25Q30 35 44 37Q9 49 3 36Z"
            fill="#72aab8"
          />
          <path
            d="M16 23Q26 2 41 17L33 17Q27 14 26 20Q24 26 16 23Z"
            fill="#fffdf6"
            stroke="none"
          />
          <path d="M9 37Q19 35 22 27M15 40Q24 37 26 32" stroke="#d7e9e8" />
          <circle cx="8" cy="22" r="2" fill="#fff" />
          <circle cx="11" cy="13" r="1" fill="#fff" />
        </>
      )}
    </svg>
  );
}
type Profiles = [Profile | null, Profile | null];
const shade = (p: Profiles, seat: Seat) =>
  p[seat]?.color || (seat === 0 ? "#d86969" : "#5992c6");
export function TideScore({
  me,
  profiles,
  scores,
  picked,
  title,
  turn,
}: {
  me: Seat;
  profiles: Profiles;
  scores: number[];
  picked: boolean[];
  title: string;
  turn: number;
}) {
  const team = (seat: Seat) => (
    <span class="tide-side" style={{ "--team": shade(profiles, seat) }}>
      <i />
      <span>
        {seat === me
          ? "我 · " + (profiles[seat]?.nickname || "本方")
          : profiles[seat]?.nickname || "TA"}
      </span>
      {picked[seat] && <small aria-label="已出牌">✓</small>}
      <b key={scores[seat]}>{scores[seat]}</b>
    </span>
  );
  return (
    <div class="tide-scoreboard">
      {team(me)}
      <div>
        <b>{title}</b>
        <span>
          {Math.min(turn + 1, TURNS)} / {TURNS}
        </span>
      </div>
      {team((1 - me) as Seat)}
    </div>
  );
}

export function TideChart({ tides, turn }: { tides: number[]; turn: number }) {
  const now = Math.min(turn, TURNS - 1),
    x = (i: number) => (i + 0.5) * 24,
    y = (t: number) => 27.5 - t * 5,
    points = tides.map((t, i) => (i ? "L" : "M") + x(i) + " " + y(t)).join(" ");
  return (
    <div class="tide-chart" aria-label={"潮汐表，当前潮位 " + tides[now]}>
      <b>潮位</b>
      <div>
        <svg viewBox="0 0 288 40" aria-hidden="true" preserveAspectRatio="none">
          <path d={points + "V40H12Z"} fill="#dde9e8" />
          <path d={points} fill="none" stroke="#8ba9b4" stroke-width="1.5" />
        </svg>
        {tides.map((t, i) => (
          <span
            class={i === now ? "now" : i < now ? "past" : ""}
            style={{ top: y(t) * 2.5 + "%", left: (x(i) / 288) * 100 + "%" }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

export function TideCards({
  hand,
  selected,
  disabled,
  select,
  live = false,
}: {
  hand: Card[];
  selected: number;
  disabled: boolean;
  select: (index: number) => void;
  live?: boolean;
}) {
  return (
    <div
      class={"tide-hand" + (live ? " ha-hand" : "")}
      role="listbox"
      aria-label="手牌"
    >
      {hand.map((card, i) => (
        <button
          type="button"
          class={"tide-card" + (selected === i ? " selected on" : "")}
          data-hand={card}
          data-sea={live ? i : undefined}
          role="option"
          aria-selected={selected === i}
          aria-label={CARD_NAMES[card] + "，" + EFFECT[card]}
          disabled={disabled}
          onClick={() => select(i === selected ? -1 : i)}
        >
          <TideGlyph card={card} />
          <b>{CARD_NAMES[card]}</b>
          <small>{EFFECT[card]}</small>
        </button>
      ))}
    </div>
  );
}

export function TideReveal({
  last,
  me,
  freight,
}: {
  last: TurnRecord;
  me: Seat;
  freight?: number[];
}) {
  return (
    <div class="tide-reveal" role="status">
      <b>上轮</b>
      {([me, 1 - me] as Seat[]).map((s) => {
        const move = last.plays[s];
        return (
          <div>
            {s === me ? "你" : "TA"}
            {move && (
              <>
                <TideGlyph card={move.card} />
                {CARD_NAMES[move.card]}
                {move.shell
                  ? "盾"
                  : move.trim === 1
                    ? "↑"
                    : move.trim === -1
                      ? "↓"
                      : ""}
              </>
            )}
            {OUTCOME[last.outcomes[s]]}
            <strong>+{last.gained[s]}</strong>
            {!!freight?.[s] && <small>运费 {freight[s]}</small>}
          </div>
        );
      })}
    </div>
  );
}

type GridProps = {
  me: Seat;
  profiles: Profiles;
  board: (Piece | null)[];
  level: number;
  selected: Card | null;
  options: Set<number>;
  from?: number | null;
  at?: number | null;
  pick?: Play;
  trial?: TurnRecord | null;
  last?: TurnRecord | null;
  disabled: boolean;
  tap: (i: number) => void;
  race?: { cells: number[]; bonus: number };
  dock?: number;
};
export function TideGrid({
  me,
  profiles,
  board,
  level,
  selected,
  from,
  at,
  pick,
  trial,
  last,
  disabled,
  tap,
  options,
  race,
  dock,
}: GridProps) {
  const rows = Array.from({ length: ROWS }, (_, i) =>
    me === 0 ? ROWS - 1 - i : i,
  );
  const water: [number, number] = trial?.tide || [level, level];
  const wet = (i: number) => flooded(trial?.board || board, i, water);
  const card = pick?.card || selected;
  const start = pick?.at ?? from,
    end = pick?.to ?? pick?.at ?? at;
  return (
    <div
      class={
        "tide-bay" +
        (race ? " ha-fjord" : "") +
        (options.size ? " choosing" : "")
      }
      role="group"
      aria-label="潮汐棋盘"
    >
      <Coastline rows={rows} stage={race?.bonus || 1} wet={wet} />
      {rows.flatMap((r) =>
        Array.from({ length: COLS }, (_, c) => {
          const i = r * COLS + c;
          const piece = board[i],
            under = wet(i),
            goal = race?.cells.includes(i);
          const can = options.has(i) && !disabled,
            marked = i === start || i === end;
          // 预演移子或捕获后，分数跟着落点走，原位只保留出发标记。
          const scored = trial ? trial.board[i] : piece;
          const active =
            scored &&
            scored.kind !== "stone" &&
            (scored.kind === "coral") === under;
          const preview =
            end === i && card && card !== "net" && card !== "wave"
              ? card === "boat"
                ? board[start ?? -1]?.kind
                : card
              : null;
          const previous =
            last?.plays.findIndex((p) => p?.to === i || p?.at === i) ?? -1;
          const visible = piece ?? scored;
          const title =
            r +
            1 +
            "行" +
            (c + 1) +
            "列 " +
            (under ? "水下" : "岸上") +
            (goal ? " 金标" : "") +
            (visible
              ? " " +
                (visible.owner === me ? "你" : "对方") +
                "的" +
                CARD_NAMES[visible.kind] +
                (active ? " 得分中" : "")
              : "");
          return (
            <button
              key={i}
              data-cell={i}
              disabled={!can}
              aria-label={title}
              aria-pressed={marked}
              class={[
                "tide-cell",
                under ? "wet" : "dry",
                can && "option can",
                dock === Math.floor(c / 2) && "route",
                marked && "picked selected",
                previous !== -1 && "tide-last",
                goal && "has-goal",
              ]
                .filter(Boolean)
                .join(" ")}
              style={{
                "--previous":
                  previous !== -1
                    ? shade(profiles, previous as Seat)
                    : undefined,
              }}
              onClick={() => tap(i)}
            >
              {goal && (
                <svg class="tide-gold" aria-hidden="true" viewBox="0 0 28 28">
                  <circle
                    cx="14"
                    cy="14"
                    r="12"
                    stroke="#fff4d1"
                    strokeWidth="2"
                    fill="#a47735"
                  />
                  <path
                    d="M14 4Q15 12 24 14Q15 16 14 24Q13 16 4 14Q13 12 14 4Z"
                    fill="#ffefb2"
                  />
                </svg>
              )}
              {(piece || preview) && (
                <span
                  class={
                    "tide-token" +
                    (piece && !scored ? " departing" : "") +
                    (active ? " active" : "") +
                    (preview ? " ghost" : "")
                  }
                  style={{ "--owner": shade(profiles, piece?.owner ?? me) }}
                >
                  <TideGlyph card={piece?.kind ?? preview!} />
                  {active && <em>+1</em>}
                </span>
              )}
              {marked && card === "net" && (
                <span class="tide-net">
                  <TideGlyph card="net" />
                </span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}
