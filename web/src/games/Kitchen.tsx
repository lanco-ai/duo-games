import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  useGame,
  useEvents,
  useFrame,
  useLatest,
  typing,
  nickname,
  type GameProps,
} from "./common";
import { Critter } from "../art/ui";
import { sfx } from "./sfx";
import "./kitchen.css";
import "./case57.css";
import "./studio.css";
import { Pantry } from "./Pantry";
import { prepGuide } from "./kitchen-assist";
import {
  walkable,
  recipes,
  foodIcons,
  kitchenReach,
  cookingTimes,
  matchesKitchenOrder,
  type Recipe,
  type Station,
} from "../../../shared/games/coop-kitchen/levels";
type Cell = { x: number; y: number };
type Walk = { steps: Cell[]; target: Station };
// Search only walkable centres. The last step stops one tile short of
// the counter, so the player can choose when to pick up, serve or discard.
function route(
  from: Cell,
  target: Station,
  stations: Station[],
  bar: boolean,
): Walk | null {
  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  if (bar && start.x === 4) start.x = from.x < 4 ? 3 : 5;
  if (!walkable(start.x, start.y, stations, bar)) return null;
  const queue = [[start]],
    seen = new Set([start.y * 8 + start.x]);
  for (const path of queue) {
    const cell = path[path.length - 1];
    if (Math.abs(cell.x - target.x) + Math.abs(cell.y - target.y) === 1)
      return { steps: path, target };
    for (const [x, y] of [
      [cell.x, cell.y - 1],
      [cell.x + 1, cell.y],
      [cell.x, cell.y + 1],
      [cell.x - 1, cell.y],
    ]) {
      const k = y * 8 + x;
      if (seen.has(k) || !walkable(x, y, stations, bar)) continue;
      queue.push([...path, { x, y }]);
      seen.add(k);
    }
  }
  return null;
}
const stationName: Record<string, string> = {
  tomato: "番茄",
  lettuce: "生菜",
  bread: "面包",
  meat: "肉饼",
  board: "切菜",
  pan: "煎锅",
  pot: "汤锅",
  trash: "丢弃",
  plate: "装盘",
  serve: "出餐",
  handoff: "交接",
  sink: "清洗",
  cake: "蛋糕",
};
const kitchenThemes = [
  { id: "bento", icon: "🍱", sub: "TA 家的小厨房，第一次一起做饭" },
  { id: "pub", icon: "🍸", sub: "🤝 交接台可放下、取走或交换" },
  { id: "hotpot", icon: "🏮", sub: "红灯笼下的火锅夜，锅要盯紧" },
  { id: "truck", icon: "🚚", sub: "餐车会掉头，食材位置会对调" },
  { id: "cake", icon: "🎂", sub: "纪念日，一起做一个大蛋糕" },
];
import "./signal42.css";
import "./case-paper.css";
export default function Kitchen(p: GameProps) {
  const d = p.view.data,
    send = useGame(p),
    latest = useLatest(p),
    positions = useRef(d.players.map((v: any) => ({ x: v.x, y: v.y }))),
    walk = useRef<(Walk | null)[]>([null, null]),
    [pilot, setPilot] = useState(p.seat),
    [warning, warn] = useState(""),
    preferred = useRef(["", ""]),
    dirs = useRef([
      [0, 0],
      [0, 0],
    ]),
    facing = useRef([
      [0, -1],
      [0, -1],
    ]),
    last = useRef(0),
    sent = useRef(0),
    moving = useRef([false, false]),
    [, render] = useState(0),
    [pops, setPops] = useState<{ id: number; value: number }[]>([]),
    [ticket, setTicket] = useState<number | null>(null),
    lastScore = useRef(d.score);
  useEffect(() => {
    const gain = d.score - lastScore.current;
    lastScore.current = d.score;
    if (gain <= 0) return;
    sfx.coin();
    const id = Date.now();
    setPops((list) => [...list.slice(-2), { id, value: gain }]);
    setTimeout(() => setPops((list) => list.filter((x) => x.id !== id)), 1200);
  }, [d.score]);
  const localSeats = p.local ? [p.seat, p.local.seat] : [p.seat];
  useLayoutEffect(() => {
    preferred.current = ["", ""];
    walk.current = [null, null];
    warn("");
    positions.current = d.players.map((v: any) => ({ x: v.x, y: v.y }));
  }, [p.view.run, d.level]);
  useLayoutEffect(() => {
    if (!d.stations) return;
    const stations: Station[] = d.stations;
    for (const seat of [0, 1] as const) {
      const pos = positions.current[seat];
      if (!localSeats.includes(seat) || !walkable(pos.x, pos.y, stations, d.bar)) {
        const { x, y } = d.players[seat];
        positions.current[seat] = { x, y };
      }
      const plan = walk.current[seat];
      if (!plan) continue;
      // A truck turn can change both the destination and the route to it.
      const target = stations.find((s) => s.id === plan.target.id);
      walk.current[seat] = target
        ? route(positions.current[seat], target, stations, d.bar)
        : null;
      if (!walk.current[seat]) warn("餐车已掉头，请重新点一下目标工位");
    }
  }, [d.swapped]);
  useEvents(p, (e) => {
    if (e.kind === "kitchen-pos") {
      const { seat, x, y, correction } = e.data;
      // The other seat can be on this same screen. Never overwrite either
      // local prediction with an old echo of an accepted move.
      if (!localSeats.includes(seat) || correction) {
        positions.current[seat] = { x, y };
        walk.current[seat] = null;
      }
    }
  });
  const flush = (seat: number) => {
    const cur = latest.current;
    if (cur.disabled) return;
    const transport = seat === cur.seat ? cur.transport : cur.local!.transport;
    transport.send({
      t: "stream",
      run: cur.view.run,
      kind: "cur",
      data: { ...positions.current[seat] },
    });
  };
  const act = (seat: number, c: string, payload: any = {}) => {
    if (latest.current.disabled) return Promise.resolve(false);
    // Ordered on the same socket: interaction uses the final visible position.
    if (c === "interact") {
      if (interactionHint(seat, nearest(seat))) return Promise.resolve(false);
      walk.current[seat] = null;
      flush(seat);
      moving.current[seat] = false;
    }
    return seat === p.seat
      ? send(c, payload)
      : p.local!.send({ type: "game", run: p.view.run, command: c, payload });
  };
  const nearest = (seat: number) => {
    // A route may pass another counter of the same type. Only offer the
    // action once the chef has reached and faced the selected counter.
    if (walk.current[seat]) return;
    const pos = positions.current[seat],
      [fx, fy] = facing.current[seat];
    return [...latest.current.view.data.stations]
      .filter(
        (s: any) =>
          Math.hypot(s.x - pos.x, s.y - pos.y) <= kitchenReach &&
          (s.x - pos.x) * fx + (s.y - pos.y) * fy >= -0.15,
      )
      .sort(
        (a: any, b: any) =>
          Number(b.id === preferred.current[seat]) -
            Number(a.id === preferred.current[seat]) ||
          Math.hypot(a.x - pos.x, a.y - pos.y) -
            Math.hypot(b.x - pos.x, b.y - pos.y),
      )[0];
  };
  function interactionHint(seat: number, station?: Station) {
    if (!station) return "走近并面向工作台";
    const { view, now } = latest.current;
    const state = view.data;
    const id = station.id,
      index = Number(id.at(-1));
    const held = state.players[seat].held;
    if (state.jobs[1 - seat]?.station === id) return "队友正在使用这个工作台";
    if (Object.hasOwn(foodIcons, id))
      return held ? "手里有东西，先放下再取食材" : "";
    if (id === "trash") return held ? "" : "手里没有要丢弃的东西";
    if (id.startsWith("handoff")) {
      if (!held && !state.handoffs[index]) return "传递台是空的";
    }
    if (id.startsWith("board")) {
      if (state.boards[index]) return held ? "空手才能切菜或取走食材" : "";
      if (!held || held.kind === "bread" || held.stage !== "raw")
        return "先拿待切的番茄、生菜或肉饼";
    }
    if (id.startsWith("pan") || id === "pot") {
      const pot = id === "pot";
      const cooker = pot ? state.pot : state.pans[index];
      if (!cooker)
        return held?.kind === "meat" && held.stage === "chopped"
          ? ""
          : "先把肉饼切好再下锅";
      if (held) return "空手才能从锅里取出食材";
      const left =
        (pot ? cookingTimes.pot : cookingTimes.pan).ready - (now - cooker.at);
      return left > 0
        ? "还没煮好，约 " + Math.ceil(left / 1000) + " 秒后可取"
        : "";
    }
    if (id.startsWith("plate")) {
      const plate = state.plates[index];
      if (held?.kind === "plate") return plate ? "这里已经有盘子" : "";
      if (!plate) return "这里没有盘子";
      if (held && plate.dirty) return "先把盘子洗干净";
      if (held?.stage === "burned") return "烧焦的食材请丢进垃圾桶";
      if (
        held &&
        plate.foods.some((food: { kind: string }) => food.kind === held.kind)
      )
        return "盘里已经有这种食材";
    }
    if (id === "sink" && (held?.kind !== "plate" || !held.dirty))
      return "拿着脏盘子才能清洗";
    if (id.startsWith("cake") && state.cakeDone) return "蛋糕已经做好了";
    if (id === "serve") {
      if (held?.kind !== "plate") return "请拿着装好菜的盘子来出餐";
      if (held.dirty) return "先把盘子洗干净";
      if (
        !state.orders.some(
          (order: { deadline: number; kind: Recipe }) =>
            now < order.deadline && matchesKitchenOrder(order.kind, held.foods),
        )
      )
        return "盘里的食材或做法与当前订单不符";
    }
    return "";
  }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (typing(e.target)) return;
      const keys: Record<string, number[]> = {
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
      };
      const seat = p.local && e.key.startsWith("Arrow") ? p.local.seat : p.seat;
      if (keys[e.key]) {
        e.preventDefault();
        dirs.current[seat] = keys[e.key];
        facing.current[seat] = keys[e.key];
      }
      if (!e.repeat && [" ", "Enter"].includes(e.key)) {
        e.preventDefault();
        const who = p.local && e.key === "Enter" ? p.local.seat : p.seat;
        const s = nearest(who);
        if (s) void act(who, "interact", { station: s.id });
      }
    };
    const up = (e: KeyboardEvent) => {
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(e.key)
      )
        dirs.current[
          p.local && e.key.startsWith("Arrow") ? p.local.seat : p.seat
        ] = [0, 0];
      if ([" ", "Enter"].includes(e.key))
        void act(
          p.local && e.key === "Enter" ? p.local.seat : p.seat,
          "cancel",
        );
    };
    const blur = () => {
      walk.current = [null, null];
      dirs.current = [
        [0, 0],
        [0, 0],
      ];
      for (const seat of localSeats) {
        flush(seat);
        void act(seat, "cancel");
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [p.view.run, p.local?.token]);
  useFrame((time) => {
    const dt = Math.min(0.05, (time - (last.current || time)) / 1000);
    last.current = time;
    if (latest.current.disabled) {
      walk.current = [null, null];
      dirs.current = [
        [0, 0],
        [0, 0],
      ];
      return;
    }
    for (const seat of localSeats) {
      const pos = positions.current[seat];
      let [dx, dy] = dirs.current[seat];
      if (dx || dy) {
        walk.current[seat] = null;
        preferred.current[seat] = "";
      }
      const plan = walk.current[seat];
      if (plan) {
        const next = plan.steps[0],
          delta = Math.hypot(next.x - pos.x, next.y - pos.y);
        if (delta <= dt * 4) {
          pos.x = next.x;
          pos.y = next.y;
          plan.steps.shift();
          if (!plan.steps.length) {
            facing.current[seat] = [
              plan.target.x - pos.x,
              plan.target.y - pos.y,
            ];
            preferred.current[seat] = plan.target.id;
            walk.current[seat] = null;
            if (!moving.current[seat]) flush(seat);
          } else {
            dx = plan.steps[0].x - pos.x;
            dy = plan.steps[0].y - pos.y;
          }
        } else {
          dx = (next.x - pos.x) / delta;
          dy = (next.y - pos.y) / delta;
          facing.current[seat] = [dx, dy];
          const x = pos.x + dx * 4 * dt,
            y = pos.y + dy * 4 * dt;
          if (walkable(x, y, d.stations, d.bar)) {
            pos.x = x;
            pos.y = y;
          } else walk.current[seat] = null;
        }
      } else {
        const x = pos.x + dx * 4 * dt,
          y = pos.y + dy * 4 * dt;
        if (walkable(x, y, d.stations, d.bar)) {
          pos.x = x;
          pos.y = y;
        }
      }
      if (moving.current[seat] && !dx && !dy) flush(seat);
      moving.current[seat] = !!(dx || dy);
      if (time - sent.current >= 66 && (dx || dy)) {
        const transport = seat === p.seat ? p.transport : p.local!.transport;
        transport.send({
          t: "stream",
          run: p.view.run,
          kind: "cur",
          data: { x: pos.x, y: pos.y },
        });
      }
    }
    if (time - sent.current >= 66) sent.current = time;
    render(time);
  });
  const label = (item: any) =>
    !item
      ? "空手"
      : item.kind === "plate"
        ? item.dirty
          ? "🫧 脏盘子"
          : "🍽️ " +
            item.foods
              .map((f: any) => foodIcons[f.kind as keyof typeof foodIcons])
              .join("")
        : foodIcons[item.kind as keyof typeof foodIcons] +
          " " +
          (
            {
              raw: "待处理",
              chopped: "已切",
              cooked: "煎好",
              boiled: "煮好",
              burned: "烧焦",
            } as any
          )[item.stage];
  const chef = p.local ? pilot : p.seat;
  const [ask,markStation]=useState(false),[manual,toggle]=useState(false);
  const requested=d.flags[1-chef];
  const go=(station:Station)=>{
    preferred.current[chef]="";
    const plan=route(positions.current[chef],station,d.stations,d.bar);
    walk.current[chef]=plan;
    warn(plan?"":"吧台隔开两边，请搭档从交接台传来");
  };
  const theme = kitchenThemes[d.level] || kitchenThemes[0],
    mine = nearestIds(),
    left = d.endless ? null : Math.max(0, Math.ceil((d.endsAt - p.now) / 1000)),
    stageMark: Record<string, string> = {
      chopped: "🔪",
      cooked: "🔥",
      boiled: "♨️",
      burned: "💥",
      raw: "",
    };
  function nearestIds() {
    return new Set(localSeats.map((seat) => nearest(seat)?.id).filter(Boolean));
  }
  const content = (s: any): string => {
    const n = Number(s.id.at(-1));
    if (s.id.startsWith("board"))
      return d.boards[n]
        ? foodIcons[d.boards[n].kind as keyof typeof foodIcons]
        : "";
    if (s.id.startsWith("pan"))
      return d.pans[n]
        ? foodIcons[d.pans[n].item.kind as keyof typeof foodIcons]
        : "";
    if (s.id === "pot")
      return d.pot ? foodIcons[d.pot.item.kind as keyof typeof foodIcons] : "";
    if (s.id.startsWith("plate")) {
      const plate = d.plates[n];
      return !plate
        ? ""
        : plate.dirty
          ? "🫧"
          : plate.foods
              .map((f: any) => foodIcons[f.kind as keyof typeof foodIcons])
              .join("");
    }
    if (s.id.startsWith("handoff")) {
      const it = d.handoffs[n];
      return it
        ? it.kind === "plate"
          ? "🍽️"
          : foodIcons[it.kind as keyof typeof foodIcons]
        : "";
    }
    return "";
  };
  const orders = d.orders as { id: number; kind: Recipe; deadline: number }[];
  const order =
    orders.find((o) => o.id === ticket && o.deadline > p.now) ??
    orders.find((o) => o.deadline > p.now);
  const featured = orders.find((t) => t.id === d.rush?.id) ?? order;
  const guide = order
    ? prepGuide(
        order.kind,
        d.plates,
        d.players[chef].held,
        d.boards,
        d.handoffs,
        d.bar
          ? positions.current[chef].x < 4
            ? "left"
            : "right"
          : undefined,
      )
    : null;
  const beltHint = !order || !guide
    ? "等待下一张订单"
    : guide.done === recipes[order.kind].foods.length
      ? "餐点已备齐 · " + guide.task
      : d.remaining
        ? "选订单后点食材，搭档加工装盘"
        : "快速传菜已用完，去工位手动备齐剩余食材";
  const box=d.cargo
  const canLoad=(kind:string)=>{
    if(!order||!d.remaining)return false
    const needs:readonly string[]=recipes[order.kind].foods
    return needs.some(x=>x.startsWith(kind+":"))&&d.plates.some((p:any)=>p&&!p.dirty&&p.foods.every((f:any)=>f.kind!==kind&&needs.includes(f.kind+":"+f.stage)))
  }
  const names:Record<string,string>={tomato:"番茄",lettuce:"生菜",meat:"肉饼",bread:"面包"}
  const busy = (s: any) =>
    (s.id.startsWith("pan") && d.pans[Number(s.id.at(-1))]) ||
    (s.id === "pot" && d.pot);
  return (
    <section
      class={"couple-new-stage kitchen-stage diner-map57 case-paper kitchen-" + theme.id}
      data-testid="kitchen-stage"
    >
      <header class="kitchen-top">
        <div>
          <b>
            {d.levelName}
          </b>
          <small>{theme.sub}</small>
        </div>
        <div class="kitchen-score">
          <b>{d.score}</b>
          <small>
            分
            {d.combo > 1
              ? ` · 🔥×${(1 + (d.combo - 1) * 0.125).toFixed(2)}`
              : ""}
          </small>
        </div>
        <span
          class={
            "kitchen-clock" + (left !== null && left <= 20 ? " urgent" : "")
          }
        >
          {left === null ? "∞ 超时 " + d.missed + "/5" : left + " 秒"}
        </span>
      </header>
      <div class="kitchen-rail">
        {d.orders.map((o: any) => {
          const r = recipes[o.kind as keyof typeof recipes],
            k = Math.max(0, Math.min(1, (o.deadline - p.now) / 60000));
          return (
            <button
              class={
                "kitchen-ticket" +
                (d.rush?.id === o.id ? " special" : "") +
                (k < 0.25 ? " late" : "")
              }
              aria-pressed={order?.id === o.id}
              onClick={() => setTicket(ticket === o.id ? null : o.id)}
              disabled={o.deadline <= p.now}
            >
              <b>{r.name}</b>
              <span class="ticket-foods">
                {r.foods.map((f) => {
                  const [kind, stage] = f.split(":");
                  return (
                    <i>
                      <Pantry
                        id={kind}
                        label={foodIcons[kind as keyof typeof foodIcons]}
                      />
                      <sub>{stageMark[stage]}</sub>
                    </i>
                  );
                })}
              </span>
              <small>
                {r.foods
                  .map((f) => {
                    const [kind, stage] = f.split(":");
                    return (
                      (
                        {
                          raw: "",
                          chopped: "切",
                          cooked: "煎",
                          boiled: "煮",
                        } as Record<string, string>
                      )[stage] +
                      (
                        {
                          tomato: "番茄",
                          lettuce: "生菜",
                          meat: "肉饼",
                          bread: "面包",
                        } as Record<string, string>
                      )[kind]
                    );
                  })
                  .join(" + ")}
              </small>
              <em style={{ width: k * 100 + "%" }} />
            </button>
          );
        })}
        {!d.orders.length && <p class="muted">订单马上来…</p>}
      </div>
      <div class="diner57">
        <div class="awning"></div>
        <div class="counter"><b>传菜台 · 余 {d.remaining} 份</b><span>{box?names[box.kind]+" · "+Math.max(0,Math.ceil((box.until-p.now)/1000))+" 秒":d.receipt||"出餐后补货"}</span></div>
        {!box?<div class="belt">{["lettuce","tomato","meat","bread"].map(kind=><button disabled={p.disabled||!canLoad(kind)} data-kind={kind} onClick={()=>act(chef,"load",{id:order!.id,kind,seq:d.boxes})}>
          <Pantry id={kind} label={names[kind]}/>{names[kind]}</button>)}</div>:box.by===chef&&!p.local?<div class="belt">
          <div style={{left:(1-Math.max(0,(box.until-p.now)/(d.beltTime*1000)))*65+"%"}}><Pantry id={box.kind} label={names[box.kind]}/></div>
          <button disabled={p.disabled} onClick={()=>act(chef,"recall",{seq:box.seq,id:box.id})}>撤回</button>
          </div>:<div class="belt prep">{["raw","chopped","cooked","boiled"].map((stage,i)=><button data-stage={stage} disabled={p.disabled} onClick={()=>act(1-box.by,"prepare",{id:box.id,seq:box.seq,stage})}>
          <svg viewBox="0 0 58 30"><path d={["M5 11Q6 27 29 27Q51 27 53 11Z","M4 27H54V25H4ZM9 8H37V22H14ZM37 8H52V13H37Z","M4 12H43Q43 25 25 25Q5 25 4 12M43 12L56 5","M9 11H49V24H9ZM6 8H52L43 5H15ZM27 5V2H31V5Z"][i]} fill="#679aa4" stroke="#443737" stroke-width="2"/></svg>
          {["原样","切片","香煎","水煮"][i]}</button>)}</div>}
        <small>{box?box.by===chef&&!p.local?"等搭档加工 · 自动装入 "+(box.plate+1)+" 号盘":"为"+names[box.kind]+"选工序，选错订单扣 3 秒":beltHint}</small>
      </div>
      {order && guide && (
        <div class="kitchen-brief">
          <b>
            {recipes[order.kind].name} ·{" "}
            {Math.max(0, Math.ceil((order.deadline - p.now) / 1000))}s
          </b>
          <span>{guide.task}</span>
          <small>
            装盘 {guide.done}/{recipes[order.kind].foods.length}
          </small>
        </div>
      )}
      {d.cakeLabel && !d.cakeDone && (
        <div class="kitchen-cake-progress">
          <span>🎂 <span class="cake-title">纪念日大订单</span></span>
          <div>
            {Array.from({ length: 6 }, (_, i) => (
              <i
                class={i < d.cakeStep ? "done" : i === d.cakeStep ? "now" : ""}
              />
            ))}
          </div>
          <small>
            {d.cakeStep + 1}/6 {d.cakeLabel} · 分站两台按住
          </small>
        </div>
      )}
      <details class="kitchen57-more"><summary>订单加急 · 呼叫搭档</summary>
      {featured && (
        <div class="rush-line">
          <b>
            {recipes[featured.kind].name} ·{" "}
            {d.rush?.active ? "加急中" : "减 " + d.cost + " 秒"} / +{d.bonus} 分
          </b>
          {d.rush?.active ? (
            <span>已完成 {d.rushWon} 单加急</span>
          ) : (
            localSeats.map((n) => {
              const cancel = d.rush?.proposed === n;
              return (
                <button
                  disabled={
                    p.disabled ||
                    (!cancel &&
                      featured.deadline <= p.now + d.cost * 1000 + 3000)
                  }
                  onClick={() => {
                    setTicket(featured.id);
                    void act(n, "rush", { id: featured.id, cancel });
                  }}
                >
                  {p.local ? n + 1 + "号 " : ""}
                  {cancel ? "撤回提议" : d.rush ? "同意加急" : "提议加急"}
                </button>
              );
            })
          )}
        </div>
      )}
      <div class="order-call">
       <button disabled={p.disabled} aria-pressed={ask} onClick={()=>markStation(!ask)}>{ask?"点工位呼叫":"请 TA 帮忙"}</button>
       {requested?<button disabled={p.disabled} onClick={()=>{const target=d.stations.find((s:Station)=>s.id===requested);if(target)go(target)}}>去 TA 指的{stationName[requested.replace(/\d$/,"")]}</button>:<span>{d.flags[chef]?"再标同处可撤销":"标出站点，搭档可一键赶到"}</span>}
      </div>
      </details>
      <div class={"kitchen-map" + (p.local ? " shared-map" : "")}>
        <svg class="kitchen-tiles" viewBox="0 0 320 320" aria-hidden="true">
          <defs>
            <pattern
              id="cafe-floor"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <rect width="40" height="40" fill="#d5b28a"/>
              <path d="M0 0H20V20H0M20 20H40V40H20Z" fill="#ebcca6"/>
              <path d="M0 20H40M20 0V40M0 0H40V40" stroke="#bfa07b" fill="none"/>
              <path d="M2 2H18M22 22H38M2 22H18M22 2H38" stroke="#ffe3ab" stroke-width="2" opacity=".75"/>
              <path d="M6 7H15M8 14H18M24 28H36M24 10H37M2 26H12" stroke="#98694645"/>
            </pattern>
          </defs>
          <rect width="320" height="320" fill="url(#cafe-floor)" />
          <path d="M0 0H320V34H0ZM0 287H320V320H0ZM0 35H29V286H0ZM291 35H320V286H291Z" fill="#526d78" stroke="#506877" stroke-width="2"/>
          {[12,287].map(y=><g transform={"translate(0 "+y+")"}><path d="M0 0H320M0 19H320" stroke="#b6c8c1" stroke-width="2"/>{Array.from({length:15},(_,i)=><circle cx={12+21*i} cy="10" r="5" fill="#526d78" stroke="#a5ba94"/>)}</g>)}
          <rect x="82" y="74" width="156" height="172" rx="47" fill="#be7153" stroke="#985741" stroke-width="3"/>
          <rect x="92" y="84" width="136" height="152" rx="37" fill="#b2644b" stroke="#f4ce9d" stroke-width="3" stroke-dasharray="6 5"/>
          <ellipse cx="160" cy="159" rx="53" ry="45" fill="#f3b766"/>
          <path d="M116 154C114 119 204 119 204 154Z" fill="#ea9944" stroke="#62322a" stroke-width="3"/>
          <path d="M116 154L127 161L139 154L154 163L175 154L187 161L204 154" fill="#92bf59" stroke="#417141" stroke-width="4"/>
          <rect x="117" y="163" width="86" height="13" rx="6" fill="#793f30"/>
          <path d="M116 176H204Q204 190 191 190H129Q116 190 116 176" fill="#f4a249" stroke="#62322a" stroke-width="3"/>
          {[135,148,160,177,185].map(x=><ellipse cx={x} cy={135+Math.abs(158-x)*.35} rx="2" ry="4" fill="#fff4cd"/>)}
        </svg>
        {d.bar && <div class="kitchen-bar" />}
        <svg class="kitchen-route" viewBox="0 0 8 8" aria-hidden="true">
          {localSeats.map((seat) => {
            const plan = walk.current[seat];
            if (!plan) return null;
            const pts = [positions.current[seat], ...plan.steps, plan.target]
              .map((v) => [v.x + 0.5, v.y + 0.5].join(","))
              .join(" ");
            return (
              <g stroke-linecap="round" fill="none">
                <polyline points={pts} stroke="#fff9e4" stroke-width=".16" />
                <polyline
                  points={pts}
                  stroke={seat ? "#245f96" : "#be3a35"}
                  stroke-dasharray=".08 .22"
                  stroke-width=".105"
                />
              </g>
            );
          })}
        </svg>
        {d.stations.map((s: any) => (
          <button
            type="button"
            disabled={p.disabled}
            aria-label={
              "走到" +
              stationName[s.id.replace(/\d$/, "")] +
              s.id.replace(/\D/g, "")
            }
            onClick={() => {
              if(ask){void act(chef,"flag",{id:s.id});markStation(false);return}
              go(s);
            }}
            class={
              "kitchen-station st-" +
              s.id.replace(/\d$/, "") +
              (mine.has(s.id) ? " near" : "") +
              (guide?.stations.includes(s.id) &&
              (!d.bar || (positions.current[p.seat].x - 4) * (s.x - 4) >= 0) &&
              !interactionHint(p.seat, s)
                ? " needed"
                : "") +
              (busy(s) ? " busy" : "")
            }
            style={{
              left: (s.x / 8) * 100 + "%",
              top: (s.y / 8) * 100 + "%",
            }}
            title={s.id}
          >
            {(requested===s.id||d.flags[chef]===s.id)&&<em class="chef-flag">{requested===s.id?"TA":"我"}</em>}
            <span class="st-icon">
              <Pantry id={s.id} label={s.label} />
            </span>
            <small>{stationName[s.id.replace(/\d$/, "")]}</small>
            {content(s) && <span class="st-content">{content(s)}</span>}
          </button>
        ))}
        {positions.current.map((v: any, i: number) => {
          const prof = p.room.profiles[i as 0 | 1],
            held = d.players[i]?.held;
          return (
            <span
              data-x={v.x}
              data-y={v.y}
              class={
                "chef player-" +
                i +
                (chef === i ? " pilot" : "") +
                (moving.current[i] ? " stepping" : "")
              }
              onClick={
                p.local
                  ? () => {
                      setPilot(i as 0 | 1);
                      warn("");
                    }
                  : undefined
              }
              style={{
                left: (v.x / 8) * 100 + "%",
                top: (v.y / 8) * 100 + "%",
              }}
            >
              <span
                class="chef-ring"
                style={{
                  transform:
                    "rotate(" +
                    Math.atan2(facing.current[i][1], facing.current[i][0]) +
                    "rad)",
                }}
              />
              <span class="chef-hat" aria-hidden="true" />
              <Critter
                avatar={prof?.avatar}
                color={prof?.color || (i ? "#4D9DFF" : "#FF6B6B")}
                mood={d.jobs[i] ? "wow" : "joy"}
                shadow={false}
                size={40}
              />
              {held && (
                <span class="chef-held">{label(held).split(" ")[0]}</span>
              )}
              {d.jobs[i] && (
                <span class="chef-job">
                  <i
                    style={{
                      width:
                        Math.min(100, ((p.now - d.jobs[i].at) / 2000) * 100) +
                        "%",
                    }}
                  />
                </span>
              )}
            </span>
          );
        })}
        {pops.map((x) => (
          <span key={x.id} class="kitchen-pop">
            +{x.value}
          </span>
        ))}
      </div>
      <div class={"kitchen-pads" + (localSeats.length > 1 ? " two" : "")}>
        {localSeats.map((seat) => {
          const destination = walk.current[seat]?.target,
            station = nearest(seat),
            hint = destination ? "正在前往工作台" : interactionHint(seat, station),
            exchange = station?.id.startsWith("handoff") && d.players[seat].held && d.handoffs[Number(station.id.at(-1))];
          return (
            <div class={"kitchen-controls"+(manual?" steering":"")}>
              <b>
                {p.local ? nickname(p,seat) : "你"} · {label(d.players[seat].held)}
              </b>
              <div class="kitchen-pad-row">
                <button class="steer57" aria-pressed={manual} onClick={()=>toggle(!manual)}>{manual?"收起":"方向键"}</button>
                <div
                  role="group"
                  aria-label={"玩家" + (seat + 1) + "摇杆"}
                  class="kitchen-dpad"
                >
                  {[
                    [0, -1, "↑", "up"],
                    [-1, 0, "←", "left"],
                    [1, 0, "→", "right"],
                    [0, 1, "↓", "down"],
                  ].map(([x, y, t, cls]) => (
                    <button
                      class={"dpad-" + cls}
                      disabled={p.disabled}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        dirs.current[seat] = [Number(x), Number(y)];
                        facing.current[seat] = dirs.current[seat];
                      }}
                      onPointerUp={() => (dirs.current[seat] = [0, 0])}
                      onPointerCancel={() => (dirs.current[seat] = [0, 0])}
                      onLostPointerCapture={() => (dirs.current[seat] = [0, 0])}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <button
                  class="primary kitchen-act"
                  aria-label={exchange ? "交换物品" : "操作" + (station?.label || " · 面向工作台")}
                  aria-describedby={
                    hint && station ? "kitchen-action-hint-" + seat : undefined
                  }
                  disabled={p.disabled || !!hint}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const s = nearest(seat);
                    if (s) void act(seat, "interact", { station: s.id });
                  }}
                  onPointerUp={() => void act(seat, "cancel")}
                  onPointerCancel={() => void act(seat, "cancel")}
                  onLostPointerCapture={() => void act(seat, "cancel")}
                >
                  <span>{destination?.label || station?.label || "→"}</span>
                  <small>
                    {destination ? "前往中" : exchange ? "交换" : station
                      ? stationName[station.id.replace(/\d$/, "")]
                      : "点工作台"}
                  </small>
                </button>
              </div>
              {hint && station && (
                <small id={"kitchen-action-hint-" + seat} class="kitchen-help">
                  {hint}
                </small>
              )}
            </div>
          );
        })}
      </div>
      <p class="muted kitchen-help">
        {warning ||
          (p.local ? "点厨师换人，再点工作台寻路。" : "点工作台走近，")}
        切菜、洗碗按住两秒。
      </p>
    </section>
  );
}
