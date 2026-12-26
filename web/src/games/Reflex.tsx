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

import {RopeField} from "./RopeField";
import "./trail42.css";
function Rally({ d, now, act, off, seat }: Props & { d: ReflexData }) {
  const { beat, phase, gold } = tugPhase(d.deadline ?? now + 20000, now);
  const used = beat === d.beat ? (d.used ?? 0) : 0;
  const left = Math.ceil(Math.max(0, (d.deadline ?? now + 20000) - now) / 1000);
  const good = gold && !used;
  return (
    <div class="ref-rally">
      <div class="ref-ring">
        <div class="ref-racers">
          <b>我 · 余 {2-used} 拉</b>
          <strong>{left} 秒 · {left>13?"河谷":left>6?"落日":"决战"}</strong>
          <b>TA · 余 {2-(d.rivalBeat===beat?d.rivalUsed??0:0)} 拉</b>
        </div>
        <RopeField seat={seat} drift={d.drag??0} a={d.brace} b={d.rivalBrace} phase={left>13?0:left>6?1:2}/>
        <div class="ref-gauge">
          <span style={{ left: phase * 100 + "%" }} />
        </div>
        <div class="ref-hint">每拍拉两下 · 第一下落在金区拉三格</div>
      </div>
      <div class="rally-row"><button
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
      <button class="tug-guard" disabled={off || !d.deadline || left<=0 || used>=2 || d.brace || !d.blocksLeft} onClick={()=>void act("brace")}>{d.brace?"已扎稳":"扎马步 ×"+d.blocksLeft}</button>
      </div>
      <div class="ref-hint" aria-live="polite">
        {d.rivalBrace?"TA 已扎稳，下一拉会被挡下":d.brace?"等 TA 出手，下一拉会被挡下":"扎马步耗一次拉力，挡住对手下一拉"}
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
