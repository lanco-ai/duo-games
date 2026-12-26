import { useEffect, useMemo, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { forbiddenMove, shiftTarget } from "../../../shared/games/gomoku/rules";
import { Critter } from "../art/ui";
import { stoneRun } from "./play-assist";
import "./play-assist.css";
import "./gomoku-lake.css";
import "./star-river.css";
import "./table42.css";
import {useRef} from "preact/hooks";
const coord = (i: number) =>
  String.fromCharCode(65 + (i % 15)) + (Math.floor(i / 15) + 1);
function River({ stage }: { stage: number }) {
  return (
    <svg class="gl-river" viewBox="0 0 320 320" aria-hidden="true">
      <defs>
        <linearGradient id="glNight" x2=".28" y2="1">
          <stop stop-color="#101c43" />
          <stop
            offset=".58"
            stop-color={["#424d88", "#34488a", "#356f78", "#683560"][stage]}
          />
          <stop offset=".78" stop-color="#915881" />
          <stop offset="1" stop-color="#19345c" />
        </linearGradient>
        <radialGradient id="glHalo">
          <stop stop-color="#fff4ae" />
          <stop offset="1" stop-color="#efad85" stop-opacity="0" />
        </radialGradient>
      </defs>
      <path fill="url(#glNight)" d="M0 0H320V320H0Z" />
      {Array.from({length:9},(_,i)=><path d={"M-28 "+(i*5+10)+"Q140 "+(i*3+135)+" 175 "+(i*5+62)+"T360 "+(i*3+45)} fill="none" stroke={stage%2?"#ff99d8":"#68d7c0"} stroke-width="14" opacity=".08"/>)}
      <g fill="#fff8d1">
        {Array.from({ length: 58 }, (_, i) => (
          <circle
            cx={(i * 97) % 319}
            cy={(i * i * 71) % 217}
            r={i % 5 === 0 ? 1.2 : 0.6}
            opacity=".7"
          />
        ))}
        <g
          transform={
            "translate(" + (245 - 43 * stage) + " " + (73 - stage * 6) + ")"
          }
        >
          <circle r="65" fill="url(#glHalo)" opacity=".58" />
          <path
            d="M-9 -26A28 28 0 1 0 26 9A25 25 0 0 1 -9 -26"
            fill="#ffd59e"
            opacity=".8"
          />
        </g>
      </g>
      <path
        d="M0 172L17 186L37 173L72 209L95 194L133 220L178 208L202 228L275 158L320 196V274H0Z"
        fill="#493e71"
      />
      <path
        d="M0 204L38 236L65 212L128 245L184 242L205 230L247 224L301 179L320 188V264H0Z"
        fill="#242c58"
      />
      <path
        d="M0 221L35 241L70 233L106 251L169 244L187 250L214 243L246 250L300 214L320 210V265H0Z"
        fill="#182844"
      />
      <path d="M0 263Q89 253 160 261T320 250V320H0Z" fill="#164065" />
      <path
        d="M28 276H86M143 296H217M180 292H235M202 272H269M66 270H98M129 286H156M77 314H162M202 282H251"
        stroke="#e6b2ad"
        opacity=".46"
        stroke-width="1.6"
      />
      <g fill="#161c3a">
        {[16, 33, 42, 49, 273, 281, 295, 304, 316].map((x, i) => (
          <path
            d="M0 0L-10 21H-6L-15 34H-8L-19 53H-2V62H2V53H19L8 34H15L6 21H10Z"
            transform={"translate(" + x + " " + (188 + ((i * 19) % 45)) + ")"}
          />
        ))}
        <path d="M0 262L47 244L107 271L62 267L121 289L57 287L12 320H0ZM320 254L276 264L236 280L292 282L218 309L199 320H320Z" />
        <path d="M104 272L156 272L145 279L117 279Z" />
      </g>
      <path fill="#cf9183" d="M133 271V232L113 268ZM137 271V242L153 269Z" />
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
  // Read only public stones. A five-in-a-row takes precedence over forbidden patterns.
  const threats = useMemo(
    () =>
      d.board.map((piece: number, i: number) => {
        if (piece !== -1 || d.move < 7) return "";
        if (stoneRun(d.board, i, p.seat).length >= 5) return "胜";
        if (stoneRun(d.board, i, 1 - p.seat).length >= 5)
          return d.forbidden &&
            p.seat === d.blackSeat &&
            forbiddenMove(d.board, i, p.seat)
            ? "禁"
            : "守";
        return "";
      }),
    [d.board, d.move, d.forbidden, d.blackSeat, p.seat],
  );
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
  const drag=useRef<{id:number;x:number;y:number;slide:boolean}|null>(null);
  const blockClick=useRef(false);
  const [hover,look]=useState<number|null>(null);
  const lens=hover??preview;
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
        <b>✦ 星河</b>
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
      <div class="gomoku-board" role="grid" aria-label="十五乘十五棋盘"
        onPointerDown={e=>{
          if(e.button!==0||!e.isPrimary||p.disabled||d.pending||d.turn!==p.seat)return;
          blockClick.current=false;
          drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,slide:false};
        }}
        onPointerMove={e=>{
          const hold=drag.current;
          if(!hold||hold.id!==e.pointerId)return;
          if(!hold.slide&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)<8)return;
          hold.slide=true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const target=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-cell]");
          const i=Number(target?.dataset.cell);
          look(board[i]===-1&&d.board[i]===-1&&onAxis(i)?i:null);
        }}
        onPointerCancel={()=>{drag.current=null;look(null)}}
        onPointerUp={e=>{
          const hold=drag.current;
          if(!hold||hold.id!==e.pointerId)return;
          drag.current=null;look(null);
          if(!hold.slide)return;
          blockClick.current=true;
          if(hover!==null && d.turn===p.seat && !d.pending && !p.disabled) {
            const why=d.forbidden&&p.seat===d.blackSeat&&forbiddenMove(board,hover,p.seat);
            if(why){setPreview(null);setWarning("禁手，换个交叉点");return}
            setWarning("");setPreview(hover);
          }
        }}>
        {d.board.map((stone: number, i: number) => (
          <button
            role="gridcell"
            data-cell={i}
            aria-label={`${(i % 15) + 1}列${Math.floor(i / 15) + 1}行${stone >= 0 ? " " + stoneName(stone) : source === null ? threats[i] : ""}`}
            disabled={
              p.disabled ||
              d.turn !== p.seat ||
              !!d.pending ||
              (stone === -1 ? !onAxis(i) : stone !== p.seat || !canShift)
            }
            onClick={(e) => {if(!blockClick.current||!e.detail)void place(i);blockClick.current=false}}
            class={
              (source === i
                ? "gl-source "
                : source !== null && onAxis(i) && stone === -1
                  ? "gl-option "
                  : "") +
              (preview !== null &&
              (Math.floor(preview / 15) === Math.floor(i / 15) ||
                preview % 15 === i % 15)
                ? "gl-axis "
                : "") +
              (d.last?.from === i ? "gl-origin " : "") +
              (d.line.includes(i) ? "winning " : "") +
              (run.includes(i) && i !== preview ? "focus-stone " : "") +
              (preview === i || pending === i ? "preview" : "")
            }
          >
            {i < 15 && (
              <small class="gl-col" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </small>
            )}
            {i % 15 === 0 && (
              <small class="gl-row" aria-hidden="true">
                {Math.floor(i / 15) + 1}
              </small>
            )}
            {source === null && preview !== i && threats[i] && (
              <b class={threats[i] === "胜" ? "gl-win" : "gl-save"}>
                {threats[i]}
              </b>
            )}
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
        <River stage={d.stage ?? 0} />
        {lens!==null&&<div class="t42-lens" style={{left:lens%15>7?"6%":"auto",right:lens%15>7?"auto":"4%"}}>
          <div>{Array.from({length:25},(_,j)=>{
             const x=lens%15+j%5-2,y=Math.floor(lens/15)+Math.floor(j/5)-2,k=y*15+x;
             const stone=x<0||x>14||y<0||y>14?-2:j===12?p.seat:board[k];
             return <i data-cellstate={stone<0?stone:stoneColor(stone)}/>;
          })}</div>
          <strong>{coord(lens)} · {stoneRun(board,lens,p.seat).length} 连</strong>
        </div>}
      </div>
      <div class="gl-caption" role="status">
        {tip}
      </div>
      {preview === null && source === null && (
        <div class="gl-history">
          {recent.length === 0 ? (
            <span>
              {touch ? "滑动放大选点，松手预览，再点落子" : "点击交叉点落子"}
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
      {preview !== null && (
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
