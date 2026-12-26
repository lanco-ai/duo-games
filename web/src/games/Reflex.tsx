import { lazy } from "preact/compat";
import type { Seat } from "../../../shared/protocol";
import type { MiniView } from "../../../shared/mini/kit";
import { tugPhase, type ReflexData } from "../../../shared/mini/games/action";

import "./reflex.css";

export interface Props {
  id: string;
  v: MiniView;
  seat: Seat;
  off: boolean;
  act: (cmd: string, p?: any) => Promise<void>;
  now: number;
}

function Mascot({ color }: { color: string }) {
  return (
    <svg class="ref-animal" viewBox="0 0 80 72" aria-hidden="true">
      <g stroke="#50362c" stroke-width="3" fill={color}>
        <circle cx="17" cy="17" r="12" />
        <circle cx="63" cy="17" r="12" />
        <rect x="6" y="10" width="68" height="58" rx="27" />
      </g>
      <ellipse cx="40" cy="46" rx="23" ry="17" fill="#fff4d4" />
      <g fill="#4f342b">
        <circle cx="25" cy="32" r="3.4" />
        <circle cx="55" cy="32" r="3.4" />
        <ellipse cx="40" cy="41" rx="5" ry="3.5" />
      </g>
      <path
        d="M40 43v5m-8-2q4 7 8 2 4 5 8-2"
        stroke="#50362c"
        stroke-width="2.5"
        fill="none"
        stroke-linecap="round"
      />
      <path
        d="M15 40h5m40 0h5"
        stroke="#f98079"
        stroke-width="5"
        stroke-linecap="round"
      />
    </svg>
  );
}

function Rally({ d, now, act, off, seat }: Props & { d: ReflexData }) {
  const { beat, phase, gold } = tugPhase(d.deadline ?? now + 20000, now);
  const used = beat === d.beat ? (d.used ?? 0) : 0;
  const left = Math.ceil(Math.max(0, (d.deadline ?? now + 20000) - now) / 1000);
  const good = gold && !used;
  return (
    <div class="ref-rally">
      <div class="ref-ring">
        <div class="ref-racers">
          <b>你</b>
          <strong>{left} 秒</strong>
          <b>TA</b>
        </div>
        <div class="ref-rope">
          <Mascot color={seat ? "#86cdf2" : "#ff9fab"} />
          <div class="ref-ribbon">
            <span style={{ left: 50 - 50 * (d.drag ?? 0) + "%" }}>🎀</span>
          </div>
          <Mascot color={seat ? "#ff9fab" : "#86cdf2"} />
        </div>
        <div class="ref-gauge">
          <span style={{ left: phase * 100 + "%" }} />
        </div>
        <div class="ref-hint">每拍拉两下 · 第一下落在金区拉三格</div>
      </div>
      <button
        type="button"
        class={"ref-hit" + (good ? " bonus" : "")}
        disabled={off || !d.deadline || left <= 0 || used >= 2}
        onClick={() => void act("pull")}
      >
        {used === 2
          ? "蓄力中…"
          : good
            ? "现在拉！ ×3"
            : used === 1
              ? "补拉一次"
              : "拉！"}
      </button>
      <div class="ref-hint" aria-live="polite">
        {used ? "刚刚拉了 " + d.last + " 格 · " : ""}本拍还可拉 {2 - used} 次
      </div>
    </div>
  );
}

const Arcade = lazy(() => import("./ReflexArcade"));
export function Reflex(props: Props) {
  const d = (props.v as MiniView & { reflex?: ReflexData }).reflex ?? {};
  if (props.id === "m-tug")
    return (
      <div class="reflex">
        <Rally {...props} d={d} />
      </div>
    );
  return <Arcade key={props.id} {...props} d={d} />;
}
