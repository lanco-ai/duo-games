import { BaseEngine } from "./base";
import { mulberry32 } from "../../shared/rng";
import { integer } from "../../shared/text";
import { unlockedLevel, unlockNext } from "../../shared/games/progress";
import {
  kitchenLevels,
  kitchenStations,
  walkable,
  recipes,
  kitchenReach,
  cookingTimes,
  matchesKitchenOrder,
  cakeSteps,
  type FoodKind,
  type Recipe,
} from "../../shared/games/coop-kitchen/levels";
import type { Seat } from "../../shared/protocol";
import type { EngineContext, GameOptions } from "../../shared/games/types";
type Food = {
  kind: FoodKind;
  stage: "raw" | "chopped" | "cooked" | "boiled" | "burned";
  cuts: number;
};
type Plate = { kind: "plate"; foods: Food[]; dirty: boolean };
type Item = Food | Plate;
type Job = { station: string; at: number };
type Pan = { item: Food; at: number } | null;
export class CoopKitchen extends BaseEngine {
  level: number;
  endless: boolean;
  rand: () => number;
  swapped = false;
  nextSwap: number;
  endsAt: number;
  orders: { id: number; kind: Recipe; deadline: number }[] = [];
  nextOrder = 0;
  rush: { id: number; proposed: Seat; active: boolean; tier: number } | null =
    null;
  rushWon = 0;
  flags=["",""];
  cargo:{by:Seat;kind:FoodKind;id:number;plate:number;until:number;seq:number}|null=null
  boxes=0
  loaded=0
  receipt=""
  get capacity(){return this.level>=2?1:2}
  get beltTime(){return [12,10,9,8,7][this.level]}
  private slot(id:number,kind:FoodKind){
    const order=this.orders.find(o=>o.id===id)
    if(!order)return -1
    const needs:readonly string[]=recipes[order.kind].foods
    if(!needs.some(s=>s.startsWith(kind+":")))return -1
    return [0,1].filter(i=>{
      const plate=this.plates[i]
      return plate&&!plate.dirty&&plate.foods.every(f=>f.kind!==kind&&needs.includes(f.kind+":"+f.stage))
    }).sort((a,b)=>this.plates[b]!.foods.length-this.plates[a]!.foods.length)[0]??-1
  }
  get tier() {
    // A different ticket can be served while the partner is deciding.
    return (
      this.rush?.tier ?? Math.min(2, Math.floor((this.level + this.served) / 2))
    );
  }
  get bonus() {
    return 35 + 15 * this.tier;
  }
  get cost() {
    return 8 + this.tier * 4;
  }

  players: [
    { x: number; y: number; held: Item | null },
    { x: number; y: number; held: Item | null },
  ] = [
    { x: 1, y: 3, held: null },
    { x: 6, y: 3, held: null },
  ];
  boards: [Food | null, Food | null] = [null, null];
  pans: [Pan, Pan] = [null, null];
  pot: Pan = null;
  plates: [Plate | null, Plate | null] = [
    { kind: "plate", foods: [], dirty: false },
    { kind: "plate", foods: [], dirty: false },
  ];
  handoffs: [Item | null, Item | null] = [null, null];
  jobs: [Job | null, Job | null] = [null, null];
  credits = [0.5, 0.5];
  movedAt: number[];
  score = 0;
  served = 0;
  missed = 0;
  nextSpawn = 0;
  combo = 0;
  cakeStep = 0;
  cakeDone = false;
  contributions = [
    { cuts: 0, served: 0, passed: 0 },
    { cuts: 0, served: 0, passed: 0 },
  ];
  constructor(
    run: string,
    o: GameOptions,
    seed: number,
    at: number,
    c: EngineContext,
  ) {
    super("coop-kitchen", run, o, seed, at, c);
    const unlocked = unlockedLevel(c, this.id, 6);
    this.endless = o.level === "endless" && unlocked === 6;
    this.level = this.endless
      ? 4
      : Math.max(0, Math.min(unlocked - 1, 4, Number(o.level || 1) - 1));
    this.rand = mulberry32(seed);
    this.endsAt = at + kitchenLevels[this.level].seconds * 1000;
    this.nextSwap = at + 30000;
    this.nextSpawn = at + this.spawnGap();
    this.movedAt = [at, at];
    if (this.level === 4) this.players[1].y = 4;
    this.addOrder(at);
    this.addOrder(at);
  }
  // New tickets keep arriving (up to four) so a level builds up pressure
  // instead of staying at exactly two orders the whole time.
  spawnGap() {
    const base = [35000, 30000, 26000, 23000, 21000][this.level] ?? 21000;
    return this.endless
      ? Math.max(12000, base - Math.floor(this.served / 3) * 1000)
      : base;
  }
  get stations() {
    return kitchenStations(this.level, this.swapped);
  }
  view(_seat?: Seat, now = this.startAt) {
    return {
      level: this.level,
      rush: this.rush,
      rushWon: this.rushWon,flags:this.flags,
      cargo:this.cargo,receipt:this.receipt,boxes:this.boxes,remaining:this.capacity-this.loaded,beltTime:this.beltTime,
      cost: this.cost,
      bonus: this.bonus,
      levelName: kitchenLevels[this.level].name,
      bar: kitchenLevels[this.level].bar,
      swapped: this.swapped,
      players: this.players,
      stations: this.stations,
      boards: this.boards,
      pans: this.pans,
      pot: this.pot,
      plates: this.plates,
      handoffs: this.handoffs,
      jobs: this.jobs,
      orders: this.orders,
      score: this.score,
      served: this.served,
      missed: this.missed,
      endsAt: this.endsAt,
      endless: this.endless,
      combo: this.combo,
      cakeStep: this.cakeStep,
      cakeLabel: kitchenLevels[this.level].cake
        ? cakeSteps[this.cakeStep]
        : null,
      cakeDone: this.cakeDone,
      now,
      contributions: this.contributions,
    };
  }
  move(seat: Seat, x: number, y: number, now: number) {
    const player = this.players[seat],
      distance = Math.hypot(x - player.x, y - player.y);
    this.credits[seat] = Math.min(
      2,
      this.credits[seat] + Math.max(0, now - this.movedAt[seat]) * 0.004,
    );
    this.movedAt[seat] = now;
    if (
      distance > 2 ||
      distance > this.credits[seat] ||
      !walkable(x, y, this.stations, kitchenLevels[this.level].bar)
    )
      return false;
    for (let i = 1; i <= Math.ceil(distance * 12); i++) {
      const t = i / Math.ceil(distance * 12);
      if (
        !walkable(
          player.x + (x - player.x) * t,
          player.y + (y - player.y) * t,
          this.stations,
          kitchenLevels[this.level].bar,
        )
      )
        return false;
    }
    if (
      kitchenLevels[this.level].bar &&
      Math.sign(player.x - 4) !== Math.sign(x - 4)
    )
      return false;
    this.credits[seat] -= distance;
    player.x = x;
    player.y = y;
    if (distance > 0.000001) this.jobs[seat] = null;
    return true;
  }
  stream(seat: Seat, kind: string, p: any, now: number) {
    if (kind !== "cur" || this.result) return;
    const x = Number(p?.x),
      y = Number(p?.y);
    if (this.move(seat, x, y, now))
      this.ctx.emit("kitchen-pos", { seat, x, y }, seat === 0 ? 1 : 0, true);
    else
      this.ctx.emit(
        "kitchen-pos",
        // One screen can control both chefs using its primary subscription.
        // Both views need the authoritative position on a rejected move.
        {
          seat,
          x: this.players[seat].x,
          y: this.players[seat].y,
          correction: true,
        },
        undefined,
        false,
      );
  }
  near(seat: Seat, id: string) {
    const s = this.stations.find((s) => s.id === id),
      p = this.players[seat];
    if (!s) throw Error("STALE");
    if (Math.hypot(p.x - s.x, p.y - s.y) > kitchenReach)
      throw Error("KITCHEN_DISTANCE");
    return s;
  }
  act(seat: Seat, cmd: string, p: any, now: number) {
    if (this.result) throw Error("INVALID");
    if(cmd==="load"||cmd==="prepare"||cmd==="recall"){
      const order=this.orders.find(o=>o.id===p?.id)
      if(!order||!p||now>=order.deadline||(!this.endless&&now>=this.endsAt))throw Error("STALE")
      if(cmd==="load"){
        if(this.cargo||this.loaded>=this.capacity||p.seq!==this.boxes||!["meat","lettuce","bread","tomato"].includes(p.kind))throw Error("INVALID")
        const plate=this.slot(order.id,p.kind)
        if(plate===-1)throw Error("KITCHEN_ORDER")
        this.cargo={id:order.id,kind:p.kind,plate,by:seat,until:now+this.beltTime*1000,seq:++this.boxes}
        this.receipt=""
        return true
      }
      const q=this.cargo
      if(!q||q.seq!==p.seq||q.until<=now||q.id!==order.id)throw Error("STALE")
      if(cmd==="recall"){
        if(q.by!==seat)throw Error("INVALID")
        this.cargo=null
        this.receipt="已退回食材"
        return true
      }
      if(seat===q.by||!["raw","chopped","boiled","cooked"].includes(p.stage))throw Error("INVALID")
      const plate=this.plates[q.plate],needs:readonly string[]=recipes[order.kind].foods
      this.cargo=null
      if(!plate||plate.dirty||plate.foods.some(f=>f.kind===q.kind||!needs.includes(f.kind+":"+f.stage))){
        this.receipt="餐盘变动 · 请重发"
      }else if(!needs.includes(q.kind+":"+p.stage)){
        this.receipt="工序错误 · 订单扣 3 秒"
        order.deadline-=3000
      }else{
        plate.foods.push({kind:q.kind,stage:p.stage,cuts:p.stage==="raw"?0:2})
        this.contributions[q.by].passed++
        if (p.stage === "chopped") this.contributions[seat].cuts++;
        this.receipt="已装入 "+(q.plate+1)+" 号餐盘"
        this.loaded++
      }
      return true
    }
    if(cmd==="flag"){
      if(!this.stations.some(s=>s.id===p?.id))throw Error("INVALID");
      this.flags[seat]=this.flags[seat]===p.id?"":p.id;
      return true;
    }
    if (cmd === "rush") {
      const o = this.orders.find((o) => o.id === p?.id);
      if (
        !o ||
        this.rush?.active ||
        now >= o.deadline ||
        (!this.endless && now >= this.endsAt)
      )
        throw Error("STALE");
      if (
        p?.cancel === true &&
        this.rush?.id === o.id &&
        this.rush.proposed === seat
      ) {
        this.rush = null;
        return true;
      }
      if (p?.cancel === true) throw Error("STALE");
      if (o.deadline <= now + this.cost * 1000 + 3000) throw Error("INVALID");
      if (!this.rush) {
        this.rush = {
          id: o.id,
          proposed: seat,
          active: false,
          tier: this.tier,
        };
        return true;
      }
      if (this.rush.id !== o.id || this.rush.proposed === seat)
        throw Error("INVALID");
      this.rush.active = true;
      o.deadline -= this.cost * 1000;
      return true;
    }
    if (cmd === "move") {
      const dx = integer(p?.dx, -1, 1),
        dy = integer(p?.dy, -1, 1);
      if (Math.abs(dx) + Math.abs(dy) !== 1) throw Error("INVALID");
      return this.move(
        seat,
        this.players[seat].x + dx,
        this.players[seat].y + dy,
        now,
      );
    }
    if (cmd === "cancel") {
      if (!this.jobs[seat]) return false;
      this.tick(now);
      this.jobs[seat] = null;
      return true;
    }
    if (cmd !== "interact") throw Error("INVALID");
    const s = this.near(seat, p?.station),
      player = this.players[seat];
    if (this.jobs.some((j, i) => i !== seat && j?.station === s.id))
      throw Error("LOCKED");
    const n = Number(s.id.at(-1)) as 0 | 1;
    if (["tomato", "lettuce", "meat", "bread"].includes(s.id)) {
      if (player.held) throw Error("INVALID");
      player.held = { kind: s.id as FoodKind, stage: "raw", cuts: 0 };
      return true;
    }
    if (s.id === "trash") {
      if (!player.held) throw Error("INVALID");
      if (player.held.kind === "plate") {
        player.held.foods = [];
        player.held.dirty = this.level >= 2;
      } else player.held = null;
      return true;
    }
    if (s.id.startsWith("handoff")) {
      // A full counter must still be usable when both chefs have their hands full.
      const waiting = this.handoffs[n];
      if (!player.held && !waiting) throw Error("INVALID");
      this.handoffs[n] = player.held;
      player.held = waiting;
      if (waiting) this.contributions[seat].passed++;
      return true;
    }
    if (s.id.startsWith("board")) {
      const item = this.boards[n];
      if (
        !item &&
        player.held &&
        player.held.kind !== "plate" &&
        player.held.kind !== "bread" &&
        player.held.stage === "raw"
      ) {
        this.boards[n] = player.held;
        player.held = null;
        return true;
      }
      if (item && !player.held) {
        if (item.stage === "raw") this.jobs[seat] = { station: s.id, at: now };
        else {
          player.held = item;
          this.boards[n] = null;
        }
        return true;
      }
      throw Error("INVALID");
    }
    if (s.id.startsWith("pan") || s.id === "pot") {
      const pan = s.id === "pot" ? this.pot : this.pans[n];
      if (
        !pan &&
        player.held?.kind === "meat" &&
        player.held.stage === "chopped"
      ) {
        const v = { item: player.held, at: now };
        if (s.id === "pot") this.pot = v;
        else this.pans[n] = v;
        player.held = null;
        return true;
      }
      const times = s.id === "pot" ? cookingTimes.pot : cookingTimes.pan;
      if (pan && !player.held) {
        if (now - pan.at < times.ready) throw Error("KITCHEN_COOKING");
        pan.item.stage =
          now - pan.at >= times.burned
            ? "burned"
            : s.id === "pot"
              ? "boiled"
              : "cooked";
        player.held = pan.item;
        if (s.id === "pot") this.pot = null;
        else this.pans[n] = null;
        return true;
      }
      throw Error("INVALID");
    }
    if (s.id.startsWith("plate")) {
      const plate = this.plates[n];
      if (player.held?.kind === "plate") {
        if (plate) throw Error("LOCKED");
        this.plates[n] = player.held;
        player.held = null;
        return true;
      }
      if (!plate) throw Error("INVALID");
      if (player.held) {
        if (
          plate.dirty ||
          player.held.stage === "burned" ||
          plate.foods.some((f) => f.kind === player.held!.kind)
        )
          throw Error("INVALID");
        plate.foods.push(player.held);
        player.held = null;
        return true;
      }
      player.held = plate;
      this.plates[n] = null;
      return true;
    }
    if (s.id === "sink") {
      if (player.held?.kind !== "plate" || !player.held.dirty)
        throw Error("INVALID");
      this.jobs[seat] = { station: s.id, at: now };
      return true;
    }
    if (s.id.startsWith("cake")) {
      if (this.cakeDone) throw Error("INVALID");
      this.jobs[seat] = { station: s.id, at: now };
      return true;
    }
    if (s.id === "serve") {
      const plate = player.held;
      if (plate?.kind !== "plate" || plate.dirty) throw Error("KITCHEN_ORDER");
      const order = [...this.orders]
        .sort(
          (a, b) =>
            Number(b.id === this.rush?.id) - Number(a.id === this.rush?.id),
        )
        .find(
          (o) => now < o.deadline && matchesKitchenOrder(o.kind, plate.foods),
        );
      if (!order) throw Error("KITCHEN_ORDER");
      this.combo = Math.min(5, this.combo + 1);
      this.score += Math.round(
        recipes[order.kind].score * (1 + (this.combo - 1) * 0.125),
      );
      if (this.rush?.id === order.id) {
        if (this.rush.active) {
          this.score += this.bonus;
          this.rushWon++;
        }
        this.rush = null;
      }
      this.served++;
      this.loaded=0
      if(this.cargo?.id===order.id)this.cargo=null
      this.contributions[seat].served++;
      this.orders = this.orders.filter((o) => o.id !== order.id);
      plate.foods = [];
      plate.dirty = this.level >= 2;
      this.addOrder(now);
      return true;
    }
    throw Error("INVALID");
  }
  addOrder(now: number) {
    if (this.orders.length >= 4) return;
    const pool = kitchenLevels[this.level].recipes;
    this.orders.push({
      id: this.nextOrder++,
      kind: pool[Math.floor(this.rand() * pool.length)] as Recipe,
      deadline:
        now +
        Math.max(
          18000,
          60000 - (this.endless ? Math.floor(this.served / 3) * 1500 : 0),
        ),
    });
  }
  tick(now: number) {
    if (this.result) return false;
    let changed = false;
    if(this.cargo&&(now>=this.cargo.until||!this.orders.some(o=>o.id===this.cargo?.id&&o.deadline>now))){
      this.cargo=null;this.receipt="食材超时 · 请重发";changed=true
    }
    for (const seat of [0, 1] as Seat[]) {
      const j = this.jobs[seat];
      if (!j) continue;
      try {
        this.near(seat, j.station);
      } catch {
        this.jobs[seat] = null;
        continue;
      }
      if (now - j.at < 2000) continue;
      if (j.station.startsWith("board")) {
        const i = Number(j.station.at(-1)) as 0 | 1;
        if (this.boards[i]) {
          this.boards[i]!.stage = "chopped";
          this.boards[i]!.cuts = 3;
          this.contributions[seat].cuts++;
        }
        this.jobs[seat] = null;
        changed = true;
      } else if (j.station === "sink") {
        const item = this.players[seat].held;
        if (item?.kind === "plate") item.dirty = false;
        this.jobs[seat] = null;
        changed = true;
      }
    }
    if (
      this.jobs.every((j) => j?.station.startsWith("cake")) &&
      this.jobs[0]!.station !== this.jobs[1]!.station &&
      this.jobs.every((j) => now - j!.at >= 2000)
    ) {
      this.cakeStep++;
      this.jobs = [null, null];
      changed = true;
      if (this.cakeStep === cakeSteps.length) {
        this.cakeDone = true;
        this.score += 600;
        this.served++;
        this.contributions.forEach((c) => c.served++);
      }
    }
    for (const [pan, limit] of [
      [this.pans[0], cookingTimes.pan.burned],
      [this.pans[1], cookingTimes.pan.burned],
      [this.pot, cookingTimes.pot.burned],
    ] as const)
      if (pan && now - pan.at >= limit && pan.item.stage !== "burned") {
        pan.item.stage = "burned";
        changed = true;
      }
    const missed = this.orders.filter((o) => now >= o.deadline);
    if (missed.length) {
      if (missed.some((o) => o.id === this.rush?.id)) this.rush = null;
      this.missed += missed.length;
      this.score = Math.max(0, this.score - missed.length * 30);
      this.combo = 0;
      this.orders = this.orders.filter((o) => now < o.deadline);
      for (const _ of missed) this.addOrder(now);
      changed = true;
    }
    if (now >= this.nextSpawn) {
      this.nextSpawn = now + this.spawnGap();
      if (this.orders.length < 4) {
        this.addOrder(now);
        changed = true;
      }
    }
    if (kitchenLevels[this.level].swap && now >= this.nextSwap) {
      this.swapped = !this.swapped;
      this.nextSwap += 30000;
      // Only the ingredient counters move. Leave ongoing prep at fixed
      // stations intact unless the chef actually has to be relocated.
      const stations = this.stations;
      for (const seat of [0, 1] as const) {
        const player = this.players[seat];
        if (walkable(player.x, player.y, stations, false)) continue;
        // A moving ingredient counter may occupy the tile under a chef.
        // Find the nearest open tile on the new layout before accepting moves.
        let nearestDistance = Infinity;
        let next = { x: player.x, y: player.y };
        for (let y = 0; y <= 7; y++) {
          for (let x = 0; x <= 7; x++) {
            const distance = Math.hypot(x - player.x, y - player.y);
            if (distance >= nearestDistance || !walkable(x, y, stations, false))
              continue;
            next = { x, y };
            nearestDistance = distance;
          }
        }
        this.jobs[seat] = null;
        Object.assign(player, next);
      }
      changed = true;
    }
    // Endless mode closes after five missed orders, so the score is kept
    // instead of the only way out being an aborted game.
    if (this.endless ? this.missed >= 5 : now >= this.endsAt) {
      const stars = kitchenLevels[this.level].stars.filter(
        (s) => this.score >= s,
      ).length;
      this.done(
        this.endless ? "厨房打烊" : stars ? "厨房通关" : "厨房打烊 · 未达标",
        stars ? "★".repeat(stars) : this.score + " 分",
        [
          `${this.score} 分 · ${this.served} 单 · 加急完成 ${this.rushWon} 单 · 超时 ${this.missed} 单`,
          ...this.contributions.map(
            (c, i) =>
              `玩家 ${i + 1} 切菜${c.cuts} 出菜${c.served} 传递${c.passed}`,
          ),
          stars || this.endless
            ? "最佳传菜搭档，下次继续一起做饭。"
            : `还差 ${kitchenLevels[this.level].stars[0] - this.score} 分就能通关`,
        ],
        {
          endless: Number(this.endless),
          score: this.score,
          stars,
          rushWon: this.rushWon,
          served: this.served,
          missed: this.missed,
          level: this.level + 1,
        },
      );
      if (stars) unlockNext(this.ctx, this.id, this.level + 1, 6);
      this.ctx.gallery("kitchen", kitchenLevels[this.level].name, {
        stars,
        score: this.score,
        contributions: this.contributions,
      });
      return true;
    }
    return changed;
  }
  pause() {
    this.jobs = [null, null];
  }
  shift(ms: number) {
    super.shift(ms);
    if(this.cargo)this.cargo.until+=ms
    this.endsAt += ms;
    this.nextSwap += ms;
    this.nextSpawn += ms;
    this.movedAt = this.movedAt.map((t) => t + ms);
    for (const o of this.orders) o.deadline += ms;
    for (const p of [...this.pans, this.pot]) if (p) p.at += ms;
    for (const j of this.jobs) if (j) j.at += ms;
  }
}
