import "./lab/play.css";
import { useEffect, useRef, useState } from "preact/hooks";
import { River, Dye, Bento, Drums, Whack } from "./lab/Arcade";
import { Safari, Sea, Code, Proof, Bomb } from "./lab/Expedition";
import { Tower, Slide, Lights, Sudoku } from "./lab/Craft";
import { Print, Loom, Mint, Forge } from "./lab/Atelier";
import type { Props } from "./lab/Bits";
const games: Record<string, (p: Props) => any> = {
  schulte: River,
  stroop: Dye,
  mathrace: Bento,
  pat7: Drums,
  whack: Whack,
  spot: Safari,
  sweeper: Sea,
  bulls: Code,
  hanzi: Proof,
  numbomb: Bomb,
  stack: Tower,
  slider: Slide,
  sudoku: Sudoku,
  lights: Lights,
  nonogram: Loom,
  pixeltrace: Print,
  coins: Mint,
  "24": Forge,
};
const chapters: Record<string, string[]> = {
  "m-lights": ["星图熄灭 · 天琴座", "星图熄灭 · 双鱼座"],
  "m-slider": ["拼好第一站 · 下一站", "拼好第二站 · 四阶图"],
  "m-sudoku": ["首窑完成 · 上下配对", "二窑完成 · 六阶横拼"],
  "m-nonogram": ["首幅织完 · 换金缕线", "第二幅织完 · 换孔雀线"],
  "m-pixeltrace": ["校印通过 · 上下翻转", "校印通过 · 顺时针旋转"],
  "m-spot": ["配对成功 · 下一卷找三对", "配对成功 · 最后一卷找四对"],
  "m-schulte": ["桥心相遇 · 荷叶横移", "桥心相遇 · 十字换位"],
  "m-stroop": ["第二组 · 看清指令", "第三组 · 三种指令交替"],
  "m-mathrace": ["新菜单 · 加入乘法", "新菜单 · 三盘连算"],
  "m-pat7": ["四拍一组 · 加快节奏", "五拍一组 · 7 的倍数改双拍"],
  "m-stack": ["四层落稳 · 云廊", "八层落稳 · 强风区"],
};
function Milestone({ id, stage, news }: { id: string; stage: number; news?: string }) {
  const prev = useRef(stage);
  const [note, set] = useState("");
  useEffect(() => {
    const text = id === "m-coins" || id === "m-numbomb"
      ? news
      : chapters[id]?.[stage - 1];
    const progressed = stage > prev.current;
    prev.current = stage;
    if (!text || !progressed) {
      set("");
      return;
    }
    set(text);
    const h = setTimeout(() => set(""), 1800);
    return () => clearTimeout(h);
  }, [stage, id]);
  return note ? (
    <div role="status" class="lx-milestone">
      {note}
    </div>
  ) : null;
}
export default function Labs57(props: Omit<Props, "d" | "go">) {
  const { v, id, act } = props;
  const C = games[id.slice(2)],
    d = v.lab;
  return d ? (
    <>
      <Milestone
        key={props.p.view.run}
        id={id}
        news={d.news}
        stage={
          id === "m-pat7"
            ? d.nums[0] >= 60 ? 2 : d.nums[0] >= 30 ? 1 : 0
          : id === "m-stack"
            ? Math.floor((d.slabs.length - 1) / 4)
            : (d.level ?? d.page ?? 0)
        }
      />
      <C
        {...props}
        d={d}
        key={id + "/" + v.round + "/" + (d.rev ?? "")}
        go={(data) => void act("play", data)}
      />
    </>
  ) : null;
}
