import "./duet-aids.css";
import { useEffect, useRef, useState } from "preact/hooks";
import { useGame, nickname, type GameProps } from "./common";
import { spotPoint } from "./ClassicTools";
import { sfx } from "./sfx";
import "./difference.css";
import { Prop } from "./FieldObjects";
const groups = [
  ["左上角", "右上角", "左下角", "右下角", "中间"],
  ["桌子上", "墙上", "地上", "右边", "下面"],
  ["有几个", "颜色不一样", "方向反了", "变大了", "不见了", "多了条纹"],
];
/** Hand-drawn backdrops in the same 100×100 space as the objects. */
function Backdrop({ level }: { level: number }) {
  if (level === 0)
    return (
      <g>
        <rect width="100" height="100" fill="#dfb885" />
        <path d="M0 0H100V61H0" fill="#7eb5a2" />
        <path d="M0 3H100M0 60H100" stroke="#634332" stroke-width="5" />
        {Array.from({ length: 16 }, (_, i) => (
          <path
            d={"M" + i * 7 + " 4v55"}
            stroke="#508a83"
            opacity=".62"
            stroke-width=".5"
          />
        ))}
        <path
          d="M4 39V22C4 0 38 0 38 22V39Z"
          stroke="#784337"
          stroke-width="2"
          fill="#86d8e5"
        />
        <circle cx="24" cy="16" r="6" fill="#fff6ba" />
        <path d="M5 29L16 19L23 26L32 18L37 24V38H5" fill="#4e9283" />
        <path
          d="M4 20H37M21 6V38M12 9V38M30 9V38"
          stroke="#f9db9a"
          stroke-width="1.6"
        />
        <path d="M2 40H40M74 41H99" stroke="#704637" stroke-width="3" />
        <path
          d="M72 4H96V26H72Z"
          fill="#244640"
          stroke="#ce8140"
          stroke-width="2"
        />
        <path d="M77 21H89M78 23H84" stroke="#f5e7bb" />
        <path d="M47 55H100V78H47Z" fill="#b86939" stroke="#704433" />
        {Array.from({ length: 9 }, (_, i) => (
          <path
            d={"M" + (49 + i * 6) + " 58v18"}
            stroke="#83482d"
            stroke-width="2"
          />
        ))}
        <path d="M45 55H100" stroke="#71402f" stroke-width="4" />
        <path d="M45 54H100" stroke="#ffdc93" stroke-width="1.7" />
        <path
          d="M6 91H100M0 83H100M0 76H44M36 77L18 100M83 77L100 100"
          stroke="#b88359"
          stroke-width=".8"
        />
        <path d="M22 74L19 93M77 74L80 93" stroke="#81472e" stroke-width="4" />
        <ellipse cx="51" cy="75" rx="45" ry="10" fill="#79462f" />
        <ellipse
          cx="51"
          cy="72"
          rx="45"
          ry="10"
          fill="#ffdea3"
          stroke="#9d5e3c"
        />
        <path
          d="M7 73Q36 85 95 74M22 78Q50 83 80 78"
          fill="none"
          stroke="#e6b275"
          stroke-width=".7"
        />
        {[4, 40, 59, 96].map((x, i) => (
          <g transform={"translate(" + x + " 0)"}>
            <path d="M0 4V11" stroke="#544338" stroke-width=".7" />
            <circle cy="11" r="1.7" fill="#fffac4" />
            <path d="M-3 10Q0 4 3 10Z" fill={i % 2 ? "#ed9440" : "#cf653e"} />
          </g>
        ))}
      </g>
    );
  if (level === 1)
    return (
      <g>
        <rect width="100" height="100" fill="#2a2140" />
        <path d="M0 0H13L7 49H0M100 0H87L93 49H100" fill="#a94154" />
        {[9, 91].map((x) => (
          <g>
            {[6, 14, 22, 30, 38, 46].map((y) => (
              <circle cx={x} cy={y} r="1" fill="#ffe48a" />
            ))}
          </g>
        ))}
        <rect x="20" y="2" width="60" height="22" rx="2" fill="#f5f0ff" />
        <path d="M14 2v28M86 2v28" stroke="#a8243f" stroke-width="6" />
        <path d="M12 8l14 0M88 8l-14 0" stroke="#7a1a2e" stroke-width="2" />
        {[30, 48].map((y) =>
          Array.from({ length: 6 }, (_, i) => (
            <rect
              x={6 + i * 16}
              y={y}
              width="12"
              height="8"
              rx="2"
              fill="#c0304f"
            />
          )),
        )}
        <rect y="52" width="100" height="48" fill="#3b2f55" />
        <rect x="6" y="54" width="88" height="14" rx="3" fill="#f4c27a" />
        <rect x="6" y="66" width="88" height="3" fill="#b07a32" />
        {[14, 32, 50, 68, 86].map((x) => (
          <circle cx={x} cy="96" r="1.4" fill="#ffd23f" />
        ))}
      </g>
    );
  if (level === 2)
    return (
      <g>
        <rect width="100" height="58" fill="#bfe8ff" />
        {[22, 72].map((x, i) => (
          <g
            transform={"translate(" + x + " 32)"}
            fill="none"
            stroke="#6a729988"
          >
            <circle r={i ? 18 : 13} stroke-width="2" />
            {[0, 45, 90, 135].map((a) => (
              <path transform={"rotate(" + a + ")"} d="M0 -14V14" />
            ))}
            <path d="M-12 23L0 0L12 23" stroke-width="2" />
          </g>
        ))}
        <circle cx="94" cy="6" r="6" fill="#ffe066" />
        <path d="M0 56 Q25 40 50 52 T100 48 V60 H0Z" fill="#a6e07a" />
        <rect y="56" width="100" height="44" fill="#9fd87a" />
        <path d="M0 78 Q50 62 100 78 V86 Q50 72 0 86Z" fill="#f2dfb2" />
        {[8, 26, 46, 66, 86].map((x, i) => (
          <path
            d={`M${x} 0 L${x + 6} 6 L${x + 12} 0`}
            fill={["#ff6b6b", "#ffd23f", "#4dabf7", "#69db7c", "#b197fc"][i]}
          />
        ))}
      </g>
    );
  if (level === 3)
    return (
      <g>
        <rect width="100" height="56" fill="#ffe3ee" />
        {Array.from({ length: 16 }, (_, i) => (
          <path d={"M" + i * 7 + " 0V55"} stroke="#ffd0db" stroke-width="2.5" />
        ))}
        <path d="M0 8Q50 27 100 8" fill="none" stroke="#97516d" />
        {Array.from({ length: 10 }, (_, i) => (
          <circle
            cx={i * 10 + 5}
            cy={10 + Math.sin(i * 0.35) * 8}
            r="1.8"
            fill="#fff9c1"
            stroke="#cc8e4a"
            stroke-width=".45"
          />
        ))}
        <rect
          x="4"
          y="4"
          width="24"
          height="24"
          rx="2"
          fill="#cfe9ff"
          stroke="#c98fa8"
          stroke-width="1.5"
        />
        <path d="M16 4v24M4 16h24" stroke="#c98fa8" stroke-width="1" />
        <rect
          x="76"
          y="6"
          width="20"
          height="40"
          rx="2"
          fill="#e8c6a8"
          stroke="#a8744d"
          stroke-width="1"
        />
        <rect y="54" width="100" height="46" fill="#f2d6c4" />
        <ellipse cx="54" cy="78" rx="34" ry="10" fill="#ffc2d6" opacity=".7" />
        <rect
          x="44"
          y="38"
          width="40"
          height="14"
          rx="3"
          fill="#fff"
          stroke="#c98fa8"
          stroke-width="1"
        />
        <rect x="44" y="36" width="10" height="8" rx="2" fill="#ffd1e0" />
        <rect x="28" y="40" width="12" height="10" fill="#c49a76" />
      </g>
    );
  return (
    <g>
      <rect width="100" height="36" fill="#9fdcff" />
      <circle cx="10" cy="8" r="5" fill="#ffe066" />
      <path d="M0 23L27 32L45 25L68 36L87 22L100 19V42H0Z" fill="#5b9c9f" />
      <rect y="34" width="100" height="22" fill="#249ab6" />
      <path
        d="M0 50Q24 57 42 54T100 51V63H0"
        fill="#adf4db"
        stroke="#f8fff1"
        stroke-width="1.5"
      />
      {[38, 44, 50].map((y) => (
        <path
          d={`M0 ${y} Q12 ${y - 2} 25 ${y} T50 ${y} T75 ${y} T100 ${y}`}
          fill="none"
          stroke="#fff"
          stroke-width=".7"
          opacity=".7"
        />
      ))}
      <path d="M0 56 Q50 50 100 56 V100 H0Z" fill="#f7dfa3" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle
          cx={(i * 37) % 100}
          cy={64 + ((i * 23) % 34)}
          r=".6"
          fill="#d9b773"
        />
      ))}
    </g>
  );
}
function Thing({ o, found }: { o: any; found: boolean }) {
  const icons = Array.from({ length: o.count }, (_, i) => i);
  return (
    <g data-id={o.id} data-found={found ? "yes" : "no"}>
      <rect x={o.x - 7} y={o.y - 7} width="14" height="14" fill="transparent" />
      {icons.map((i) => (
        <Prop o={o} i={i} />
      ))}
      {o.pattern === "striped" && (
        <g>
          <path d={`M${o.x - 5} ${o.y + 2}h10v4h-10Z`} fill="white" />
          {[0, 1, 2, 3].map((n) => (
            <path
              d={`M${o.x - 4 + n * 2.6},${o.y + 2}v4`}
              stroke="#c2185b"
              stroke-width="1.1"
            />
          ))}
        </g>
      )}
    </g>
  );
}
import "./signal42.css";
export default function Difference(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    [tab, setTab] = useState(0),
    [marking, mark] = useState(false),
    [note, noteAt] = useState<{ x: number; y: number } | undefined>(undefined),
    [zoom, setZoom] = useState(false),
    [pop, setPop] = useState<{ x: number; y: number; key: number } | null>(
      null,
    ),
    lastFound = useRef(d.found.length),
    lastMiss = useRef(d.lastMiss?.x);
  useEffect(() => {
    if (d.found.length > lastFound.current) {
      sfx.heart();
      const f = d.found.at(-1);
      setPop({ x: f.x, y: f.y, key: Date.now() });
    }
    lastFound.current = d.found.length;
  }, [d.found.length]);
  useEffect(() => {
    if (d.lastMiss && d.lastMiss.x !== lastMiss.current) sfx.bump();
    lastMiss.current = d.lastMiss?.x;
  }, [d.lastMiss?.x]);
  useEffect(() => {
    noteAt(undefined);
    pan.current = null;
    locate(false);
    setLens({ x: 28, y: 65 });
    mark(false);
    setZoom(false);
  }, [d.level]);
  const [call, locate] = useState(false),
    [compare, swap] = useState(true),
    [lens, setLens] = useState({ x: 28, y: 65 }),
    pan = useRef<{ id: number; x: number; y: number; drag: boolean } | null>(
      null,
    );
  const pin = d.crosshair && p.now < d.crosshair.until ? d.crosshair : null;
  useEffect(()=>{
    if(pin&&pin.by!==p.seat){setLens({x:pin.x,y:pin.y});setZoom(false);mark(false);locate(false)}
  },[pin?.until]);
  const focus = zoom ? note : undefined;
  const left = Math.max(0, Math.ceil((d.deadline - p.now) / 1000));
  function selectPoint(x: number, y: number) {
    if (p.disabled) return;
    if (call && !pin) {
      void send("pin", { x, y });
      locate(false);
    } else if (marking) {
      noteAt({ x, y });
      mark(false);
    } else void send("tap", { x, y });
  }
  function loupe(mine: boolean, label: string) {
    const x = Math.max(0, Math.min(63, lens.x - 18.5)),
      y = Math.max(0, Math.min(78, lens.y - 11));
    return (
      <div>
        <svg
          role="img"
          aria-label={label + "局部放大"}
          viewBox={[x, y, 37, 22].join(" ")}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            selectPoint(
              x + (37 * (e.clientX - box.left)) / box.width,
              y + (22 * (e.clientY - box.top)) / box.height,
            );
          }}
        >
          <use href={mine ? "#spot-mine" : "#spot-other"} />
          {d.found.map((f: any) => (
            <circle
              cx={f.x}
              cy={f.y}
              r="7"
              fill="none"
              stroke="#da4152"
              stroke-width=".65"
            />
          ))}
        </svg>
      </div>
    );
  }
  function panel(objects: any[], label: string, mine: boolean) {
    return (
      <div class={"spot-panel" + (mine ? " mine" : "")}>
        <b class="spot-label">{label}</b>
        <svg
          viewBox={spotPoint(0, 0, focus).viewBox}
          aria-label={d.scene + label}
          role="img"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            if (p.disabled || pan.current) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const { x, y } = spotPoint(
              (e.clientX - rect.left) / rect.width,
              (e.clientY - rect.top) / rect.height,
              focus,
            );
            setLens({ x, y });
            pan.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              drag: false,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const start = pan.current;
            if (!start || start.id !== e.pointerId) return;
            if (
              Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5 &&
              !start.drag
            )
              return;
            start.drag = true;
            const box = e.currentTarget.getBoundingClientRect();
            const { x, y } = spotPoint(
              (e.clientX - box.left) / box.width,
              (e.clientY - box.top) / box.height,
              focus,
            );
            setLens({ x, y });
          }}
          onPointerCancel={() => {
            pan.current = null;
          }}
          onPointerUp={(e) => {
            const start = pan.current;
            if (!start || start.id !== e.pointerId) return;
            pan.current = null;
            if (start.drag || p.disabled) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const { x, y } = spotPoint(
              (start.x - rect.left) / rect.width,
              (start.y - rect.top) / rect.height,
              focus,
            );
            selectPoint(x, y);
          }}
        >
          <g id={mine ? "spot-mine" : "spot-other"}>
            <Backdrop level={d.level} />
            {objects.map((o) => (
              <Thing o={o} found={d.found.some((f: any) => f.id === o.id)} />
            ))}
          </g>
          <path
            d={
              "M" +
              (lens.x - 8) +
              " " +
              (lens.y - 4) +
              "v-4h4m8 0h4v4m0 8v4h-4m-8 0h-4v-4"
            }
            fill="none"
            stroke="#123c44"
            stroke-width=".75"
          />
          <path d="M34 0V100M66 0V100M0 34H100M0 66H100" stroke="#f9fbf1" stroke-width=".3" stroke-dasharray="1 2" fill="none" pointer-events="none"/>
          {note && (
            <g
              pointer-events="none"
              aria-hidden="true"
              stroke="#006678"
              stroke-width=".9"
              fill="none"
            >
              <circle
                cx={note.x}
                cy={note.y}
                r="6"
                stroke="white"
                stroke-width="1.6"
              />
              <circle cx={note.x} cy={note.y} r="6" stroke-dasharray="2 1" />
              <path
                d={
                  "M" +
                  note.x +
                  " " +
                  (note.y - 9) +
                  "v3 M" +
                  (note.x + 6) +
                  " " +
                  note.y +
                  "h3"
                }
              />
            </g>
          )}
          {pin && (
            <g stroke="#152c55" fill="none">
              <circle cx={pin.x} cy={pin.y} r="9" stroke-width="1.7" />
              <circle
                cx={pin.x}
                cy={pin.y}
                r="9"
                stroke="#ffe05a"
                stroke-width="1.2"
                stroke-dasharray="3 1"
              />
              <path d={"M" + pin.x + " " + (pin.y - 7) + "v-5m0 24v-5"} />
            </g>
          )}
          {d.hint && (
            <circle cx={d.hint.x} cy={d.hint.y} r="13" class="spot-hint" />
          )}
          {d.found.map((f: any) => (
            <g class="spot-found">
              <circle cx={f.x} cy={f.y} r="7.5" />
              <text x={f.x + 6} y={f.y - 5} font-size="4">
                💗
              </text>
            </g>
          ))}
          {pop && (
            <circle
              key={pop.key}
              cx={pop.x}
              cy={pop.y}
              r="7.5"
              class="spot-burst"
            />
          )}
          {d.lastMiss && (
            <g class="spot-miss">
              <path
                d={`M${d.lastMiss.x - 3},${d.lastMiss.y - 3}l6,6m0,-6l-6,6`}
                stroke="#e8364f"
                stroke-width="1.6"
                stroke-linecap="round"
              />
              <text
                x={d.lastMiss.x}
                y={d.lastMiss.y - 5}
                font-size="4"
                text-anchor="middle"
                fill="#e8364f"
              >
                -3s
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }
  return (
    <section
      class={"couple-new-stage spot-stage spot-level-" + d.level}
      data-testid="spot-stage"
    >
      <header class="spot-top">
        <div>
          <b>
            {d.scene} · 找到 {d.found.length} / {d.total}
          </b>
          <div class="spot-slots" aria-hidden="true">
            {Array.from({ length: d.total }, (_, i) => (
              <i class={i < d.found.length ? "on" : ""}>
                {i < d.found.length ? "💗" : ""}
              </i>
            ))}
          </div>
        </div>
        <span class={"spot-clock" + (left <= 15 ? " urgent" : "")}>
          ⏱ {left}s
        </span>
      </header>
      <div class="field-link">
        <button
          disabled={p.disabled || !!pin}
          aria-pressed={call}
          onClick={() => {
            locate(!call);
            mark(false);
          }}
        >
          {pin
            ? (pin.by === p.seat ? "等 TA 核对" : "找协查圈内的不同") +
              " · " +
              Math.ceil((pin.until - p.now) / 1000) +
              " 秒"
            : call
              ? "请点画面派出协查圈"
              : "邀 TA 协查 +3秒"}
        </button>
        <b>联手 {d.links} 次</b>
        {d.images && (
          <button onClick={() => swap(!compare)}>
            {compare ? "上下对照" : "并排看"}
          </button>
        )}
      </div>
      <div class="field-tracker">
        {[[20,20],[50,20],[80,20],[20,50],[50,50],[80,50],[20,80],[50,80],[80,80]].map(([x,y],i)=><button
          aria-label={"对焦 "+(i+1)} aria-pressed={Math.abs(lens.x-x)<=15&&Math.abs(lens.y-y)<=15}
          onClick={()=>setLens({x,y})}>{i+1}</button>)}
        <span>{d.cushion?"联手盾 · 可免一次误点扣时":d.images?"点数字对焦下方镜头":"你看"+d.side+" · 点数字对焦，告诉搭档"}</span>
      </div>
      <p class="spot-tip">
        {d.mode === "easy"
          ? "教学：两张图都给你们看，点出 " + d.total + " 处不同"
          : `你只能看「${d.side}」，把看到的说给 ${nickname(p, 1 - p.seat)} 听`}
      </p>
      <div class="ct-tools">
        <button
          aria-pressed={marking}
          disabled={p.disabled}
          onClick={() => {
            locate(false);
            mark(!marking);
          }}
        >
          {marking ? "取消标记" : "圈个位置"}
        </button>
        <button
          aria-pressed={zoom}
          disabled={!note}
          onClick={() => {
            setZoom(!zoom);
            mark(false);
          }}
        >
          {zoom ? "返回全图" : "对照 ×2"}
        </button>
        <button
          disabled={!note}
          onClick={() => {
            noteAt(undefined);
            setZoom(false);
            mark(false);
          }}
        >
          清除标记
        </button>
      </div>
      {marking && <small>下一次点图只做本机标记，不扣时间。</small>}
      {d.images ? (
        <div class={"spot-pair" + (compare ? " side" : "")}>
          {panel(d.images[0], "原图", p.seat === 0)}
          {panel(d.images[1], "修改图", p.seat === 1)}
        </div>
      ) : (
        panel(d.objects, d.side, true)
      )}
      <div class="spot-loupe field-optics">
        {d.images ? (
          <>
            {loupe(p.seat === 0, "原图")}
            {loupe(p.seat === 1, "修改图")}
          </>
        ) : (
          loupe(true, d.side)
        )}
        <b>拖图移动镜头 · 点特写也能选中</b>
      </div>
      {d.signal && (
        <p
          class={"spot-signal" + (d.signal.seat === p.seat ? " mine" : "")}
          aria-live="polite"
        >
          {d.signal.seat === p.seat ? "你" : "TA"}：{d.signal.text}
        </p>
      )}
      <div class="spot-tabs" role="tablist">
        {["位置", "地方", "哪里不同"].map((name, i) => (
          <button
            role="tab"
            aria-selected={tab === i}
            class={tab === i ? "on" : ""}
            onClick={() => setTab(i)}
          >
            {name}
          </button>
        ))}
        <button
          class="spot-magnifier"
          disabled={p.disabled || d.hintUsed}
          onClick={() => void send("hint", {})}
        >
          🔍 {d.hintUsed ? "放大镜已用" : "放大镜 -10s"}
        </button>
      </div>
      <div class="button-row spot-phrases">
        {groups[tab].map((text) => (
          <button
            style={{ minHeight: 44 }}
            disabled={p.disabled}
            onClick={() => void send("signal", { text })}
          >
            {text}
          </button>
        ))}
      </div>
    </section>
  );
}
