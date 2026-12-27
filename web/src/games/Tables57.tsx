import { useState } from "preact/hooks";
import type { Seat } from "../../../shared/protocol";
import type { MiniView } from "../../../shared/mini/kit";
import { Tournament } from "./Tournament";
import { Felt } from "./Felt";
import "./tables57.css";

export type TableUI = {
  id: string;
  seat: Seat;
  off: boolean;
  d: any;
  v: MiniView;
  options: number[][];
  go: (a: number[]) => void;
};
const seasons: Record<string, string[]> = {
  fadettt: ["外环夜游", "内环巡回", "双环逆行"],
  capturego: ["蜂巢围猎", "蜂房开门", "全巢争夺"],
  connect6: ["十字相连", "斜向折射", "近星成对"],
  morris: ["四方筑塔", "环城转盘", "绝境飞跃"],
  reversi: ["单束反射", "双束折射", "全向棱镜"],
  jungle: ["林地浅滩", "雨季漫河", "旱季沙洲"],
  darkchess: ["遗迹入口", "长廊突袭", "八方决战"],
  breakthrough: ["双桥", "三渡口", "冰河开道"],
  checkers: ["前线跳吃", "回马连跳", "最长连击"],
  isolation: ["跳岛", "八方跳跃", "火山喷发"],
  liar: ["一点百搭", "随机百搭", "真点对决"],
  shutbox: ["双骰关窗", "单骰解锁", "镜像反攻"],
  auction: ["双件竞收", "次价交易", "全员付费"],
  treasure: ["横纵航线", "斜向探潜", "全海域"],
  oldmaid: ["金面舞会", "封印花园", "终场盲抽"],
  gofish: ["浅滩", "半潜礁", "深水湾"],
  sevens: ["同色专列", "跨轨换线", "同点通行"],
  crazy8: ["电流 1", "电流 2", "电流 3"],
};
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const spot = (n: number, w: number) =>
  String.fromCharCode(65 + (n % w)) + (Math.floor(n / w) + 1);
export function Stages({ route, n }: { route: string[]; n: number }) {
  return (
    <div class="tb-route">
      {route.map((name, i) => (
        <span
          aria-current={i === n ? "step" : undefined}
          class={i === n ? "present" : i < n ? "past" : ""}
        >
          <i>{i < n ? "✓" : i + 1}</i>
          {name}
        </span>
      ))}
    </div>
  );
}
export default function Tables57({
  p,
  v,
  seat,
  off,
  act,
}: {
  p: any;
  v: MiniView;
  seat: Seat;
  off: boolean;
  act: (cmd: string, payload: any) => Promise<void>;
}) {
  const id = p.view.kind.slice(2),
    d = (v as any).expedition;
  if (!d) return null;
  const props: TableUI = {
    id,
    d,
    v,
    seat,
    off,
    options: d.options,
    go: (a: number[]) => {
      if (!off && a)
        void act(
          id !== "liar"
            ? "go"
            : a[0] === 0
              ? "bid"
              : a[0] === 1
                ? "call"
                : "next",
          { a },
        );
    },
  };
  return (
    <div class={"tb57 tb-" + id} key={p.view.run}>
      <Stages route={seasons[id]} n={d.stage} />
      {d.board ? (
        <Tournament key={v.round} {...props} />
      ) : (
        <Felt key={id === "auction" ? d.n : v.round} {...props} />
      )}
    </div>
  );
}
