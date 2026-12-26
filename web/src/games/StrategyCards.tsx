import { useState } from "preact/hooks";
import type { Game, Grid } from "./StrategyTables";
import type { MiniView } from "../../../shared/mini/kit";
import {
  Card,
  Catch,
  Die,
  Emblem,
  GhostToken,
  Trunk,
  isRed,
  suits,
} from "./CardArt";
import "./card-gallery.css";
import "./table42.css";
import {
  LanternBack,
  Swell,
  StormTicket,
  Theatre,
  Casting,
  Express,
  Tempest,
  Chart,
} from "./CardJourneys";
import "./card-journeys.css";
import { Vault } from "./NightMarket";
import { Speedboats } from "./TableShowpieces";
import "./table-showpieces.css";
type Table = Game & { grids: Grid[] };
const view = <T,>(v: MiniView, key: string): T => Reflect.get(v, key);
function Banner({
  title,
  step,
  rule,
}: {
  title: string;
  step: string;
  rule: string;
}) {
  return (
    <div class="ct-banner">
      <div>
        <b>{title}</b>
        <small>{step}</small>
      </div>
      <span>{rule}</span>
    </div>
  );
}
function TwentyOne({ v, grids, act, off }: Table) {
  const values = view<number[]>(v, "drawValues"),
    round = v.round ?? 0;
  let market = view<
    { id: number; face: string; total: number; swapped:number; open: boolean }[]
  >(v, "market");
  const moves = v.blocks.find((b) => b.b === "buttons")?.items;
  const [pick, select] = useState(-1);
  const trade=view<boolean>(v,"exchange");
  const [barter,setTrade]=useState(false);
  const swapping=trade && barter;
  if(swapping)market=market.map(c=>({...c,total:c.swapped}));
  const current = market.find((x) => x.id === pick && x.open);
  if (!moves || grids.length !== 2) return null;
  const own = Number(grids[1].title?.match(/\d+/)?.[0] ?? 0);

  const giving=view<string>(v,"giving");
  const cards=grids[1].cells.map(c=>c.t!);
  const ownCards=current?[...cards.slice(0,swapping?-1:cards.length),current.face]:cards;
  const rack=(faces:string[],local=false)=>
    <div class="ts-hand" >
      {faces.map((face,i)=><div key={face+":"+i} style={{left:50+(i-(faces.length-1)/2)*Math.min(31,62/Math.max(1,faces.length-1))+"%"}} data-new={local&&!!current&&i===faces.length-1}><Card face={face}/></div>)}
    </div>;
  const open=market.some(c=>c.open);
  return (
    <>
      <div class="ts-club">
        <div class="ts-round"><b>♦ 第 {round+1} / 5 局</b><span>{round < 2 ? "双牌开场" : round < 4 ? "最后一张" : "拿明牌即停"}</span></div>
        <div class="ts-hands">
          <div><b>{grids[0].title}</b>{rack(grids[0].cells.map(c=>c.t!))}</div>
          <div><b>我 · {own} 点 {current?"→ "+current.total:own===21?"满点":own>21?"爆牌":"差 "+(21-own)}</b>{rack(ownCards,true)}</div>
        </div>
        <div class="ts-market-title"><span>♠</span> 公共牌 · {open?"先到先得":!market.length?"已取完":view<boolean>(v,"bought")?"本局已取":"已停牌"} <span>♣</span></div>
        <div class="ts-offer">
          {market.map(c=>
            <button class="ct-flat" aria-label={"选明牌"+c.face+(c.total>21?"会爆牌":"将到"+c.total+"点")} data-market={c.id} disabled={!c.open||off}
             aria-pressed={current?.id===c.id} onClick={()=>select(c.id===pick?-1:c.id)}>
              <Card face={c.face}/>
              {open&&<b data-risk={c.total>21}>{c.total>21?"爆牌":c.total===21?"满 21 点":c.total+" 点"}</b>}
            </button>)}
          {!market.length&&<span>明牌已被取走</span>}
          {open&&<div class="ts-trade-mode">
            <button disabled={off} aria-pressed={!swapping} onClick={()=>setTrade(false)}>直接拿牌</button>
            {trade&&<button class="t42-trade" data-action="barter" disabled={off} aria-pressed={swapping} onClick={()=>setTrade(!barter)}>
              <b>⇄ 换末牌</b><small>{giving} · 仅一次</small>
            </button>}
          </div>}
        </div>
        {open&&<button class="ts-confirm" data-action="take" disabled={!current||off} onClick={()=>current&&act("take",{card:current.id,swap:swapping})}>
          {current?<>{swapping?giving+" ⇄ "+current.face+" · 确认换牌":"确认拿 "+current.face} · {current.total>21?"会爆牌":current.total+" 点"}</>:
            swapping?"点明牌预览 · "+giving+" 将留在桌上":"点一张明牌预览手牌"}</button>}
      </div>
      {values.length>0&&<>
        <div class="ts-oracle">
          <div><b>暗抽后点数</b><small>10 包括 J、Q、K</small></div>
          <div class="ct-odds">{values.map((n,i)=><span class={n>21?"bust":n===21?"best":""}><small>{i?i+1:"A"}</small>{n>21?"爆":n}</span>)}</div>
        </div>
        <div class="ct-buttons ts-moves">{moves.slice(0,2).map(m=>
          <button data-action={m.cmd} class={m.cmd==="hit"?"ct-go":""} disabled={off||!m.on} onClick={()=>{select(-1);setTrade(false);void act(m.cmd)}}>
            {m.cmd==="hit"?<><Card face="🎴"/> 暗抽一张</>:m.t+" · "+own+" 点"}
          </button>)}</div>
      </>}
    </>
  );
}
function Ghost({ grids, v, off, act, seat }: Table) {
  const lamp = view<{ available?: boolean; index?: number; ghost?: boolean }>(
    v,
    "lamp",
  );
  const lure = view<{ index: number; bonus: boolean; total: number }>(
    v,
    "lure",
  );
  const [at, set] = useState(-1),
    [bait, offer] = useState(-1);
  const [guard, protect] = useState(-1),
    [ward, lock] = useState(false);
  const shield = view<{ locked: number; available: boolean }>(v, "ward");
  const active = v.turn === seat;
  const draw = () => {
    if (at < 0 || off) return;
    set(-1);
    offer(-1);
    protect(-1);
    lock(false);
    void act("draw", {
      i: at,
      ...(bait >= 0 ? { bait } : {}),
      ...(guard >= 0 ? { guard } : {}),
    });
  };
  return (
    <>
      <Banner
        title={
          lure.bonus ? "奖励抽牌" : lure.total <= 3 ? "最后的鬼牌" : "假面舞会"
        }
        step={"剩 " + lure.total + " 张"}
        rule={
          lure.bonus
            ? "再抽一次，奖励不能连续触发"
            : lure.total <= 3
              ? "诱饵消失，先清空手牌获胜"
              : "金签配对可再抽，金签藏鬼会熄灯"
        }
      />
      <div class="ct-night">
        <Theatre bonus={lure.bonus} left={lure.total} />
        <div class="ct-line">
          <b>对方的暗牌</b>
          <span>
            {lure.index >= 0 && active ? "金签可能是陷阱" : "配对会自动打出"}
          </span>
        </div>
        <div class="ct-menagerie">
          {grids[0].cells.map((c, i) => (
            <button
              class={
                "ct-hidden" +
                (active && lure.index === i ? " lure" : "") +
                (active && shield?.locked === i ? " cj-guard" : "")
              }
              aria-label={"第 " + (i + 1) + " 张暗牌"}
              data-back={i}
              disabled={off || !c.on}
              aria-pressed={i === at}
              onClick={() => (i === at ? draw() : set(i))}
            >
              {active && shield?.locked === i ? (
                <b>封存</b>
              ) : lamp.index === i ? (
                lamp.ghost ? (
                  <GhostToken face="👻" />
                ) : (
                  <b>安全</b>
                )
              ) : (
                <>
                  <LanternBack gold={active && lure.index === i} />
                  <i>{i + 1}</i>
                  <span>{active && lure.index === i ? "金签" : ""}</span>
                </>
              )}
            </button>
          ))}
        </div>
        <div class="ct-line">
          <b>你的手牌</b>
          <span>
            {active
              ? lure.total <= 3
                ? "祝你好运"
                : ward
                  ? "选一张不让 TA 抽"
                  : "选一张引诱 TA"
              : "等待对方抽牌"}
          </span>
        </div>
        <div class="ct-menagerie">
          {grids[1].cells.map((c, i) => (
            <button
              class={
                "ct-face" +
                (guard === i || (!active && shield?.locked === i)
                  ? " cj-guard"
                  : "")
              }
              data-bait={i}
              disabled={off || !active || lure.total <= 3}
              aria-label={"诱饵 " + c.t}
              aria-pressed={bait === i}
              onClick={() => {
                if (ward) {
                  protect(guard === i ? -1 : i);
                  if (bait === i) offer(-1);
                  lock(false);
                } else {
                  offer(bait === i ? -1 : i);
                  if (guard === i) protect(-1);
                }
              }}
            >
              <GhostToken face={c.t!} />
              {(guard === i || (!active && shield?.locked === i)) && (
                <span>封存</span>
              )}
              {(bait === i || (!active && lure.index === i)) && (
                <span>金签</span>
              )}
            </button>
          ))}
        </div>
      </div>
      {active && (
        <div class="ct-buttons">
          {shield?.available && (
            <button
              data-action="ward"
              disabled={off}
              aria-pressed={ward}
              onClick={() => (guard >= 0 ? protect(-1) : lock(!ward))}
            >
              {guard >= 0 ? "撤销封存" : ward ? "选手牌" : "封存一张"}
            </button>
          )}
          {lamp.available && (
            <button
              data-action="lamp"
              disabled={off || at < 0}
              onClick={() => act("lamp", { i: at })}
            >
              探灯 × 1
            </button>
          )}
          <button
            class="ct-go"
            data-action="draw"
            disabled={off || at < 0}
            onClick={draw}
          >
            {at < 0 ? "先选对方暗牌" : "抽第 " + (at + 1) + " 张"}
          </button>
        </div>
      )}
      <p>
        {lamp.index !== undefined
          ? lamp.ghost
            ? "探到鬼牌，换一张吧"
            : "这张安全，可以放心抽"
          : lure.total <= 3
            ? "最后拿着鬼牌的人输"
            : "交棒时金签诱敌。余牌超过五张可封存一张防抽，留在手里才生效，每人一次。"}
      </p>
    </>
  );
}
type Fishing = {
  net?: boolean;
  remaining: number;
  opponent: number;
  slots: number[];
  counts: number[];
  fish: string[];
  sets: number[][];
};
function Fish({ v, seat, act, off }: Table) {
  const f = view<Fishing>(v, "fishing"),
    active = v.turn === seat;
  const [slot, cast] = useState(-1),
    [ask, choose] = useState(-1);
  const [dual, arm] = useState(false),
    [extra, second] = useState(-1);
  const send = () => {
    if (ask < 0) return;
    void act("ask", {
      v: ask,
      ...(slot >= 0 ? { slot } : {}),
      ...(dual && extra >= 0 ? { extra } : {}),
    });
    arm(false);
    second(-1);
    cast(-1);
    choose(-1);
  };
  return (
    <>
      <Banner
        title={
          f.remaining > 12
            ? "浅海鱼群"
            : f.remaining > 6
              ? "退潮双湾"
              : f.remaining
                ? "最后浅滩"
                : "清网决胜"
        }
        step={"池中 " + f.remaining + " 张"}
        rule="选一种手里的鱼，再选要不到时去哪里钓"
      />
      <div class="cj-tally">
        <b>备用钓点</b>
        <span>对手持有 {f.opponent} 张</span>
      </div>
      <div class="ct-pool">
        <Casting
          slot={slot}
          water={f.slots.length}
          stage={f.remaining > 12 ? 0 : f.remaining > 6 ? 1 : 2}
        />
        <div class="ct-waters">
          <Swell />
          {f.remaining > 0 && (
            <button
              data-water="deep"
              aria-pressed={slot === -1}
              disabled={off || !active}
              onClick={() => cast(-1)}
            >
              <i>?</i>深水
            </button>
          )}
          {f.slots.map((r, i) => (
            <button
              data-water={i}
              aria-pressed={slot === i}
              disabled={off || !active}
              onClick={() => cast(i)}
            >
              <Catch n={r} />
              {f.fish[r]}
            </button>
          ))}
          {!f.remaining && <b>只能从对方手中取得鱼牌</b>}
        </div>
      </div>
      <div class="cj-tally">
        <b>鱼篓 · 每种集四张</b>
        <span>
          我 {f.sets[seat].length} 组　TA {f.sets[1 - seat].length} 组
        </span>
      </div>
      <div class="ct-creel">
        {f.counts.map((count, i) => (
          <button
            data-fish={i}
            class={count ? "stocked" : f.sets[seat].includes(i) ? "caught" : ""}
            aria-label={f.fish[i] + " " + count + " 张"}
            aria-pressed={ask === i || extra === i}
            disabled={off || !active || count === 0}
            onClick={() =>
              dual && ask >= 0
                ? i === ask
                  ? (choose(extra), second(-1))
                  : second(i === extra ? -1 : i)
                : choose(i)
            }
          >
            <Catch n={i} />
            <b>{f.fish[i]}</b>
            {count ? (
              <span class="cj-pegs">
                {[1, 2, 3, 4].map((n) => (
                  <i class={n <= count ? "full" : ""} />
                ))}
              </span>
            ) : (
              <span>
                {f.sets[seat].includes(i)
                  ? "你已集齐"
                  : f.sets[1 - seat].includes(i)
                    ? "TA 已集齐"
                    : "尚未钓到"}
              </span>
            )}
          </button>
        ))}
      </div>
      {active && (
        <div class="ct-buttons">
          <button
            disabled={off || !f.net}
            aria-pressed={dual}
            data-action="net"
            onClick={() => {
              arm(!dual);
              second(-1);
            }}
          >
            {dual ? "改成单网" : "撒双网"}
          </button>
          <button
            class="ct-go"
            data-action="ask"
            disabled={ask < 0 || off || (dual && extra < 0)}
            onClick={send}
          >
            {ask < 0
              ? dual
                ? "挑两种鱼向 TA 要"
                : "挑一种鱼向 TA 要"
              : dual && extra < 0
                ? "再选一种鱼"
                : "向 TA 要" +
                  f.fish[ask] +
                  (dual ? "和" + f.fish[extra] : "") +
                  (f.remaining
                    ? " · 备选" + (slot >= 0 ? f.fish[f.slots[slot]] : "深水")
                    : "")}
          </button>
        </div>
      )}
      <p>
        每种凑齐四张得分。双网同时要两种，命中任一种可再问。池中余 12、6
        张时补网。
      </p>
    </>
  );
}
type Tally = {
  mine: (number | null)[];
  theirs: (number | null)[];
  available: number[];
  labels: string[];
};
type RaceView = {
  rudder:boolean;
  held: boolean;
  passed: number;
  turn: number;
  rolls: number;
  dice: number[];
};
const cats = [
  "五骰相加",
  "至少三颗相同",
  "至少四颗相同",
  "三同加一对",
  "连续四点",
  "连续五点",
  "五骰全同",
];
function Yacht({ grids, v, act, seat, off }: Table) {
  const sheet = view<Tally>(v, "tally"),
    race = view<RaceView>(v, "regatta");
  const [chosen, set] = useState(-1),
    [pass, send] = useState(0);
  const active = v.turn === seat;
  const score = () => {
    if (chosen >= 0) void act("score", { v: chosen, pass });
  };
  return (
    <>
      <div class="ts-marina">
        <div class="ts-race-head"><b>{race.turn<4?"晴湾":race.turn<10?"晚潮":"夜航"} · 第 {Math.min(7,Math.floor(race.turn/2)+1)} / 7 轮</b>
          <span>{race.passed?"接到 "+race.passed+" 点":"首手启航"}{race.held?(race.turn<10?" · 暂锁":" · 整手锁"):""}</span>
        </div>
        <Speedboats turn={race.turn} scores={[v.score?.[seat]??0,v.score?.[1-seat]??0]} trial={sheet.available[chosen]??0}/>
        <div class="ts-piers">
          <div class="ts-berth"><b>选泊位</b><small>我 / TA</small></div>
          {sheet.labels.map((label,i)=>
            <button data-category={i} disabled={off||!active||sheet.mine[i]!==null} data-claimed={sheet.mine[i]!==null} aria-pressed={chosen===i}
              onClick={()=>chosen===i?score():set(i)}>
              <span>{label}</span><b>{sheet.mine[i]===null?(active?"+"+sheet.available[i]:"—"):sheet.mine[i]}<small> / {sheet.theirs[i]??"—"}</small></b>
            </button>
          )}
        </div>
      </div>
      <div class="ts-wheelhouse">
        <div class="ts-race-head"><b>{active?"点骰保留 · 下排选接力":"TA 的骰组"}</b><span>剩 {race.rolls} 摇</span></div>
        <div class="ts-slots" key={race.rolls}>
          {grids[0].cells.map((c,i)=>
            <div>
              <button class="ct-flat" data-hold={i} aria-label={"第 "+(i+1)+" 颗 "+race.dice[i]+" 点"+(!i&&race.held?" 已锁":"")}
                disabled={!c.on||off} aria-pressed={!!c.hl} onClick={()=>act("hold",{i})}>
                <Die n={race.dice[i]}/><small>{!i&&race.held?"锁定":c.hl?"保留":race.rolls?"可摇":"定骰"}</small>
              </button>
              {active&&<button data-pass={i} aria-label={"传第 "+(i+1)+" 颗给 TA，"+race.dice[i]+" 点"} disabled={off} aria-pressed={pass===i}
                 onClick={()=>send(i)}>{pass===i?"传 "+race.dice[i]:"接力"}</button>}
            </div>
          )}
        </div>
        {active&&<div class="ts-helm">
          {race.rudder&&<button class="t42-flip" disabled={off||(pass===0&&race.held)} onClick={()=>{set(-1);void act("flip",{i:pass})}}>
            <span>{pass===0&&race.held?"锁定中":"翻面留骰"}</span><Die n={race.dice[pass]}/><b>→</b><Die n={7-race.dice[pass]}/>
          </button>}
          <button data-action="roll" disabled={off||!race.rolls||grids[0].cells.every(c=>c.hl)} onClick={()=>{set(-1);void act("roll")}}>再摇 {grids[0].cells.filter(c=>!c.hl).length} 颗</button>
        </div>}
      </div>
      {active&&<button data-action="score" class="ct-go ts-moor" disabled={chosen<0||off} onClick={score}>
        {chosen<0?"选一个泊位计分":cats[chosen]+" · 靠港 +"+sheet.available[chosen]+" 分 · 传 "+race.dice[pass]+" 点"}
      </button>}
    </>
  );
}
type Box = {
  dice: number[];
  need: number;
  chosen: number[];
  fits: number[];
  locks: number[];
  limit: number;
  tries: number;
  foe: number[];
  finished: boolean;
};
function Shut({ v, seat, act, grids, off }: Table) {
  const box = view<Box>(v, "chest"),
    active = seat === v.turn,
    remaining = box.need - box.chosen.reduce((a, b) => a + b, 0);
  const [pins, lock] = useState<number[]>([]);
  const chosen = pins.filter((n) => box.chosen.includes(n));
  const proposed = chosen.length
    ? chosen
    : [...box.chosen].sort((a, b) => b - a).slice(0, box.limit);
  const showing = active && remaining === 0 && !box.finished;
  const counts = Array(remaining + 1).fill(0);
  counts[0] = 1;
  for (const n of box.fits)
    for (let j = remaining; j >= n; j--) counts[j] += counts[j - n];
  const sets:number[][]=[];
  if(active){
    const nums=grids[0].cells.flatMap((c,i)=>!c.dim&&!box.locks.includes(i+1)?[i+1]:[]);
    const combine=(from:number,left:number,used:number[])=>{
      if(!left){sets.push(used);return}
      for(let k=from;k<nums.length&&nums[k]<=left;k++) combine(k+1,left-nums[k],[...used,nums[k]]);
    };
    combine(0,box.need,[]);
    sets.sort((a,b)=>a.length-b.length);
  }
  const toggle = (n: number) =>
    lock(
      chosen.includes(n)
        ? chosen.filter((t) => t !== n)
        : [...chosen, n].slice(-box.limit),
    );
  const shut = () => {
    void act("shut", chosen.length ? { pins: chosen } : {});
    lock([]);
  };
  return (
    <>
      <div class="nm-toolbox">
        <div class="ct-line">
          <b>
            {box.dice.length === 1
              ? "单骰清箱"
              : box.limit === 1
                ? "黄铜单锁"
                : "双锁机关"}
          </b>
          <span>第 {box.tries + 1} 手</span>
        </div>
        <div class="ct-other" aria-label="对方箱子">
          <b>TA</b>
          {Array.from({ length: 9 }, (_, i) => (
            <i
              class={
                box.foe.includes(i + 1)
                  ? showing && proposed.includes(i + 1)
                    ? "open nm-pinned"
                    : "open"
                  : ""
              }
            >
              {i + 1}
            </i>
          ))}
        </div>
        <div class="nm-rotor">
          <Vault remaining={remaining} target={box.need} dice={box.dice} />
          <div class="nm-keys">
            {grids[0].cells.map((c, i) => {
              const locked = active && box.locks.includes(i + 1);
              return (
                <button
                  data-tile={i + 1}
                  style={{
                    left: 50 + 39 * Math.sin((i * Math.PI * 2) / 9) + "%",
                    top: 50 - 39 * Math.cos((i * Math.PI * 2) / 9) + "%",
                  }}
                  disabled={off || !c.on}
                  class={
                    (c.dim ? "closed " : "") +
                    (box.fits.includes(i + 1) ? "fits" : "")
                  }
                  aria-label={"木牌 " + (i + 1) + (locked ? " 暂时上锁" : "")}
                  aria-pressed={!!c.hl}
                  onClick={() => act("tile", { i })}
                >
                  {locked ? (
                    <>
                      <Trunk what="lock" />
                      <small>{i + 1}</small>
                    </>
                  ) : c.dim ? (
                    "✓"
                  ) : (
                    i + 1
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div class="nm-equation">
          <span>
            {box.chosen.length
              ? box.chosen.join(" + ")
              : active
                ? "可选 " + counts[remaining] + " 组"
                : "TA 在选号"}
          </span>
          <b>{remaining ? "还差 " + remaining : "已凑齐"}</b>
        </div>
      </div>
      {active && (
        <>
          {sets.length>1 && <div class="t42-combos" aria-label="可关闭的组合">
            {sets.map(set=><button data-pattern={set.join("+")} aria-pressed={set.length===box.chosen.length&&set.every(n=>box.chosen.includes(n))} disabled={off} onClick={()=>{lock([]);void act("pattern",{mask:set.reduce((a,n)=>a|(1<<(n-1)),0)})}}>
              {set.map(n=><i data-foe={box.foe.includes(n)}>{n}</i>)}
            </button>)}
          </div>}
          <div class="ct-pin">
            <span>
              {box.finished
                ? "对方已停"
                : remaining === 0
                  ? "选要上锁的号码"
                  : !counts[remaining]
                    ? "无法凑齐，点已选号撤回"
                    : box.chosen.length
                      ? "还能凑 " + counts[remaining] + " 组"
                      : "选亮灯号码，凑齐 " + box.need + " 点"}
            </span>
            {!box.finished &&
              box.chosen.map((n) => (
                <button
                  aria-label={"尝试锁对方的 " + n + " 号牌"}
                  data-pin={n}
                  disabled={off}
                  aria-pressed={chosen.includes(n)}
                  onClick={() => toggle(n)}
                >
                  {n}
                </button>
              ))}
          </div>
          <button
            class="ct-go"
            data-action="shut"
            disabled={off || remaining !== 0}
            onClick={shut}
          >
            关上木牌{showing ? " · 尝试锁 " + proposed.join("、") : ""}
          </button>
          {!box.finished && (
            <p>最多锁 {box.limit} 个，默认锁大号，封死时弹开。</p>
          )}
        </>
      )}
    </>
  );
}
type Rail = {
  transfer?: boolean;
  length: number;
  previous: string;
  routes: Record<number, number[][]>;
};
type Storm = {
  twin?: boolean;
  debt: number;
  suit: number;
  plays: number;
  cost: number;
};
function Follow({ v, act, off, id, grids, seat }: Table) {
  const rail = id === "m-sevens",
    active = seat === v.turn;
  const train = view<Rail>(v, "railway"),
    storm = view<Storm>(v, "storm");
  const [at, set] = useState(-1),
    [extra, attach] = useState<number[]>([]),
    [sort, order] = useState(false);
  const hand = grids.at(-1)!.cells;
  const pair = v.blocks.find((b) => b.b === "pair"),
    choices = v.blocks.find((b) => b.b === "choices"),
    actions = v.blocks.find((b) => b.b === "buttons");
  const selected = hand[at]?.on ? [at, ...extra] : [];
  const alternatives = train?.routes[at] ?? [];
  const twins =
    !rail &&
    storm?.twin &&
    hand[at]?.on &&
    !["2", "8"].includes(hand[at].t!.slice(1))
      ? hand.flatMap((c, i) =>
          i !== at && c.t!.slice(1) === hand[at].t!.slice(1) ? [i] : [],
        )
      : [];
  const linked = rail
    ? new Map(alternatives.map((a) => [a.at(-1)!, a]))
    : new Map(twins.map((i) => [i, [i]]));
  const cards = hand
    .map((c, i) => ({ c, i }))
    .sort((a, b) =>
      sort
        ? Number(!!b.c.on) - Number(!!a.c.on)
        : suits.indexOf(a.c.t![0]) - suits.indexOf(b.c.t![0]),
    );
  const play = () => {
    if (selected.length) {
      set(-1);
      attach([]);
      void act("play", {
        i: at,
        ...(rail ? { relay: extra } : extra.length ? { twin: extra[0] } : {}),
      });
    }
  };
  const choose = (i: number) => {
    if (at === i) return play();
    const link = linked.get(i);
    if (link) return attach(extra.join() === link.join() ? [] : link);
    set(i);
    attach([]);
  };
  const legal = hand.some((c) => c.on);
  return (
    <>
      {rail ? (
        <>
          <Banner
            title={
              train.length < 10
                ? "同线接力"
                : train.length < 20
                  ? "跨线换轨"
                  : "三节快车"
            }
            step={train.previous ? "上手 " + train.previous : "始发站"}
            rule={
              train.length < 10
                ? "跟上手同花色，可再接一张同花邻牌"
                : train.length < 20
                  ? "跟上手同花或同点，均可连出两张"
                  : "跟上手花色或点数，最多接三张"
            }
          />
          <div class="cj-express">
            <Express length={train.length} />
            <div class="ct-map">
              {grids[0].cells.map((c, i) => {
                const label =
                  suits[Math.floor(i / 9)] + (i % 9 === 0 ? "A" : (i % 9) + 1);
                const index = hand.findIndex((x) => x.t === label),
                  live = index >= 0 && hand[index]?.on;
                return (
                  <button
                    class={
                      (c.t ? "laid " : "") +
                      (isRed(label) ? "red " : "") +
                      (i % 9 === 4 ? "depot " : "") +
                      (live ? "live" : "") +
                      (linked.has(index) ? " cj-linked" : "")
                    }
                    aria-label={label}
                    disabled={off || (!live && !linked.has(index))}
                    aria-pressed={selected.includes(index)}
                    data-track={i}
                    onClick={() => choose(index)}
                  >
                    <span>{label[0]}</span>
                    {label[1]}
                  </button>
                );
              })}
            </div>
          </div>
          <p class="cj-guide">
            {train.transfer
              ? "换线票可再出另一条线上也能出的同点牌"
              : "换线票已用"}{" "}
            · 铺到 10、20 张补票
          </p>
        </>
      ) : (
        <>
          <Banner
            title={
              storm.debt
                ? "闪电来袭"
                : storm.cost === 1
                  ? "微电流"
                  : storm.cost === 2
                    ? "雷雨层"
                    : "风暴眼"
            }
            step={"2 累加 " + storm.cost + " 张"}
            rule={
              storm.debt
                ? "用 2 反击或出 8 抵消，否则接罚"
                : "同花或同点可出，2 传闪电，8 可换花"
            }
          />
          <div class="ct-storm">
            <Tempest debt={storm.debt} cost={storm.cost} />
            <svg
              aria-hidden="true"
              class="ct-bolt"
              viewBox="0 0 324 146"
              preserveAspectRatio="none"
            >
              <path
                d="M100 -3L68 41L98 28L78 76L101 52L48 139M211 0L220 25L209 21L234 51L222 48L285 133"
                stroke="#eab9ff"
                stroke-width="4"
                stroke-linejoin="round"
                fill="none"
              />
            </svg>
            <span class="ct-stack">
              <Card face="back" />
              <small>{pair?.right}</small>
            </span>
            <div>
              <span class={"ct-suit" + (storm.suit % 2 ? " red" : "")}>
                {suits[storm.suit]}
              </span>
              <b>{storm.debt ? "待摸 " + storm.debt + " 张" : "当前花色"}</b>
              <div class="cj-meter">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <i class={i < storm.debt ? "on" : ""} />
                ))}
              </div>
            </div>
            <span class="ct-top">
              <Card face={pair?.left ?? ""} />
            </span>
          </div>
        </>
      )}
      {choices && (
        <div class="ct-buttons">
          {choices.items.map((c) => (
            <button
              data-suit={c.v}
              class={isRed(c.t) ? "red" : ""}
              disabled={off}
              onClick={() => act("suit", { v: c.v })}
            >
              <b>{c.t}</b> × {hand.filter((h) => h.t?.[0] === c.t).length}
            </button>
          ))}
        </div>
      )}
      <div class="ct-line">
        <span>
          手牌 {hand.length} 张
          {active ? " · 可出 " + hand.filter((c) => c.on).length + " 张" : ""}
        </span>
        <button onClick={() => order(!sort)}>
          {sort ? "按花色" : "可出优先"}
        </button>
      </div>
      <div
        class={"ct-hand" + (rail ? " train" : " cj-fan")}
        style={
          rail
            ? {}
            : {
                "--per": Math.max(
                  1,
                  Math.ceil(
                    cards.length / Math.max(1, Math.ceil(cards.length / 7)),
                  ),
                ),
              }
        }
      >
        {cards.map(({ c, i }, position) => (
          <button
            key={i}
            class={"ct-flat" + (linked.has(i) ? " cj-linked" : "")}
            data-play={i}
            style={
              rail || cards.length > 7
                ? {}
                : {
                    "--tilt": (position - (cards.length - 1) / 2) * 3 + "deg",
                    "--rise":
                      Math.pow(position - (cards.length - 1) / 2, 2) * 0.39 +
                      "cqw",
                  }
            }
            aria-label={"出 " + c.t}
            aria-pressed={selected.includes(i)}
            disabled={(!c.on && !linked.has(i)) || off}
            onClick={() => choose(i)}
          >
            {rail ? <Card face={c.t!} mini /> : <StormTicket face={c.t!} />}
          </button>
        ))}
      </div>
      {!rail && (
        <p class="cj-guide">
          {twins.length
            ? "点亮框牌连出同点，以第二张定花色"
            : storm.twin
              ? "选同点可连出两张，2 和 8 除外"
              : "同点双牌已用"}{" "}
          · 每次升档补充
        </p>
      )}
      {alternatives.length > 0 && (
        <div class="ct-add">
          <span>连挂</span>
          {alternatives.map((route) => (
            <button
              data-relay={route.join(",")}
              aria-pressed={route.join() === extra.join()}
              disabled={off}
              onClick={() => attach(route.join() === extra.join() ? [] : route)}
            >
              {route.map((i) => hand[i].t).join(" → ")}
            </button>
          ))}
        </div>
      )}
      {active && (
        <div class="ct-buttons">
          {legal && (
            <button
              data-action="play"
              class="ct-go"
              disabled={!selected.length || off}
              onClick={play}
            >
              {selected.length
                ? "打出 " + selected.map((i) => hand[i].t).join(" ")
                : "点手牌预览"}
            </button>
          )}
          {actions?.items
            .filter((x) => x.on)
            .map((x) => (
              <button
                data-action={x.cmd}
                disabled={off}
                onClick={() => act(x.cmd)}
              >
                {x.t}
              </button>
            ))}
        </div>
      )}
    </>
  );
}
type Dive = {
  probes?: boolean;
  decoy: number;
  found: number;
  narrow: boolean;
  charges: number;
  scan: number[];
  count: number;
  busted: number;
};
function Treasure({ v, act, grids, off, seat }: Table) {
  const layout = view<number[][] | undefined>(v, "layout"),
    d = view<Dive>(v, "treasureTrip");
  const [ship, select] = useState(0),
    [down, rotate] = useState(false),
    [home, toggle] = useState(false),
    [sonar, ping] = useState(false),
    [at, mark] = useState(-1);
  const [double, arm] = useState(false),
    [second, hook] = useState(-1);
  const ready = grids.length === 2,
    attack = ready && !home,
    can = attack && v.turn === seat,
    grid = attack ? grids[0] : grids.at(-1)!;

  const position = (i: number) =>
    layout?.[ship]?.map((_, k) => i + k * (down ? 6 : 1)) ?? [];
  const fits = (i: number) =>
    ship < 0
      ? !layout?.flat().includes(i)
      : position(i).every(
          (j) =>
            j < 36 &&
            (down || Math.floor(j / 6) === Math.floor(i / 6)) &&
            !layout?.some((l, k) => k !== ship && l.includes(j)),
        );
  const scope = (i: number) => {
    const x = Math.abs((i % 6) - (at % 6)),
      y = Math.abs(Math.floor(i / 6) - Math.floor(at / 6));
    return d.narrow ? x + y <= 1 : Math.max(x, y) <= 1;
  };
  const adjacent = (i: number) =>
    at >= 0 &&
    Math.abs((at % 6) - (i % 6)) +
      Math.abs(Math.floor(i / 6) - Math.floor(at / 6)) ===
      1;
  const choose = (i: number) => {
    if (double && adjacent(i)) return hook(second === i ? -1 : i);
    if (at !== i) {
      hook(-1);
      mark(i);
      return;
    }
    if (layout) void act(ship < 0 ? "decoy" : "arrange", { i, ship, down });
    else if (can) {
      if (double && second < 0) return;
      void act(sonar ? "sonar" : "dig", {
        i,
        ...(double ? { extra: second } : {}),
      });
    }
    arm(false);
    hook(-1);
    mark(-1);
    ping(false);
  };
  const note = v.blocks.find((b) => b.b === "text");
  const aim =
    at < 0 ? "" : String.fromCharCode(65 + (at % 6)) + (Math.floor(at / 6) + 1);
  return (
    <>
      <Banner
        title={!ready ? "暗礁布防" : d.narrow ? "深海精搜" : "声呐搜索"}
        step={
          ready
            ? "已获 " + d.found + " / 4 箱"
            : d.decoy >= 0
              ? "已放假信标"
              : "可放假信标"
        }
        rule={
          !ready
            ? "把假信标藏到空格，可混淆对手声呐"
            : d.narrow
              ? "深海改扫十字区，假信标也算信号"
              : "扫九宫格，信号包含未挖箱格和假信标"
        }
      />
      {layout && (
        <div class="ct-fleet">
          {layout.map((l, i) => (
            <button
              aria-pressed={ship === i}
              data-chest={i}
              onClick={() => {
                select(i);
                mark(-1);
              }}
            >
              <Trunk what="chest" />
              {i + 1} 号 · {l.length}
            </button>
          ))}
          <button
            aria-pressed={ship < 0}
            data-chest="decoy"
            onClick={() => {
              select(-1);
              mark(-1);
            }}
          >
            <Trunk what="beacon" />
            假信标
          </button>
        </div>
      )}
      {ready && (
        <div class="ct-buttons">
          {["探对方海域", "看我的海域"].map((title, i) => (
            <button
              data-sea={i}
              onClick={() => {
                toggle(!!i);
                arm(false);
                hook(-1);
                mark(-1);
                ping(false);
              }}
              aria-pressed={home === !!i}
            >
              {title}
            </button>
          ))}
        </div>
      )}
      <div class="ct-ocean">
        <Chart attack={attack} sonar={sonar || (attack && d.scan.length > 0)} />
        <svg class="ct-reef" aria-hidden="true" viewBox="0 0 360 360">
          <path
            d="M40 0L10 270L96 0M127 0L61 322L178 0M253 0L210 235L278 0"
            fill="#c6f5fc"
            opacity=".28"
          />
          <path d="M0 351Q85 296 152 331T360 326V360H0" fill="#e3cb99" />
          {[12, 56, 284, 317].map((x, k) => (
            <g
              transform={
                "translate(" +
                x +
                " " +
                (k === 0 || k === 3 ? 338 : 346) +
                ") scale(" +
                (k % 2 ? 0.65 : 1) +
                ")"
              }
            >
              <path
                d="M15 0Q3 -29 11 -55T6 -91M11 -52L30 -68L28 -89M18 -58L18 -76M12 -30L35 -49"
                stroke={k % 2 ? "#ed7e74" : "#7ed4af"}
                fill="none"
                stroke-width="7"
                stroke-linecap="round"
              />
            </g>
          ))}
          {Array.from({ length: 18 }, (_, i) => (
            <circle
              cx={((i * 79) % 334) + 7}
              cy={((i * 59) % 329) + 13}
              r={(i % 5) + 2}
              stroke="#e2ffff"
              stroke-width="1.4"
              fill="none"
            />
          ))}
        </svg>
        {grid.cells.map((c, i) => {
          const box = layout?.findIndex((l) => l.includes(i)) ?? -1;
          const hit = c.k === "c",
            empty = c.t === "·",
            signal = attack ? i === d.busted : i === d.decoy,
            uncovered = c.k === "w";
          const preview =
            at >= 0 &&
            (layout && ship >= 0
              ? position(at).includes(i)
              : sonar
                ? scope(i)
                : at === i);
          const icon = signal
            ? "beacon"
            : hit
              ? c.t === "💎"
                ? "gem"
                : "spark"
              : uncovered
                ? "chest"
                : null;
          const coord =
            String.fromCharCode(65 + (i % 6)) + (Math.floor(i / 6) + 1);
          return (
            <button
              data-zone={i}
              class={[
                box === ship && ship >= 0 ? "selected" : "",
                empty ? "miss" : "",
                attack && d.scan.includes(i) ? "scanned" : "",
                preview || i === second ? "preview" : "",
                double && adjacent(i) && c.on ? "cj-possible" : "",
              ].join(" ")}
              aria-label={
                coord +
                " " +
                (signal
                  ? "假信标"
                  : uncovered
                    ? "宝箱"
                    : hit
                      ? "挖中"
                      : empty
                        ? "挖空"
                        : "海水")
              }
              disabled={off || !(layout ? fits(i) : can && c.on)}
              onClick={() => choose(i)}
            >
              {icon ? <Trunk what={icon} /> : <i>{empty ? "×" : coord}</i>}
              {box >= 0 && <small>{box + 1}</small>}
            </button>
          );
        })}
      </div>
      {layout ? (
        <>
          <div class="ct-buttons">
            <button
              data-action="rotate"
              disabled={ship < 0 || layout[ship].length === 1 || off}
              onClick={() => {
                rotate(!down);
                mark(-1);
              }}
            >
              {down ? "竖放" : "横放"} · 转向
            </button>
            <button
              data-action="arrange"
              class="ct-go"
              disabled={off || at < 0}
              onClick={() => choose(at)}
            >
              {at < 0
                ? "点海域预览"
                : ship < 0 && at === d.decoy
                  ? "收回信标"
                  : "放在 " + aim}
            </button>
          </div>
          <div class="ct-buttons">
            <button
              data-action="shuffle"
              disabled={off}
              onClick={() => {
                mark(-1);
                void act("shuffle");
              }}
            >
              随机重排
            </button>
            <button
              data-action="ready"
              disabled={off || at >= 0}
              onClick={() => act("ready")}
            >
              准备好了
            </button>
            {at >= 0 && <button onClick={() => mark(-1)}>取消</button>}
          </div>
        </>
      ) : can ? (
        <>
          {double && (
            <p>{at < 0 ? "选第一格" : "再选相邻亮格"} · 两钩全中才可继续挖</p>
          )}
          <div class="ct-buttons">
            <button
              disabled={off || !d.probes}
              data-action="probe"
              aria-pressed={double}
              onClick={() => {
                ping(false);
                arm(!double);
                hook(-1);
              }}
            >
              {double ? "单钩" : "双钩"}
            </button>
            <button
              data-action="sonar"
              aria-pressed={sonar}
              disabled={d.charges < 3 || off}
              onClick={() => {
                arm(false);
                hook(-1);
                ping(!sonar);
              }}
            >
              声呐 {d.charges}/3
            </button>
            <button
              data-action="dig"
              class="ct-go"
              disabled={at < 0 || off || (double && second < 0)}
              onClick={() => choose(at)}
            >
              {sonar ? "扫描" : "开挖"} {aim}
            </button>
          </div>
        </>
      ) : null}
      {attack && d.scan.length > 0 && (
        <p class="ct-caption">亮区剩 {d.count} 处信号 · 每挖空一次充一格</p>
      )}
      {ready && note?.b === "text" && <p>{note.text}</p>}
    </>
  );
}
const components: Record<string, typeof TwentyOne> = {
  treasure: Treasure,
  blackjack: TwentyOne,
  oldmaid: Ghost,
  gofish: Fish,
  yacht: Yacht,
  shutbox: Shut,
  sevens: Follow,
  crazy8: Follow,
};
export function StrategyCards(p: Table) {
  const name = p.id.slice(2),
    Component = components[name],
    log = p.v.blocks.find((b) => b.b === "log");
  return (
    <div class={"ct ct-" + name} data-cardgame={name}>
      {!["shutbox", "blackjack", "yacht"].includes(name) && (
        <div class="ct-emblem">
          <Emblem game={name} />
        </div>
      )}
      <Component key={name==="blackjack"?p.v.round:name==="yacht"?p.v.turn??"done":name==="shutbox"?view<Box>(p.v,"chest").tries:name} {...p} />
      {!!log?.lines.length && (
        <div class="ct-caption" aria-live="polite">
          {log.lines.slice(0, 2).map((t) => (
            <p>{t}</p>
          ))}
        </div>
      )}
    </div>
  );
}
