import "./companion.css";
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
import {blossom} from "../../../shared/games/gomoku/blossom";
import "./bloom57.css";
function Cherry({step}:{step:number}){
 return <svg class="cherry" viewBox="0 0 340 94" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color={step<10?"#90b6b9":step<20?"#507a89":"#333e69"}/><stop offset="1" stop-color="#ffc29a"/></linearGradient></defs>
 <rect fill="url(#dawn)" width="340" height="94"/>
 <circle cx="248" cy="34" r="25" fill="#fff3be"/>
 <path d="M0 90L105 31L182 76L222 28L320 89Z" fill="#6f8291"/>
 <path d="M194 59L222 28L256 49L234 46L233 51L219 43L212 54L208 48Z" fill="#fffaf3"/>
 <path d="M0 71L25 61L80 76L183 49L204 70L246 67L289 45L340 76V94H0Z" fill="#426768"/>
 <path d="M0 78H340V94H0Z" fill="#1e4852"/>
 <path d="M93 84H170M214 89H249M242 83H316" stroke="#ffa882" stroke-width="2"/>
 <path stroke="#472831" stroke-width="6" fill="none" d="M-4 9Q38 45 106 11M8 19Q21 56 74 49M335 42Q289 38 281 1"/>
 {Array.from({length:48},(_,i)=>{
 const x=i<35?(i*13)%109:275+i*21%66,y=i<35?22+Math.sin(x/25)*8+(i%3)*7:(x-270)*.56;
 return <g transform={"translate("+x+" "+y+") rotate("+i*47+")"}>{[0,72,144,216,288].map(a=><ellipse cx="0" cy="-4" rx="3" ry="5" transform={"rotate("+a+")"} fill={i%2?"#ffbcc4":"#ffd7cd"}/>)}<circle r="2" fill="#cf605c"/></g>
 })}
 <path d="M283 78V58H309V78M277 66H314M271 55Q294 60 321 55" stroke="#e6754a" stroke-width="5" fill="none"/>
 </svg>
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
  const picked=lens===null?[]:blossom(board,lens,p.seat,d.move);
  const captures=board.flatMap((x,i)=>x===-1&&blossom(board,i,p.seat,d.move).length>0&&onAxis(i)&&!(d.forbidden&&p.seat===d.blackSeat&&forbiddenMove(board,i,p.seat))?[i]:[]);
  return (
    <section
      class="extra-stage paper-table gomoku-stage gl-lake blossom57"
      data-testid="gomoku-stage"
    >
      <div class="bo-header"><Cherry step={d.move}/><b>樱花棋院</b></div>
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
              <span class="bo-score">{[0,1,2].map(i=><i class={i<d.pairs[seat]?"blossom":""}>✿</i>)}</span>
              <em class={d.shift?.[seat] ? "charged" : ""} title="移星">
                ✦
              </em>
            </div>
          );
        })}
      </div>
      <div class="gl-bar">
        <b>五连或取三对</b>
        <strong>
          {d.move<6?"直夹":d.move<10?"移星":d.move<20?"斜夹":"再移星"} · {d.move + 1} 手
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
            {picked.includes(i)&&<b class="bo-drop">×</b>}
            {d.turn===p.seat&&preview!==i&&!threats[i]&&captures.includes(i)&&<b class="bo-flower">✿</b>}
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
        {picked.length?"收取 "+picked.length/2+" 对，确认后移走红圈棋子":(d.move<6&&!warning?"横竖夹住对方连续两子即可收花，满十手开放斜夹":tip)}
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
              class="primary" data-goplace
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
      ) : preview===null && (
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
      {preview===null&&(d.forbidden || d.wager) && (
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
