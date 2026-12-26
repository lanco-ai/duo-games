import { useEffect, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { forbiddenMove, shiftTarget } from "../../../shared/games/gomoku/rules";
import { Critter } from "../art/ui";
import { stoneRun } from "./play-assist";
import "./play-assist.css";
import "./gomoku-lake.css";
const coord = (i: number) =>
  String.fromCharCode(65 + (i % 15)) + (Math.floor(i / 15) + 1);
function Mountain() {
  return (
    <svg viewBox="0 0 128 48" aria-hidden="true">
      <circle cx="82" cy="20" r="15" fill="#ef8c63" />
      <path
        fill="#b4b89b"
        d="M0 31L26 12L40 23L52 13L81 34L107 10L128 33V43H0Z"
      />
      <path
        fill="#598178"
        d="M0 42L22 31L29 37L53 20L64 26L79 39L96 28L119 23L128 41Z"
      />
      <path fill="#245e5a" d="M0 40Q41 35 84 41L95 39L116 28L128 34V48H0Z" />
      <path
        fill="none"
        stroke="#fff2cd"
        d="M0 44H66M68 46H84M12 46H33M72 42H103"
      />
      <path
        d="M17 15Q23 9 29 15Q31 9 40 8M53 6Q58 4 61 7Q64 4 69 4"
        stroke="#304a48"
        fill="none"
        stroke-width="1.4"
      />
    </svg>
  );
}
export default function Gomoku(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [source, shift] = useState<number | null>(null),
    [preview, setPreview] = useState<number | null>(null),
    [pending, setPending] = useState<number | null>(null),
    [resign, setResign] = useState(false),
    [warning, setWarning] = useState("");
  useEffect(() => {
    shift(null);
    setPreview(null);
    setPending(null);
    setWarning("");
  }, [d.move, d.turn, d.revision, p.view.run]);
  // A touchscreen laptop used with a mouse should not need two clicks.
  const touch = matchMedia("(pointer: coarse)").matches;
  const stoneColor = (seat: number) =>
    seat === d.blackSeat ? "black" : "white";
  const stoneName = (seat: number) => (seat === d.blackSeat ? "黑棋" : "白棋");
  const canShift =
    d.shift?.[p.seat] && d.turn === p.seat && !d.pending && !p.disabled;
  const board: number[] =
    source === null
      ? d.board
      : d.board.map((x: number, i: number) => (i === source ? -1 : x));
  const run = preview === null ? [] : stoneRun(board, preview, p.seat);
  const onAxis = (i: number) => source === null || shiftTarget(source, i);
  const tip =
    warning ||
    (source !== null
      ? "移星 " +
        coord(source) +
        " → " +
        (preview === null ? "点相邻亮点" : coord(preview))
      : d.move < 6
        ? "满 6 手后可移星，移动一格算一手"
        : canShift
          ? "点自己的棋子可移星，点空位正常落子"
          : d.last?.from !== undefined
            ? "刚移星 " +
              coord(d.last.from) +
              " → " +
              coord(d.last.y * 15 + d.last.x)
            : d.move < 20
              ? "第 20 手后重置移星"
              : d.move < 36
                ? "第 36 手后重置移星"
                : "终局 · 五子连线获胜");
  const recent = (d.recent || []) as { x: number; y: number; seat: number }[];
  async function place(i: number, confirmed = false) {
    if (canShift && d.board[i] === p.seat && pending === null) {
      shift(source === i ? null : i);
      setPreview(null);
      setWarning("");
      return;
    }
    if (!onAxis(i)) return;
    if (
      d.turn !== p.seat ||
      p.disabled ||
      d.board[i] !== -1 ||
      d.pending ||
      pending !== null
    )
      return;
    if (d.forbidden && p.seat === d.blackSeat) {
      const reason = forbiddenMove(board, i, p.seat);
      if (reason) {
        setPreview(null);
        setWarning(
          reason === "double-three"
            ? "这里会形成三三禁手，请换一个位置。"
            : "这里会形成四四禁手，请换一个位置。",
        );
        return;
      }
    }
    setWarning("");
    if ((touch || source !== null) && preview !== i && !confirmed) {
      setPreview(i);
      return;
    }
    setPending(i);
    try {
      await send("place", {
        move: d.move,
        ...(source === null ? {} : { from: source }),
        revision: d.revision,
        x: i % 15,
        y: Math.floor(i / 15),
      });
    } finally {
      setPending(null);
    }
  }
  return (
    <section
      class="extra-stage gomoku-stage gl-lake"
      data-testid="gomoku-stage"
    >
      <div class="gomoku-players">
        {[0, 1].map((seat) => {
          const prof = p.room.profiles[seat as 0 | 1];
          return (
            <div class={"gomoku-player" + (d.turn === seat ? " turn" : "")}>
              <Critter
                avatar={prof?.avatar}
                color={prof?.color || "#FF6B6B"}
                mood={d.turn === seat ? "joy" : "normal"}
                size={37}
                class={d.turn === seat ? "hop" : ""}
              />
              <span class="gomoku-side">
                <span
                  class={"gomoku-stone " + stoneColor(seat)}
                  aria-hidden="true"
                />
                {stoneName(seat)}
              </span>
              <b>{seat === p.seat ? "你" : nickname(p, seat)}</b>
              <em class={d.shift?.[seat] ? "charged" : ""} title="移星">
                ✦
              </em>
            </div>
          );
        })}
      </div>
      <div class="gl-bar">
        <Mountain />
        <strong>
          {["初遇", "移星", "渡江", "归峰"][d.stage || 0]} · {d.move + 1} 手
        </strong>
        <span>
          {d.turn === p.seat ? "轮到你" : "等 TA 落子"}
          {d.deadline > 0
            ? " · " +
              Math.max(0, Math.ceil((d.deadline - p.now) / 1000)) +
              " 秒"
            : ""}
        </span>
      </div>
      <div class="gomoku-board" role="grid" aria-label="十五乘十五棋盘">
        {d.board.map((stone: number, i: number) => (
          <button
            role="gridcell"
            data-cell={i}
            aria-label={`${(i % 15) + 1}列${Math.floor(i / 15) + 1}行${stone >= 0 ? " " + stoneName(stone) : ""}`}
            disabled={
              p.disabled ||
              d.turn !== p.seat ||
              !!d.pending ||
              (stone === -1 ? !onAxis(i) : stone !== p.seat || !canShift)
            }
            onClick={() => void place(i)}
            class={
              (source === i
                ? "gl-source "
                : source !== null && onAxis(i) && stone === -1
                  ? "gl-option "
                  : "") +
              (d.last?.from === i ? "gl-origin " : "") +
              (d.line.includes(i) ? "winning " : "") +
              (run.includes(i) && i !== preview ? "focus-stone " : "") +
              (preview === i || pending === i ? "preview" : "")
            }
          >
            {(stone >= 0 || preview === i || pending === i) && (
              <span
                class={
                  "gomoku-stone " + stoneColor(stone >= 0 ? stone : p.seat)
                }
                aria-hidden="true"
              />
            )}
            {d.last &&
              d.last.x === i % 15 &&
              d.last.y === Math.floor(i / 15) && <i />}
          </button>
        ))}
      </div>
      <div class="gl-caption" role="status">
        {tip}
      </div>
      {preview === null && source === null && (
        <div class="gl-history">
          {recent.length === 0 ? (
            <span>
              {touch ? "点交叉点预览，再点一次落子" : "点击交叉点落子"}
            </span>
          ) : (
            <>
              <span>近手</span>
              {recent.map((m) => (
                <b>
                  <i class={"gomoku-stone " + stoneColor(m.seat)} />
                  {coord(m.y * 15 + m.x)}
                </b>
              ))}
            </>
          )}
        </div>
      )}
      {source !== null && preview === null && (
        <button class="secondary" onClick={() => shift(null)}>
          取消移星
        </button>
      )}
      {(touch || source !== null) && preview !== null && (
        <>
          <div class="stone-nudge" aria-label="微调落点">
            <span>
              {String.fromCharCode(65 + (preview % 15))}
              {Math.floor(preview / 15) + 1} · {run.length} 连
            </span>
            {[-1, -15, 15, 1].map((delta, n) => {
              const i = preview + delta;
              return (
                <button
                  aria-label={"微调向" + ["左", "上", "下", "右"][n]}
                  disabled={
                    p.disabled ||
                    pending !== null ||
                    !!d.pending ||
                    d.turn !== p.seat ||
                    !onAxis(i) ||
                    d.board[i] !== -1 ||
                    Math.abs((i % 15) - (preview % 15)) > 1
                  }
                  onClick={() => void place(i)}
                >
                  {["←", "↑", "↓", "→"][n]}
                </button>
              );
            })}
          </div>
          <div class="game-actions">
            <button
              class="primary"
              disabled={
                p.disabled ||
                d.turn !== p.seat ||
                !!d.pending ||
                pending !== null
              }
              onClick={() => void place(preview, true)}
            >
              {source === null ? "确认落子" : "确认移星"}
            </button>
            <button
              class="secondary"
              onClick={() => {
                setPreview(null);
                shift(null);
              }}
            >
              取消预览
            </button>
          </div>
        </>
      )}
      {d.pending ? (
        <div class="agreement">
          <p>
            {d.pending.by === p.seat ? "你" : nickname(p, d.pending.by)}想
            {d.pending.kind === "undo" ? "悔一步" : "和棋"}。
          </p>
          {d.pending.by === p.seat ? (
            <button class="secondary" onClick={() => void send("cancel")}>
              取消请求
            </button>
          ) : (
            <>
              <button class="primary" onClick={() => void send("accept")}>
                让 TA ❤
              </button>
              <button class="secondary" onClick={() => void send("decline")}>
                不行
              </button>
            </>
          )}
        </div>
      ) : (
        <div class="game-actions">
          <button
            class="secondary"
            disabled={p.disabled || d.last?.seat !== p.seat}
            onClick={() => void send("undo")}
          >
            悔一步
          </button>
          <button
            class="secondary"
            disabled={p.disabled}
            onClick={() => void send("draw")}
          >
            求和
          </button>
          <button
            class="text-button"
            disabled={p.disabled}
            onClick={() => setResign(true)}
          >
            认输
          </button>
        </div>
      )}
      {(d.forbidden || d.wager) && (
        <div class="gl-contract">
          {d.forbidden && <span>黑棋禁三三、四四，连五优先</span>}
          {d.wager && <span>小约定 · {d.wager}</span>}
        </div>
      )}
      {resign && (
        <div class="agreement">
          <p>这局让 TA 赢，确定认输吗？</p>
          <button
            class="primary"
            onClick={() => {
              setResign(false);
              void send("resign");
            }}
          >
            确认认输
          </button>
          <button class="secondary" onClick={() => setResign(false)}>
            继续下
          </button>
        </div>
      )}
    </section>
  );
}
